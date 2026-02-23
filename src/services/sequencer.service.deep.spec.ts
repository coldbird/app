/**
 * Sequencer Service Deep Tests — Additional coverage for uncovered branches/functions.
 *
 * The existing spec covers: addSequencer, editSequencer, removeSequencer, revalidateSequencer,
 * connectMailboxToSequencer, disconnectMailboxFromSequencer, enableMailboxWarmup, disableMailboxWarmup.
 *
 * This file adds tests for:
 * - autoConnectMailbox
 * - getMailboxProviderAccount
 * - getMailboxWarmupAnalytics
 * - updateMailboxWarmupConfig
 * - retryMailboxOnProvider
 * - setMailboxHealthStatus
 * - Various edge cases in existing functions (webhook cleanup, re-validation with same key, etc.)
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/sequencer.repository");
jest.mock("@/repositories/mailbox.repository");
jest.mock("@/repositories/tag.repository");
jest.mock("@/services/sequencer-providers");
jest.mock("@/services/warmup-strategy.service");
jest.mock("@/services/warmup-overrides.service");
jest.mock("@/services/sequencer-providers/ctd-guard");
jest.mock("@/lib/mail-server-config", () => ({
  PROVIDER_MAIL_CONFIG: {
    GSUITE: { smtpHost: "smtp.gmail.com", smtpPort: 587, imapHost: "imap.gmail.com", imapPort: 993 },
    MICROSOFT365: { smtpHost: "smtp.office365.com", smtpPort: 587, imapHost: "outlook.office365.com", imapPort: 993 },
  },
  getMailPassword: jest.fn<any>((_provider: string, password: string, appPassword: string | null) => appPassword ?? password),
}));
jest.mock("@/lib/constants", () => ({
  WEBHOOK_BASE_URL: "https://test.coldbirds.com",
  WEBHOOK_ROUTES: { INSTANTLY: "/api/webhooks/instantly" },
}));

import {
  autoConnectMailbox,
  getMailboxProviderAccount,
  getMailboxWarmupAnalytics,
  updateMailboxWarmupConfig,
  retryMailboxOnProvider,
  setMailboxHealthStatus,
  editSequencer,
  removeSequencer,
  connectMailboxToSequencer,
  enableMailboxWarmup,
  disableMailboxWarmup,
} from "./sequencer.service";

import { buildSequencer, buildMailbox } from "@/test-utils";

const sequencerRepo = require("@/repositories/sequencer.repository") as {
  findSequencerById: jest.Mock<any>;
  findGlobalSequencers: jest.Mock<any>;
  findActiveSequencersForCustomer: jest.Mock<any>;
  createSequencer: jest.Mock<any>;
  updateSequencer: jest.Mock<any>;
  deleteSequencer: jest.Mock<any>;
  findSequencerMailbox: jest.Mock<any>;
  createSequencerMailbox: jest.Mock<any>;
  deleteSequencerMailboxByPair: jest.Mock<any>;
  updateSequencerMailboxStatus: jest.Mock<any>;
  findSequencerMailboxesBySequencer: jest.Mock<any>;
  findSequencerMailboxesByMailbox: jest.Mock<any>;
  updateSequencerMailboxHealth: jest.Mock<any>;
};

const mailboxRepo = require("@/repositories/mailbox.repository") as {
  findMailboxById: jest.Mock<any>;
};

const tagRepo = require("@/repositories/tag.repository") as {
  findTagsByIds: jest.Mock<any>;
};

const providers = require("@/services/sequencer-providers") as {
  getProvider: jest.Mock<any>;
};

const warmupOverrides = require("@/services/warmup-overrides.service") as {
  resolveWarmupConfig: jest.Mock<any>;
  toIncomingConfig: jest.Mock<any>;
  persistWarmupOverrides: jest.Mock<any>;
};

const warmupStrategy = require("@/services/warmup-strategy.service") as {
  toWarmupConfig: jest.Mock<any>;
  resolveProviderTagIds: jest.Mock<any>;
};

const ctdGuard = require("@/services/sequencer-providers/ctd-guard") as {
  guardCtdConfig: jest.Mock<any>;
  enforceCtdConfig: jest.Mock<any>;
  extractEmailDomain: jest.Mock<any>;
};

const USER_ID = "user_1";

const mockProvider = {
  validateApiKey: jest.fn<any>(async () => ({ success: true })),
  addMailbox: jest.fn<any>(async () => ({ success: true, data: { providerAccountId: "acc_1" } })),
  removeMailbox: jest.fn<any>(async () => ({ success: true })),
  startWarmup: jest.fn<any>(async () => ({ success: true })),
  pauseWarmup: jest.fn<any>(async () => ({ success: true })),
  getAccount: jest.fn<any>(async () => ({
    success: true,
    data: { email: "test@example.com", status: 1, warmup_status: 1, warmup_score: 85, daily_limit: 50 },
  })),
  updateWarmupSettings: jest.fn<any>(async () => ({ success: true })),
  registerWebhook: jest.fn<any>(async () => ({ success: true, data: { id: "wh_1" } })),
  deleteWebhook: jest.fn<any>(async () => ({ success: true })),
  getWarmupAnalytics: jest.fn<any>(async () => ({ success: true, data: [] })),
  trackingSubdomain: "track",
  trackingCnameTarget: "tracking.instantly.ai",
};

describe("SequencerService Deep", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    providers.getProvider.mockReturnValue(mockProvider);
  });

  // ─── autoConnectMailbox ─────────────────────────────────────────────────

  describe("autoConnectMailbox", () => {
    it("should connect to global and customer sequencers", async () => {
      const globalSeq = buildSequencer({ id: "global_1", status: "ACTIVE" });
      const customerSeq = buildSequencer({ id: "cust_1", status: "ACTIVE" });

      sequencerRepo.findGlobalSequencers.mockResolvedValue([globalSeq]);
      sequencerRepo.findActiveSequencersForCustomer.mockResolvedValue([customerSeq]);

      // For connectMailboxToSequencer calls inside:
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: null,
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
        smtpUsername: null, smtpPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });

      await autoConnectMailbox("mb_1", "customer_1", USER_ID);

      expect(sequencerRepo.findGlobalSequencers).toHaveBeenCalledWith(USER_ID);
      expect(sequencerRepo.findActiveSequencersForCustomer).toHaveBeenCalledWith("customer_1", USER_ID);
    });

    it("should do nothing when no global or customer sequencers exist", async () => {
      sequencerRepo.findGlobalSequencers.mockResolvedValue([]);
      sequencerRepo.findActiveSequencersForCustomer.mockResolvedValue([]);

      await autoConnectMailbox("mb_1", "customer_1", USER_ID);

      expect(mockProvider.addMailbox).not.toHaveBeenCalled();
    });
  });

  // ─── getMailboxProviderAccount ──────────────────────────────────────────

  describe("getMailboxProviderAccount", () => {
    it("should get provider account info for connected mailbox", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);

      const result = await getMailboxProviderAccount("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.getAccount).toHaveBeenCalledWith("key", "acc_1");
    });

    it("should fail if mailbox has no sequencer links", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([]);

      const result = await getMailboxProviderAccount("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toContain("not connected");
    });

    it("should fall back to mailboxId when providerAccountId is null", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: null,
          mailboxId: "mb_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);

      await getMailboxProviderAccount("mb_1", USER_ID);

      expect(mockProvider.getAccount).toHaveBeenCalledWith("key", "mb_1");
    });
  });

  // ─── getMailboxWarmupAnalytics ──────────────────────────────────────────

  describe("getMailboxWarmupAnalytics", () => {
    it("should fetch warmup analytics for connected mailbox", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      mockProvider.getWarmupAnalytics.mockResolvedValue({
        success: true,
        data: [{ email: "test@example.com", date: "2026-02-20", sent: 10, landed_inbox: 8, landed_spam: 1, replied: 1, health_score: 80 }],
      });

      const result = await getMailboxWarmupAnalytics("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(1);
    });

    it("should fail if no sequencer links", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([]);

      const result = await getMailboxWarmupAnalytics("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toContain("not connected");
    });

    it("should fail if sequencer not found", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(null);

      const result = await getMailboxWarmupAnalytics("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Sequencer not found.");
    });
  });

  // ─── updateMailboxWarmupConfig ──────────────────────────────────────────

  describe("updateMailboxWarmupConfig", () => {
    const configData = {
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
      tagIds: ["tag_1"],
    };

    it("should update warmup config on provider", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      warmupOverrides.persistWarmupOverrides.mockResolvedValue(undefined);
      warmupOverrides.toIncomingConfig.mockReturnValue(configData);
      tagRepo.findTagsByIds.mockResolvedValue([{ id: "tag_1", label: "Tag1", providerIds: [] }]);
      warmupStrategy.resolveProviderTagIds.mockReturnValue(["pt_1"]);
      warmupStrategy.toWarmupConfig.mockReturnValue({ limit: 30 });
      ctdGuard.extractEmailDomain.mockReturnValue("example.com");
      ctdGuard.enforceCtdConfig.mockResolvedValue({ success: true, data: { limit: 30 } });

      const result = await updateMailboxWarmupConfig("mb_1", USER_ID, configData);

      expect(result.success).toBe(true);
      expect(warmupOverrides.persistWarmupOverrides).toHaveBeenCalled();
      expect(mockProvider.startWarmup).toHaveBeenCalled();
    });

    it("should fail if no sequencer links", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([]);

      const result = await updateMailboxWarmupConfig("mb_1", USER_ID, configData);

      expect(result.success).toBe(false);
      expect(result.error).toContain("not connected");
    });

    it("should fail if sequencer not found", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(null);

      const result = await updateMailboxWarmupConfig("mb_1", USER_ID, configData);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Sequencer not found.");
    });

    it("should fail if CTD enforcement fails", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      warmupOverrides.persistWarmupOverrides.mockResolvedValue(undefined);
      warmupOverrides.toIncomingConfig.mockReturnValue(configData);
      tagRepo.findTagsByIds.mockResolvedValue([]);
      warmupStrategy.resolveProviderTagIds.mockReturnValue([]);
      warmupStrategy.toWarmupConfig.mockReturnValue({ limit: 30 });
      ctdGuard.extractEmailDomain.mockReturnValue("example.com");
      ctdGuard.enforceCtdConfig.mockResolvedValue({ success: false, error: "CTD not configured" });

      const result = await updateMailboxWarmupConfig("mb_1", USER_ID, configData);

      expect(result.success).toBe(false);
      expect(result.error).toBe("CTD not configured");
    });

    it("should handle empty tagIds", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      warmupOverrides.persistWarmupOverrides.mockResolvedValue(undefined);
      warmupOverrides.toIncomingConfig.mockReturnValue({ ...configData, tagIds: undefined });
      warmupStrategy.resolveProviderTagIds.mockReturnValue([]);
      warmupStrategy.toWarmupConfig.mockReturnValue({ limit: 30 });
      ctdGuard.extractEmailDomain.mockReturnValue("example.com");
      ctdGuard.enforceCtdConfig.mockResolvedValue({ success: true, data: null });

      const result = await updateMailboxWarmupConfig("mb_1", USER_ID, { ...configData, tagIds: undefined });

      expect(result.success).toBe(true);
      expect(tagRepo.findTagsByIds).not.toHaveBeenCalled();
    });
  });

  // ─── retryMailboxOnProvider ─────────────────────────────────────────────

  describe("retryMailboxOnProvider", () => {
    it("should retry connection by removing and re-adding mailbox", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: null,
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
        smtpUsername: null, smtpPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.removeMailbox).toHaveBeenCalledWith("test-api-key-123", "acc_1");
      expect(mockProvider.addMailbox).toHaveBeenCalled();
      expect(sequencerRepo.updateSequencerMailboxHealth).toHaveBeenCalledWith("sm_1", "HEALTHY", null);
    });

    it("should fail if no sequencer links", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([]);

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toContain("not connected");
    });

    it("should fail if sequencer not found", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(null);

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Sequencer not found.");
    });

    it("should fail if mailbox not found", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      mailboxRepo.findMailboxById.mockResolvedValue(null);

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Mailbox not found.");
    });

    it("should mark UNHEALTHY if re-add fails", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: null,
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
        smtpUsername: null, smtpPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);
      mockProvider.addMailbox.mockResolvedValue({ success: false, error: "Provider error" });

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(sequencerRepo.updateSequencerMailboxHealth).toHaveBeenCalledWith(
        "sm_1",
        "UNHEALTHY",
        expect.stringContaining("Provider error"),
      );
    });

    it("should handle remove failure gracefully (ignore errors)", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: null,
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
        smtpUsername: null, smtpPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);
      mockProvider.removeMailbox.mockRejectedValueOnce(new Error("Remove failed"));
      mockProvider.addMailbox.mockResolvedValueOnce({ success: true, data: { providerAccountId: "acc_new" } });

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      // Should still succeed because remove failure is non-fatal
      expect(result.success).toBe(true);
    });
  });

  // ─── setMailboxHealthStatus ─────────────────────────────────────────────

  describe("setMailboxHealthStatus", () => {
    it("should set health status on first link", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        { id: "sm_1" },
      ]);
      sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);

      const result = await setMailboxHealthStatus("mb_1", "HEALTHY" as never);

      expect(result.success).toBe(true);
      expect(sequencerRepo.updateSequencerMailboxHealth).toHaveBeenCalledWith("sm_1", "HEALTHY", undefined);
    });

    it("should set health status with reason", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        { id: "sm_1" },
      ]);
      sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);

      const result = await setMailboxHealthStatus("mb_1", "UNHEALTHY" as never, "Login failed");

      expect(result.success).toBe(true);
      expect(sequencerRepo.updateSequencerMailboxHealth).toHaveBeenCalledWith("sm_1", "UNHEALTHY", "Login failed");
    });

    it("should fail if no sequencer links", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([]);

      const result = await setMailboxHealthStatus("mb_1", "HEALTHY" as never);

      expect(result.success).toBe(false);
      expect(result.error).toContain("not connected");
    });
  });

  // ─── editSequencer edge cases ───────────────────────────────────────────

  describe("editSequencer edge cases", () => {
    it("should fail re-validation if new API key is invalid", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(
        buildSequencer({ id: "seq_1", apiKey: "old-key" }),
      );
      mockProvider.validateApiKey.mockResolvedValue({ success: false, error: "Invalid" });

      const result = await editSequencer("seq_1", USER_ID, { apiKey: "new-bad-key" });

      expect(result.success).toBe(false);
      expect(result.error).toContain("Invalid");
    });

    it("should not re-validate if apiKey is same as existing", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(
        buildSequencer({ id: "seq_1", apiKey: "same-key" }),
      );
      sequencerRepo.updateSequencer.mockResolvedValue(undefined);

      const result = await editSequencer("seq_1", USER_ID, { apiKey: "same-key", name: "Updated" });

      expect(result.success).toBe(true);
      expect(mockProvider.validateApiKey).not.toHaveBeenCalled();
    });
  });

  // ─── removeSequencer edge cases ─────────────────────────────────────────

  describe("removeSequencer edge cases", () => {
    it("should skip mailbox removal when providerAccountId is null", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(
        buildSequencer({ id: "seq_1" }),
      );
      sequencerRepo.findSequencerMailboxesBySequencer.mockResolvedValue([
        { id: "sm_1", providerAccountId: null },
      ]);
      sequencerRepo.deleteSequencer.mockResolvedValue(undefined);

      const result = await removeSequencer("seq_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.removeMailbox).not.toHaveBeenCalled();
    });

    it("should handle webhook cleanup failure gracefully", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(
        buildSequencer({ id: "seq_1", webhookId: "wh_1" } as never),
      );
      sequencerRepo.findSequencerMailboxesBySequencer.mockResolvedValue([]);
      sequencerRepo.deleteSequencer.mockResolvedValue(undefined);
      mockProvider.deleteWebhook.mockRejectedValue(new Error("Webhook error"));

      const result = await removeSequencer("seq_1", USER_ID);

      expect(result.success).toBe(true);
      expect(sequencerRepo.deleteSequencer).toHaveBeenCalledWith("seq_1");
    });
  });

  // ─── connectMailboxToSequencer edge cases ───────────────────────────────

  describe("connectMailboxToSequencer edge cases", () => {
    it("should handle already-existed account with warmup on", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: null,
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
        smtpUsername: null, smtpPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "acc_1", alreadyExisted: true, warmupStatus: 1 },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "MANUAL" as never, USER_ID);

      expect(result.success).toBe(true);
      expect(sequencerRepo.createSequencerMailbox).toHaveBeenCalledWith(
        expect.objectContaining({ warmupStatus: "WARMING" }),
      );
    });

    it("should handle inaccessible account (different workspace)", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        virtualProfile: { firstName: "Jane", lastName: "Smith" },
        appPassword: null,
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
        smtpUsername: null, smtpPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "acc_1", inaccessible: true },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "MANUAL" as never, USER_ID);

      expect(result.success).toBe(true);
      expect(sequencerRepo.createSequencerMailbox).toHaveBeenCalledWith(
        expect.objectContaining({ warmupStatus: "WARMING" }),
      );
    });

    it("should fail if provider addMailbox fails", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: null,
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
        smtpUsername: null, smtpPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({ success: false, error: "Provider error" });

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "MANUAL" as never, USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toContain("Provider error");
    });
  });

  // ─── enableMailboxWarmup edge cases ─────────────────────────────────────

  describe("enableMailboxWarmup edge cases", () => {
    it("should fail if no warmup config resolved", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      mailboxRepo.findMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1", emailAddress: "test@e.com" }));
      warmupOverrides.resolveWarmupConfig.mockResolvedValue(null);

      const result = await enableMailboxWarmup("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toContain("No warmup strategy");
    });

    it("should fail if mailbox not found", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      mailboxRepo.findMailboxById.mockResolvedValue(null);

      const result = await enableMailboxWarmup("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Mailbox not found.");
    });

    it("should fail if sequencer not found", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(null);

      const result = await enableMailboxWarmup("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Sequencer not found.");
    });
  });

  // ─── disableMailboxWarmup edge cases ────────────────────────────────────

  describe("disableMailboxWarmup edge cases", () => {
    it("should fail if sequencer not found", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(null);

      const result = await disableMailboxWarmup("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Sequencer not found.");
    });

    it("should use empty string when providerAccountId is falsy", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: null,
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      sequencerRepo.updateSequencerMailboxStatus.mockResolvedValue(undefined);

      const result = await disableMailboxWarmup("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.pauseWarmup).toHaveBeenCalledWith("test-api-key-123", "");
    });
  });

  // ─── disconnectMailboxFromSequencer edge cases ──────────────────────────

  describe("disconnectMailboxFromSequencer edge cases", () => {
    it("should skip provider removeMailbox when no providerAccountId", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue({
        id: "sm_1",
        providerAccountId: null,
      });
      sequencerRepo.deleteSequencerMailboxByPair.mockResolvedValue(undefined);

      const { disconnectMailboxFromSequencer } = require("./sequencer.service");
      const result = await disconnectMailboxFromSequencer("mb_1", "seq_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.removeMailbox).not.toHaveBeenCalled();
    });

    it("should fail if link not found", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);

      const { disconnectMailboxFromSequencer } = require("./sequencer.service");
      const result = await disconnectMailboxFromSequencer("mb_1", "seq_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toContain("not connected");
    });
  });
});
