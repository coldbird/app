import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
import type { SQSEvent } from "aws-lambda";

const mockFetch = jest.fn<any>();
const mockConsoleInfo = jest.spyOn(console, "info").mockImplementation(() => {});

(global as any).fetch = mockFetch;

jest.mock("@/services/mail-verify.service");

import * as mailVerify from "@/services/mail-verify.service";
import { handler } from "./mailbox-connect-check";

const mockVerifySmtp = mailVerify.verifySmtpCredentials as jest.Mock<any>;
const mockVerifyImap = mailVerify.verifyImapCredentials as jest.Mock<any>;

const makeEvent = (body: object): SQSEvent => ({
  Records: [
    {
      messageId: "msg1",
      receiptHandle: "handle",
      body: JSON.stringify(body),
      attributes: {} as any,
      messageAttributes: {},
      md5OfBody: "",
      eventSource: "aws:sqs",
      eventSourceARN: "arn:aws:sqs:us-east-1:123:queue",
      awsRegion: "us-east-1",
    },
  ],
});

const validMessage = {
  mailboxId: "mbx1",
  smtpHost: "smtp.example.com",
  smtpPort: 587,
  smtpUsername: "user@example.com",
  smtpPassword: "pass",
  imapHost: "imap.example.com",
  imapPort: 993,
  imapUsername: "user@example.com",
  imapPassword: "pass",
};

describe("mailbox-connect-check SQS handler", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = {
      ...originalEnv,
      APP_URL: "https://app.coldbirds.com",
      CRON_SECRET: "test-secret",
    };
    mockFetch.mockResolvedValue({ ok: true, json: jest.fn<any>().mockResolvedValue({}) });
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("calls verifySmtpCredentials and verifyImapCredentials with correct params", async () => {
    mockVerifySmtp.mockResolvedValue({ success: true });
    mockVerifyImap.mockResolvedValue({ success: true });

    await handler(makeEvent(validMessage));

    expect(mockVerifySmtp).toHaveBeenCalledWith("smtp.example.com", 587, "user@example.com", "pass");
    expect(mockVerifyImap).toHaveBeenCalledWith("imap.example.com", 993, "user@example.com", "pass");
  });

  it("POSTs a success result when both checks pass", async () => {
    mockVerifySmtp.mockResolvedValue({ success: true });
    mockVerifyImap.mockResolvedValue({ success: true });

    await handler(makeEvent(validMessage));

    expect(mockFetch).toHaveBeenCalledWith(
      "https://app.coldbirds.com/api/cron/mailbox-connect-check/result",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ Authorization: "Bearer test-secret" }),
      }),
    );
    const body = JSON.parse((mockFetch.mock.calls[0] as any[])[1].body);
    expect(body).toMatchObject({ mailboxId: "mbx1", smtpOk: true, imapOk: true });
    expect(body.errorMessage).toBeUndefined();
  });

  it("POSTs a failure result with combined error when SMTP fails", async () => {
    mockVerifySmtp.mockResolvedValue({ success: false, error: "SMTP failed: auth" });
    mockVerifyImap.mockResolvedValue({ success: true });

    await handler(makeEvent(validMessage));

    const body = JSON.parse((mockFetch.mock.calls[0] as any[])[1].body);
    expect(body).toMatchObject({ smtpOk: false, imapOk: true, errorMessage: "SMTP failed: auth" });
  });

  it("POSTs a failure result with combined error when both fail", async () => {
    mockVerifySmtp.mockResolvedValue({ success: false, error: "SMTP failed: timeout" });
    mockVerifyImap.mockResolvedValue({ success: false, error: "IMAP failed: auth" });

    await handler(makeEvent(validMessage));

    const body = JSON.parse((mockFetch.mock.calls[0] as any[])[1].body);
    expect(body.errorMessage).toBe("SMTP failed: timeout; IMAP failed: auth");
  });

  it("returns the failed messageId in batchItemFailures when result callback fails (SQS will retry that record only)", async () => {
    mockVerifySmtp.mockResolvedValue({ success: true });
    mockVerifyImap.mockResolvedValue({ success: true });
    mockFetch.mockResolvedValue({ ok: false, status: 500 });

    const result = await handler(makeEvent(validMessage));

    expect(result).toEqual({ batchItemFailures: [{ itemIdentifier: "msg1" }] });
  });

  it("returns empty batchItemFailures when all records succeed", async () => {
    mockVerifySmtp.mockResolvedValue({ success: true });
    mockVerifyImap.mockResolvedValue({ success: true });

    const result = await handler(makeEvent(validMessage));

    expect(result).toEqual({ batchItemFailures: [] });
  });

  it("logs the result after a successful post", async () => {
    mockVerifySmtp.mockResolvedValue({ success: true });
    mockVerifyImap.mockResolvedValue({ success: true });

    await handler(makeEvent(validMessage));

    expect(mockConsoleInfo).toHaveBeenCalledWith(
      "[mailbox-connect-check]",
      expect.stringContaining('"mailboxId":"mbx1"'),
    );
  });
});
