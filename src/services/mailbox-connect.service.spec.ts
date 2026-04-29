import { SQSClient, SendMessageBatchCommand } from "@aws-sdk/client-sqs";
import * as repo from "@/repositories/mailbox-connect.repository";
import { dispatchConnectionChecks, processConnectionResult } from "./mailbox-connect.service";

jest.mock("@aws-sdk/client-sqs");
jest.mock("@/repositories/mailbox-connect.repository");

const mockSend = jest.fn();
(SQSClient as jest.Mock).mockImplementation(() => ({ send: mockSend }));
(SendMessageBatchCommand as unknown as jest.Mock).mockImplementation((input: unknown) => ({ input }));

const mockFind = repo.findMailboxesForConnectionCheck as jest.Mock;
const mockUpdate = repo.updateMailboxConnectionResult as jest.Mock;

const QUEUE_URL = "https://sqs.us-east-1.amazonaws.com/123456789/MailboxConnectCheckQueue";

const makeMailbox = (id: string) => ({
  mailboxId: id,
  smtpHost: "smtp.example.com",
  smtpPort: 587,
  smtpUsername: "user@example.com",
  smtpPassword: "pass",
  imapHost: "imap.example.com",
  imapPort: 993,
  imapUsername: "user@example.com",
  imapPassword: "pass",
});

describe("mailbox-connect.service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSend.mockResolvedValue({});
  });

  // ── dispatchConnectionChecks ──────────────────────────────────────────────

  describe("dispatchConnectionChecks", () => {
    it("returns dispatched count equal to number of eligible mailboxes", async () => {
      mockFind.mockResolvedValue([makeMailbox("m1"), makeMailbox("m2")]);

      const result = await dispatchConnectionChecks(QUEUE_URL);

      expect(result).toEqual({ dispatched: 2 });
    });

    it("sends one SQS batch per chunk of 10 with the correct queue URL", async () => {
      mockFind.mockResolvedValue([makeMailbox("m1")]);

      await dispatchConnectionChecks(QUEUE_URL);

      expect(mockSend).toHaveBeenCalledTimes(1);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            QueueUrl: QUEUE_URL,
            Entries: expect.arrayContaining([
              expect.objectContaining({ MessageBody: expect.any(String) }),
            ]),
          }),
        }),
      );
    });

    it("chunks 25 mailboxes into 3 batches (10 + 10 + 5)", async () => {
      const mbxs = Array.from({ length: 25 }, (_, i) => makeMailbox(`m${i}`));
      mockFind.mockResolvedValue(mbxs);

      await dispatchConnectionChecks(QUEUE_URL);

      expect(mockSend).toHaveBeenCalledTimes(3);
      const entryCounts = mockSend.mock.calls.map(
        (call) => (call[0] as { input: { Entries: unknown[] } }).input.Entries.length,
      );
      expect(entryCounts).toEqual([10, 10, 5]);
    });

    it("encodes the mailbox message as JSON in MessageBody", async () => {
      const mbx = makeMailbox("m1");
      mockFind.mockResolvedValue([mbx]);

      await dispatchConnectionChecks(QUEUE_URL);

      const sentCommand = mockSend.mock.calls[0][0] as {
        input: { Entries: { MessageBody: string }[] };
      };
      expect(JSON.parse(sentCommand.input.Entries[0].MessageBody)).toMatchObject({
        mailboxId: "m1",
      });
    });

    it("returns dispatched: 0 and sends no messages when no mailboxes found", async () => {
      mockFind.mockResolvedValue([]);

      const result = await dispatchConnectionChecks(QUEUE_URL);

      expect(result).toEqual({ dispatched: 0 });
      expect(mockSend).not.toHaveBeenCalled();
    });

    it("propagates SQS errors upward", async () => {
      mockFind.mockResolvedValue([makeMailbox("m1")]);
      mockSend.mockRejectedValue(new Error("SQS unavailable"));

      await expect(dispatchConnectionChecks(QUEUE_URL)).rejects.toThrow("SQS unavailable");
    });
  });

  // ── processConnectionResult ───────────────────────────────────────────────

  describe("processConnectionResult", () => {
    it("calls updateMailboxConnectionResult with connected=true when both SMTP and IMAP pass", async () => {
      mockUpdate.mockResolvedValue(undefined);

      await processConnectionResult("m1", true, true);

      expect(mockUpdate).toHaveBeenCalledWith("m1", true, undefined);
    });

    it("calls updateMailboxConnectionResult with connected=false when SMTP fails", async () => {
      mockUpdate.mockResolvedValue(undefined);

      await processConnectionResult("m1", false, true, "SMTP failed: auth error");

      expect(mockUpdate).toHaveBeenCalledWith("m1", false, "SMTP failed: auth error");
    });

    it("calls updateMailboxConnectionResult with connected=false when IMAP fails", async () => {
      mockUpdate.mockResolvedValue(undefined);

      await processConnectionResult("m1", true, false, "IMAP failed: timeout");

      expect(mockUpdate).toHaveBeenCalledWith("m1", false, "IMAP failed: timeout");
    });

    it("calls updateMailboxConnectionResult with connected=false when both fail", async () => {
      mockUpdate.mockResolvedValue(undefined);

      await processConnectionResult("m1", false, false, "SMTP failed: ...; IMAP failed: ...");

      expect(mockUpdate).toHaveBeenCalledWith("m1", false, "SMTP failed: ...; IMAP failed: ...");
    });
  });
});
