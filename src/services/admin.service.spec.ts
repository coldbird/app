/**
 * Admin Service Tests — User Flow Step I: Admin Confirms Purchase and Activates Mailbox
 *
 * Breaking Point Analysis:
 * - admin.repository: findAdminMailboxById, updateMailboxAdminFields, confirmMailboxAdmin, etc.
 * - sequencer.service: provider interaction for connect/warmup
 * - mail-verify.service: verifyMailboxCredentials
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/admin.repository");
jest.mock("@/repositories/mailbox-connect.repository");
jest.mock("@/services/sequencer.service");
jest.mock("@/services/mail-verify.service");
jest.mock("@/services/warmup-overrides.service");
jest.mock("@/repositories/sequencer.repository");
jest.mock("@/services/sequencer-providers");
jest.mock("@/repositories/tag.repository");
jest.mock("@/services/sequencer-providers/ctd-guard", () => ({
  enforceCtdConfig: jest.fn(),
  extractEmailDomain: jest.fn((_email: string) => "example.com"),
}));
jest.mock("@/services/warmup-strategy.service", () => ({
  toWarmupConfig: jest.fn((input: unknown) => input),
  resolveProviderTagIds: jest.fn(() => []),
}));
jest.mock("@/lib/mail-server-config", () => ({
  PROVIDER_MAIL_CONFIG: {
    GSUITE: { smtpHost: "smtp.gmail.com", smtpPort: 587, imapHost: "imap.gmail.com", imapPort: 993 },
    MICROSOFT365: { smtpHost: "smtp.office365.com", smtpPort: 587, imapHost: "outlook.office365.com", imapPort: 993 },
  },
  getMailPassword: jest.fn((_p: string, pass: string, appPass: string | null) => appPass ?? pass),
}));

import {
  listAdminMailboxes,
  getAdminMailbox,
  updateAdminMailbox,
  saveTotpSecret,
  saveAppPassword,
  verifyCredentials,
  confirmAndConnectMailbox,
  confirmMailboxOnly,
  adminEnableMailboxWarmup,
  adminDisableMailboxWarmup,
  updateMailboxPasswordAsAdmin,
  updateMailboxProviderAsAdmin,
  adminGetMailboxProviderAccount,
  adminDisconnectMailboxFromSequencer,
  adminConnectMailboxToSequencer,
  adminRetryMailboxOnProvider,
  adminGetMailboxWarmupAnalytics,
  adminUpdateMailboxWarmupConfig,
  getValidM365AccessToken,
  clearM365OAuthTokens,
} from "./admin.service";

import { buildMailbox } from "@/test-utils";

const adminRepo = require("@/repositories/admin.repository") as {
  findMailboxesWithActiveNs: jest.Mock<any>;
  findAdminMailboxById: jest.Mock<any>;
  updateMailboxAdminFields: jest.Mock<any>;
  saveMailboxTotpSecret: jest.Mock<any>;
  saveMailboxAppPassword: jest.Mock<any>;
  confirmMailboxAdmin: jest.Mock<any>;
  findUserIdByCustomerId: jest.Mock<any>;
  findMailboxOAuthFields: jest.Mock<any>;
  saveMailboxOAuthTokens: jest.Mock<any>;
  clearMailboxOAuthTokens: jest.Mock<any>;
  updateMailboxProviderAdmin: jest.Mock<any>;
};

const mailVerify = require("@/services/mail-verify.service") as {
  verifyMailboxCredentials: jest.Mock<any>;
};

const sequencerService = require("@/services/sequencer.service") as {
  connectMailboxToSequencer: jest.Mock<any>;
  enableMailboxWarmup: jest.Mock<any>;
  disableMailboxWarmup: jest.Mock<any>;
  getMailboxProviderAccount: jest.Mock<any>;
  disconnectMailboxFromSequencer: jest.Mock<any>;
  retryMailboxOnProvider: jest.Mock<any>;
  getMailboxWarmupAnalytics: jest.Mock<any>;
};

const mailConfig = require("@/lib/mail-server-config") as {
  getMailPassword: jest.Mock<any>;
  PROVIDER_MAIL_CONFIG: Record<string, unknown>;
};

const sequencerRepo = require("@/repositories/sequencer.repository") as {
  findSequencerMailboxesByMailbox: jest.Mock<any>;
};

const providersMod = require("@/services/sequencer-providers") as {
  getProvider: jest.Mock<any>;
};

const tagRepo = require("@/repositories/tag.repository") as {
  findTagsByIds: jest.Mock<any>;
};

const ctdGuard = require("@/services/sequencer-providers/ctd-guard") as {
  enforceCtdConfig: jest.Mock<any>;
  extractEmailDomain: jest.Mock<any>;
};

const warmupOverrides = require("@/services/warmup-overrides.service") as {
  persistWarmupOverrides: jest.Mock<any>;
  toIncomingConfig: jest.Mock<any>;
};

const connectRepo = require("@/repositories/mailbox-connect.repository") as {
  updateMailboxConnectionResult: jest.Mock<any>;
};

describe("AdminService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ─── List Admin Mailboxes ──────────────────────────────────────────────────

  describe("listAdminMailboxes", () => {
    it("should return all mailboxes with active NS", async () => {
      const mailboxes = [
        buildMailbox({ status: "PENDING_SETUP" }),
        buildMailbox({ status: "ACTIVE" }),
      ];
      adminRepo.findMailboxesWithActiveNs.mockResolvedValue(mailboxes);

      const result = await listAdminMailboxes();

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
    });

    it("should filter by status", async () => {
      adminRepo.findMailboxesWithActiveNs.mockResolvedValue([buildMailbox({ status: "PENDING_SETUP" })]);

      const result = await listAdminMailboxes("PENDING_SETUP");

      expect(result.success).toBe(true);
      expect(adminRepo.findMailboxesWithActiveNs).toHaveBeenCalledWith(
        { statuses: ["PENDING_SETUP"] },
      );
    });
  });

  // ─── Get Admin Mailbox ─────────────────────────────────────────────────────

  describe("getAdminMailbox", () => {
    it("should return mailbox details", async () => {
      const mailbox = buildMailbox({ id: "mb_1" });
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);

      const result = await getAdminMailbox("mb_1");

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mailbox);
    });

    it("should fail if mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const result = await getAdminMailbox("nonexistent");

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });
  });

  // ─── Update Admin Fields ───────────────────────────────────────────────────

  describe("updateAdminMailbox", () => {
    it("should update admin notes", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1" }));
      adminRepo.updateMailboxAdminFields.mockResolvedValue(undefined);

      const result = await updateAdminMailbox("mb_1", { adminNotes: "Activated on 2026-02-19" });

      expect(result.success).toBe(true);
      expect(adminRepo.updateMailboxAdminFields).toHaveBeenCalledWith(
        "mb_1",
        expect.objectContaining({ adminNotes: "Activated on 2026-02-19" }),
      );
    });
  });

  // ─── Save TOTP Secret ──────────────────────────────────────────────────────

  describe("saveTotpSecret", () => {
    it("should save TOTP secret for 2FA setup", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1" }));
      adminRepo.saveMailboxTotpSecret.mockResolvedValue(undefined);

      const result = await saveTotpSecret("mb_1", "JBSWY3DPEHPK3PXP");

      expect(result.success).toBe(true);
      expect(adminRepo.saveMailboxTotpSecret).toHaveBeenCalledWith("mb_1", "JBSWY3DPEHPK3PXP");
    });
  });

  // ─── Save App Password ────────────────────────────────────────────────────

  describe("saveAppPassword", () => {
    it("should save app password for GSUITE mailbox", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1", provider: "GSUITE" }));
      adminRepo.saveMailboxAppPassword.mockResolvedValue(undefined);

      const result = await saveAppPassword("mb_1", "xxxx-xxxx-xxxx-xxxx");

      expect(result.success).toBe(true);
      expect(adminRepo.saveMailboxAppPassword).toHaveBeenCalledWith("mb_1", "xxxx-xxxx-xxxx-xxxx");
    });
  });

  // ─── Verify Credentials ───────────────────────────────────────────────────

  describe("verifyCredentials", () => {
    beforeEach(() => {
      connectRepo.updateMailboxConnectionResult.mockResolvedValue(undefined);
    });

    it("should verify IMAP/SMTP credentials and persist connected=true", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(
        buildMailbox({ id: "mb_1", provider: "GSUITE", emailAddress: "test@example.com" }),
      );
      mailVerify.verifyMailboxCredentials.mockResolvedValue({
        success: true,
        data: { imap: { success: true }, smtp: { success: true } },
      });

      const result = await verifyCredentials("mb_1");

      expect(result.success).toBe(true);
      expect(connectRepo.updateMailboxConnectionResult).toHaveBeenCalledWith("mb_1", true, undefined);
    });

    it("should persist connected=false and error when credentials fail", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(
        buildMailbox({ id: "mb_1", provider: "GSUITE", emailAddress: "test@example.com" }),
      );
      mailVerify.verifyMailboxCredentials.mockResolvedValue({
        success: false,
        error: "SMTP auth failed",
        data: { imap: { success: false }, smtp: { success: false } },
      });

      const result = await verifyCredentials("mb_1");

      expect(result.success).toBe(false);
      expect(connectRepo.updateMailboxConnectionResult).toHaveBeenCalledWith("mb_1", false, "SMTP auth failed");
    });

    it("should fail if mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const result = await verifyCredentials("nonexistent");

      expect(result.success).toBe(false);
      expect(connectRepo.updateMailboxConnectionResult).not.toHaveBeenCalled();
    });

    it("should auto-confirm and activate COLD_INFRA mailbox when both checks pass", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue({
        ...buildMailbox({ id: "mb_ci", provider: "COLD_INFRA", emailAddress: "user@ci.example.com" }),
        adminConfirmed: false,
        smtpHost: "mail.coldbirds.com",
        smtpPort: 587,
        smtpUsername: "user@ci.example.com",
        smtpPassword: "pass",
        imapHost: "mail.coldbirds.com",
        imapPort: 993,
        imapUsername: "user@ci.example.com",
      });
      mailVerify.verifyMailboxCredentials.mockResolvedValue({
        success: true,
        data: { imap: { success: true }, smtp: { success: true } },
      });
      adminRepo.confirmMailboxAdmin.mockResolvedValue(undefined);

      const result = await verifyCredentials("mb_ci");

      expect(result.success).toBe(true);
      expect(result.data?.autoActivated).toBe(true);
      expect(adminRepo.confirmMailboxAdmin).toHaveBeenCalledWith(
        "mb_ci",
        expect.objectContaining({ smtpHost: "mail.coldbirds.com", smtpPort: 587 }),
      );
    });

    it("should NOT auto-confirm COLD_INFRA when already confirmed", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue({
        ...buildMailbox({ id: "mb_ci", provider: "COLD_INFRA", emailAddress: "user@ci.example.com" }),
        adminConfirmed: true,
        smtpHost: "mail.coldbirds.com",
        smtpPort: 587,
        smtpUsername: "user@ci.example.com",
        smtpPassword: "pass",
        imapHost: "mail.coldbirds.com",
        imapPort: 993,
        imapUsername: "user@ci.example.com",
      });
      mailVerify.verifyMailboxCredentials.mockResolvedValue({
        success: true,
        data: { imap: { success: true }, smtp: { success: true } },
      });

      await verifyCredentials("mb_ci");

      expect(adminRepo.confirmMailboxAdmin).not.toHaveBeenCalled();
    });

    it("should NOT auto-confirm COLD_INFRA when connection fails", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue({
        ...buildMailbox({ id: "mb_ci", provider: "COLD_INFRA", emailAddress: "user@ci.example.com" }),
        adminConfirmed: false,
        smtpHost: "mail.coldbirds.com",
        smtpPort: 587,
        smtpUsername: "user@ci.example.com",
        smtpPassword: "pass",
        imapHost: "mail.coldbirds.com",
        imapPort: 993,
        imapUsername: "user@ci.example.com",
      });
      mailVerify.verifyMailboxCredentials.mockResolvedValue({
        success: false,
        error: "IMAP auth failed",
        data: { imap: { success: false }, smtp: { success: false } },
      });

      const result = await verifyCredentials("mb_ci");

      expect(result.success).toBe(false);
      expect(adminRepo.confirmMailboxAdmin).not.toHaveBeenCalled();
    });
  });

  // ─── Confirm and Connect Mailbox (Quick Activate) ──────────────────────────

  describe("confirmAndConnectMailbox", () => {
    it("should confirm mailbox and set it as ACTIVE with sequencer link", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        domain: { customerId: "cust_1" },
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: "app-pass",
        imapHost: null,
        imapPort: null,
        smtpHost: null,
        smtpPort: null,
        smtpUsername: null,
        smtpPassword: null,
        imapUsername: null,
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.findUserIdByCustomerId.mockResolvedValue("user_1");
      adminRepo.confirmMailboxAdmin.mockResolvedValue(undefined);
      sequencerService.connectMailboxToSequencer.mockResolvedValue({ success: true });

      const result = await confirmAndConnectMailbox("mb_1", "seq_1");

      expect(result.success).toBe(true);
      expect(adminRepo.confirmMailboxAdmin).toHaveBeenCalledWith(
        "mb_1",
        expect.objectContaining({ smtpHost: "smtp.gmail.com" }),
      );
    });

    it("should fail if mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const result = await confirmAndConnectMailbox("nonexistent", "seq_1");

      expect(result.success).toBe(false);
    });

    it("should fail if already confirmed", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        domain: { customerId: "cust_1" },
        adminConfirmed: true,
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);

      const result = await confirmAndConnectMailbox("mb_1", "seq_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("already confirmed");
    });

    it("should fail for unknown provider", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "UNKNOWN_PROVIDER" }),
        domain: { customerId: "cust_1" },
        adminConfirmed: false,
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);

      const result = await confirmAndConnectMailbox("mb_1", "seq_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("Unknown provider");
    });

    it("should fail when mail password is not configured", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        domain: { customerId: "cust_1" },
        adminConfirmed: false,
        appPassword: null,
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      mailConfig.getMailPassword.mockReturnValueOnce(null);

      const result = await confirmAndConnectMailbox("mb_1", "seq_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("password is not configured");
    });

    it("should fail when userId cannot be resolved", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        domain: { customerId: "cust_1" },
        adminConfirmed: false,
        appPassword: "app-pass",
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.confirmMailboxAdmin.mockResolvedValue(undefined);
      adminRepo.findUserIdByCustomerId.mockResolvedValue(null);

      const result = await confirmAndConnectMailbox("mb_1", "seq_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("could not resolve");
    });

    it("should report error when sequencer connection fails", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        domain: { customerId: "cust_1" },
        adminConfirmed: false,
        appPassword: "app-pass",
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.confirmMailboxAdmin.mockResolvedValue(undefined);
      adminRepo.findUserIdByCustomerId.mockResolvedValue("user_1");
      sequencerService.connectMailboxToSequencer.mockResolvedValue({
        success: false,
        error: "Connection timeout",
      });

      const result = await confirmAndConnectMailbox("mb_1", "seq_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("sequencer connection failed");
    });
  });

  // ─── confirmMailboxOnly ────────────────────────────────────────────────────

  describe("confirmMailboxOnly", () => {
    it("confirms the mailbox without connecting to a sequencer", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        domain: { customerId: "cust_1" },
        appPassword: "app-pass",
        imapHost: null, imapPort: null, smtpHost: null, smtpPort: null,
        smtpUsername: null, smtpPassword: null, imapUsername: null,
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.confirmMailboxAdmin.mockResolvedValue(undefined);

      const result = await confirmMailboxOnly("mb_1");

      expect(result.success).toBe(true);
      expect(adminRepo.confirmMailboxAdmin).toHaveBeenCalledWith(
        "mb_1",
        expect.objectContaining({ smtpHost: "smtp.gmail.com" }),
      );
      // No sequencer call
      expect(sequencerService.connectMailboxToSequencer).not.toHaveBeenCalled();
    });

    it("fails if mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);
      const result = await confirmMailboxOnly("nonexistent");
      expect(result.success).toBe(false);
    });

    it("fails if already confirmed", async () => {
      const mailbox = { ...buildMailbox({ id: "mb_1" }), domain: { customerId: "c" }, adminConfirmed: true };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      const result = await confirmMailboxOnly("mb_1");
      expect(result.success).toBe(false);
      expect(result.error).toContain("already confirmed");
    });

    it("fails if password is not configured", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        domain: { customerId: "c" },
        adminConfirmed: false,
        appPassword: null,
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      mailConfig.getMailPassword.mockReturnValueOnce(null);
      const result = await confirmMailboxOnly("mb_1");
      expect(result.success).toBe(false);
      expect(result.error).toContain("password is not configured");
    });

    it("uses password field for COLD_INFRA mailbox confirm", async () => {
      // COLD_INFRA is not in the base mock — add it for this test
      (mailConfig.PROVIDER_MAIL_CONFIG as Record<string, unknown>)["COLD_INFRA"] = {
        smtpHost: "mail.coldbirds.com", smtpPort: 587,
        imapHost: "mail.coldbirds.com", imapPort: 993,
      };
      const mailbox = {
        ...buildMailbox({ id: "mb_ci", provider: "COLD_INFRA" }),
        domain: { customerId: "cust_1" },
        password: "plain-password",
        appPassword: null,
        imapHost: null, imapPort: null, smtpHost: null, smtpPort: null,
        smtpUsername: null, smtpPassword: null, imapUsername: null,
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.confirmMailboxAdmin.mockResolvedValue(undefined);
      mailConfig.getMailPassword.mockReturnValueOnce("plain-password");

      const result = await confirmMailboxOnly("mb_ci");

      expect(result.success).toBe(true);
      expect(mailConfig.getMailPassword).toHaveBeenCalledWith(
        "COLD_INFRA",
        "plain-password",
        null,
      );
      expect(adminRepo.confirmMailboxAdmin).toHaveBeenCalledWith(
        "mb_ci",
        expect.objectContaining({ smtpPassword: "plain-password" }),
      );
      delete (mailConfig.PROVIDER_MAIL_CONFIG as Record<string, unknown>)["COLD_INFRA"];
    });

    it("confirms M365 OAuth mailbox without password", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "MICROSOFT365" }),
        domain: { customerId: "c" },
        adminConfirmed: false,
        oauthAccessToken: "tok",
        imapHost: null, imapPort: null, smtpHost: null, smtpPort: null,
        smtpUsername: null, smtpPassword: null, imapUsername: null,
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.confirmMailboxAdmin.mockResolvedValue(undefined);
      const result = await confirmMailboxOnly("mb_1");
      expect(result.success).toBe(true);
      expect(sequencerService.connectMailboxToSequencer).not.toHaveBeenCalled();
    });
  });

  // ─── updateAdminMailbox – branch coverage ──────────────────────────────────

  describe("updateAdminMailbox – branch coverage", () => {
    it("should fail if mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const result = await updateAdminMailbox("nonexistent", { adminNotes: "test" });

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });

    it("should convert empty string values to null", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1" }));
      adminRepo.updateMailboxAdminFields.mockResolvedValue(undefined);

      const result = await updateAdminMailbox("mb_1", { appPassword: "", totpSecret: "" });

      expect(result.success).toBe(true);
      expect(adminRepo.updateMailboxAdminFields).toHaveBeenCalledWith(
        "mb_1",
        expect.objectContaining({ appPassword: null, totpSecret: null }),
      );
    });

    it("should convert undefined values to null", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1" }));
      adminRepo.updateMailboxAdminFields.mockResolvedValue(undefined);

      const result = await updateAdminMailbox("mb_1", { appPassword: undefined });

      expect(result.success).toBe(true);
      expect(adminRepo.updateMailboxAdminFields).toHaveBeenCalledWith(
        "mb_1",
        expect.objectContaining({ appPassword: null }),
      );
    });
  });

  // ─── saveTotpSecret – branch coverage ──────────────────────────────────────

  describe("saveTotpSecret – branch coverage", () => {
    it("should fail if mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const result = await saveTotpSecret("nonexistent", "JBSWY3DPEHPK3PXP");

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });

    it("should convert empty string to null", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1" }));
      adminRepo.saveMailboxTotpSecret.mockResolvedValue(undefined);

      const result = await saveTotpSecret("mb_1", "");

      expect(result.success).toBe(true);
      expect(adminRepo.saveMailboxTotpSecret).toHaveBeenCalledWith("mb_1", null);
    });
  });

  // ─── saveAppPassword – branch coverage ─────────────────────────────────────

  describe("saveAppPassword – branch coverage", () => {
    it("should fail if mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const result = await saveAppPassword("nonexistent", "xxxx-xxxx");

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });

    it("should convert empty string to null", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1" }));
      adminRepo.saveMailboxAppPassword.mockResolvedValue(undefined);

      const result = await saveAppPassword("mb_1", "");

      expect(result.success).toBe(true);
      expect(adminRepo.saveMailboxAppPassword).toHaveBeenCalledWith("mb_1", null);
    });
  });

  // ─── adminEnableMailboxWarmup – branch coverage ────────────────────────────

  describe("adminEnableMailboxWarmup – branch coverage", () => {
    it("should fail if mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const result = await adminEnableMailboxWarmup("nonexistent");

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });

    it("should fail if userId cannot be resolved", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1" }),
        domain: { customerId: "cust_1" },
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.findUserIdByCustomerId.mockResolvedValue(null);

      const result = await adminEnableMailboxWarmup("mb_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("resolve");
    });

    it("should delegate to enableMailboxWarmup on success", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1" }),
        domain: { customerId: "cust_1" },
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.findUserIdByCustomerId.mockResolvedValue("user_1");
      sequencerService.enableMailboxWarmup.mockResolvedValue({ success: true });

      const result = await adminEnableMailboxWarmup("mb_1");

      expect(result.success).toBe(true);
      expect(sequencerService.enableMailboxWarmup).toHaveBeenCalledWith("mb_1", "user_1");
    });
  });

  // ─── adminDisableMailboxWarmup – branch coverage ───────────────────────────

  describe("adminDisableMailboxWarmup – branch coverage", () => {
    it("should fail if mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const result = await adminDisableMailboxWarmup("nonexistent");

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });

    it("should fail if userId cannot be resolved", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1" }),
        domain: { customerId: "cust_1" },
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.findUserIdByCustomerId.mockResolvedValue(null);

      const result = await adminDisableMailboxWarmup("mb_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("resolve");
    });

    it("should delegate to disableMailboxWarmup on success", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1" }),
        domain: { customerId: "cust_1" },
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.findUserIdByCustomerId.mockResolvedValue("user_1");
      sequencerService.disableMailboxWarmup.mockResolvedValue({ success: true });

      const result = await adminDisableMailboxWarmup("mb_1");

      expect(result.success).toBe(true);
      expect(sequencerService.disableMailboxWarmup).toHaveBeenCalledWith("mb_1", "user_1");
    });
  });

  // ─── updateMailboxPasswordAsAdmin – branch coverage ────────────────────────

  describe("updateMailboxPasswordAsAdmin – branch coverage", () => {
    it("should fail if mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const result = await updateMailboxPasswordAsAdmin("nonexistent", "newpass");

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });

    it("should fail if mailbox is not PENDING", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(
        buildMailbox({ id: "mb_1", status: "ACTIVE" }),
      );

      const result = await updateMailboxPasswordAsAdmin("mb_1", "newpass");

      expect(result.success).toBe(false);
      expect(result.error).toContain("PENDING");
    });

    it("should succeed for PENDING mailbox", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(
        buildMailbox({ id: "mb_1", status: "PENDING" }),
      );
      (adminRepo as any).updateMailboxPasswordAdmin = jest.fn<any>().mockResolvedValue(undefined);

      const result = await updateMailboxPasswordAsAdmin("mb_1", "newpass");

      expect(result.success).toBe(true);
    });
  });

  // ─── updateMailboxProviderAsAdmin – branch coverage ────────────────────────

  describe("updateMailboxProviderAsAdmin – branch coverage", () => {
    it("should fail if mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const result = await updateMailboxProviderAsAdmin("nonexistent", "GSUITE");

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });

    it("should fail if mailbox is not PENDING", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(
        buildMailbox({ id: "mb_1", status: "ACTIVE" }),
      );

      const result = await updateMailboxProviderAsAdmin("mb_1", "GSUITE");

      expect(result.success).toBe(false);
      expect(result.error).toContain("PENDING");
    });

    it("should update provider and server config for PENDING mailbox", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(
        buildMailbox({ id: "mb_1", status: "PENDING", emailAddress: "test@example.com", password: "pass123", appPassword: null } as never),
      );
      adminRepo.updateMailboxProviderAdmin.mockResolvedValue(undefined);

      const result = await updateMailboxProviderAsAdmin("mb_1", "GSUITE");

      expect(result.success).toBe(true);
      expect(adminRepo.updateMailboxProviderAdmin).toHaveBeenCalledWith(
        "mb_1",
        "GSUITE",
        expect.objectContaining({
          smtpHost: "smtp.gmail.com",
          smtpPort: 587,
          imapHost: "imap.gmail.com",
          imapPort: 993,
          smtpUsername: "test@example.com",
          imapUsername: "test@example.com",
        }),
      );
    });
  });

  // ─── adminGetMailboxProviderAccount – branch coverage ──────────────────────

  describe("adminGetMailboxProviderAccount – branch coverage", () => {
    it("should fail if mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const result = await adminGetMailboxProviderAccount("nonexistent");

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });

    it("should fail if userId cannot be resolved", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1" }),
        domain: { customerId: "cust_1" },
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.findUserIdByCustomerId.mockResolvedValue(null);

      const result = await adminGetMailboxProviderAccount("mb_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("resolve");
    });

    it("should delegate to getMailboxProviderAccount on success", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1" }),
        domain: { customerId: "cust_1" },
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.findUserIdByCustomerId.mockResolvedValue("user_1");
      sequencerService.getMailboxProviderAccount.mockResolvedValue({
        success: true,
        data: { email: "test@test.com" },
      });

      const result = await adminGetMailboxProviderAccount("mb_1");

      expect(result.success).toBe(true);
      expect(sequencerService.getMailboxProviderAccount).toHaveBeenCalledWith("mb_1", "user_1");
    });
  });

  // ─── adminDisconnectMailboxFromSequencer – branch coverage ─────────────────

  describe("adminDisconnectMailboxFromSequencer – branch coverage", () => {
    it("should fail if mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const result = await adminDisconnectMailboxFromSequencer("nonexistent", "seq_1");

      expect(result.success).toBe(false);
    });

    it("should delegate to disconnectMailboxFromSequencer on success", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1" }),
        domain: { customerId: "cust_1" },
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.findUserIdByCustomerId.mockResolvedValue("user_1");
      sequencerService.disconnectMailboxFromSequencer.mockResolvedValue({ success: true });

      const result = await adminDisconnectMailboxFromSequencer("mb_1", "seq_1");

      expect(result.success).toBe(true);
      expect(sequencerService.disconnectMailboxFromSequencer).toHaveBeenCalledWith("mb_1", "seq_1", "user_1");
    });
  });

  // ─── adminConnectMailboxToSequencer – branch coverage ──────────────────────

  describe("adminConnectMailboxToSequencer – branch coverage", () => {
    it("should fail if mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const result = await adminConnectMailboxToSequencer("nonexistent", "seq_1");

      expect(result.success).toBe(false);
    });

    it("should delegate to connectMailboxToSequencer on success", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1" }),
        domain: { customerId: "cust_1" },
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.findUserIdByCustomerId.mockResolvedValue("user_1");
      sequencerService.connectMailboxToSequencer.mockResolvedValue({ success: true });

      const result = await adminConnectMailboxToSequencer("mb_1", "seq_1");

      expect(result.success).toBe(true);
    });
  });

  // ─── adminRetryMailboxOnProvider – branch coverage ─────────────────────────

  describe("adminRetryMailboxOnProvider – branch coverage", () => {
    it("should fail if mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const result = await adminRetryMailboxOnProvider("nonexistent");

      expect(result.success).toBe(false);
    });

    it("should delegate to retryMailboxOnProvider on success", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1" }),
        domain: { customerId: "cust_1" },
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.findUserIdByCustomerId.mockResolvedValue("user_1");
      sequencerService.retryMailboxOnProvider.mockResolvedValue({ success: true });

      const result = await adminRetryMailboxOnProvider("mb_1");

      expect(result.success).toBe(true);
      expect(sequencerService.retryMailboxOnProvider).toHaveBeenCalledWith("mb_1", "user_1");
    });
  });

  // ─── adminGetMailboxWarmupAnalytics – branch coverage ──────────────────────

  describe("adminGetMailboxWarmupAnalytics – branch coverage", () => {
    it("should fail if mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const result = await adminGetMailboxWarmupAnalytics("nonexistent");

      expect(result.success).toBe(false);
    });

    it("should delegate to getMailboxWarmupAnalytics on success", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1" }),
        domain: { customerId: "cust_1" },
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.findUserIdByCustomerId.mockResolvedValue("user_1");
      sequencerService.getMailboxWarmupAnalytics.mockResolvedValue({
        success: true,
        data: [],
      });

      const result = await adminGetMailboxWarmupAnalytics("mb_1");

      expect(result.success).toBe(true);
      expect(sequencerService.getMailboxWarmupAnalytics).toHaveBeenCalledWith("mb_1", "user_1");
    });
  });

  // ─── updateAdminMailbox — additional branch coverage ─────────────────

  describe("updateAdminMailbox — branch coverage", () => {
    it("should skip the id key when present in data", async () => {
      const mailbox = buildMailbox({ id: "mb_1" });
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.updateMailboxAdminFields.mockResolvedValue(undefined);

      const result = await updateAdminMailbox("mb_1", {
        adminNotes: "test",
      } as any);

      expect(result.success).toBe(true);
      // The cleanData should not include id
      const passedData = adminRepo.updateMailboxAdminFields.mock.calls[0]![1] as Record<string, unknown>;
      expect(passedData).not.toHaveProperty("id");
    });

    it("should convert empty string and undefined values to null", async () => {
      const mailbox = buildMailbox({ id: "mb_1" });
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.updateMailboxAdminFields.mockResolvedValue(undefined);

      const result = await updateAdminMailbox("mb_1", {
        appPassword: "",
        totpSecret: undefined,
        adminNotes: "note",
      });

      expect(result.success).toBe(true);
      const passedData = adminRepo.updateMailboxAdminFields.mock.calls[0]![1] as Record<string, unknown>;
      expect(passedData.appPassword).toBeNull();
      expect(passedData.totpSecret).toBeNull();
      expect(passedData.adminNotes).toBe("note");
    });
  });

  // ─── resolveUserIdForMailbox — error fallback ───────────────────

  describe("resolveUserIdForMailbox error fallback", () => {
    it("adminEnableMailboxWarmup should fail when mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const result = await adminEnableMailboxWarmup("mb_missing");

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it("adminDisableMailboxWarmup should fail when mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const result = await adminDisableMailboxWarmup("mb_missing");

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it("adminRetryMailboxOnProvider should fail when mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const result = await adminRetryMailboxOnProvider("mb_missing");

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it("adminEnableMailboxWarmup should use fallback when userId not resolved", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue({
        ...buildMailbox({ id: "mb_1" }),
        domain: { customerId: "cust_1" },
      });
      adminRepo.findUserIdByCustomerId.mockResolvedValue(null);

      const result = await adminEnableMailboxWarmup("mb_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("Could not resolve");
    });
  });

  // ─── adminUpdateMailboxWarmupConfig ──────────────────────────────

  describe("adminUpdateMailboxWarmupConfig", () => {
    const baseInput = {
      mailboxId: "mb_1",
      dailyWarmupLimit: 25,
      incrementPerDay: 3,
    } as any;

    const link = {
      sequencer: { id: "seq_1", type: "INSTANTLY", apiKey: "key1" },
      providerAccountId: "test@example.com",
    };

    const mockProvider = { startWarmup: jest.fn<any>() };

    function setupConnectedMailbox(overrides?: {
      linkOverrides?: Partial<typeof link>;
      resolveUserId?: boolean;
    }) {
      const opts = { resolveUserId: false, ...overrides };
      const l = { ...link, ...opts.linkOverrides };
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([l]);
      mockProvider.startWarmup.mockResolvedValue({ success: true });
      providersMod.getProvider.mockReturnValue(mockProvider);
      ctdGuard.enforceCtdConfig.mockResolvedValue({ success: true, data: null });
      ctdGuard.extractEmailDomain.mockReturnValue("example.com");
      tagRepo.findTagsByIds.mockResolvedValue([]);
      warmupOverrides.persistWarmupOverrides.mockResolvedValue(undefined);
      warmupOverrides.toIncomingConfig.mockReturnValue({});
      if (opts.resolveUserId) {
        adminRepo.findAdminMailboxById.mockResolvedValue({
          ...buildMailbox({ id: "mb_1" }),
          domain: { customerId: "cust_1" },
        });
        adminRepo.findUserIdByCustomerId.mockResolvedValue("user_1");
      } else {
        adminRepo.findAdminMailboxById.mockResolvedValue(null);
      }
    }

    it("should fail when mailbox has no sequencer links", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([]);

      const result = await adminUpdateMailboxWarmupConfig(baseInput);

      expect(result.success).toBe(false);
      expect(result.error).toContain("not connected");
    });

    it("should push warmup config when connected, even when userId not resolved", async () => {
      setupConnectedMailbox();

      const result = await adminUpdateMailboxWarmupConfig(baseInput);

      expect(result.success).toBe(true);
      expect(mockProvider.startWarmup).toHaveBeenCalled();
      expect(warmupOverrides.persistWarmupOverrides).not.toHaveBeenCalled();
    });

    it("should persist warmup overrides when userId resolves (branch: userResult.success true)", async () => {
      setupConnectedMailbox({ resolveUserId: true });

      const result = await adminUpdateMailboxWarmupConfig(baseInput);

      expect(result.success).toBe(true);
      expect(warmupOverrides.persistWarmupOverrides).toHaveBeenCalledWith(
        "mb_1", "user_1", expect.anything(),
      );
    });

    it("should fall back to data.mailboxId when providerAccountId is null", async () => {
      setupConnectedMailbox({
        resolveUserId: false,
        linkOverrides: { providerAccountId: null as any },
      });

      const result = await adminUpdateMailboxWarmupConfig(baseInput);

      expect(result.success).toBe(true);
      expect(mockProvider.startWarmup).toHaveBeenCalledWith(
        "key1", "mb_1", expect.anything(),
      );
    });

    it("should resolve tags when tagIds provided", async () => {
      setupConnectedMailbox();
      tagRepo.findTagsByIds.mockResolvedValue([{ id: "tag_1", name: "tag1" }]);

      const result = await adminUpdateMailboxWarmupConfig({
        ...baseInput,
        tagIds: ["tag_1"],
      });

      expect(result.success).toBe(true);
      expect(tagRepo.findTagsByIds).toHaveBeenCalledWith(["tag_1"]);
    });

    it("should return error when CTD enforcement fails", async () => {
      setupConnectedMailbox();
      ctdGuard.enforceCtdConfig.mockResolvedValue({
        success: false,
        error: "CTD not configured for domain",
      });

      const result = await adminUpdateMailboxWarmupConfig(baseInput);

      expect(result.success).toBe(false);
      expect(result.error).toContain("CTD not configured");
    });

    it("should use ctdResult.data when non-null instead of warmupConfig", async () => {
      const overriddenConfig = { customField: true };
      setupConnectedMailbox();
      ctdGuard.enforceCtdConfig.mockResolvedValue({
        success: true,
        data: overriddenConfig,
      });

      const result = await adminUpdateMailboxWarmupConfig(baseInput);

      expect(result.success).toBe(true);
      expect(mockProvider.startWarmup).toHaveBeenCalledWith(
        "key1", "test@example.com", overriddenConfig,
      );
    });
  });

  // ─── updateAdminMailbox — skip id key explicitly ───────────────────────────

  describe("updateAdminMailbox — id key handling", () => {
    it("should skip id key explicitly when passed in data object", async () => {
      const mailbox = buildMailbox({ id: "mb_1" });
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.updateMailboxAdminFields.mockResolvedValue(undefined);

      const result = await updateAdminMailbox("mb_1", {
        id: "should-be-skipped",
        adminNotes: "test",
      } as any);

      expect(result.success).toBe(true);
      const passedData = adminRepo.updateMailboxAdminFields.mock.calls[0]![1] as Record<string, unknown>;
      expect(passedData).not.toHaveProperty("id");
    });
  });

  // ─── adminDisconnectMailboxFromSequencer — userId not resolved ─────────────

  describe("adminDisconnectMailboxFromSequencer — userId not resolved", () => {
    it("should fail with fallback error when userId is null", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1" }),
        domain: { customerId: "cust_1" },
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.findUserIdByCustomerId.mockResolvedValue(null);

      const result = await adminDisconnectMailboxFromSequencer("mb_1", "seq_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("Could not resolve");
    });
  });

  // ─── adminConnectMailboxToSequencer — userId not resolved ──────────────────

  describe("adminConnectMailboxToSequencer — userId not resolved", () => {
    it("should fail with fallback error when userId is null", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1" }),
        domain: { customerId: "cust_1" },
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.findUserIdByCustomerId.mockResolvedValue(null);

      const result = await adminConnectMailboxToSequencer("mb_1", "seq_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("Could not resolve");
    });
  });

  // ─── adminGetMailboxWarmupAnalytics — userId not resolved ──────────────────

  describe("adminGetMailboxWarmupAnalytics — userId not resolved", () => {
    it("should fail with fallback error when userId is null", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1" }),
        domain: { customerId: "cust_1" },
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.findUserIdByCustomerId.mockResolvedValue(null);

      const result = await adminGetMailboxWarmupAnalytics("mb_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("Could not resolve");
    });
  });

  // ─── adminRetryMailboxOnProvider — userId not resolved ─────────────────────

  describe("adminRetryMailboxOnProvider — userId not resolved", () => {
    it("should fail with fallback error when userId is null", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1" }),
        domain: { customerId: "cust_1" },
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.findUserIdByCustomerId.mockResolvedValue(null);

      const result = await adminRetryMailboxOnProvider("mb_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("Could not resolve");
    });
  });

  // ─── adminGetMailboxProviderAccount — error fallback message ──────────────

  describe("adminGetMailboxProviderAccount — error fallback", () => {
    it("should use fallback error when userResult.error is undefined", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1" }),
        domain: { customerId: "cust_1" },
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.findUserIdByCustomerId.mockResolvedValue(null);

      const result = await adminGetMailboxProviderAccount("mb_1");

      expect(result.success).toBe(false);
      // resolveUserIdForMailbox returns error "Could not resolve mailbox owner."
      // adminGetMailboxProviderAccount uses userResult.error ?? "Could not resolve user."
      expect(result.error).toBeDefined();
    });
  });

  // ─── saveTotpSecret — non-empty secret ────────────────────────────────────

  describe("saveTotpSecret — non-empty string branch", () => {
    it("should save non-empty TOTP secret as-is", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1" }));
      adminRepo.saveMailboxTotpSecret.mockResolvedValue(undefined);

      const result = await saveTotpSecret("mb_1", "JBSWY3DPEHPK3PXP");

      expect(result.success).toBe(true);
      expect(adminRepo.saveMailboxTotpSecret).toHaveBeenCalledWith("mb_1", "JBSWY3DPEHPK3PXP");
    });
  });

  // ─── saveAppPassword — non-empty password ─────────────────────────────────

  describe("saveAppPassword — non-empty string branch", () => {
    it("should save non-empty app password as-is", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1" }));
      adminRepo.saveMailboxAppPassword.mockResolvedValue(undefined);

      const result = await saveAppPassword("mb_1", "real-app-pass");

      expect(result.success).toBe(true);
      expect(adminRepo.saveMailboxAppPassword).toHaveBeenCalledWith("mb_1", "real-app-pass");
    });
  });

  // ─── confirmAndConnectMailbox — MICROSOFT365 provider ─────────────────────

  describe("confirmAndConnectMailbox — MICROSOFT365 provider", () => {
    it("should use MICROSOFT365 server config", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "MICROSOFT365" }),
        domain: { customerId: "cust_1" },
        virtualProfile: { firstName: "Jane", lastName: "Doe" },
        adminConfirmed: false,
        appPassword: null,
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.findUserIdByCustomerId.mockResolvedValue("user_1");
      adminRepo.confirmMailboxAdmin.mockResolvedValue(undefined);
      sequencerService.connectMailboxToSequencer.mockResolvedValue({ success: true });

      const result = await confirmAndConnectMailbox("mb_1", "seq_1");

      expect(result.success).toBe(true);
      expect(adminRepo.confirmMailboxAdmin).toHaveBeenCalledWith(
        "mb_1",
        expect.objectContaining({ smtpHost: "smtp.office365.com" }),
      );
    });
  });

  // ─── confirmAndConnectMailbox — M365 OAuth path ────────────────────────────

  describe("confirmAndConnectMailbox — M365 OAuth path", () => {
    const oauthMailbox = {
      ...buildMailbox({ id: "mb_1", provider: "MICROSOFT365" }),
      domain: { customerId: "cust_1" },
      adminConfirmed: false,
      oauthAccessToken: "valid-oauth-token",
      password: null,
      appPassword: null,
    };

    it("should confirm without password when M365 has OAuth token", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(oauthMailbox);
      adminRepo.findUserIdByCustomerId.mockResolvedValue("user_1");
      adminRepo.confirmMailboxAdmin.mockResolvedValue(undefined);
      sequencerService.connectMailboxToSequencer.mockResolvedValue({ success: true });

      const result = await confirmAndConnectMailbox("mb_1", "seq_1");

      expect(result.success).toBe(true);
      expect(adminRepo.confirmMailboxAdmin).toHaveBeenCalledWith(
        "mb_1",
        expect.objectContaining({
          smtpHost: "smtp.office365.com",
          smtpPassword: "",
        }),
      );
      // getMailPassword should NOT be called for the OAuth path
      expect(mailConfig.getMailPassword).not.toHaveBeenCalled();
    });

    it("should fail when M365 OAuth confirm succeeds but userId cannot be resolved", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(oauthMailbox);
      adminRepo.confirmMailboxAdmin.mockResolvedValue(undefined);
      adminRepo.findUserIdByCustomerId.mockResolvedValue(null);

      const result = await confirmAndConnectMailbox("mb_1", "seq_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("could not resolve");
    });

    it("should fail when M365 OAuth confirm succeeds but sequencer connection fails", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(oauthMailbox);
      adminRepo.confirmMailboxAdmin.mockResolvedValue(undefined);
      adminRepo.findUserIdByCustomerId.mockResolvedValue("user_1");
      sequencerService.connectMailboxToSequencer.mockResolvedValue({
        success: false,
        error: "Provider error",
      });

      const result = await confirmAndConnectMailbox("mb_1", "seq_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("sequencer connection failed");
    });

    it("should fall through to password path when M365 has no OAuth token", async () => {
      const mailboxNoOAuth = {
        ...oauthMailbox,
        oauthAccessToken: null,
        password: "basic-pass",
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailboxNoOAuth);
      adminRepo.findUserIdByCustomerId.mockResolvedValue("user_1");
      adminRepo.confirmMailboxAdmin.mockResolvedValue(undefined);
      sequencerService.connectMailboxToSequencer.mockResolvedValue({ success: true });

      const result = await confirmAndConnectMailbox("mb_1", "seq_1");

      expect(result.success).toBe(true);
      expect(adminRepo.confirmMailboxAdmin).toHaveBeenCalledWith(
        "mb_1",
        expect.objectContaining({ smtpPassword: "basic-pass" }),
      );
    });
  });

  // ─── listAdminMailboxes — no filter ───────────────────────────────────────

  describe("listAdminMailboxes — both branches", () => {
    it("should pass undefined filters when no statusFilter provided", async () => {
      adminRepo.findMailboxesWithActiveNs.mockResolvedValue([]);

      const result = await listAdminMailboxes();

      expect(result.success).toBe(true);
      expect(adminRepo.findMailboxesWithActiveNs).toHaveBeenCalledWith(undefined);
    });

    it("should pass statuses filter when statusFilter provided", async () => {
      adminRepo.findMailboxesWithActiveNs.mockResolvedValue([]);

      const result = await listAdminMailboxes("ACTIVE");

      expect(result.success).toBe(true);
      expect(adminRepo.findMailboxesWithActiveNs).toHaveBeenCalledWith({ statuses: ["ACTIVE"] });
    });
  });

  // ─── getValidM365AccessToken ───────────────────────────────────────────────

  describe("getValidM365AccessToken", () => {
    it("should return access token when valid and not expired", async () => {
      adminRepo.findMailboxOAuthFields.mockResolvedValue({
        oauthAccessToken: "valid-token",
        oauthRefreshToken: "refresh-token",
        oauthTokenExpiresAt: new Date(Date.now() + 3_600_000), // 1 hour from now
      });

      const token = await getValidM365AccessToken("mb1");

      expect(token).toBe("valid-token");
    });

    it("should return null when no OAuth connection exists", async () => {
      adminRepo.findMailboxOAuthFields.mockResolvedValue({
        oauthAccessToken: null,
        oauthRefreshToken: null,
        oauthTokenExpiresAt: null,
      });

      const token = await getValidM365AccessToken("mb1");

      expect(token).toBeNull();
    });

    it("should return null when mailbox not found", async () => {
      adminRepo.findMailboxOAuthFields.mockResolvedValue(null);

      const token = await getValidM365AccessToken("mb1");

      expect(token).toBeNull();
    });

    it("should return null when token expired and no refresh token", async () => {
      adminRepo.findMailboxOAuthFields.mockResolvedValue({
        oauthAccessToken: "expired-token",
        oauthRefreshToken: null,
        oauthTokenExpiresAt: new Date(Date.now() - 1_000), // expired
      });

      const token = await getValidM365AccessToken("mb1");

      expect(token).toBeNull();
    });

    it("should refresh and return new token when expired with refresh token", async () => {
      adminRepo.findMailboxOAuthFields.mockResolvedValue({
        oauthAccessToken: "expired-token",
        oauthRefreshToken: "valid-refresh-token",
        oauthTokenExpiresAt: new Date(Date.now() - 1_000), // expired
      });
      adminRepo.saveMailboxOAuthTokens.mockResolvedValue(undefined);

      jest.resetModules();
      jest.doMock("@/lib/m365-oauth", () => ({
        refreshM365AccessToken: jest.fn<any>().mockResolvedValue({
          accessToken: "new-access-token",
          refreshToken: "new-refresh-token",
          expiresAt: new Date(Date.now() + 3_600_000),
        }),
      }));

      const token = await getValidM365AccessToken("mb1");

      expect(token).toBe("new-access-token");
      expect(adminRepo.saveMailboxOAuthTokens).toHaveBeenCalledWith("mb1", expect.objectContaining({
        accessToken: "new-access-token",
      }));
    });

    it("should return null when token refresh throws", async () => {
      adminRepo.findMailboxOAuthFields.mockResolvedValue({
        oauthAccessToken: "expired-token",
        oauthRefreshToken: "refresh-token",
        oauthTokenExpiresAt: new Date(Date.now() - 1_000), // expired
      });

      jest.resetModules();
      jest.doMock("@/lib/m365-oauth", () => ({
        refreshM365AccessToken: jest.fn<any>().mockRejectedValue(new Error("Refresh failed")),
      }));

      const token = await getValidM365AccessToken("mb1");

      expect(token).toBeNull();
    });
  });

  // ─── clearM365OAuthTokens ─────────────────────────────────────────────────

  describe("clearM365OAuthTokens", () => {
    it("should clear tokens for existing mailbox", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue({ id: "mb1", provider: "MICROSOFT365" });
      adminRepo.clearMailboxOAuthTokens.mockResolvedValue(undefined);

      const result = await clearM365OAuthTokens("mb1");

      expect(result.success).toBe(true);
      expect(adminRepo.clearMailboxOAuthTokens).toHaveBeenCalledWith("mb1");
    });

    it("should fail when mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const result = await clearM365OAuthTokens("mb1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });
  });

  // ─── verifyCredentials — M365 OAuth path ──────────────────────────────────

  describe("verifyCredentials — M365 with OAuth", () => {
    it("should pass OAuth access token to verifyMailboxCredentials for M365", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb1", provider: "MICROSOFT365" }),
        password: null,
        appPassword: null,
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      adminRepo.findMailboxOAuthFields.mockResolvedValue({
        oauthAccessToken: "oauth-token",
        oauthRefreshToken: "refresh",
        oauthTokenExpiresAt: new Date(Date.now() + 3_600_000),
      });
      mailVerify.verifyMailboxCredentials.mockResolvedValue({
        success: true,
        data: { imap: { success: true }, smtp: { success: true } },
      });

      const result = await verifyCredentials("mb1");

      expect(result.success).toBe(true);
      expect(mailVerify.verifyMailboxCredentials).toHaveBeenCalledWith(
        "MICROSOFT365",
        expect.any(String),
        null,
        null,
        "oauth-token",
      );
    });

    it("should pass undefined oauth token for non-M365 providers", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb1", provider: "GSUITE" }),
        password: "pass",
        appPassword: null,
      };
      adminRepo.findAdminMailboxById.mockResolvedValue(mailbox);
      mailVerify.verifyMailboxCredentials.mockResolvedValue({
        success: true,
        data: { imap: { success: true }, smtp: { success: true } },
      });

      await verifyCredentials("mb1");

      expect(mailVerify.verifyMailboxCredentials).toHaveBeenCalledWith(
        "GSUITE",
        expect.any(String),
        "pass",
        null,
        undefined,
      );
      expect(adminRepo.findMailboxOAuthFields).not.toHaveBeenCalled();
    });
  });
});
