/**
 * Sequencer Service Tests — User Flow Steps C & I: Setup Sequencer + Connect Mailbox
 *
 * Breaking Point Analysis:
 * - sequencer.repository: CRUD + mailbox link operations
 * - mailbox.repository: findMailboxById
 * - tag.repository: findTagsByIds
 * - sequencer-providers: getProvider, provider.validateApiKey, addMailbox, removeMailbox, etc.
 * - warmup services: toWarmupConfig, resolveProviderTagIds, persistWarmupOverrides, resolveWarmupConfig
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
    OTHER: { smtpHost: "smtp.other.com", smtpPort: 587, imapHost: "imap.other.com", imapPort: 993 },
  },
  getMailPassword: jest.fn((_provider: string, password: string, appPassword: string | null) => appPassword ?? password),
}));
jest.mock("@/lib/constants", () => ({
  WEBHOOK_BASE_URL: "https://test.coldbirds.com",
  WEBHOOK_ROUTES: { INSTANTLY: "/api/webhooks/instantly" },
}));

import {
  addSequencer,
  editSequencer,
  removeSequencer,
  revalidateSequencer,
  connectMailboxToSequencer,
  disconnectMailboxFromSequencer,
  autoConnectMailbox,
  enableMailboxWarmup,
  disableMailboxWarmup,
  getMailboxProviderAccount,
  getMailboxWarmupAnalytics,
  updateMailboxWarmupConfig,
  retryMailboxOnProvider,
  setMailboxHealthStatus,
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

const providers = require("@/services/sequencer-providers") as {
  getProvider: jest.Mock<any>;
};

const warmupOverrides = require("@/services/warmup-overrides.service") as {
  resolveWarmupConfig: jest.Mock<any>;
  persistWarmupOverrides: jest.Mock<any>;
  toIncomingConfig: jest.Mock<any>;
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

const tagRepo = require("@/repositories/tag.repository") as {
  findTagsByIds: jest.Mock<any>;
};

const USER_ID = "user_1";

// Mock provider instance
const mockProvider = {
  validateApiKey: jest.fn<any>(async () => ({ success: true })),
  addMailbox: jest.fn<any>(async () => ({ success: true, data: { accountId: "acc_1" } })),
  removeMailbox: jest.fn<any>(async () => ({ success: true })),
  startWarmup: jest.fn<any>(async () => ({ success: true })),
  pauseWarmup: jest.fn<any>(async () => ({ success: true })),
  getAccount: jest.fn<any>(async () => ({ success: true, data: {} })),
  updateWarmupSettings: jest.fn<any>(async () => ({ success: true })),
  registerWebhook: jest.fn<any>(async () => ({ success: true, data: { id: "wh_1" } })),
  deleteWebhook: jest.fn<any>(async () => ({ success: true })),
  getWarmupAnalytics: jest.fn<any>(async () => ({ success: true, data: [] })),
  trackingSubdomain: "track",
  trackingCnameTarget: "tracking.instantly.ai",
};

describe("SequencerService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    providers.getProvider.mockReturnValue(mockProvider);
    // Restore default implementations that may be overridden by individual tests
    mockProvider.validateApiKey.mockResolvedValue({ success: true });
    mockProvider.startWarmup.mockResolvedValue({ success: true });
    mockProvider.pauseWarmup.mockResolvedValue({ success: true });
    mockProvider.addMailbox.mockResolvedValue({ success: true, data: { accountId: "acc_1" } });
    mockProvider.removeMailbox.mockResolvedValue({ success: true });
  });

  // ─── Add Sequencer ─────────────────────────────────────────────────────────

  describe("addSequencer", () => {
    it("should create sequencer with valid API key and register webhook", async () => {
      sequencerRepo.createSequencer.mockResolvedValue(buildSequencer({ id: "seq_new" }));
      sequencerRepo.updateSequencer.mockResolvedValue(undefined);

      const result = await addSequencer(USER_ID, {
        name: "My Instantly",
        type: "INSTANTLY" as never,
        apiKey: "valid-api-key-12345",
        isGlobal: true,
      });

      expect(result.success).toBe(true);
      expect(mockProvider.validateApiKey).toHaveBeenCalledWith("valid-api-key-12345");
      expect(sequencerRepo.createSequencer).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "My Instantly",
          type: "INSTANTLY",
          apiKey: "valid-api-key-12345",
          isGlobal: true,
          userId: USER_ID,
          status: "ACTIVE",
        }),
      );
      expect(mockProvider.registerWebhook).toHaveBeenCalled();
    });

    it("should fail if API key validation fails", async () => {
      mockProvider.validateApiKey.mockResolvedValue({ success: false, error: "Invalid API key" });

      const result = await addSequencer(USER_ID, {
        name: "Bad Sequencer",
        type: "INSTANTLY" as never,
        apiKey: "bad-key",
        isGlobal: true,
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("API key");
      expect(sequencerRepo.createSequencer).not.toHaveBeenCalled();
    });

    it("should still succeed if webhook registration fails (non-fatal)", async () => {
      sequencerRepo.createSequencer.mockResolvedValue(buildSequencer({ id: "seq_new" }));
      mockProvider.registerWebhook.mockRejectedValue(new Error("Webhook failed"));

      const result = await addSequencer(USER_ID, {
        name: "Sequencer",
        type: "INSTANTLY" as never,
        apiKey: "valid-key-12345",
        isGlobal: true,
      });

      expect(result.success).toBe(true);
    });
  });

  // ─── Edit Sequencer ────────────────────────────────────────────────────────

  describe("editSequencer", () => {
    it("should update sequencer name without re-validating key", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(
        buildSequencer({ id: "seq_1", apiKey: "existing-key" }),
      );
      sequencerRepo.updateSequencer.mockResolvedValue(undefined);

      const result = await editSequencer("seq_1", USER_ID, { name: "Renamed" });

      expect(result.success).toBe(true);
      expect(mockProvider.validateApiKey).not.toHaveBeenCalled();
    });

    it("should re-validate if API key changes", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(
        buildSequencer({ id: "seq_1", apiKey: "old-key" }),
      );
      sequencerRepo.updateSequencer.mockResolvedValue(undefined);

      const result = await editSequencer("seq_1", USER_ID, { apiKey: "new-key-12345" });

      expect(result.success).toBe(true);
      expect(mockProvider.validateApiKey).toHaveBeenCalledWith("new-key-12345");
    });

    it("should fail if sequencer not found", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(null);

      const result = await editSequencer("nonexistent", USER_ID, { name: "X" });

      expect(result.success).toBe(false);
      expect(result.error).toBe("Sequencer not found.");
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

  // ─── Remove Sequencer ──────────────────────────────────────────────────────

  describe("removeSequencer", () => {
    it("should remove sequencer, cleanup linked mailboxes and webhook", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(
        buildSequencer({ id: "seq_1", type: "INSTANTLY" }),
      );
      sequencerRepo.findSequencerMailboxesBySequencer.mockResolvedValue([
        { id: "sm_1", providerAccountId: "acc_1" },
        { id: "sm_2", providerAccountId: "acc_2" },
      ]);
      sequencerRepo.deleteSequencer.mockResolvedValue(undefined);

      const result = await removeSequencer("seq_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.removeMailbox).toHaveBeenCalledTimes(2);
      expect(sequencerRepo.deleteSequencer).toHaveBeenCalledWith("seq_1");
    });

    it("should fail if sequencer not found", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(null);

      const result = await removeSequencer("nonexistent", USER_ID);

      expect(result.success).toBe(false);
    });
  });

  // ─── Revalidate Sequencer ──────────────────────────────────────────────────

  describe("revalidateSequencer", () => {
    it("should set status to ACTIVE when key is valid", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      sequencerRepo.updateSequencer.mockResolvedValue(undefined);

      const result = await revalidateSequencer("seq_1", USER_ID);

      expect(result.success).toBe(true);
      expect(sequencerRepo.updateSequencer).toHaveBeenCalledWith(
        "seq_1",
        expect.objectContaining({ status: "ACTIVE" }),
      );
    });

    it("should set status to INVALID when key fails", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      mockProvider.validateApiKey.mockResolvedValue({ success: false });
      sequencerRepo.updateSequencer.mockResolvedValue(undefined);

      const result = await revalidateSequencer("seq_1", USER_ID);

      expect(result.success).toBe(true);
      expect(sequencerRepo.updateSequencer).toHaveBeenCalledWith(
        "seq_1",
        expect.objectContaining({ status: "INVALID" }),
      );
    });

    it("should fail if sequencer not found", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(null);

      const result = await revalidateSequencer("nonexistent", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Sequencer not found.");
    });
  });

  // ─── Connect Mailbox to Sequencer ──────────────────────────────────────────

  describe("connectMailboxToSequencer", () => {
    it("should connect mailbox to sequencer via provider", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: "app-pass",
        imapHost: null,
        imapPort: null,
        imapUsername: null,
        imapPassword: null,
        smtpUsername: null,
        smtpPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(
        buildSequencer({ id: "seq_1", status: "ACTIVE" }),
      );
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      sequencerRepo.createSequencerMailbox.mockResolvedValue({});

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "AUTO" as never, USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.addMailbox).toHaveBeenCalled();
      expect(sequencerRepo.createSequencerMailbox).toHaveBeenCalled();
    });

    it("should skip warmup start when provider reports already existed with warmup on", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: "app-pass",
        imapHost: null,
        imapPort: null,
        imapUsername: null,
        imapPassword: null,
        smtpUsername: null,
        smtpPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(
        buildSequencer({ id: "seq_1", status: "ACTIVE" }),
      );
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "user@test.com", alreadyExisted: true, warmupStatus: 1 },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "AUTO" as never, USER_ID);

      expect(result.success).toBe(true);
      expect(sequencerRepo.createSequencerMailbox).toHaveBeenCalledWith(
        expect.objectContaining({ warmupStatus: "WARMING" }),
      );
      expect(mockProvider.startWarmup).not.toHaveBeenCalled();
    });

    it("should skip warmup start when provider reports account is inaccessible", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: "app-pass",
        imapHost: null,
        imapPort: null,
        imapUsername: null,
        imapPassword: null,
        smtpUsername: null,
        smtpPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(
        buildSequencer({ id: "seq_1", status: "ACTIVE" }),
      );
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "user@test.com", inaccessible: true },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "AUTO" as never, USER_ID);

      expect(result.success).toBe(true);
      expect(sequencerRepo.createSequencerMailbox).toHaveBeenCalledWith(
        expect.objectContaining({ warmupStatus: "WARMING" }),
      );
      expect(mockProvider.startWarmup).not.toHaveBeenCalled();
    });

    it("should fail if mailbox not found", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(null);

      const result = await connectMailboxToSequencer("nonexistent", "seq_1", "AUTO" as never, USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Mailbox not found.");
    });

    it("should fail if sequencer not found", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(buildMailbox());
      sequencerRepo.findSequencerById.mockResolvedValue(null);

      const result = await connectMailboxToSequencer("mb_1", "nonexistent", "AUTO" as never, USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Sequencer not found.");
    });

    it("should fail if sequencer is not active", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(buildMailbox());
      sequencerRepo.findSequencerById.mockResolvedValue(
        buildSequencer({ status: "INVALID" }),
      );

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "AUTO" as never, USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toContain("not active");
    });

    it("should fail if already connected", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(buildMailbox());
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue({ id: "existing_link" });

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "AUTO" as never, USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toContain("already connected");
    });
  });

  // ─── Disconnect Mailbox ────────────────────────────────────────────────────

  describe("disconnectMailboxFromSequencer", () => {
    it("should disconnect mailbox and remove from provider", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue({
        id: "sm_1",
        providerAccountId: "acc_1",
      });
      sequencerRepo.deleteSequencerMailboxByPair.mockResolvedValue(undefined);

      const result = await disconnectMailboxFromSequencer("mb_1", "seq_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.removeMailbox).toHaveBeenCalled();
      expect(sequencerRepo.deleteSequencerMailboxByPair).toHaveBeenCalledWith("seq_1", "mb_1");
    });
  });

  // ─── Enable / Disable Warmup ───────────────────────────────────────────────

  describe("enableMailboxWarmup", () => {
    it("should enable warmup on connected sequencer", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      mailboxRepo.findMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1", emailAddress: "test@example.com" }));
      warmupOverrides.resolveWarmupConfig.mockResolvedValue({ dailyWarmupLimit: 20 });
      warmupStrategy.toWarmupConfig.mockReturnValue({ limit: 20 });
      ctdGuard.extractEmailDomain.mockReturnValue("example.com");
      ctdGuard.guardCtdConfig.mockResolvedValue({ success: true, data: { limit: 20 } });
      sequencerRepo.updateSequencerMailboxStatus.mockResolvedValue(undefined);

      const result = await enableMailboxWarmup("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.startWarmup).toHaveBeenCalled();
    });
  });

  describe("disableMailboxWarmup", () => {
    it("should disable warmup on connected sequencer", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          warmupStatus: "ACTIVE",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      sequencerRepo.updateSequencerMailboxStatus.mockResolvedValue(undefined);

      const result = await disableMailboxWarmup("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.pauseWarmup).toHaveBeenCalled();
    });

    it("should fail if no sequencer links exist", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([]);

      const result = await disableMailboxWarmup("mb_1", USER_ID);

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

      const result = await disableMailboxWarmup("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Sequencer not found.");
    });

    it("should use empty string when providerAccountId is null", async () => {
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

    it("should not update status when pauseWarmup fails", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      mockProvider.pauseWarmup.mockResolvedValue({ success: false, error: "Cannot pause" });

      const result = await disableMailboxWarmup("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(sequencerRepo.updateSequencerMailboxStatus).not.toHaveBeenCalled();
    });
  });

  // ─── addSequencer — webhook branch ────────────────────────────────────────

  describe("addSequencer — webhook branches", () => {
    it("should warn when webhook returns success but no id", async () => {
      sequencerRepo.createSequencer.mockResolvedValue(buildSequencer({ id: "seq_new" }));
      mockProvider.registerWebhook.mockResolvedValue({ success: true, data: {} });

      const result = await addSequencer(USER_ID, {
        name: "Seq",
        type: "INSTANTLY" as never,
        apiKey: "key-12345",
        isGlobal: true,
      });

      expect(result.success).toBe(true);
      // updateSequencer should NOT have been called for webhookId since there's no id
      expect(sequencerRepo.updateSequencer).not.toHaveBeenCalled();
    });

    it("should handle webhook success with null data (optional chain branch)", async () => {
      sequencerRepo.createSequencer.mockResolvedValue(buildSequencer({ id: "seq_new" }));
      mockProvider.registerWebhook.mockResolvedValue({ success: true });

      const result = await addSequencer(USER_ID, {
        name: "Seq",
        type: "INSTANTLY" as never,
        apiKey: "key-12345",
        isGlobal: true,
      });

      expect(result.success).toBe(true);
      expect(sequencerRepo.updateSequencer).not.toHaveBeenCalled();
    });

    it("should warn when webhook returns failure", async () => {
      sequencerRepo.createSequencer.mockResolvedValue(buildSequencer({ id: "seq_new" }));
      mockProvider.registerWebhook.mockResolvedValue({ success: false, error: "Webhook error" });

      const result = await addSequencer(USER_ID, {
        name: "Seq",
        type: "INSTANTLY" as never,
        apiKey: "key-12345",
        isGlobal: true,
      });

      expect(result.success).toBe(true);
    });

    it("should use fallback error when validation fails with no error message", async () => {
      mockProvider.validateApiKey.mockResolvedValue({ success: false });

      const result = await addSequencer(USER_ID, {
        name: "Seq",
        type: "INSTANTLY" as never,
        apiKey: "bad",
        isGlobal: true,
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("API key validation failed.");
    });

    it("should handle webhook success:true but data is null", async () => {
      sequencerRepo.createSequencer.mockResolvedValue(buildSequencer({ id: "seq_new" }));
      mockProvider.registerWebhook.mockResolvedValue({ success: true, data: null });

      const result = await addSequencer(USER_ID, {
        name: "My Seq",
        type: "INSTANTLY" as never,
        apiKey: "valid-key-12345",
        isGlobal: true,
      });

      expect(result.success).toBe(true);
      expect(sequencerRepo.updateSequencer).not.toHaveBeenCalled();
    });
  });

  // ─── editSequencer — re-validation fail branch ────────────────────────────

  describe("editSequencer — re-validation failure", () => {
    it("should fail when new API key validation fails", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(
        buildSequencer({ id: "seq_1", apiKey: "old-key" }),
      );
      mockProvider.validateApiKey.mockResolvedValue({ success: false, error: "Bad key" });

      const result = await editSequencer("seq_1", USER_ID, { apiKey: "new-bad-key" });

      expect(result.success).toBe(false);
      expect(result.error).toContain("Bad key");
    });

    it("should use fallback error when re-validation fails with no error", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(
        buildSequencer({ id: "seq_1", apiKey: "old-key" }),
      );
      mockProvider.validateApiKey.mockResolvedValue({ success: false });

      const result = await editSequencer("seq_1", USER_ID, { apiKey: "new-bad-key" });

      expect(result.success).toBe(false);
      expect(result.error).toBe("API key validation failed.");
    });
  });

  // ─── removeSequencer — additional branches ────────────────────────────────

  describe("removeSequencer — additional branches", () => {
    it("should skip removal for links without providerAccountId", async () => {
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

    it("should still succeed when webhook cleanup throws", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(
        buildSequencer({ id: "seq_1", webhookId: "wh_1" } as Record<string, unknown>),
      );
      sequencerRepo.findSequencerMailboxesBySequencer.mockResolvedValue([]);
      mockProvider.deleteWebhook.mockRejectedValueOnce(new Error("Cleanup failed"));
      sequencerRepo.deleteSequencer.mockResolvedValue(undefined);

      const result = await removeSequencer("seq_1", USER_ID);

      expect(result.success).toBe(true);
      expect(sequencerRepo.deleteSequencer).toHaveBeenCalledWith("seq_1");
    });

    it("should delete webhook when present", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(
        buildSequencer({ id: "seq_1", webhookId: "wh_1" } as Record<string, unknown>),
      );
      sequencerRepo.findSequencerMailboxesBySequencer.mockResolvedValue([]);
      sequencerRepo.deleteSequencer.mockResolvedValue(undefined);

      const result = await removeSequencer("seq_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.deleteWebhook).toHaveBeenCalledWith("test-api-key-123", "wh_1");
    });
  });

  // ─── connectMailboxToSequencer — addMailbox failure ────────────────────────

  describe("connectMailboxToSequencer — startWarmupForLink coverage", () => {
    // Helper to flush all pending promises + timers
    const flushAsyncTimers = async () => {
      for (let i = 0; i < 10; i++) {
        jest.advanceTimersByTime(30_000);
        await Promise.resolve();
      }
    };

    const connectMailbox = () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: "app-pass",
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
        smtpUsername: null, smtpPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      sequencerRepo.updateSequencerMailboxStatus.mockResolvedValue(undefined);
      return mailbox;
    };

    it("should start warmup successfully on first retry attempt", async () => {
      jest.useFakeTimers();
      connectMailbox();
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "user@test.com" },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });
      warmupOverrides.resolveWarmupConfig.mockResolvedValue({ dailyWarmupLimit: 20 });
      warmupStrategy.toWarmupConfig.mockReturnValue({ limit: 20 });
      ctdGuard.extractEmailDomain.mockReturnValue("test.com");
      ctdGuard.guardCtdConfig.mockResolvedValue({ success: true, data: { limit: 20 } });
      mockProvider.startWarmup.mockResolvedValue({ success: true });

      await connectMailboxToSequencer("mb_1", "seq_1", "AUTO" as never, USER_ID);
      await flushAsyncTimers();

      expect(mockProvider.startWarmup).toHaveBeenCalled();
      expect(sequencerRepo.updateSequencerMailboxStatus).toHaveBeenCalledWith(
        "sm_1", "WARMING", expect.any(Date),
      );
      jest.useRealTimers();
    });

    it("should mark FAILED after all retry attempts exhausted", async () => {
      jest.useFakeTimers();
      connectMailbox();
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "user@test.com" },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });
      warmupOverrides.resolveWarmupConfig.mockResolvedValue({ dailyWarmupLimit: 20 });
      warmupStrategy.toWarmupConfig.mockReturnValue({ limit: 20 });
      ctdGuard.extractEmailDomain.mockReturnValue("test.com");
      ctdGuard.guardCtdConfig.mockResolvedValue({ success: true, data: { limit: 20 } });
      mockProvider.startWarmup.mockResolvedValue({ success: false, error: "Not ready" });

      await connectMailboxToSequencer("mb_1", "seq_1", "AUTO" as never, USER_ID);
      await flushAsyncTimers();

      // All 4 attempts fail (0..3)
      expect(mockProvider.startWarmup).toHaveBeenCalledTimes(4);
      expect(sequencerRepo.updateSequencerMailboxStatus).toHaveBeenCalledWith(
        "sm_1", "FAILED",
      );
      jest.useRealTimers();
    });

    it("should return early when resolveWarmupConfig returns null", async () => {
      jest.useFakeTimers();
      connectMailbox();
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "user@test.com" },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });
      warmupOverrides.resolveWarmupConfig.mockResolvedValue(null);

      await connectMailboxToSequencer("mb_1", "seq_1", "AUTO" as never, USER_ID);
      await flushAsyncTimers();

      expect(mockProvider.startWarmup).not.toHaveBeenCalled();
      jest.useRealTimers();
    });

    it("should use warmupConfig when guardCtdConfig returns null data", async () => {
      jest.useFakeTimers();
      connectMailbox();
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "user@test.com" },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });
      warmupOverrides.resolveWarmupConfig.mockResolvedValue({ dailyWarmupLimit: 20 });
      warmupStrategy.toWarmupConfig.mockReturnValue({ limit: 20 });
      ctdGuard.extractEmailDomain.mockReturnValue("test.com");
      ctdGuard.guardCtdConfig.mockResolvedValue({ success: true, data: null });
      mockProvider.startWarmup.mockResolvedValue({ success: true });

      await connectMailboxToSequencer("mb_1", "seq_1", "AUTO" as never, USER_ID);
      await flushAsyncTimers();

      expect(mockProvider.startWarmup).toHaveBeenCalledWith(
        "test-api-key-123", "user@test.com", { limit: 20 },
      );
      jest.useRealTimers();
    });

    it("should retry warmup and eventually succeed on second attempt", async () => {
      jest.useFakeTimers();
      connectMailbox();
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "acc_1" },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });
      warmupOverrides.resolveWarmupConfig.mockResolvedValue({ dailyWarmupLimit: 20 });
      warmupStrategy.toWarmupConfig.mockReturnValue({ limit: 20 });
      ctdGuard.extractEmailDomain.mockReturnValue("example.com");
      ctdGuard.guardCtdConfig.mockResolvedValue({ success: true, data: null });
      sequencerRepo.updateSequencerMailboxStatus.mockResolvedValue(undefined);

      mockProvider.startWarmup
        .mockResolvedValueOnce({ success: false, error: "Not ready" })
        .mockResolvedValueOnce({ success: true });

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "AUTO" as never, USER_ID);
      expect(result.success).toBe(true);

      await jest.advanceTimersByTimeAsync(5_000);
      expect(mockProvider.startWarmup).toHaveBeenCalledTimes(1);

      await jest.advanceTimersByTimeAsync(10_000);
      expect(mockProvider.startWarmup).toHaveBeenCalledTimes(2);

      expect(sequencerRepo.updateSequencerMailboxStatus).toHaveBeenCalledWith(
        "sm_1",
        "WARMING",
        expect.any(Date),
      );
      jest.useRealTimers();
    });

    it("should exit startWarmupForLink early when providerAccountId is undefined", async () => {
      jest.useFakeTimers();
      connectMailbox();
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: undefined },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "AUTO" as never, USER_ID);
      expect(result.success).toBe(true);

      await jest.advanceTimersByTimeAsync(30_000);

      expect(mockProvider.startWarmup).not.toHaveBeenCalled();
      jest.useRealTimers();
    });
  });

  describe("connectMailboxToSequencer — addMailbox failure", () => {
    it("should fail when provider addMailbox fails", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: "app-pass",
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
        smtpUsername: null, smtpPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({ success: false, error: "Provider error" });

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "AUTO" as never, USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toContain("Provider error");
    });

    it("should use fallback error when addMailbox fails with no error message", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: "app-pass",
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
        smtpUsername: null, smtpPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({ success: false });

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "AUTO" as never, USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to add mailbox to provider.");
    });
  });

  // ─── connectMailboxToSequencer — smtpConfig ?? branch coverage ────────────

  describe("connectMailboxToSequencer — smtpConfig branch coverage", () => {
    it("should use custom mailbox SMTP/IMAP fields when set (left side of ??)", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: "app-pass",
        smtpHost: "custom-smtp.example.com",
        smtpPort: 465,
        smtpUsername: "custom-user",
        smtpPassword: "custom-smtp-pass",
        imapHost: "custom-imap.example.com",
        imapPort: 994,
        imapUsername: "custom-imap-user",
        imapPassword: "custom-imap-pass",
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({ success: true, data: { providerAccountId: "acc" } });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });
      warmupOverrides.resolveWarmupConfig.mockResolvedValue(null);

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "AUTO" as never, USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.addMailbox).toHaveBeenCalledWith(
        "test-api-key-123",
        "mailbox@example.com",
        "John",
        "Doe",
        expect.objectContaining({
          smtpHost: "custom-smtp.example.com",
          smtpPort: 465,
          smtpUsername: "custom-user",
          smtpPassword: "custom-smtp-pass",
          imapHost: "custom-imap.example.com",
          imapPort: 994,
          imapUsername: "custom-imap-user",
          imapPassword: "custom-imap-pass",
        }),
      );
    });

    it("should use MICROSOFT365 provider code", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "MICROSOFT365" }),
        virtualProfile: { firstName: "Jane", lastName: "Smith" },
        appPassword: null,
        smtpHost: null, smtpPort: null, smtpUsername: null, smtpPassword: null,
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({ success: true, data: {} });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });
      warmupOverrides.resolveWarmupConfig.mockResolvedValue(null);

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "AUTO" as never, USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.addMailbox).toHaveBeenCalledWith(
        expect.anything(), expect.anything(), expect.anything(), expect.anything(),
        expect.objectContaining({ providerCode: 3 }),
      );
    });

    it("should use fallback providerCode 1 for unknown provider type", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "OTHER" }),
        virtualProfile: { firstName: "Jane", lastName: "Smith" },
        appPassword: null,
        smtpHost: null, smtpPort: null, smtpUsername: null, smtpPassword: null,
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({ success: true, data: {} });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });
      warmupOverrides.resolveWarmupConfig.mockResolvedValue(null);

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "AUTO" as never, USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.addMailbox).toHaveBeenCalledWith(
        expect.anything(), expect.anything(), expect.anything(), expect.anything(),
        expect.objectContaining({ providerCode: 1 }),
      );
    });

    it("should use fallback empty string when both passwords are null", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        password: null,
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: null,
        smtpHost: null, smtpPort: null, smtpUsername: null, smtpPassword: null,
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({ success: true, data: {} });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });
      warmupOverrides.resolveWarmupConfig.mockResolvedValue(null);

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "AUTO" as never, USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.addMailbox).toHaveBeenCalledWith(
        expect.anything(), expect.anything(), expect.anything(), expect.anything(),
        expect.objectContaining({ smtpPassword: "", imapPassword: "" }),
      );
    });

    it("should evaluate warmupStatus ?? 0 when alreadyExisted without warmupStatus", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: "app-pass",
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
        smtpUsername: null, smtpPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      // alreadyExisted is true but no warmupStatus → warmupStatus ?? 0 = 0 < 1 → not skipped
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "user@test.com", alreadyExisted: true },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });
      warmupOverrides.resolveWarmupConfig.mockResolvedValue(null);

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "AUTO" as never, USER_ID);

      expect(result.success).toBe(true);
      // warmupStatus should be PENDING since alreadyExisted=true but no warmup running
      expect(sequencerRepo.createSequencerMailbox).toHaveBeenCalledWith(
        expect.objectContaining({ warmupStatus: "PENDING" }),
      );
    });

    it("should pass undefined smtpConfig when provider not in PROVIDER_MAIL_CONFIG", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "SMTP" }),
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: null,
        smtpHost: null, smtpPort: null, smtpUsername: null, smtpPassword: null,
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({ success: true, data: {} });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });
      warmupOverrides.resolveWarmupConfig.mockResolvedValue(null);

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "AUTO" as never, USER_ID);

      expect(result.success).toBe(true);
      // smtpConfig should be undefined (no SMTP provider config entry)
      expect(mockProvider.addMailbox).toHaveBeenCalledWith(
        "test-api-key-123", "mailbox@example.com", "John", "Doe", undefined,
      );
    });

    it("should handle addResult with no data property", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: "app-pass",
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
        smtpUsername: null, smtpPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({ success: true });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "AUTO" as never, USER_ID);

      expect(result.success).toBe(true);
      // providerAccountId should be undefined since there's no data
      expect(sequencerRepo.createSequencerMailbox).toHaveBeenCalledWith(
        expect.objectContaining({ providerAccountId: undefined, warmupStatus: "PENDING" }),
      );
    });

    it("should handle null data on addResult (data?.providerAccountId)", async () => {
      jest.useFakeTimers();
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE", emailAddress: "test@example.com" }),
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: null,
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
        smtpHost: null, smtpPort: null, smtpUsername: null, smtpPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: null,
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "AUTO" as never, USER_ID);

      expect(result.success).toBe(true);
      expect(sequencerRepo.createSequencerMailbox).toHaveBeenCalledWith(
        expect.objectContaining({
          warmupStatus: "PENDING",
          providerAccountId: undefined,
        }),
      );

      await jest.advanceTimersByTimeAsync(30_000);
      jest.useRealTimers();
    });
  });

  // ─── disconnectMailboxFromSequencer — additional branches ─────────────────

  describe("disconnectMailboxFromSequencer — additional branches", () => {
    it("should fail if sequencer not found", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(null);

      const result = await disconnectMailboxFromSequencer("mb_1", "seq_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Sequencer not found.");
    });

    it("should fail if link not found", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);

      const result = await disconnectMailboxFromSequencer("mb_1", "seq_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toContain("not connected");
    });

    it("should skip provider removal when no providerAccountId", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue({ id: "sm_1", providerAccountId: null });
      sequencerRepo.deleteSequencerMailboxByPair.mockResolvedValue(undefined);

      const result = await disconnectMailboxFromSequencer("mb_1", "seq_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.removeMailbox).not.toHaveBeenCalled();
    });
  });

  // ─── autoConnectMailbox ───────────────────────────────────────────────────

  describe("autoConnectMailbox", () => {
    it("should connect to all global and customer sequencers", async () => {
      sequencerRepo.findGlobalSequencers.mockResolvedValue([
        buildSequencer({ id: "g1", status: "ACTIVE" }),
      ]);
      sequencerRepo.findActiveSequencersForCustomer.mockResolvedValue([
        buildSequencer({ id: "c1", status: "ACTIVE" }),
      ]);
      // For connectMailboxToSequencer internals
      mailboxRepo.findMailboxById.mockResolvedValue({
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: "app-pass",
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
        smtpUsername: null, smtpPassword: null,
      });
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });
      mockProvider.addMailbox.mockResolvedValue({ success: true, data: { providerAccountId: "acc" } });
      warmupOverrides.resolveWarmupConfig.mockResolvedValue({ dailyWarmupLimit: 20 });
      warmupStrategy.toWarmupConfig.mockReturnValue({ limit: 20 });
      ctdGuard.extractEmailDomain.mockReturnValue("example.com");
      ctdGuard.guardCtdConfig.mockResolvedValue({ success: true, data: { limit: 20 } });

      await autoConnectMailbox("mb_1", "cust_1", USER_ID);

      // Should attempt connect for both global and customer sequencers
      expect(mockProvider.addMailbox).toHaveBeenCalledTimes(2);
    });

    it("should do nothing when no global or customer sequencers exist", async () => {
      sequencerRepo.findGlobalSequencers.mockResolvedValue([]);
      sequencerRepo.findActiveSequencersForCustomer.mockResolvedValue([]);

      await autoConnectMailbox("mb_1", "customer_1", USER_ID);

      expect(mockProvider.addMailbox).not.toHaveBeenCalled();
    });
  });

  // ─── enableMailboxWarmup — additional branches ────────────────────────────

  describe("enableMailboxWarmup — additional branches", () => {
    it("should fail if no links exist", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([]);

      const result = await enableMailboxWarmup("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toContain("not connected");
    });

    it("should fail if sequencer not found", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        { id: "sm_1", providerAccountId: "acc_1", sequencer: { id: "seq_1" } },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(null);

      const result = await enableMailboxWarmup("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Sequencer not found.");
    });

    it("should fail if mailbox not found", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        { id: "sm_1", providerAccountId: "acc_1", sequencer: { id: "seq_1" } },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      mailboxRepo.findMailboxById.mockResolvedValue(null);

      const result = await enableMailboxWarmup("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Mailbox not found.");
    });

    it("should fail if no warmup config found", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        { id: "sm_1", providerAccountId: "acc_1", sequencer: { id: "seq_1" } },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      mailboxRepo.findMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1", emailAddress: "test@example.com" }));
      warmupOverrides.resolveWarmupConfig.mockResolvedValue(null);

      const result = await enableMailboxWarmup("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toContain("warmup strategy");
    });

    it("should use emailAddress as fallback when providerAccountId is null", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        { id: "sm_1", providerAccountId: null, sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" } },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      mailboxRepo.findMailboxById.mockResolvedValue(
        buildMailbox({ id: "mb_1", emailAddress: "test@example.com" }),
      );
      warmupOverrides.resolveWarmupConfig.mockResolvedValue({ dailyWarmupLimit: 20 });
      warmupStrategy.toWarmupConfig.mockReturnValue({ limit: 20 });
      ctdGuard.extractEmailDomain.mockReturnValue("example.com");
      ctdGuard.guardCtdConfig.mockResolvedValue({ success: true, data: { limit: 20 } });
      sequencerRepo.updateSequencerMailboxStatus.mockResolvedValue(undefined);

      const result = await enableMailboxWarmup("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.startWarmup).toHaveBeenCalledWith("test-api-key-123", "test@example.com", { limit: 20 });
    });

    it("should use warmupConfig when guardCtdConfig returns null data", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        { id: "sm_1", providerAccountId: "acc_1", sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" } },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      mailboxRepo.findMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1", emailAddress: "test@example.com" }));
      warmupOverrides.resolveWarmupConfig.mockResolvedValue({ dailyWarmupLimit: 20 });
      warmupStrategy.toWarmupConfig.mockReturnValue({ limit: 20 });
      ctdGuard.extractEmailDomain.mockReturnValue("example.com");
      ctdGuard.guardCtdConfig.mockResolvedValue({ success: true, data: null });
      sequencerRepo.updateSequencerMailboxStatus.mockResolvedValue(undefined);

      const result = await enableMailboxWarmup("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.startWarmup).toHaveBeenCalledWith("test-api-key-123", "acc_1", { limit: 20 });
    });

    it("should not update status when startWarmup fails", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      mailboxRepo.findMailboxById.mockResolvedValue(
        buildMailbox({ id: "mb_1", emailAddress: "test@example.com" }),
      );
      warmupOverrides.resolveWarmupConfig.mockResolvedValue({ dailyWarmupLimit: 20 });
      warmupStrategy.toWarmupConfig.mockReturnValue({ limit: 20 });
      ctdGuard.extractEmailDomain.mockReturnValue("example.com");
      ctdGuard.guardCtdConfig.mockResolvedValue({ success: true, data: { limit: 20 } });
      mockProvider.startWarmup.mockResolvedValue({ success: false, error: "Failed" });

      const result = await enableMailboxWarmup("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(sequencerRepo.updateSequencerMailboxStatus).not.toHaveBeenCalled();
    });
  });

  // ─── getMailboxProviderAccount ────────────────────────────────────────────

  describe("getMailboxProviderAccount", () => {
    it("should return provider account info for a connected mailbox", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          mailboxId: "mb_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      mockProvider.getAccount.mockResolvedValue({ success: true, data: { email: "test@example.com" } });

      const result = await getMailboxProviderAccount("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.getAccount).toHaveBeenCalledWith("key", "acc_1");
    });

    it("should fail if no links exist", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([]);

      const result = await getMailboxProviderAccount("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toContain("not connected");
    });

    it("should use mailboxId when providerAccountId is null", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: null,
          mailboxId: "mb_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      mockProvider.getAccount.mockResolvedValue({ success: true, data: {} });

      const result = await getMailboxProviderAccount("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.getAccount).toHaveBeenCalledWith("key", "mb_1");
    });
  });

  // ─── getMailboxWarmupAnalytics ────────────────────────────────────────────

  describe("getMailboxWarmupAnalytics", () => {
    it("should return warmup analytics for connected mailbox", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      mockProvider.getWarmupAnalytics.mockResolvedValue({ success: true, data: [{ date: "2026-02-20" }] });

      const result = await getMailboxWarmupAnalytics("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.getWarmupAnalytics).toHaveBeenCalled();
    });

    it("should fail if no links exist", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([]);

      const result = await getMailboxWarmupAnalytics("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toContain("not connected");
    });

    it("should fail if sequencer not found", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        { id: "sm_1", providerAccountId: "acc_1", sequencer: { id: "seq_1" } },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(null);

      const result = await getMailboxWarmupAnalytics("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Sequencer not found.");
    });

    it("should use empty string when providerAccountId is null", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: null,
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      mockProvider.getWarmupAnalytics.mockResolvedValue({ success: true, data: [] });

      const result = await getMailboxWarmupAnalytics("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.getWarmupAnalytics).toHaveBeenCalledWith("test-api-key-123", [""]);
    });
  });

  // ─── updateMailboxWarmupConfig ────────────────────────────────────────────

  describe("updateMailboxWarmupConfig", () => {
    const warmupData = {
      dailyWarmupLimit: 30,
      incrementPerDay: 3,
      disableSlowRamp: false,
      openRate: 50,
      replyRate: 30,
      spamProtection: 50,
      markImportant: 1,
      weekdaysOnly: false,
      readEmulation: true,
      warmCustomTrackingDomain: false,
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
      warmupOverrides.toIncomingConfig.mockReturnValue(warmupData);
      tagRepo.findTagsByIds.mockResolvedValue([]);
      warmupStrategy.resolveProviderTagIds.mockReturnValue([]);
      warmupStrategy.toWarmupConfig.mockReturnValue({ limit: 30 });
      ctdGuard.extractEmailDomain.mockReturnValue("example.com");
      ctdGuard.enforceCtdConfig.mockResolvedValue({ success: true, data: { limit: 30 } });

      const result = await updateMailboxWarmupConfig("mb_1", USER_ID, warmupData);

      expect(result.success).toBe(true);
      expect(warmupOverrides.persistWarmupOverrides).toHaveBeenCalled();
      expect(mockProvider.startWarmup).toHaveBeenCalled();
    });

    it("should fail if no links exist", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([]);

      const result = await updateMailboxWarmupConfig("mb_1", USER_ID, warmupData);

      expect(result.success).toBe(false);
      expect(result.error).toContain("not connected");
    });

    it("should fail if sequencer not found", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        { id: "sm_1", providerAccountId: "acc_1", sequencer: { id: "seq_1" } },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(null);

      const result = await updateMailboxWarmupConfig("mb_1", USER_ID, warmupData);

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
      warmupOverrides.toIncomingConfig.mockReturnValue(warmupData);
      tagRepo.findTagsByIds.mockResolvedValue([]);
      warmupStrategy.resolveProviderTagIds.mockReturnValue([]);
      warmupStrategy.toWarmupConfig.mockReturnValue({ limit: 30 });
      ctdGuard.extractEmailDomain.mockReturnValue("example.com");
      ctdGuard.enforceCtdConfig.mockResolvedValue({ success: false, error: "CTD not configured" });

      const result = await updateMailboxWarmupConfig("mb_1", USER_ID, warmupData);

      expect(result.success).toBe(false);
      expect(result.error).toBe("CTD not configured");
    });

    it("should handle tagIds and resolve provider tags", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      warmupOverrides.persistWarmupOverrides.mockResolvedValue(undefined);
      warmupOverrides.toIncomingConfig.mockReturnValue(warmupData);
      tagRepo.findTagsByIds.mockResolvedValue([{ id: "tag_1", name: "Test" }]);
      warmupStrategy.resolveProviderTagIds.mockReturnValue(["provider_tag_1"]);
      warmupStrategy.toWarmupConfig.mockReturnValue({ limit: 30, tagIds: ["provider_tag_1"] });
      ctdGuard.extractEmailDomain.mockReturnValue("example.com");
      ctdGuard.enforceCtdConfig.mockResolvedValue({ success: true, data: null });

      const result = await updateMailboxWarmupConfig("mb_1", USER_ID, {
        ...warmupData,
        tagIds: ["tag_1"],
      });

      expect(result.success).toBe(true);
      expect(tagRepo.findTagsByIds).toHaveBeenCalledWith(["tag_1"]);
    });

    it("should use warmupConfig when enforceCtdConfig returns null data", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      warmupOverrides.persistWarmupOverrides.mockResolvedValue(undefined);
      warmupOverrides.toIncomingConfig.mockReturnValue(warmupData);
      tagRepo.findTagsByIds.mockResolvedValue([]);
      warmupStrategy.resolveProviderTagIds.mockReturnValue([]);
      warmupStrategy.toWarmupConfig.mockReturnValue({ limit: 30 });
      ctdGuard.extractEmailDomain.mockReturnValue("example.com");
      ctdGuard.enforceCtdConfig.mockResolvedValue({ success: true, data: null });

      const result = await updateMailboxWarmupConfig("mb_1", USER_ID, warmupData);

      expect(result.success).toBe(true);
      expect(mockProvider.startWarmup).toHaveBeenCalledWith("test-api-key-123", "acc_1", { limit: 30 });
    });

    it("should use empty string when providerAccountId is null", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: null,
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      warmupOverrides.persistWarmupOverrides.mockResolvedValue(undefined);
      warmupOverrides.toIncomingConfig.mockReturnValue(warmupData);
      tagRepo.findTagsByIds.mockResolvedValue([]);
      warmupStrategy.resolveProviderTagIds.mockReturnValue([]);
      warmupStrategy.toWarmupConfig.mockReturnValue({ limit: 30 });
      ctdGuard.extractEmailDomain.mockReturnValue("example.com");
      ctdGuard.enforceCtdConfig.mockResolvedValue({ success: true, data: { limit: 30 } });

      const result = await updateMailboxWarmupConfig("mb_1", USER_ID, warmupData);

      expect(result.success).toBe(true);
      expect(mockProvider.startWarmup).toHaveBeenCalledWith("test-api-key-123", "", { limit: 30 });
    });

    it("should handle undefined tagIds", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      warmupOverrides.persistWarmupOverrides.mockResolvedValue(undefined);
      warmupOverrides.toIncomingConfig.mockReturnValue({ ...warmupData, tagIds: undefined });
      warmupStrategy.resolveProviderTagIds.mockReturnValue([]);
      warmupStrategy.toWarmupConfig.mockReturnValue({ limit: 30 });
      ctdGuard.extractEmailDomain.mockReturnValue("example.com");
      ctdGuard.enforceCtdConfig.mockResolvedValue({ success: true, data: null });

      const result = await updateMailboxWarmupConfig("mb_1", USER_ID, { ...warmupData, tagIds: undefined });

      expect(result.success).toBe(true);
      expect(tagRepo.findTagsByIds).not.toHaveBeenCalled();
    });
  });

  // ─── retryMailboxOnProvider ───────────────────────────────────────────────

  describe("retryMailboxOnProvider", () => {
    it("should retry by removing and re-adding mailbox to provider", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE", emailAddress: "test@example.com" }),
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: "app-pass",
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
        smtpUsername: null, smtpPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);
      mockProvider.removeMailbox.mockResolvedValue({ success: true });
      mockProvider.addMailbox.mockResolvedValue({ success: true, data: { providerAccountId: "new_acc" } });

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.removeMailbox).toHaveBeenCalled();
      expect(mockProvider.addMailbox).toHaveBeenCalled();
      // Should be HEALTHY after success
      expect(sequencerRepo.updateSequencerMailboxHealth).toHaveBeenCalledWith("sm_1", "HEALTHY", null);
    });

    it("should fail if no links exist", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([]);

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toContain("not connected");
    });

    it("should fail if sequencer not found", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        { id: "sm_1", providerAccountId: "acc_1", sequencer: { id: "seq_1" } },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(null);

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Sequencer not found.");
    });

    it("should fail if mailbox not found", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        { id: "sm_1", providerAccountId: "acc_1", sequencer: { id: "seq_1" } },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      mailboxRepo.findMailboxById.mockResolvedValue(null);

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Mailbox not found.");
    });

    it("should mark UNHEALTHY when re-add fails", async () => {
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
        appPassword: "app-pass",
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
        smtpUsername: null, smtpPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);
      mockProvider.addMailbox.mockResolvedValue({ success: false, error: "Provider rejected" });

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toContain("Provider rejected");
      expect(sequencerRepo.updateSequencerMailboxHealth).toHaveBeenCalledWith(
        "sm_1", "UNHEALTHY", expect.stringContaining("Provider rejected"),
      );
    });

    it("should ignore removal error for old account", async () => {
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
        appPassword: "app-pass",
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
        smtpUsername: null, smtpPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);
      mockProvider.removeMailbox.mockRejectedValue(new Error("Already removed"));
      mockProvider.addMailbox.mockResolvedValue({ success: true, data: {} });

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      expect(result.success).toBe(true);
    });

    it("should skip removal when providerAccountId is null", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: null,
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: "app-pass",
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
        smtpUsername: null, smtpPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);
      mockProvider.addMailbox.mockResolvedValue({ success: true, data: {} });

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.removeMailbox).not.toHaveBeenCalled();
    });

    it("should handle mailbox without virtualProfile (use empty names)", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: null,
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        virtualProfile: null,
        appPassword: "app-pass",
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
        smtpUsername: null, smtpPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);
      mockProvider.addMailbox.mockResolvedValue({ success: true, data: {} });

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.addMailbox).toHaveBeenCalledWith(
        "test-api-key-123",
        "mailbox@example.com",
        "",
        "",
        expect.anything(),
      );
    });

    it("should use custom SMTP/IMAP fields when set (left side of ??)", async () => {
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
        appPassword: "app-pass",
        smtpHost: "custom-smtp.example.com",
        smtpPort: 465,
        smtpUsername: "custom-user",
        smtpPassword: "custom-smtp-pass",
        imapHost: "custom-imap.example.com",
        imapPort: 994,
        imapUsername: "custom-imap-user",
        imapPassword: "custom-imap-pass",
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);
      mockProvider.addMailbox.mockResolvedValue({ success: true, data: {} });

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.addMailbox).toHaveBeenCalledWith(
        expect.anything(), expect.anything(), expect.anything(), expect.anything(),
        expect.objectContaining({
          smtpHost: "custom-smtp.example.com",
          smtpPort: 465,
          smtpUsername: "custom-user",
          smtpPassword: "custom-smtp-pass",
          imapHost: "custom-imap.example.com",
          imapPort: 994,
          imapUsername: "custom-imap-user",
          imapPassword: "custom-imap-pass",
        }),
      );
    });

    it("should pass undefined smtpConfig when provider not in PROVIDER_MAIL_CONFIG", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: null,
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "SMTP" }),
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: null,
        smtpHost: null, smtpPort: null, smtpUsername: null, smtpPassword: null,
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);
      mockProvider.addMailbox.mockResolvedValue({ success: true, data: {} });

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.addMailbox).toHaveBeenCalledWith(
        "test-api-key-123", "mailbox@example.com", "John", "Doe", undefined,
      );
    });

    it("should use fallback empty string when both passwords are null (retry)", async () => {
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
        password: null,
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: null,
        smtpHost: null, smtpPort: null, smtpUsername: null, smtpPassword: null,
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);
      mockProvider.addMailbox.mockResolvedValue({ success: true, data: {} });

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.addMailbox).toHaveBeenCalledWith(
        expect.anything(), expect.anything(), expect.anything(), expect.anything(),
        expect.objectContaining({ smtpPassword: "", imapPassword: "" }),
      );
    });

    it("should use fallback providerCode 1 for unknown provider in retry", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "OTHER" }),
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: null,
        smtpHost: null, smtpPort: null, smtpUsername: null, smtpPassword: null,
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);
      mockProvider.addMailbox.mockResolvedValue({ success: true, data: {} });

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.addMailbox).toHaveBeenCalledWith(
        expect.anything(), expect.anything(), expect.anything(), expect.anything(),
        expect.objectContaining({ providerCode: 1 }),
      );
    });

    it("should use fallback error when addMailbox fails with no error msg", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: null,
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE" }),
        virtualProfile: { firstName: "J", lastName: "D" },
        appPassword: "app-pass",
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
        smtpUsername: null, smtpPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);
      mockProvider.addMailbox.mockResolvedValue({ success: false });

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to re-add mailbox to provider.");
    });

    it("should handle MICROSOFT365 provider with correct SMTP config", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "MICROSOFT365", emailAddress: "test@example.com" }),
        virtualProfile: { firstName: "John", lastName: "Doe" },
        appPassword: null,
        imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
        smtpHost: null, smtpPort: null, smtpUsername: null, smtpPassword: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.addMailbox).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(String),
        "John",
        "Doe",
        expect.objectContaining({
          smtpHost: "smtp.office365.com",
          imapHost: "outlook.office365.com",
          providerCode: 3,
        }),
      );
    });
  });

  // ─── setMailboxHealthStatus ───────────────────────────────────────────────

  describe("setMailboxHealthStatus", () => {
    it("should update health status for connected mailbox", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        { id: "sm_1" },
      ]);
      sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);

      const result = await setMailboxHealthStatus("mb_1", "UNHEALTHY" as never, "Manual check");

      expect(result.success).toBe(true);
      expect(sequencerRepo.updateSequencerMailboxHealth).toHaveBeenCalledWith("sm_1", "UNHEALTHY", "Manual check");
    });

    it("should fail if no links exist", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([]);

      const result = await setMailboxHealthStatus("mb_1", "HEALTHY" as never);

      expect(result.success).toBe(false);
      expect(result.error).toContain("not connected");
    });

    it("should set HEALTHY status without reason", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        { id: "sm_1" },
      ]);
      sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);

      const result = await setMailboxHealthStatus("mb_1", "HEALTHY" as never);

      expect(result.success).toBe(true);
      expect(sequencerRepo.updateSequencerMailboxHealth).toHaveBeenCalledWith("sm_1", "HEALTHY", undefined);
    });
  });
});
