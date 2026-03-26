/**
 * Reply Send Service Tests
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockSendMail = jest.fn<any>().mockResolvedValue({ messageId: "msg-1" });
const mockClose = jest.fn<any>();
const mockCreateTransport = jest.fn<any>().mockReturnValue({
  sendMail: mockSendMail,
  close: mockClose,
});

jest.mock("nodemailer", () => ({ createTransport: mockCreateTransport }));

import { sendReplyEmail } from "./reply-send.service";

const smtpConfig = {
  host: "smtp.gmail.com",
  port: 587,
  user: "user@gmail.com",
  pass: "secret",
  secure: false,
};

const baseOptions = {
  from: "user@gmail.com",
  to: "recipient@example.com",
  subject: "Re: Hello",
  htmlBody: "<p>Hi there</p>",
};

describe("sendReplyEmail", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it("should send email successfully", async () => {
    const result = await sendReplyEmail(smtpConfig, baseOptions);
    expect(result).toEqual({ success: true });
    expect(mockSendMail).toHaveBeenCalledTimes(1);
  });

  it("should configure transport with correct SMTP settings", async () => {
    await sendReplyEmail(smtpConfig, baseOptions);
    expect(mockCreateTransport).toHaveBeenCalledWith(
      expect.objectContaining({
        host: "smtp.gmail.com",
        port: 587,
        secure: false,
        auth: { user: "user@gmail.com", pass: "secret" },
      }),
    );
  });

  it("should close transporter after sending", async () => {
    await sendReplyEmail(smtpConfig, baseOptions);
    expect(mockClose).toHaveBeenCalled();
  });

  it("should close transporter even on error", async () => {
    mockSendMail.mockRejectedValueOnce(new Error("SMTP error"));
    await sendReplyEmail(smtpConfig, baseOptions);
    expect(mockClose).toHaveBeenCalled();
  });

  it("should include cc when provided", async () => {
    await sendReplyEmail(smtpConfig, { ...baseOptions, cc: "cc@example.com" });
    expect(mockSendMail).toHaveBeenCalledWith(
      expect.objectContaining({ cc: "cc@example.com" }),
    );
  });

  it("should include inReplyTo and references for replies", async () => {
    await sendReplyEmail(smtpConfig, {
      ...baseOptions,
      inReplyTo: "<msg-id@example.com>",
      references: "<msg-id@example.com> <older@example.com>",
    });
    expect(mockSendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        inReplyTo: "<msg-id@example.com>",
        references: "<msg-id@example.com> <older@example.com>",
      }),
    );
  });

  it("should use inReplyTo as references fallback", async () => {
    await sendReplyEmail(smtpConfig, {
      ...baseOptions,
      inReplyTo: "<msg-id@example.com>",
    });
    expect(mockSendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        inReplyTo: "<msg-id@example.com>",
        references: "<msg-id@example.com>",
      }),
    );
  });

  it("should handle attachments", async () => {
    await sendReplyEmail(smtpConfig, {
      ...baseOptions,
      attachments: [
        { filename: "test.pdf", contentType: "application/pdf", content: "dGVzdA==" },
      ],
    });
    expect(mockSendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        attachments: [
          expect.objectContaining({ filename: "test.pdf", contentType: "application/pdf" }),
        ],
      }),
    );
  });

  it("should return error on SMTP failure", async () => {
    mockSendMail.mockRejectedValueOnce(new Error("Connection refused"));
    const result = await sendReplyEmail(smtpConfig, baseOptions);
    expect(result.success).toBe(false);
    expect(result.error).toContain("SMTP send failed");
    expect(result.error).toContain("Connection refused");
  });

  it("should handle non-Error exceptions", async () => {
    mockSendMail.mockRejectedValueOnce("Raw string error");
    const result = await sendReplyEmail(smtpConfig, baseOptions);
    expect(result.success).toBe(false);
    expect(result.error).toContain("Failed to send email");
  });

  it("should not include attachments when array is empty", async () => {
    await sendReplyEmail(smtpConfig, { ...baseOptions, attachments: [] });
    const sendMailArg = mockSendMail.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(sendMailArg.attachments).toBeUndefined();
  });

  it("should not include cc when cc is empty string", async () => {
    await sendReplyEmail(smtpConfig, { ...baseOptions, cc: "" });
    const sendMailArg = mockSendMail.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(sendMailArg.cc).toBeUndefined();
  });

  it("should configure transport with OAuth2 auth when accessToken is provided", async () => {
    const oauthConfig = { ...smtpConfig, accessToken: "oauth-access-token" };
    await sendReplyEmail(oauthConfig, baseOptions);
    expect(mockCreateTransport).toHaveBeenCalledWith(
      expect.objectContaining({
        auth: { type: "OAuth2", user: "user@gmail.com", accessToken: "oauth-access-token" },
      }),
    );
  });
});
