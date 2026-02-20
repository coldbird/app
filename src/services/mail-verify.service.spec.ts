/**
 * Mail Verify Service Tests — IMAP/SMTP credential verification
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("imapflow", () => ({
  ImapFlow: jest.fn<any>().mockImplementation(() => ({
    connect: jest.fn<any>(),
    logout: jest.fn<any>(),
    on: jest.fn<any>(),
  })),
}));

jest.mock("nodemailer", () => ({
  createTransport: jest.fn<any>().mockReturnValue({
    verify: jest.fn<any>(),
    close: jest.fn<any>(),
  }),
}));

jest.mock("@/lib/mail-server-config", () => ({
  PROVIDER_MAIL_CONFIG: {
    GSUITE: { smtpHost: "smtp.gmail.com", smtpPort: 587, imapHost: "imap.gmail.com", imapPort: 993 },
    MICROSOFT365: { smtpHost: "smtp.office365.com", smtpPort: 587, imapHost: "outlook.office365.com", imapPort: 993 },
  },
  getMailPassword: jest.fn((_p: string, pass: string, appPass: string | null) => appPass ?? pass),
}));

import {
  verifyImapCredentials,
  verifySmtpCredentials,
  verifyMailboxCredentials,
} from "./mail-verify.service";

const { ImapFlow } = require("imapflow") as { ImapFlow: jest.Mock };
const nodemailer = require("nodemailer") as { createTransport: jest.Mock };

describe("MailVerifyService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ─── verifyImapCredentials ─────────────────────────────────────────────────

  describe("verifyImapCredentials", () => {
    it("should succeed when IMAP connects and authenticates", async () => {
      const mockClient = { connect: jest.fn<any>(), logout: jest.fn<any>(), on: jest.fn<any>() };
      ImapFlow.mockImplementation(() => mockClient);

      const result = await verifyImapCredentials("imap.gmail.com", 993, "user@gmail.com", "pass");
      expect(mockClient.connect).toHaveBeenCalled();
      expect(mockClient.logout).toHaveBeenCalled();
    });

    it("should fail when IMAP connection throws", async () => {
      const mockClient = {
        connect: jest.fn<any>().mockRejectedValue(new Error("Auth failed")),
        logout: jest.fn<any>(),
        on: jest.fn<any>(),
      };
      ImapFlow.mockImplementation(() => mockClient);

      const result = await verifyImapCredentials("imap.gmail.com", 993, "user@gmail.com", "bad-pass");

      expect(result.success).toBe(false);
      expect(result.error).toContain("Auth failed");
    });
  });

  // ─── verifySmtpCredentials ─────────────────────────────────────────────────

  describe("verifySmtpCredentials", () => {
    it("should succeed when SMTP verifies", async () => {
      const mockTransport = { verify: jest.fn<any>().mockResolvedValue(true), close: jest.fn<any>() };
      nodemailer.createTransport.mockReturnValue(mockTransport);

      const result = await verifySmtpCredentials("smtp.gmail.com", 587, "user@gmail.com", "pass");

      expect(result.success).toBe(true);
    });

    it("should fail when SMTP verification throws", async () => {
      const mockTransport = {
        verify: jest.fn<any>().mockRejectedValue(new Error("SMTP error")),
        close: jest.fn<any>(),
      };
      nodemailer.createTransport.mockReturnValue(mockTransport);

      const result = await verifySmtpCredentials("smtp.gmail.com", 587, "user@gmail.com", "bad-pass");

      expect(result.success).toBe(false);
    });
  });

  // ─── verifyMailboxCredentials ──────────────────────────────────────────────

  describe("verifyMailboxCredentials", () => {
    it("should run IMAP and SMTP checks in parallel for GSUITE", async () => {
      const mockImapClient = { connect: jest.fn<any>(), logout: jest.fn<any>(), on: jest.fn<any>() };
      ImapFlow.mockImplementation(() => mockImapClient);

      const mockTransport = { verify: jest.fn<any>().mockResolvedValue(true), close: jest.fn<any>() };
      nodemailer.createTransport.mockReturnValue(mockTransport);

      const result = await verifyMailboxCredentials("GSUITE", "user@gmail.com", "pass", "app-pass");

      expect(result.success).toBe(true);
      expect(result.data?.imap.success).toBe(true);
      expect(result.data?.smtp.success).toBe(true);
    });

    it("should return partial results when one check fails", async () => {
      const mockImapClient = {
        connect: jest.fn<any>().mockRejectedValue(new Error("IMAP fail")),
        logout: jest.fn<any>(),
        on: jest.fn<any>(),
      };
      ImapFlow.mockImplementation(() => mockImapClient);

      const mockTransport = { verify: jest.fn<any>().mockResolvedValue(true), close: jest.fn<any>() };
      nodemailer.createTransport.mockReturnValue(mockTransport);

      const result = await verifyMailboxCredentials("GSUITE", "user@gmail.com", "pass", "app-pass");

      expect(result.success).toBe(false);
      expect(result.data?.imap.success).toBe(false);
      expect(result.data?.smtp.success).toBe(true);
    });
  });
});
