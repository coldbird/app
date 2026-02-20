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

const providers = require("@/services/sequencer-providers") as {
  getProvider: jest.Mock<any>;
};

const warmupOverrides = require("@/services/warmup-overrides.service") as {
  resolveWarmupConfig: jest.Mock<any>;
};

const warmupStrategy = require("@/services/warmup-strategy.service") as {
  toWarmupConfig: jest.Mock<any>;
};

const ctdGuard = require("@/services/sequencer-providers/ctd-guard") as {
  guardCtdConfig: jest.Mock<any>;
  extractEmailDomain: jest.Mock<any>;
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
  });
});
