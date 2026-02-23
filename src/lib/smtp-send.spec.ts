/**
 * SMTP Send Tests — sendViaMailbox
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockSendMail = jest.fn<any>().mockResolvedValue({ messageId: "test-id" });
const mockClose = jest.fn<any>();
const mockCreateTransport = jest.fn<any>().mockReturnValue({
  sendMail: mockSendMail,
  close: mockClose,
});

jest.mock("nodemailer", () => ({ createTransport: mockCreateTransport }));

jest.mock("@/lib/mail-server-config", () => ({
  PROVIDER_MAIL_CONFIG: {
    GSUITE: { smtpHost: "smtp.gmail.com", smtpPort: 587, imapHost: "imap.gmail.com", imapPort: 993 },
    MICROSOFT365: { smtpHost: "smtp.office365.com", smtpPort: 587, imapHost: "outlook.office365.com", imapPort: 993 },
  },
  getMailPassword: jest.fn<any>((provider: string, password: string | null, appPassword: string | null) => {
    if (provider === "GSUITE") return appPassword;
    return password;
  }),
}));

import { sendViaMailbox } from "./smtp-send";

const baseMailbox = {
  emailAddress: "sender@gmail.com",
  provider: "GSUITE",
  password: null,
  appPassword: "app-pass",
  smtpHost: null,
  smtpPort: null,
  smtpUsername: null,
  smtpPassword: null,
};

const baseOptions = {
  to: ["recipient@example.com"] as readonly string[],
  subject: "Test Subject",
  html: "<p>Hello</p>",
  icsContent: "BEGIN:VCALENDAR...",
  icsMethod: "REQUEST" as const,
};

describe("sendViaMailbox", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it("should send email successfully via provider defaults", async () => {
    const result = await sendViaMailbox(baseMailbox, baseOptions);
    expect(result).toEqual({ success: true });
    expect(mockCreateTransport).toHaveBeenCalledWith(
      expect.objectContaining({
        host: "smtp.gmail.com",
        port: 587,
        auth: { user: "sender@gmail.com", pass: "app-pass" },
      }),
    );
  });

  it("should close transporter after sending", async () => {
    await sendViaMailbox(baseMailbox, baseOptions);
    expect(mockClose).toHaveBeenCalled();
  });

  it("should use per-mailbox SMTP overrides", async () => {
    await sendViaMailbox(
      { ...baseMailbox, smtpHost: "custom.smtp.com", smtpPort: 465, smtpUsername: "custom-user", smtpPassword: "custom-pass" },
      baseOptions,
    );
    expect(mockCreateTransport).toHaveBeenCalledWith(
      expect.objectContaining({
        host: "custom.smtp.com",
        port: 465,
        auth: { user: "custom-user", pass: "custom-pass" },
      }),
    );
  });

  it("should return error when SMTP config not found", async () => {
    const result = await sendViaMailbox(
      { ...baseMailbox, provider: "UNKNOWN" },
      baseOptions,
    );
    expect(result.success).toBe(false);
    expect(result.error).toContain("SMTP configuration not found");
  });

  it("should return error when password is missing for GSUITE", async () => {
    const result = await sendViaMailbox(
      { ...baseMailbox, appPassword: null },
      baseOptions,
    );
    expect(result.success).toBe(false);
    expect(result.error).toContain("App Password");
  });

  it("should return error when password is missing for non-GSUITE", async () => {
    const result = await sendViaMailbox(
      { ...baseMailbox, provider: "MICROSOFT365", password: null, appPassword: null },
      baseOptions,
    );
    expect(result.success).toBe(false);
    expect(result.error).toContain("password is missing");
  });

  it("should handle sendMail failures", async () => {
    mockSendMail.mockRejectedValueOnce(new Error("Connection refused"));
    const result = await sendViaMailbox(baseMailbox, baseOptions);
    expect(result.success).toBe(false);
    expect(result.error).toContain("SMTP send failed");
    expect(result.error).toContain("Connection refused");
  });

  it("should handle non-Error exceptions", async () => {
    mockSendMail.mockRejectedValueOnce("Unknown failure");
    const result = await sendViaMailbox(baseMailbox, baseOptions);
    expect(result.success).toBe(false);
    expect(result.error).toContain("Failed to send email");
  });

  it("should include ICS event in sendMail options", async () => {
    await sendViaMailbox(baseMailbox, baseOptions);
    expect(mockSendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        icalEvent: {
          method: "REQUEST",
          content: "BEGIN:VCALENDAR...",
        },
      }),
    );
  });

  it("should join multiple recipients with comma", async () => {
    await sendViaMailbox(baseMailbox, {
      ...baseOptions,
      to: ["a@example.com", "b@example.com"],
    });
    expect(mockSendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "a@example.com, b@example.com",
      }),
    );
  });

  it("should return error when smtpHost is set but port is unavailable", async () => {
    const result = await sendViaMailbox(
      { ...baseMailbox, provider: "UNKNOWN", smtpHost: "custom.smtp.com" },
      baseOptions,
    );
    expect(result.success).toBe(false);
    expect(result.error).toContain("SMTP configuration not found");
  });
});
