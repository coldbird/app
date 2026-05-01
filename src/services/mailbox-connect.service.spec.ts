import { SQSClient, SendMessageBatchCommand, SendMessageCommand } from "@aws-sdk/client-sqs";
import * as repo from "@/repositories/mailbox-connect.repository";
import {
  dispatchConnectionChecks,
  dispatchSingleConnectionCheck,
  processConnectionResult,
} from "./mailbox-connect.service";

jest.mock("@aws-sdk/client-sqs");
jest.mock("@/repositories/mailbox-connect.repository");
jest.mock("@/repositories/admin.repository", () => ({
  saveMailboxOAuthTokens: jest.fn(),
}));
jest.mock("@/lib/m365-oauth", () => ({
  refreshM365AccessToken: jest.fn(),
}));
jest.mock("@sentry/nextjs", () => ({
  captureException: jest.fn(),
  captureMessage: jest.fn(),
}));

const sentry = require("@sentry/nextjs") as {
  captureException: jest.Mock;
  captureMessage: jest.Mock;
};

const mockSend = jest.fn();
(SQSClient as jest.Mock).mockImplementation(() => ({ send: mockSend }));
(SendMessageBatchCommand as unknown as jest.Mock).mockImplementation((input: unknown) => ({ input }));
(SendMessageCommand as unknown as jest.Mock).mockImplementation((input: unknown) => ({ input }));

const mockFind = repo.findMailboxesForConnectionCheck as jest.Mock;
const mockFindById = repo.findMailboxForConnectionCheckById as jest.Mock;
const mockFindOAuth = repo.findOAuthMailboxesForConnectionCheck as jest.Mock;
const mockFindOAuthById = repo.findOAuthMailboxForConnectionCheckById as jest.Mock;
const mockUpdate = repo.updateMailboxConnectionResult as jest.Mock;

const adminRepo = require("@/repositories/admin.repository") as {
  saveMailboxOAuthTokens: jest.Mock;
};
const m365 = require("@/lib/m365-oauth") as {
  refreshM365AccessToken: jest.Mock;
};

const QUEUE_URL = "https://sqs.us-east-1.amazonaws.com/123456789/MailboxConnectCheckQueue";

const makeMailbox = (id: string) => ({
  kind: "plain" as const,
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
    // Default: no OAuth mailboxes (existing tests assume plain-only).
    mockFindOAuth.mockResolvedValue([]);
    mockFindOAuthById.mockResolvedValue(null);
  });

  // ── dispatchConnectionChecks ──────────────────────────────────────────────

  describe("dispatchConnectionChecks", () => {
    it("returns dispatched count equal to number of eligible mailboxes", async () => {
      mockFind.mockResolvedValue([makeMailbox("m1"), makeMailbox("m2")]);

      const result = await dispatchConnectionChecks(QUEUE_URL);

      expect(result).toEqual({ dispatched: 2, failed: 0 });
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

      expect(result).toEqual({ dispatched: 0, failed: 0 });
      expect(mockSend).not.toHaveBeenCalled();
    });

    it("counts SQS partial-batch failures and reports them to Sentry", async () => {
      mockFind.mockResolvedValue([makeMailbox("m1"), makeMailbox("m2"), makeMailbox("m3")]);
      mockSend.mockResolvedValue({
        Successful: [{ Id: "0-m1" }, { Id: "2-m3" }],
        Failed: [{ Id: "1-m2", Code: "InternalError", Message: "boom", SenderFault: false }],
      });

      const result = await dispatchConnectionChecks(QUEUE_URL);

      expect(result).toEqual({ dispatched: 2, failed: 1 });
      expect(sentry.captureMessage).toHaveBeenCalledWith(
        expect.stringMatching(/partial batch failure/i),
        expect.objectContaining({ level: "warning" }),
      );
    });

    it("propagates SQS errors upward", async () => {
      mockFind.mockResolvedValue([makeMailbox("m1")]);
      mockSend.mockRejectedValue(new Error("SQS unavailable"));

      await expect(dispatchConnectionChecks(QUEUE_URL)).rejects.toThrow("SQS unavailable");
    });

    it("includes OAuth mailboxes alongside plain-auth ones, refreshing tokens as needed", async () => {
      mockFind.mockResolvedValue([makeMailbox("plain1")]);
      mockFindOAuth.mockResolvedValue([
        {
          id: "oauth1",
          emailAddress: "o1@example.com",
          smtpHost: "smtp.office365.com",
          smtpPort: 587,
          imapHost: "outlook.office365.com",
          imapPort: 993,
          oauthAccessToken: "valid",
          oauthRefreshToken: "r",
          oauthTokenExpiresAt: new Date(Date.now() + 3600_000),
        },
      ]);

      const result = await dispatchConnectionChecks(QUEUE_URL);

      expect(result).toEqual({ dispatched: 2, failed: 0 });
      expect(m365.refreshM365AccessToken).not.toHaveBeenCalled();
      const bodies = mockSend.mock.calls.flatMap(
        (call) => (call[0] as { input: { Entries: { MessageBody: string }[] } }).input.Entries,
      );
      const kinds = bodies.map((e) => JSON.parse(e.MessageBody).kind);
      expect(kinds).toEqual(expect.arrayContaining(["plain", "oauth"]));
    });

    it("skips OAuth mailboxes whose token refresh fails (and records DISCONNECTED)", async () => {
      mockFind.mockResolvedValue([]);
      mockFindOAuth.mockResolvedValue([
        {
          id: "oauth1",
          emailAddress: "o1@example.com",
          smtpHost: "smtp.office365.com",
          smtpPort: 587,
          imapHost: "outlook.office365.com",
          imapPort: 993,
          oauthAccessToken: null,
          oauthRefreshToken: "r",
          oauthTokenExpiresAt: null,
        },
      ]);
      m365.refreshM365AccessToken.mockRejectedValue(new Error("invalid_grant"));

      const result = await dispatchConnectionChecks(QUEUE_URL);

      expect(result).toEqual({ dispatched: 0, failed: 0 });
      expect(mockUpdate).toHaveBeenCalledWith(
        "oauth1",
        false,
        expect.stringMatching(/OAuth token refresh failed/),
      );
      expect(mockSend).not.toHaveBeenCalled();
    });
  });

  // ── dispatchSingleConnectionCheck ──────────────────────────────

  describe("dispatchSingleConnectionCheck", () => {
    it("sends one SQS message and returns dispatched: true when mailbox is eligible", async () => {
      mockFindById.mockResolvedValue(makeMailbox("m1"));

      const result = await dispatchSingleConnectionCheck(QUEUE_URL, "m1");

      expect(result).toEqual({ dispatched: true });
      expect(mockSend).toHaveBeenCalledTimes(1);
      const sent = mockSend.mock.calls[0][0] as { input: { QueueUrl: string; MessageBody: string } };
      expect(sent.input.QueueUrl).toBe(QUEUE_URL);
      expect(JSON.parse(sent.input.MessageBody)).toMatchObject({ mailboxId: "m1" });
    });

    it("returns dispatched: false with reason when mailbox is not eligible", async () => {
      mockFindById.mockResolvedValue(null);

      const result = await dispatchSingleConnectionCheck(QUEUE_URL, "missing");

      expect(result.dispatched).toBe(false);
      expect(result.reason).toMatch(/missing SMTP\/IMAP credentials|not found/i);
      expect(mockSend).not.toHaveBeenCalled();
    });

    it("propagates SQS errors upward", async () => {
      mockFindById.mockResolvedValue(makeMailbox("m1"));
      mockSend.mockRejectedValue(new Error("SQS unavailable"));

      await expect(dispatchSingleConnectionCheck(QUEUE_URL, "m1")).rejects.toThrow("SQS unavailable");
    });

    it("falls back to OAuth dispatch when no plain-auth credentials exist", async () => {
      mockFindById.mockResolvedValue(null);
      mockFindOAuthById.mockResolvedValue({
        id: "m1",
        emailAddress: "u@example.com",
        smtpHost: "smtp.office365.com",
        smtpPort: 587,
        imapHost: "outlook.office365.com",
        imapPort: 993,
        oauthAccessToken: "valid-token",
        oauthRefreshToken: "refresh",
        oauthTokenExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
      });

      const result = await dispatchSingleConnectionCheck(QUEUE_URL, "m1");

      expect(result).toEqual({ dispatched: true });
      const sent = mockSend.mock.calls[0][0] as { input: { MessageBody: string } };
      const body = JSON.parse(sent.input.MessageBody);
      expect(body).toMatchObject({
        kind: "oauth",
        mailboxId: "m1",
        username: "u@example.com",
        accessToken: "valid-token",
      });
    });

    it("refreshes an expired OAuth token before dispatching", async () => {
      mockFindById.mockResolvedValue(null);
      mockFindOAuthById.mockResolvedValue({
        id: "m1",
        emailAddress: "u@example.com",
        smtpHost: "smtp.office365.com",
        smtpPort: 587,
        imapHost: "outlook.office365.com",
        imapPort: 993,
        oauthAccessToken: "expired",
        oauthRefreshToken: "refresh",
        oauthTokenExpiresAt: new Date(Date.now() - 60_000),
      });
      m365.refreshM365AccessToken.mockResolvedValue({
        accessToken: "fresh-token",
        refreshToken: "refresh",
        expiresAt: new Date(Date.now() + 3600_000),
      });

      const result = await dispatchSingleConnectionCheck(QUEUE_URL, "m1");

      expect(result).toEqual({ dispatched: true });
      expect(m365.refreshM365AccessToken).toHaveBeenCalledWith("refresh");
      expect(adminRepo.saveMailboxOAuthTokens).toHaveBeenCalled();
      const sent = mockSend.mock.calls[0][0] as { input: { MessageBody: string } };
      expect(JSON.parse(sent.input.MessageBody).accessToken).toBe("fresh-token");
    });

    it("marks mailbox DISCONNECTED and does NOT enqueue when OAuth refresh fails", async () => {
      mockFindById.mockResolvedValue(null);
      mockFindOAuthById.mockResolvedValue({
        id: "m1",
        emailAddress: "u@example.com",
        smtpHost: "smtp.office365.com",
        smtpPort: 587,
        imapHost: "outlook.office365.com",
        imapPort: 993,
        oauthAccessToken: null,
        oauthRefreshToken: "refresh",
        oauthTokenExpiresAt: null,
      });
      m365.refreshM365AccessToken.mockRejectedValue(new Error("invalid_grant"));

      const result = await dispatchSingleConnectionCheck(QUEUE_URL, "m1");

      expect(result.dispatched).toBe(false);
      expect(mockUpdate).toHaveBeenCalledWith(
        "m1",
        false,
        expect.stringMatching(/OAuth token refresh failed.*invalid_grant/),
      );
      expect(mockSend).not.toHaveBeenCalled();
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
