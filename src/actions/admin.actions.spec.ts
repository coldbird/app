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
jest.mock("@/repositories/cold-infra.repository");

const mockCreateSenderUsername = jest.fn<any>();
const mockCreateSmtpUsername = jest.fn<any>();
jest.mock("@/lib/azure-communication", () => ({
  createSenderUsername: mockCreateSenderUsername,
  createSmtpUsername: mockCreateSmtpUsername,
}));

const mockCreateStalwartAccount = jest.fn<any>();
const mockDeleteStalwartAccount = jest.fn<any>();
jest.mock("@/lib/stalwart", () => ({
  createStalwartAccount: mockCreateStalwartAccount,
  deleteStalwartAccount: mockDeleteStalwartAccount,
}));

const mockCookies = {
  get: jest.fn<any>((name: string) =>
    name === "admin_session" ? { value: "authenticated" } : undefined,
  ),
  set: jest.fn<any>(),
  delete: jest.fn<any>(),
};

jest.mock("next/headers", () => ({
  cookies: jest.fn<any>(() => mockCookies),
}));
jest.mock("next/cache", () => ({
  revalidatePath: jest.fn<any>(),
  revalidateTag: jest.fn<any>(),
}));

import {
  adminLoginAction,
  adminLogoutAction,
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
  updateMailboxPasswordAdminAction,
  toggleMailboxIsAdminAction,
  hardDeleteDomainAction,
  hardDeleteMailboxAction,
  restoreDomainAction,
  restoreMailboxAction,
  adminGetMailboxProviderAccountAction,
  adminDisconnectMailboxFromSequencerAction,
  adminConnectMailboxToSequencerAction,
  adminEnableMailboxWarmupAction,
  adminDisableMailboxWarmupAction,
  adminGetMailboxWarmupAnalyticsAction,
  adminRetryMailboxOnProviderAction,
  adminUpdateMailboxWarmupConfigAction,
  adminUpdateMailboxStatusAction,
  initiateM365OAuthAction,
  disconnectM365OAuthAction,
  fetchAllLabelsAction,
  fetchUserLabelsAction,
  createLabelAction,
  assignLabelAction,
  removeLabelAction,
  fetchUserNotesAction,
  addAdminNoteAction,
  deleteAdminNoteAction,
  createSenderUsernameForMailboxAction,
  rotateMailboxImapPasswordAction,
} from "./admin.actions";

const adminService = require("@/services/admin.service") as {
  listAdminMailboxes: jest.Mock<any>;
  getAdminMailbox: jest.Mock<any>;
  updateAdminMailbox: jest.Mock<any>;
  saveTotpSecret: jest.Mock<any>;
  saveAppPassword: jest.Mock<any>;
  verifyCredentials: jest.Mock<any>;
  confirmAndConnectMailbox: jest.Mock<any>;
  updateMailboxPasswordAsAdmin: jest.Mock<any>;
  adminGetMailboxProviderAccount: jest.Mock<any>;
  adminDisconnectMailboxFromSequencer: jest.Mock<any>;
  adminConnectMailboxToSequencer: jest.Mock<any>;
  adminEnableMailboxWarmup: jest.Mock<any>;
  adminDisableMailboxWarmup: jest.Mock<any>;
  adminGetMailboxWarmupAnalytics: jest.Mock<any>;
  adminRetryMailboxOnProvider: jest.Mock<any>;
  adminUpdateMailboxWarmupConfig: jest.Mock<any>;
  clearM365OAuthTokens: jest.Mock<any>;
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

const mailboxRepo = require("@/repositories/mailbox.repository") as {
  updateMailboxStatus: jest.Mock<any>;
};

const adminRepo = require("@/repositories/admin.repository") as {
  toggleMailboxIsAdmin: jest.Mock<any>;
  hardDeleteDomain: jest.Mock<any>;
  hardDeleteMailbox: jest.Mock<any>;
  restoreDomain: jest.Mock<any>;
  restoreMailbox: jest.Mock<any>;
  findAllLabels: jest.Mock<any>;
  findUserLabels: jest.Mock<any>;
  createLabel: jest.Mock<any>;
  assignLabelToUser: jest.Mock<any>;
  removeLabelFromUser: jest.Mock<any>;
  findUserAdminNotes: jest.Mock<any>;
  createAdminNote: jest.Mock<any>;
  deleteAdminNote: jest.Mock<any>;
  findAdminMailboxById: jest.Mock<any>;
  markMailboxSenderUsernameCreated: jest.Mock<any>;
  updateMailboxAdminFields: jest.Mock<any>;
};

const { revalidatePath } = require("next/cache") as {
  revalidatePath: jest.Mock<any>;
};

const coldInfraRepo = require("@/repositories/cold-infra.repository") as {
  findColdInfraByDomain: jest.Mock<any>;
};

describe("AdminActions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCookies.get.mockImplementation((name: string) =>
      name === "admin_session" ? { value: "authenticated" } : undefined,
    );
  });

  describe("isAdminAuthenticated", () => {
    it("should return true when admin session exists", async () => {
      const result = await isAdminAuthenticated();

      expect(result).toBe(true);
    });

    it("should return false when cookie is missing", async () => {
      mockCookies.get.mockReturnValue(undefined);

      const result = await isAdminAuthenticated();

      expect(result).toBe(false);
    });

    it("should return false when cookie value is wrong", async () => {
      mockCookies.get.mockReturnValue({ value: "invalid" });

      const result = await isAdminAuthenticated();

      expect(result).toBe(false);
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

    it("should fail with empty zoneId", async () => {
      const result = await checkDomainDnsRecordsAction("");

      expect(result.success).toBe(false);
      expect(result.error).toContain("No Cloudflare zone ID");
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

    it("should fail with empty secret", async () => {
      const result = await generateTotpAction("");

      expect(result.success).toBe(false);
      expect(result.error).toContain("No TOTP secret");
    });

    it("should catch error from invalid secret", async () => {
      totp.generateTotpCode.mockImplementation(() => {
        throw new Error("Invalid base32");
      });

      const result = await generateTotpAction("not-valid-base32!!!");

      expect(result.success).toBe(false);
      expect(result.error).toContain("Invalid TOTP secret");
    });
  });

  // ─── adminLoginAction ──────────────────────────────────────────────────

  describe("adminLoginAction", () => {
    it("should set cookie on valid credentials", async () => {
      adminAuth.validateAdminCredentials.mockReturnValue(true);

      const formData = new FormData();
      formData.set("email", "admin@coldbirds.com");
      formData.set("password", "securepass123");

      const result = await adminLoginAction({ success: false }, formData);

      expect(result.success).toBe(true);
      expect(mockCookies.set).toHaveBeenCalledWith(
        "admin_session",
        "authenticated",
        expect.objectContaining({ httpOnly: true }),
      );
    });

    it("should fail with invalid credentials", async () => {
      adminAuth.validateAdminCredentials.mockReturnValue(false);

      const formData = new FormData();
      formData.set("email", "admin@coldbirds.com");
      formData.set("password", "wrongpass");

      const result = await adminLoginAction({ success: false }, formData);

      expect(result.success).toBe(false);
    });

    it("should fail validation with missing email", async () => {
      const formData = new FormData();
      formData.set("password", "pass");

      const result = await adminLoginAction({ success: false }, formData);

      expect(result.success).toBe(false);
    });
  });

  // ─── adminLogoutAction ─────────────────────────────────────────────────

  describe("adminLogoutAction", () => {
    it("should delete admin cookie", async () => {
      const result = await adminLogoutAction();

      expect(result.success).toBe(true);
      expect(mockCookies.delete).toHaveBeenCalledWith("admin_session");
    });
  });

  // ─── updateAdminMailboxAction ──────────────────────────────────────────

  describe("updateAdminMailboxAction", () => {
    it("should update mailbox with valid data", async () => {
      adminService.updateAdminMailbox.mockResolvedValue({ success: true });

      const result = await updateAdminMailboxAction({
        id: "mb_1",
        emailAddress: "updated@example.com",
      });

      expect(result.success).toBe(true);
    });

    it("should fail with missing id", async () => {
      const result = await updateAdminMailboxAction({
        emailAddress: "updated@example.com",
      });

      expect(result.success).toBe(false);
    });
  });

  // ─── updateMailboxPasswordAdminAction ──────────────────────────────────

  describe("updateMailboxPasswordAdminAction", () => {
    it("should update password", async () => {
      adminService.updateMailboxPasswordAsAdmin.mockResolvedValue({ success: true });

      const result = await updateMailboxPasswordAdminAction("mb_1", "new-pass-123");

      expect(result.success).toBe(true);
    });

    it("should fail with empty mailboxId", async () => {
      const result = await updateMailboxPasswordAdminAction("", "pass");

      expect(result.success).toBe(false);
      expect(result.error).toContain("required");
    });

    it("should fail with empty password", async () => {
      const result = await updateMailboxPasswordAdminAction("mb_1", "");

      expect(result.success).toBe(false);
      expect(result.error).toContain("required");
    });
  });

  // ─── toggleMailboxIsAdminAction ────────────────────────────────────────

  describe("toggleMailboxIsAdminAction", () => {
    it("should toggle admin status to true", async () => {
      adminRepo.toggleMailboxIsAdmin.mockResolvedValue(undefined);

      const result = await toggleMailboxIsAdminAction("mb_1", true);

      expect(result.success).toBe(true);
    });

    it("should toggle admin status to false", async () => {
      adminRepo.toggleMailboxIsAdmin.mockResolvedValue(undefined);

      const result = await toggleMailboxIsAdminAction("mb_1", false);

      expect(result.success).toBe(true);
    });

    it("should handle error gracefully", async () => {
      adminRepo.toggleMailboxIsAdmin.mockRejectedValue(new Error("DB error"));

      const result = await toggleMailboxIsAdminAction("mb_1", true);

      expect(result.success).toBe(false);
      expect(result.error).toContain("Failed to update admin status");
    });
  });

  // ─── Trash management actions ──────────────────────────────────────────

  describe("hardDeleteDomainAction", () => {
    it("should hard delete domain and revalidate", async () => {
      adminRepo.hardDeleteDomain.mockResolvedValue(undefined);

      const result = await hardDeleteDomainAction("dom_1");

      expect(result.success).toBe(true);
      expect(revalidatePath).toHaveBeenCalledWith("/admin/trash");
    });

    it("should return error on failure", async () => {
      adminRepo.hardDeleteDomain.mockRejectedValue(new Error("DB error"));

      const result = await hardDeleteDomainAction("dom_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("permanently delete domain");
    });
  });

  describe("hardDeleteMailboxAction", () => {
    it("should hard delete mailbox and revalidate", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);
      adminRepo.hardDeleteMailbox.mockResolvedValue(undefined);

      const result = await hardDeleteMailboxAction("mb_1");

      expect(result.success).toBe(true);
      expect(revalidatePath).toHaveBeenCalledWith("/admin/trash");
    });

    it("should return error on failure", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);
      adminRepo.hardDeleteMailbox.mockRejectedValue(new Error("DB error"));

      const result = await hardDeleteMailboxAction("mb_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("permanently delete mailbox");
    });

    it("calls deleteStalwartAccount when mailbox imapHost matches STALWART_HOST", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue({
        id: "mb_1",
        emailAddress: "user@send.example.com",
        imapHost: "mail.coldbirds.com",
      });
      adminRepo.hardDeleteMailbox.mockResolvedValue(undefined);
      mockDeleteStalwartAccount.mockResolvedValue({ ok: true });

      const result = await hardDeleteMailboxAction("mb_1");

      expect(result.success).toBe(true);
      expect(mockDeleteStalwartAccount).toHaveBeenCalledWith("user@send.example.com");
    });

    it("skips deleteStalwartAccount when mailbox has different imapHost", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue({
        id: "mb_1",
        emailAddress: "user@send.example.com",
        imapHost: "imap.google.com",
      });
      adminRepo.hardDeleteMailbox.mockResolvedValue(undefined);

      await hardDeleteMailboxAction("mb_1");

      expect(mockDeleteStalwartAccount).not.toHaveBeenCalled();
    });

    it("hard-delete still completes when Stalwart cleanup fails", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue({
        id: "mb_1",
        emailAddress: "user@send.example.com",
        imapHost: "mail.coldbirds.com",
      });
      adminRepo.hardDeleteMailbox.mockResolvedValue(undefined);
      mockDeleteStalwartAccount.mockRejectedValue(new Error("Stalwart down"));

      const result = await hardDeleteMailboxAction("mb_1");

      expect(result.success).toBe(true);
    });
  });

  describe("rotateMailboxImapPasswordAction", () => {
    it("generates new password, updates Stalwart and DB on success", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue({
        id: "mb_1",
        emailAddress: "user@send.example.com",
        imapHost: "mail.coldbirds.com",
      });
      adminRepo.updateMailboxAdminFields.mockResolvedValue(undefined);
      mockCreateStalwartAccount.mockResolvedValue({ ok: true });

      const result = await rotateMailboxImapPasswordAction("mb_1");

      expect(result.success).toBe(true);
      expect(mockCreateStalwartAccount).toHaveBeenCalledWith(
        "user@send.example.com",
        expect.stringMatching(/^[0-9a-f]{32}$/),
      );
      expect(adminRepo.updateMailboxAdminFields).toHaveBeenCalledWith(
        "mb_1",
        expect.objectContaining({
          smtpPassword: expect.stringMatching(/^[0-9a-f]{32}$/),
          password: expect.stringMatching(/^[0-9a-f]{32}$/),
        }),
      );
    });

    it("returns error and does not update DB when Stalwart call fails", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue({
        id: "mb_1",
        emailAddress: "user@send.example.com",
        imapHost: "mail.coldbirds.com",
      });
      mockCreateStalwartAccount.mockResolvedValue({
        ok: false,
        error: "connection refused",
      });

      const result = await rotateMailboxImapPasswordAction("mb_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("connection refused");
      expect(adminRepo.updateMailboxAdminFields).not.toHaveBeenCalled();
    });

    it("returns error when mailbox has different imapHost (not Stalwart)", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue({
        id: "mb_1",
        emailAddress: "user@send.example.com",
        imapHost: "imap.google.com",
      });

      const result = await rotateMailboxImapPasswordAction("mb_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("not provisioned via Stalwart");
      expect(mockCreateStalwartAccount).not.toHaveBeenCalled();
    });
  });

  describe("restoreDomainAction", () => {
    it("should restore domain and revalidate", async () => {
      adminRepo.restoreDomain.mockResolvedValue(undefined);

      const result = await restoreDomainAction("dom_1");

      expect(result.success).toBe(true);
      expect(revalidatePath).toHaveBeenCalledWith("/admin/trash");
    });

    it("should return error on failure", async () => {
      adminRepo.restoreDomain.mockRejectedValue(new Error("DB error"));

      const result = await restoreDomainAction("dom_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("restore domain");
    });
  });

  describe("restoreMailboxAction", () => {
    it("should restore mailbox and revalidate", async () => {
      adminRepo.restoreMailbox.mockResolvedValue(undefined);

      const result = await restoreMailboxAction("mb_1");

      expect(result.success).toBe(true);
      expect(revalidatePath).toHaveBeenCalledWith("/admin/trash");
    });

    it("should return error on failure", async () => {
      adminRepo.restoreMailbox.mockRejectedValue(new Error("DB error"));

      const result = await restoreMailboxAction("mb_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("restore mailbox");
    });
  });

  // ─── Admin Sequencer/Warmup Actions ────────────────────────────────────

  describe("adminGetMailboxProviderAccountAction", () => {
    it("should delegate to service", async () => {
      adminService.adminGetMailboxProviderAccount.mockResolvedValue({
        success: true,
        data: { email: "test@example.com", status: 1 },
      });

      const result = await adminGetMailboxProviderAccountAction("mb_1");

      expect(result.success).toBe(true);
      expect(adminService.adminGetMailboxProviderAccount).toHaveBeenCalledWith("mb_1");
    });
  });

  describe("adminDisconnectMailboxFromSequencerAction", () => {
    it("should delegate to service", async () => {
      adminService.adminDisconnectMailboxFromSequencer.mockResolvedValue({ success: true });

      const result = await adminDisconnectMailboxFromSequencerAction("mb_1", "seq_1");

      expect(result.success).toBe(true);
      expect(adminService.adminDisconnectMailboxFromSequencer).toHaveBeenCalledWith("mb_1", "seq_1");
    });
  });

  describe("adminConnectMailboxToSequencerAction", () => {
    it("should delegate to service", async () => {
      adminService.adminConnectMailboxToSequencer.mockResolvedValue({ success: true });

      const result = await adminConnectMailboxToSequencerAction("mb_1", "seq_1");

      expect(result.success).toBe(true);
      expect(adminService.adminConnectMailboxToSequencer).toHaveBeenCalledWith("mb_1", "seq_1");
    });
  });

  describe("adminEnableMailboxWarmupAction", () => {
    it("should delegate to service", async () => {
      adminService.adminEnableMailboxWarmup.mockResolvedValue({ success: true });

      const result = await adminEnableMailboxWarmupAction("mb_1");

      expect(result.success).toBe(true);
      expect(adminService.adminEnableMailboxWarmup).toHaveBeenCalledWith("mb_1");
    });
  });

  describe("adminDisableMailboxWarmupAction", () => {
    it("should delegate to service", async () => {
      adminService.adminDisableMailboxWarmup.mockResolvedValue({ success: true });

      const result = await adminDisableMailboxWarmupAction("mb_1");

      expect(result.success).toBe(true);
      expect(adminService.adminDisableMailboxWarmup).toHaveBeenCalledWith("mb_1");
    });
  });

  describe("adminGetMailboxWarmupAnalyticsAction", () => {
    it("should delegate to service", async () => {
      adminService.adminGetMailboxWarmupAnalytics.mockResolvedValue({
        success: true,
        data: [],
      });

      const result = await adminGetMailboxWarmupAnalyticsAction("mb_1");

      expect(result.success).toBe(true);
      expect(adminService.adminGetMailboxWarmupAnalytics).toHaveBeenCalledWith("mb_1");
    });
  });

  describe("adminRetryMailboxOnProviderAction", () => {
    it("should delegate to service", async () => {
      adminService.adminRetryMailboxOnProvider.mockResolvedValue({ success: true });

      const result = await adminRetryMailboxOnProviderAction("mb_1");

      expect(result.success).toBe(true);
      expect(adminService.adminRetryMailboxOnProvider).toHaveBeenCalledWith("mb_1");
    });
  });

  describe("adminUpdateMailboxWarmupConfigAction", () => {
    it("should update warmup config with valid data", async () => {
      adminService.adminUpdateMailboxWarmupConfig.mockResolvedValue({ success: true });

      const result = await adminUpdateMailboxWarmupConfigAction({
        mailboxId: "mb_1",
        dailyWarmupLimit: 30,
        incrementPerDay: 3,
        disableSlowRamp: false,
        openRate: 50,
        replyRate: 30,
        spamProtection: 50,
        markImportant: 50,
        weekdaysOnly: false,
        readEmulation: true,
        warmCustomTrackingDomain: false,
      });

      expect(result.success).toBe(true);
    });

    it("should fail with invalid data (missing required fields)", async () => {
      const result = await adminUpdateMailboxWarmupConfigAction({
        mailboxId: "mb_1",
      } as never);

      expect(result.success).toBe(false);
    });
  });

  // ─── adminUpdateMailboxStatusAction ────────────────────────────────────

  describe("adminUpdateMailboxStatusAction", () => {
    it("should update mailbox status with valid status", async () => {
      mailboxRepo.updateMailboxStatus.mockResolvedValue(undefined);

      const result = await adminUpdateMailboxStatusAction("mb_1", "ACTIVE");

      expect(result.success).toBe(true);
      expect(mailboxRepo.updateMailboxStatus).toHaveBeenCalledWith("mb_1", "ACTIVE");
      expect(revalidatePath).toHaveBeenCalledWith("/admin/mailboxes");
    });

    it("should reject invalid status", async () => {
      const result = await adminUpdateMailboxStatusAction("mb_1", "INVALID_STATUS");

      expect(result.success).toBe(false);
      expect(result.error).toContain("Invalid");
    });

    it("should reject empty id", async () => {
      const result = await adminUpdateMailboxStatusAction("", "ACTIVE");

      expect(result.success).toBe(false);
      expect(result.error).toContain("Invalid");
    });

    it("should accept all valid statuses", async () => {
      mailboxRepo.updateMailboxStatus.mockResolvedValue(undefined);

      for (const status of ["ACTIVE", "SUSPENDED", "PENDING", "CREATED", "WARMING", "PAUSED", "DISABLED"]) {
        const result = await adminUpdateMailboxStatusAction("mb_1", status);
        expect(result.success).toBe(true);
      }
    });
  });

  // ─── initiateM365OAuthAction ──────────────────────────────────────────────────────

  describe("initiateM365OAuthAction", () => {
    it("should return OAuth URL for authenticated admin", async () => {
      jest.doMock("@/lib/m365-oauth", () => ({
        buildM365AuthUrl: jest.fn(() => "https://login.microsoftonline.com/auth"),
      }));

      const result = await initiateM365OAuthAction("mb_1");

      expect(result.success).toBe(true);
      expect(result.data?.url).toBeTruthy();
    });

    it("should return unauthorized for unauthenticated caller", async () => {
      mockCookies.get.mockReturnValueOnce(undefined);
      const result = await initiateM365OAuthAction("mb_1");
      expect(result.success).toBe(false);
      expect(result.error).toContain("Unauthorized");
    });

    it("should return error for missing mailboxId", async () => {
      const result = await initiateM365OAuthAction("");
      expect(result.success).toBe(false);
      expect(result.error).toContain("required");
    });

    it("should return error message when buildM365AuthUrl throws an Error", async () => {
      jest.resetModules();
      jest.doMock("@/lib/m365-oauth", () => ({
        buildM365AuthUrl: jest.fn(() => { throw new Error("OAuth config malformed"); }),
      }));
      const result = await initiateM365OAuthAction("mb_1");
      expect(result.success).toBe(false);
      expect(result.error).toBe("OAuth config malformed");
    });

    it("should return fallback message when non-Error is thrown", async () => {
      jest.resetModules();
      jest.doMock("@/lib/m365-oauth", () => ({
        buildM365AuthUrl: jest.fn(() => { throw "unexpected string error"; }),
      }));
      const result = await initiateM365OAuthAction("mb_1");
      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to initiate OAuth.");
    });
  });

  // ─── disconnectM365OAuthAction ───────────────────────────────────────────────

  describe("disconnectM365OAuthAction", () => {
    it("should clear OAuth tokens for authenticated admin", async () => {
      adminService.clearM365OAuthTokens.mockResolvedValue({ success: true });

      const result = await disconnectM365OAuthAction("mb_1");

      expect(result.success).toBe(true);
      expect(adminService.clearM365OAuthTokens).toHaveBeenCalledWith("mb_1");
    });

    it("should return unauthorized for unauthenticated caller", async () => {
      mockCookies.get.mockReturnValueOnce(undefined);
      const result = await disconnectM365OAuthAction("mb_1");
      expect(result.success).toBe(false);
      expect(result.error).toContain("Unauthorized");
    });

    it("should return error for missing mailboxId", async () => {
      const result = await disconnectM365OAuthAction("");
      expect(result.success).toBe(false);
      expect(result.error).toContain("required");
    });
  });

  // ─── Labels ───────────────────────────────────────────────────────────────

  const labels = [
    { id: "lbl_1", name: "Hot", color: "#ef4444" },
    { id: "lbl_2", name: "VIP", color: "#6366f1" },
  ];

  describe("fetchAllLabelsAction", () => {
    it("should return all labels", async () => {
      adminRepo.findAllLabels.mockResolvedValue(labels);
      const result = await fetchAllLabelsAction();
      expect(result.success).toBe(true);
      expect(result.data).toEqual(labels);
    });

    it("should return unauthorized when not admin", async () => {
      mockCookies.get.mockReturnValueOnce(undefined);
      const result = await fetchAllLabelsAction();
      expect(result.success).toBe(false);
      expect(result.error).toContain("Unauthorized");
    });
  });

  describe("fetchUserLabelsAction", () => {
    it("should return labels for a user", async () => {
      adminRepo.findUserLabels.mockResolvedValue([labels[0]]);
      const result = await fetchUserLabelsAction("user_1");
      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(1);
    });

    it("should return error for empty userId", async () => {
      const result = await fetchUserLabelsAction("");
      expect(result.success).toBe(false);
      expect(result.error).toContain("required");
    });
  });

  describe("createLabelAction", () => {
    it("should create a label", async () => {
      adminRepo.createLabel.mockResolvedValue({ id: "lbl_new", name: "New", color: "#000" });
      const result = await createLabelAction("New", "#000");
      expect(result.success).toBe(true);
      expect(result.data?.name).toBe("New");
    });

    it("should reject blank name", async () => {
      const result = await createLabelAction("  ", "#000");
      expect(result.success).toBe(false);
      expect(result.error).toContain("required");
    });
  });

  describe("assignLabelAction", () => {
    it("should assign label to user", async () => {
      adminRepo.assignLabelToUser.mockResolvedValue(undefined);
      const result = await assignLabelAction("user_1", "lbl_1");
      expect(result.success).toBe(true);
      expect(adminRepo.assignLabelToUser).toHaveBeenCalledWith("user_1", "lbl_1");
    });

    it("should return error for missing ids", async () => {
      const result = await assignLabelAction("", "lbl_1");
      expect(result.success).toBe(false);
    });
  });

  describe("removeLabelAction", () => {
    it("should remove label from user", async () => {
      adminRepo.removeLabelFromUser.mockResolvedValue(undefined);
      const result = await removeLabelAction("user_1", "lbl_1");
      expect(result.success).toBe(true);
      expect(adminRepo.removeLabelFromUser).toHaveBeenCalledWith("user_1", "lbl_1");
    });
  });

  // ─── Admin Notes ──────────────────────────────────────────────────────────

  describe("fetchUserNotesAction", () => {
    it("should return notes for a user", async () => {
      adminRepo.findUserAdminNotes.mockResolvedValue([
        { id: "n1", content: "Note", createdAt: new Date() },
      ]);
      const result = await fetchUserNotesAction("user_1");
      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(1);
    });

    it("should return error for missing userId", async () => {
      const result = await fetchUserNotesAction("");
      expect(result.success).toBe(false);
    });
  });

  describe("addAdminNoteAction", () => {
    it("should add a note", async () => {
      adminRepo.createAdminNote.mockResolvedValue({ id: "n_new", content: "Hello", createdAt: new Date() });
      const result = await addAdminNoteAction("user_1", "Hello");
      expect(result.success).toBe(true);
      expect(result.data?.content).toBe("Hello");
    });

    it("should reject blank content", async () => {
      const result = await addAdminNoteAction("user_1", "   ");
      expect(result.success).toBe(false);
      expect(result.error).toContain("required");
    });
  });

  describe("deleteAdminNoteAction", () => {
    it("should delete a note", async () => {
      adminRepo.deleteAdminNote.mockResolvedValue(undefined);
      const result = await deleteAdminNoteAction("n_1");
      expect(result.success).toBe(true);
      expect(adminRepo.deleteAdminNote).toHaveBeenCalledWith("n_1");
    });

    it("should return error for missing noteId", async () => {
      const result = await deleteAdminNoteAction("");
      expect(result.success).toBe(false);
    });
  });

  describe("createSenderUsernameForMailboxAction", () => {
    const fakeMailbox = {
      id: "mbx-1",
      emailAddress: "user@send.example.com",
      domain: { id: "dom-1" },
      virtualProfile: { firstName: "Nikunj", lastName: "Soni" },
    };
    const fakeProvision = {
      resourceGroup: "rg",
      ecsName: "ecs",
      acsName: "acs",
      azureDomainName: "send.example.com",
    };

    it("creates SMTP username and sender username and returns success", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(fakeMailbox);
      coldInfraRepo.findColdInfraByDomain.mockResolvedValue({ id: "prov-1", ...fakeProvision });
      adminRepo.markMailboxSenderUsernameCreated.mockResolvedValue({});
      mockCreateSmtpUsername.mockResolvedValue({ ok: true, data: undefined });
      mockCreateSenderUsername.mockResolvedValue({ ok: true, data: undefined });

      const result = await createSenderUsernameForMailboxAction("mbx-1");

      expect(result.success).toBe(true);
      expect(mockCreateSmtpUsername).toHaveBeenCalledWith(
        "rg", "acs", "user@send.example.com"
      );
      expect(mockCreateSenderUsername).toHaveBeenCalledWith(
        "rg", "ecs", "send.example.com", "user@send.example.com", "Nikunj Soni"
      );
      expect(adminRepo.markMailboxSenderUsernameCreated).toHaveBeenCalledWith("mbx-1");
      expect(revalidatePath).toHaveBeenCalledWith("/admin/mailboxes/mbx-1");
    });

    it("returns error and skips sender call when SMTP username creation fails", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(fakeMailbox);
      coldInfraRepo.findColdInfraByDomain.mockResolvedValue({ id: "prov-1", ...fakeProvision });
      mockCreateSmtpUsername.mockResolvedValue({ ok: false, error: "auth not assigned" });

      const result = await createSenderUsernameForMailboxAction("mbx-1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("SMTP username");
      expect(mockCreateSenderUsername).not.toHaveBeenCalled();
      expect(adminRepo.markMailboxSenderUsernameCreated).not.toHaveBeenCalled();
    });

    it("returns error when mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const result = await createSenderUsernameForMailboxAction("mbx-1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });

    it("returns error when provision missing Azure details", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(fakeMailbox);
      coldInfraRepo.findColdInfraByDomain.mockResolvedValue({ resourceGroup: null, ecsName: null, acsName: null, azureDomainName: null });

      const result = await createSenderUsernameForMailboxAction("mbx-1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("missing Azure");
    });

    it("returns error when Azure SDK call fails", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(fakeMailbox);
      coldInfraRepo.findColdInfraByDomain.mockResolvedValue({ id: "prov-1", ...fakeProvision });
      mockCreateSmtpUsername.mockResolvedValue({ ok: true, data: undefined });
      mockCreateSenderUsername.mockResolvedValue({ ok: false, error: "SDK error" });

      const result = await createSenderUsernameForMailboxAction("mbx-1");

      expect(result.success).toBe(false);
      expect(result.error).toBe("SDK error");
    });

    it("returns unauthorized when not admin", async () => {
      mockCookies.get.mockReturnValue(undefined);

      const result = await createSenderUsernameForMailboxAction("mbx-1");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Unauthorized");
    });
  });
});
