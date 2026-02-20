/**
 * Admin Actions Tests — Cookie-based admin auth + mailbox management
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/lib/admin-auth");
jest.mock("@/lib/totp");
jest.mock("@/services/admin.service");
jest.mock("@/services/cloudflare.service");
jest.mock("@/repositories/mailbox.repository");
jest.mock("@/repositories/admin.repository");
jest.mock("next/headers", () => ({
  cookies: jest.fn(() => ({
    get: jest.fn((name: string) => (name === "admin_session" ? { value: "authenticated" } : undefined)),
    set: jest.fn<any>(),
    delete: jest.fn<any>(),
  })),
}));

import {
  listAdminMailboxesAction,
  getAdminMailboxAction,
  updateAdminMailboxAction,
  saveTotpSecretAction,
  saveAppPasswordAction,
  verifyCredentialsAction,
  confirmMailboxAction,
  checkDomainDnsRecordsAction,
  generateTotpAction,
  isAdminAuthenticated,
} from "./admin.actions";

const adminService = require("@/services/admin.service") as {
  listAdminMailboxes: jest.Mock<any>;
  getAdminMailbox: jest.Mock<any>;
  updateAdminMailbox: jest.Mock<any>;
  saveTotpSecret: jest.Mock<any>;
  saveAppPassword: jest.Mock<any>;
  verifyCredentials: jest.Mock<any>;
  confirmAndConnectMailbox: jest.Mock<any>;
};

const cloudflare = require("@/services/cloudflare.service") as {
  checkDomainDnsRecords: jest.Mock<any>;
};

const totp = require("@/lib/totp") as {
  generateTotpCode: jest.Mock<any>;
};

const adminAuth = require("@/lib/admin-auth") as {
  validateAdminCredentials: jest.Mock<any>;
};

describe("AdminActions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("isAdminAuthenticated", () => {
    it("should return true when admin session exists", async () => {
      const result = await isAdminAuthenticated();

      expect(result).toBe(true);
    });
  });

  describe("listAdminMailboxesAction", () => {
    it("should list all admin mailboxes", async () => {
      adminService.listAdminMailboxes.mockResolvedValue({
        success: true,
        data: [{ id: "mb_1", emailAddress: "a@example.com" }],
      });

      const result = await listAdminMailboxesAction();

      expect(result.success).toBe(true);
    });

    it("should filter by status", async () => {
      adminService.listAdminMailboxes.mockResolvedValue({
        success: true,
        data: [],
      });

      const result = await listAdminMailboxesAction("PENDING_SETUP");

      expect(result.success).toBe(true);
    });
  });

  describe("getAdminMailboxAction", () => {
    it("should get admin mailbox details", async () => {
      adminService.getAdminMailbox.mockResolvedValue({
        success: true,
        data: { id: "mb_1" },
      });

      const result = await getAdminMailboxAction("mb_1");

      expect(result.success).toBe(true);
    });
  });

  describe("saveTotpSecretAction", () => {
    it("should save TOTP secret", async () => {
      adminService.saveTotpSecret.mockResolvedValue({ success: true });

      const result = await saveTotpSecretAction({
        mailboxId: "mb_1",
        totpSecret: "JBSWY3DPEHPK3PXP",
      });

      expect(result.success).toBe(true);
    });
  });

  describe("saveAppPasswordAction", () => {
    it("should save app password", async () => {
      adminService.saveAppPassword.mockResolvedValue({ success: true });

      const result = await saveAppPasswordAction({
        mailboxId: "mb_1",
        appPassword: "xxxx-xxxx-xxxx-xxxx",
      });

      expect(result.success).toBe(true);
    });
  });

  describe("verifyCredentialsAction", () => {
    it("should verify IMAP/SMTP credentials", async () => {
      adminService.verifyCredentials.mockResolvedValue({
        success: true,
        data: {
          imap: { success: true },
          smtp: { success: true },
        },
      });

      const result = await verifyCredentialsAction({ mailboxId: "mb_1" });

      expect(result.success).toBe(true);
    });
  });

  describe("confirmMailboxAction", () => {
    it("should confirm and connect mailbox", async () => {
      adminService.confirmAndConnectMailbox.mockResolvedValue({ success: true });

      const result = await confirmMailboxAction({
        mailboxId: "mb_1",
        sequencerId: "seq_1",
      });

      expect(result.success).toBe(true);
    });
  });

  describe("checkDomainDnsRecordsAction", () => {
    it("should check DKIM and MX records", async () => {
      cloudflare.checkDomainDnsRecords.mockResolvedValue({
        success: true,
        data: { dkim: true, mx: true },
      });

      const result = await checkDomainDnsRecordsAction("zone_1");

      expect(result.success).toBe(true);
      expect(result.data?.dkim).toBe(true);
    });
  });

  describe("generateTotpAction", () => {
    it("should generate TOTP code", async () => {
      totp.generateTotpCode.mockReturnValue({
        code: "123456",
        remainingSeconds: 28,
      });

      const result = await generateTotpAction("JBSWY3DPEHPK3PXP");

      expect(result.success).toBe(true);
      expect(result.data?.code).toBe("123456");
    });
  });
});
