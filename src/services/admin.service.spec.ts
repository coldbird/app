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
jest.mock("@/services/sequencer.service");
jest.mock("@/services/mail-verify.service");
jest.mock("@/services/warmup-overrides.service");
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
  adminEnableMailboxWarmup,
  adminDisableMailboxWarmup,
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
};

const mailVerify = require("@/services/mail-verify.service") as {
  verifyMailboxCredentials: jest.Mock<any>;
};

const sequencerService = require("@/services/sequencer.service") as {
  connectMailboxToSequencer: jest.Mock<any>;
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
    it("should verify IMAP/SMTP credentials", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(
        buildMailbox({ id: "mb_1", provider: "GSUITE", emailAddress: "test@example.com" }),
      );
      mailVerify.verifyMailboxCredentials.mockResolvedValue({
        success: true,
        data: { imap: true, smtp: true },
      });

      const result = await verifyCredentials("mb_1");

      expect(result.success).toBe(true);
      expect(result.data).toEqual({ imap: true, smtp: true });
    });

    it("should fail if mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const result = await verifyCredentials("nonexistent");

      expect(result.success).toBe(false);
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
        imapPassword: null,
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
  });
});
