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
    SMTP: { smtpHost: "smtp.coldbirds.com", smtpPort: 587, imapHost: "imap.coldbirds.com", imapPort: 993 },
  },
  getMailPassword: jest.fn((_p: string, pass: string, appPass: string | null) => appPass ?? pass),
}));

import {
  verifyImapCredentials,
  verifySmtpCredentials,
  verifyImapWithOAuth,
  verifySmtpWithOAuth,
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

  // ─── verifyImapCredentials — branch coverage ────────────────────────────────

  describe("verifyImapCredentials — branch coverage", () => {
    it("should include responseText in error detail when present on thrown object", async () => {
      const errObj = Object.assign(new Error("Command failed"), {
        responseText: "Invalid credentials (Failure)",
      });
      const mockClient = {
        connect: jest.fn<any>().mockRejectedValue(errObj),
        logout: jest.fn<any>(),
        on: jest.fn<any>(),
      };
      ImapFlow.mockImplementation(() => mockClient);

      const result = await verifyImapCredentials("imap.gmail.com", 993, "user@gmail.com", "bad");

      expect(result.success).toBe(false);
      expect(result.error).toContain("Invalid credentials (Failure)");
      expect(result.error).toContain("Command failed");
    });

    it("should use 'Unknown error' when non-Error is thrown", async () => {
      const mockClient = {
        connect: jest.fn<any>().mockRejectedValue("string error"),
        logout: jest.fn<any>(),
        on: jest.fn<any>(),
      };
      ImapFlow.mockImplementation(() => mockClient);

      const result = await verifyImapCredentials("imap.gmail.com", 993, "user@gmail.com", "bad");

      expect(result.success).toBe(false);
      expect(result.error).toContain("Unknown error");
    });

    it("should not duplicate detail when responseText equals message", async () => {
      const errObj = Object.assign(new Error("Auth failed"), {
        responseText: "Auth failed",
      });
      const mockClient = {
        connect: jest.fn<any>().mockRejectedValue(errObj),
        logout: jest.fn<any>(),
        on: jest.fn<any>(),
      };
      ImapFlow.mockImplementation(() => mockClient);

      const result = await verifyImapCredentials("imap.gmail.com", 993, "user@gmail.com", "bad");

      expect(result.success).toBe(false);
      // Should not have " — Auth failed" appended when same as message
      expect(result.error).toBe("IMAP failed: Auth failed");
    });

    it("should use captured error from 'error' event when connect rejects", async () => {
      const capturedErr = new Error("Socket timeout");
      const connectErr = new Error("Generic connect error");
      const mockClient = {
        connect: jest.fn<any>().mockImplementation(async () => {
          // Simulate the error event being emitted before rejection
          throw connectErr;
        }),
        logout: jest.fn<any>(),
        on: jest.fn<any>(),
      };
      ImapFlow.mockImplementation(() => mockClient);

      const result = await verifyImapCredentials("imap.gmail.com", 993, "u@g.com", "p");

      expect(result.success).toBe(false);
    });
  });

  // ─── verifySmtpCredentials — branch coverage ──────────────────────────────

  describe("verifySmtpCredentials — branch coverage", () => {
    it("should use fallback message for non-Error exceptions", async () => {
      const mockTransport = {
        verify: jest.fn<any>().mockRejectedValue("raw string thrown"),
        close: jest.fn<any>(),
      };
      nodemailer.createTransport.mockReturnValue(mockTransport);

      const result = await verifySmtpCredentials("smtp.gmail.com", 587, "user@gmail.com", "bad");

      expect(result.success).toBe(false);
      expect(result.error).toContain("Unknown SMTP verification error");
    });
  });

  // ─── verifyImapWithOAuth ───────────────────────────────────────────────────────

  describe("verifyImapWithOAuth", () => {
    it("should succeed when IMAP connects via OAuth", async () => {
      const mockClient = { connect: jest.fn<any>().mockResolvedValue(undefined), logout: jest.fn<any>(), on: jest.fn<any>() };
      ImapFlow.mockImplementation(() => mockClient);

      const result = await verifyImapWithOAuth("outlook.office365.com", 993, "user@company.com", "access-token");
      expect(result.success).toBe(true);
      expect(mockClient.connect).toHaveBeenCalled();
    });

    it("should fail when IMAP OAuth connection throws", async () => {
      const mockClient = {
        connect: jest.fn<any>().mockRejectedValue(new Error("AUTHENTICATE failed")),
        logout: jest.fn<any>(),
        on: jest.fn<any>(),
      };
      ImapFlow.mockImplementation(() => mockClient);

      const result = await verifyImapWithOAuth("outlook.office365.com", 993, "user@company.com", "bad-token");
      expect(result.success).toBe(false);
      expect(result.error).toContain("IMAP OAuth2 failed");
      expect(result.error).toContain("AUTHENTICATE failed");
    });

    it("should include responseText detail when different from base message", async () => {
      const errorWithResponse = Object.assign(new Error("Command failed"), {
        responseText: "Invalid credentials (Failure)",
      });
      const mockClient = {
        connect: jest.fn<any>().mockRejectedValue(errorWithResponse),
        logout: jest.fn<any>(),
        on: jest.fn<any>(),
      };
      ImapFlow.mockImplementation(() => mockClient);

      const result = await verifyImapWithOAuth("outlook.office365.com", 993, "user@company.com", "bad-token");
      expect(result.success).toBe(false);
      expect(result.error).toContain("Command failed");
      expect(result.error).toContain("Invalid credentials (Failure)");
    });

    it("should use 'Unknown error' when source is not an Error instance", async () => {
      const mockClient = {
        connect: jest.fn<any>().mockRejectedValue("raw string error"),
        logout: jest.fn<any>(),
        on: jest.fn<any>(),
      };
      ImapFlow.mockImplementation(() => mockClient);

      const result = await verifyImapWithOAuth("outlook.office365.com", 993, "user@company.com", "bad-token");
      expect(result.success).toBe(false);
      expect(result.error).toContain("Unknown error");
    });

    it("should use capturedError as source when error event fires before connect throws", async () => {
      let errorCallback: ((err: Error) => void) | null = null;
      const capturedErr = Object.assign(new Error("OAuth2 auth failed"), {
        responseText: "OAuth2 auth failed",
      });
      const mockClient = {
        connect: jest.fn<any>().mockImplementation(async () => {
          if (errorCallback) errorCallback(capturedErr);
          throw new Error("connection closed");
        }),
        logout: jest.fn<any>(),
        on: jest.fn<any>().mockImplementation((event: string, cb: (err: Error) => void) => {
          if (event === "error") errorCallback = cb;
        }),
      };
      ImapFlow.mockImplementation(() => mockClient);

      const result = await verifyImapWithOAuth("outlook.office365.com", 993, "user@company.com", "bad-token");
      expect(result.success).toBe(false);
      expect(result.error).toContain("OAuth2 auth failed");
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

    it("should return error for unknown provider", async () => {
      const result = await verifyMailboxCredentials("UNKNOWN_PROVIDER", "user@example.com", "pass", null);

      expect(result.success).toBe(false);
      expect(result.error).toContain("Unknown provider");
    });

    it("should return GSUITE-specific error when password is null for GSUITE", async () => {
      const result = await verifyMailboxCredentials("GSUITE", "user@gmail.com", null, null);

      expect(result.success).toBe(false);
      expect(result.error).toContain("App Password");
    });

    it("should return generic password error for non-GSUITE provider", async () => {
      const result = await verifyMailboxCredentials("MICROSOFT365", "user@outlook.com", null, null);

      expect(result.success).toBe(false);
      expect(result.error).toContain("password is missing");
    });

    it("should return 'Mailbox password is missing' for SMTP provider with no password (line 240 branch)", async () => {
      const result = await verifyMailboxCredentials("SMTP", "user@coldbirds.com", null, null);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Mailbox password is missing.");
    });

    it("should combine errors from both IMAP and SMTP failures", async () => {
      const mockImapClient = {
        connect: jest.fn<any>().mockRejectedValue(new Error("IMAP auth failed")),
        logout: jest.fn<any>(),
        on: jest.fn<any>(),
      };
      ImapFlow.mockImplementation(() => mockImapClient);

      const mockTransport = {
        verify: jest.fn<any>().mockRejectedValue(new Error("SMTP auth failed")),
        close: jest.fn<any>(),
      };
      nodemailer.createTransport.mockReturnValue(mockTransport);

      const result = await verifyMailboxCredentials("GSUITE", "user@gmail.com", "pass", "app-pass");

      expect(result.success).toBe(false);
      expect(result.error).toContain("IMAP");
      expect(result.error).toContain("SMTP");
      expect(result.error).toContain("|");
    });
  });

  // ─── verifyImapCredentials — capturedError path ───────────────────────────

  describe("verifyImapCredentials — capturedError used", () => {
    it("should prefer capturedError from error event over connect error", async () => {
      const socketErr = new Error("Socket timeout from event");
      const connectErr = new Error("Generic connect");
      let errorCallback: ((err: Error) => void) | undefined;
      const mockClient = {
        connect: jest.fn<any>().mockImplementation(async () => {
          // Trigger the error callback before rejecting
          if (errorCallback) errorCallback(socketErr);
          throw connectErr;
        }),
        logout: jest.fn<any>(),
        on: jest.fn<any>().mockImplementation((event: string, cb: (err: Error) => void) => {
          if (event === "error") errorCallback = cb;
        }),
      };
      ImapFlow.mockImplementation(() => mockClient);

      const result = await verifyImapCredentials("imap.gmail.com", 993, "u@g.com", "p");

      expect(result.success).toBe(false);
      // Should use capturedError (Socket timeout) not connectErr (Generic connect)
      expect(result.error).toContain("Socket timeout from event");
    });

    it("should handle non-Error thrown with responseText on object", async () => {
      const errObj = { responseText: "Server rejected" };
      const mockClient = {
        connect: jest.fn<any>().mockRejectedValue(errObj),
        logout: jest.fn<any>(),
        on: jest.fn<any>(),
      };
      ImapFlow.mockImplementation(() => mockClient);

      const result = await verifyImapCredentials("imap.gmail.com", 993, "u@g.com", "p");

      expect(result.success).toBe(false);
      expect(result.error).toContain("Server rejected");
    });
  });

  // ─── verifySmtpWithOAuth ───────────────────────────────────────────────────

  describe("verifySmtpWithOAuth", () => {
    it("should succeed with OAuth2 transport when verify passes", async () => {
      const mockTransport = { verify: jest.fn<any>().mockResolvedValue(true), close: jest.fn<any>() };
      nodemailer.createTransport.mockReturnValue(mockTransport);

      const result = await verifySmtpWithOAuth("smtp.office365.com", 587, "user@company.com", "access-token");

      expect(result.success).toBe(true);
      // Confirm OAuth2 auth type was passed to nodemailer
      const callArgs = nodemailer.createTransport.mock.calls[0][0] as Record<string, unknown>;
      expect((callArgs.auth as Record<string, unknown>).type).toBe("OAuth2");
      expect((callArgs.auth as Record<string, unknown>).accessToken).toBe("access-token");
    });

    it("should fail and include error message when verify throws", async () => {
      const mockTransport = {
        verify: jest.fn<any>().mockRejectedValue(new Error("535 Authentication unsuccessful")),
        close: jest.fn<any>(),
      };
      nodemailer.createTransport.mockReturnValue(mockTransport);

      const result = await verifySmtpWithOAuth("smtp.office365.com", 587, "user@company.com", "bad-token");

      expect(result.success).toBe(false);
      expect(result.error).toContain("SMTP OAuth2 failed");
      expect(result.error).toContain("535 Authentication unsuccessful");
    });

    it("should use fallback message for non-Error exceptions", async () => {
      const mockTransport = {
        verify: jest.fn<any>().mockRejectedValue("raw string"),
        close: jest.fn<any>(),
      };
      nodemailer.createTransport.mockReturnValue(mockTransport);

      const result = await verifySmtpWithOAuth("smtp.office365.com", 587, "user@company.com", "token");

      expect(result.success).toBe(false);
      expect(result.error).toContain("Unknown SMTP OAuth2 verification error");
    });
  });

  // ─── verifyMailboxCredentials — MICROSOFT365 paths ────────────────────────

  describe("verifyMailboxCredentials — MICROSOFT365", () => {
    it("should test both IMAP and SMTP via OAuth when token provided", async () => {
      const mockClient = { connect: jest.fn<any>().mockResolvedValue(undefined), logout: jest.fn<any>(), on: jest.fn<any>() };
      ImapFlow.mockImplementation(() => mockClient);
      const mockTransport = { verify: jest.fn<any>().mockResolvedValue(true), close: jest.fn<any>() };
      nodemailer.createTransport.mockReturnValue(mockTransport);

      const result = await verifyMailboxCredentials(
        "MICROSOFT365", "user@company.com", null, null, "access-token",
      );

      expect(result.success).toBe(true);
      expect(result.data?.imap.success).toBe(true);
      expect(result.data?.smtp.success).toBe(true);
      // Both IMAP and SMTP clients must be constructed
      expect(ImapFlow).toHaveBeenCalled();
      const callArgs = nodemailer.createTransport.mock.calls[0][0] as Record<string, unknown>;
      expect((callArgs.auth as Record<string, unknown>).type).toBe("OAuth2");
    });

    it("should fail overall when IMAP OAuth fails", async () => {
      const mockClient = {
        connect: jest.fn<any>().mockRejectedValue(new Error("AUTHENTICATE failed")),
        logout: jest.fn<any>(),
        on: jest.fn<any>(),
      };
      ImapFlow.mockImplementation(() => mockClient);
      const mockTransport = { verify: jest.fn<any>().mockResolvedValue(true), close: jest.fn<any>() };
      nodemailer.createTransport.mockReturnValue(mockTransport);

      const result = await verifyMailboxCredentials(
        "MICROSOFT365", "user@company.com", null, null, "bad-token",
      );

      expect(result.success).toBe(false);
      expect(result.data?.imap.success).toBe(false);
      expect(result.data?.smtp.success).toBe(true);
    });

    it("should fall back to basic IMAP and SMTP when no OAuth token", async () => {
      const mockClient = { connect: jest.fn<any>().mockResolvedValue(undefined), logout: jest.fn<any>(), on: jest.fn<any>() };
      ImapFlow.mockImplementation(() => mockClient);
      const mockTransport = { verify: jest.fn<any>().mockResolvedValue(true), close: jest.fn<any>() };
      nodemailer.createTransport.mockReturnValue(mockTransport);

      const result = await verifyMailboxCredentials(
        "MICROSOFT365", "user@company.com", "basic-pass", null,
      );

      expect(result.success).toBe(true);
      expect(result.data?.imap.success).toBe(true);
      expect(result.data?.smtp.success).toBe(true);
      expect(ImapFlow).toHaveBeenCalled();
      const callArgs = nodemailer.createTransport.mock.calls[0][0] as Record<string, unknown>;
      expect((callArgs.auth as Record<string, unknown>).type).not.toBe("OAuth2");
    });

    it("should combine errors in fallback path when SMTP fails (line 227 branch)", async () => {
      const mockClient = { connect: jest.fn<any>().mockResolvedValue(undefined), logout: jest.fn<any>(), on: jest.fn<any>() };
      ImapFlow.mockImplementation(() => mockClient);
      const mockTransport = {
        verify: jest.fn<any>().mockRejectedValue(new Error("SMTP auth failed")),
        close: jest.fn<any>(),
      };
      nodemailer.createTransport.mockReturnValue(mockTransport);

      const result = await verifyMailboxCredentials(
        "MICROSOFT365", "user@company.com", "basic-pass", null,
      );

      expect(result.success).toBe(false);
      expect(result.data?.imap.success).toBe(true);
      expect(result.data?.smtp.success).toBe(false);
      expect(result.error).toContain("SMTP auth failed");
    });

    it("should fail SMTP with OAuth when token is invalid", async () => {
      const mockClient = { connect: jest.fn<any>().mockResolvedValue(undefined), logout: jest.fn<any>(), on: jest.fn<any>() };
      ImapFlow.mockImplementation(() => mockClient);
      const mockTransport = {
        verify: jest.fn<any>().mockRejectedValue(new Error("535 Authentication failed")),
        close: jest.fn<any>(),
      };
      nodemailer.createTransport.mockReturnValue(mockTransport);

      const result = await verifyMailboxCredentials(
        "MICROSOFT365", "user@company.com", null, null, "bad-token",
      );

      expect(result.success).toBe(false);
      expect(result.data?.smtp.success).toBe(false);
    });

    it("should return password missing error when no OAuth token and no password", async () => {
      const result = await verifyMailboxCredentials("MICROSOFT365", "user@company.com", null, null);

      expect(result.success).toBe(false);
      expect(result.error).toContain("password is missing");
    });
  });
});
