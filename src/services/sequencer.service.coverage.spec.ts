/**
 * Sequencer Service Coverage Tests — Targets ALL remaining uncovered statements,
 * branches, and functions for 100% coverage.
 *
 * Uncovered lines: 67-68, 123, 271-273, 296-324, 356-357, 396-397
 * Uncovered branches: 67 branches across ?? fallbacks, if/else, ternaries, etc.
 *
 * This file covers:
 * - addSequencer: webhook registration returns unsuccessful (else branch, L67-68)
 * - addSequencer: API key validation fails with no error (null ?? fallback)
 * - editSequencer: API key validation fails with no error (null ?? fallback)
 * - removeSequencer: webhook delete SUCCESS path (L122-123)
 * - connectMailboxToSequencer: full warmup start path (triggers startWarmupForLink)
 * - connectMailboxToSequencer: warmup retry failures (all retries exhaust)
 * - connectMailboxToSequencer: no providerAccountId (startWarmupForLink early return)
 * - connectMailboxToSequencer: no warmup config (startWarmupForLink exits)
 * - connectMailboxToSequencer: unknown provider (smtpConfig undefined)
 * - connectMailboxToSequencer: custom SMTP/IMAP overrides on mailbox
 * - connectMailboxToSequencer: addResult.error undefined (fallback)
 * - connectMailboxToSequencer: MICROSOFT365 provider code branch
 * - connectMailboxToSequencer: unknown provider code ?? 1 fallback
 * - enableMailboxWarmup: no links (L356-357)
 * - enableMailboxWarmup: startWarmup fails (result.success false)
 * - enableMailboxWarmup: ctdGuard.data null (fallback to warmupConfig)
 * - disableMailboxWarmup: no links (L396-397)
 * - disableMailboxWarmup: pauseWarmup fails (result.success false)
 * - disableMailboxWarmup: providerAccountId truthy
 * - getMailboxWarmupAnalytics: providerAccountId null (fallback to "")
 * - retryMailboxOnProvider: no providerAccountId (skip remove)
 * - retryMailboxOnProvider: addResult.error undefined (fallback messages)
 * - retryMailboxOnProvider: virtualProfile undefined
 * - retryMailboxOnProvider: MICROSOFT365 provider
 * - retryMailboxOnProvider: custom smtp/imap overrides
 * - retryMailboxOnProvider: unknown provider (smtpConfig undefined)
 * - updateMailboxWarmupConfig: ctdResult.data null (fallback)
 */

import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";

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
  addSequencer,
  editSequencer,
  removeSequencer,
  revalidateSequencer,
  connectMailboxToSequencer,
  disconnectMailboxFromSequencer,
  enableMailboxWarmup,
  disableMailboxWarmup,
  getMailboxWarmupAnalytics,
  updateMailboxWarmupConfig,
  retryMailboxOnProvider,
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
  getAccount: jest.fn<any>(async () => ({ success: true, data: {} })),
  updateWarmupSettings: jest.fn<any>(async () => ({ success: true })),
  registerWebhook: jest.fn<any>(async () => ({ success: true, data: { id: "wh_1" } })),
  deleteWebhook: jest.fn<any>(async () => ({ success: true })),
  getWarmupAnalytics: jest.fn<any>(async () => ({ success: true, data: [] })),
  trackingSubdomain: "track",
  trackingCnameTarget: "tracking.instantly.ai",
};

/** Helper to build a mailbox with all fields needed by connect/retry */
function fullMailbox(overrides: Record<string, unknown> = {}) {
  return {
    ...buildMailbox({ id: "mb_1", provider: "GSUITE", emailAddress: "test@example.com" }),
    virtualProfile: { firstName: "John", lastName: "Doe" },
    appPassword: null,
    imapHost: null,
    imapPort: null,
    imapUsername: null,
    imapPassword: null,
    smtpHost: null,
    smtpPort: null,
    smtpUsername: null,
    smtpPassword: null,
    ...overrides,
  };
}

describe("SequencerService Coverage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    providers.getProvider.mockReturnValue(mockProvider);
    mockProvider.validateApiKey.mockResolvedValue({ success: true });
    mockProvider.addMailbox.mockResolvedValue({ success: true, data: { providerAccountId: "acc_1" } });
    mockProvider.startWarmup.mockResolvedValue({ success: true });
    mockProvider.pauseWarmup.mockResolvedValue({ success: true });
    mockProvider.registerWebhook.mockResolvedValue({ success: true, data: { id: "wh_1" } });
    mockProvider.deleteWebhook.mockResolvedValue({ success: true });
  });

  // ─── addSequencer branch coverage ────────────────────────────────────────

  describe("addSequencer — branch coverage", () => {
    it("should log warning when webhook registration returns success:false (L67-68 else branch)", async () => {
      sequencerRepo.createSequencer.mockResolvedValue(buildSequencer({ id: "seq_new" }));
      mockProvider.registerWebhook.mockResolvedValue({ success: false, error: "Rate limited" });

      const result = await addSequencer(USER_ID, {
        name: "My Seq",
        type: "INSTANTLY" as never,
        apiKey: "valid-key-12345",
        isGlobal: true,
      });

      expect(result.success).toBe(true);
      // Webhook failed but sequencer is still created — non-fatal
      expect(sequencerRepo.updateSequencer).not.toHaveBeenCalled();
    });

    it("should log warning when webhook registration returns success:true but no data.id", async () => {
      sequencerRepo.createSequencer.mockResolvedValue(buildSequencer({ id: "seq_new" }));
      mockProvider.registerWebhook.mockResolvedValue({ success: true, data: {} });

      const result = await addSequencer(USER_ID, {
        name: "My Seq",
        type: "INSTANTLY" as never,
        apiKey: "valid-key-12345",
        isGlobal: true,
      });

      expect(result.success).toBe(true);
      // data.id is undefined, so we enter the else branch
      expect(sequencerRepo.updateSequencer).not.toHaveBeenCalled();
    });

    it("should log warning when webhook registration returns success:true but data is null", async () => {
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

    it("should use fallback error when API key validation fails with no error message", async () => {
      mockProvider.validateApiKey.mockResolvedValue({ success: false });

      const result = await addSequencer(USER_ID, {
        name: "Bad Seq",
        type: "INSTANTLY" as never,
        apiKey: "bad-key-123",
        isGlobal: true,
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("API key validation failed.");
    });
  });

  // ─── editSequencer branch coverage ───────────────────────────────────────

  describe("editSequencer — branch coverage", () => {
    it("should use fallback error when re-validation fails with no error message", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(
        buildSequencer({ id: "seq_1", apiKey: "old-key" }),
      );
      mockProvider.validateApiKey.mockResolvedValue({ success: false });

      const result = await editSequencer("seq_1", USER_ID, { apiKey: "new-key-12345" });

      expect(result.success).toBe(false);
      expect(result.error).toBe("API key validation failed.");
    });
  });

  // ─── removeSequencer — webhook delete success path (L122-123) ───────────

  describe("removeSequencer — webhook success path", () => {
    it("should successfully delete webhook when webhookId exists and delete succeeds (L122-123)", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(
        buildSequencer({ id: "seq_1", webhookId: "wh_1" } as never),
      );
      sequencerRepo.findSequencerMailboxesBySequencer.mockResolvedValue([]);
      sequencerRepo.deleteSequencer.mockResolvedValue(undefined);
      mockProvider.deleteWebhook.mockResolvedValue({ success: true });

      const result = await removeSequencer("seq_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.deleteWebhook).toHaveBeenCalledWith("test-api-key-123", "wh_1");
      expect(sequencerRepo.deleteSequencer).toHaveBeenCalledWith("seq_1");
    });
  });

  // ─── connectMailboxToSequencer — warmup start path (L271-324) ────────────

  describe("connectMailboxToSequencer — warmup start (startWarmupForLink)", () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it("should trigger startWarmupForLink and succeed on first attempt (L296-316)", async () => {
      const mailbox = fullMailbox();
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "acc_1", alreadyExisted: false },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });
      warmupOverrides.resolveWarmupConfig.mockResolvedValue({ dailyWarmupLimit: 20 });
      warmupStrategy.toWarmupConfig.mockReturnValue({ limit: 20 });
      ctdGuard.extractEmailDomain.mockReturnValue("example.com");
      ctdGuard.guardCtdConfig.mockResolvedValue({ success: true, data: { limit: 20 } });
      sequencerRepo.updateSequencerMailboxStatus.mockResolvedValue(undefined);

      // connectMailboxToSequencer fires startWarmupForLink in background
      const result = await connectMailboxToSequencer("mb_1", "seq_1", "MANUAL" as never, USER_ID);
      expect(result.success).toBe(true);
      expect(sequencerRepo.createSequencerMailbox).toHaveBeenCalledWith(
        expect.objectContaining({ warmupStatus: "PENDING" }),
      );

      // Advance through the first retry delay (5000ms)
      await jest.advanceTimersByTimeAsync(5_000);

      // startWarmup should succeed on first attempt
      expect(mockProvider.startWarmup).toHaveBeenCalledTimes(1);
      expect(sequencerRepo.updateSequencerMailboxStatus).toHaveBeenCalledWith(
        "sm_1",
        "WARMING",
        expect.any(Date),
      );
    });

    it("should retry warmup and eventually succeed on second attempt", async () => {
      const mailbox = fullMailbox();
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "acc_1" },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });
      warmupOverrides.resolveWarmupConfig.mockResolvedValue({ dailyWarmupLimit: 20 });
      warmupStrategy.toWarmupConfig.mockReturnValue({ limit: 20 });
      ctdGuard.extractEmailDomain.mockReturnValue("example.com");
      ctdGuard.guardCtdConfig.mockResolvedValue({ success: true, data: null }); // data null -> fallback to warmupConfig
      sequencerRepo.updateSequencerMailboxStatus.mockResolvedValue(undefined);

      // First attempt fails, second succeeds
      mockProvider.startWarmup
        .mockResolvedValueOnce({ success: false, error: "Not ready" })
        .mockResolvedValueOnce({ success: true });

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "MANUAL" as never, USER_ID);
      expect(result.success).toBe(true);

      // First delay: 5000ms
      await jest.advanceTimersByTimeAsync(5_000);
      expect(mockProvider.startWarmup).toHaveBeenCalledTimes(1);

      // Second delay: 10000ms
      await jest.advanceTimersByTimeAsync(10_000);
      expect(mockProvider.startWarmup).toHaveBeenCalledTimes(2);

      expect(sequencerRepo.updateSequencerMailboxStatus).toHaveBeenCalledWith(
        "sm_1",
        "WARMING",
        expect.any(Date),
      );
    });

    it("should exhaust all retries and mark as FAILED (L318-324)", async () => {
      const mailbox = fullMailbox();
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "acc_1" },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });
      warmupOverrides.resolveWarmupConfig.mockResolvedValue({ dailyWarmupLimit: 20 });
      warmupStrategy.toWarmupConfig.mockReturnValue({ limit: 20 });
      ctdGuard.extractEmailDomain.mockReturnValue("example.com");
      ctdGuard.guardCtdConfig.mockResolvedValue({ success: true, data: { limit: 20 } });
      sequencerRepo.updateSequencerMailboxStatus.mockResolvedValue(undefined);

      // All attempts fail
      mockProvider.startWarmup.mockResolvedValue({ success: false, error: "Still not ready" });

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "MANUAL" as never, USER_ID);
      expect(result.success).toBe(true);

      // Advance through all 4 retry delays: 5s, 10s, 20s, 5s (fallback for attempt 3)
      await jest.advanceTimersByTimeAsync(5_000);
      await jest.advanceTimersByTimeAsync(10_000);
      await jest.advanceTimersByTimeAsync(20_000);
      await jest.advanceTimersByTimeAsync(5_000);

      // All 4 attempts should have been made (0 to WARMUP_MAX_RETRIES=3)
      expect(mockProvider.startWarmup).toHaveBeenCalledTimes(4);
      expect(sequencerRepo.updateSequencerMailboxStatus).toHaveBeenCalledWith("sm_1", "FAILED");
    });

    it("should exit startWarmupForLink early when providerAccountId is undefined (L290)", async () => {
      const mailbox = fullMailbox();
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: undefined },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "MANUAL" as never, USER_ID);
      expect(result.success).toBe(true);

      // Advance timers - startWarmupForLink should return immediately
      await jest.advanceTimersByTimeAsync(30_000);

      // No warmup calls should have been made
      expect(mockProvider.startWarmup).not.toHaveBeenCalled();
    });

    it("should exit startWarmupForLink early when resolveWarmupConfig returns null (L292-294)", async () => {
      const mailbox = fullMailbox();
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "acc_1" },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });
      warmupOverrides.resolveWarmupConfig.mockResolvedValue(null);

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "MANUAL" as never, USER_ID);
      expect(result.success).toBe(true);

      await jest.advanceTimersByTimeAsync(30_000);

      // No warmup calls - exited due to null config
      expect(mockProvider.startWarmup).not.toHaveBeenCalled();
    });
  });

  // ─── connectMailboxToSequencer — SMTP/IMAP branch coverage ───────────────

  describe("connectMailboxToSequencer — SMTP branches", () => {
    it("should use mailbox custom SMTP/IMAP fields when provided (covers ?? left branches)", async () => {
      const mailbox = fullMailbox({
        provider: "GSUITE",
        smtpHost: "custom-smtp.example.com",
        smtpPort: 465,
        smtpUsername: "custom-smtp-user",
        smtpPassword: "custom-smtp-pass",
        imapHost: "custom-imap.example.com",
        imapPort: 994,
        imapUsername: "custom-imap-user",
        imapPassword: "custom-imap-pass",
      });
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "acc_1", alreadyExisted: true, warmupStatus: 1 },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "MANUAL" as never, USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.addMailbox).toHaveBeenCalledWith(
        "test-api-key-123",
        "test@example.com",
        "John",
        "Doe",
        expect.objectContaining({
          smtpHost: "custom-smtp.example.com",
          smtpPort: 465,
          smtpUsername: "custom-smtp-user",
          smtpPassword: "custom-smtp-pass",
          imapHost: "custom-imap.example.com",
          imapPort: 994,
          imapUsername: "custom-imap-user",
          imapPassword: "custom-imap-pass",
          providerCode: 2,
        }),
      );
    });

    it("should use MICROSOFT365 provider code (3)", async () => {
      const mailbox = fullMailbox({ provider: "MICROSOFT365" });
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "acc_1", alreadyExisted: true, warmupStatus: 1 },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "MANUAL" as never, USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.addMailbox).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(String),
        expect.any(String),
        expect.any(String),
        expect.objectContaining({ providerCode: 3 }),
      );
    });

    it("should use provider code 1 for unknown provider", async () => {
      const mailbox = fullMailbox({ provider: "CUSTOM_PROVIDER" });
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      // CUSTOM_PROVIDER is not in PROVIDER_MAIL_CONFIG, so smtpConfig = undefined
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "acc_1", alreadyExisted: true, warmupStatus: 1 },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "MANUAL" as never, USER_ID);

      expect(result.success).toBe(true);
      // smtpConfig is undefined because CUSTOM_PROVIDER is not in PROVIDER_MAIL_CONFIG
      expect(mockProvider.addMailbox).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(String),
        expect.any(String),
        expect.any(String),
        undefined,
      );
    });

    it("should use fallback error when addMailbox fails with no error message", async () => {
      const mailbox = fullMailbox();
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({ success: false });

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "MANUAL" as never, USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to add mailbox to provider.");
    });

    it("should handle alreadyExisted=true but warmupStatus undefined (warmupStatus ?? 0 fallback)", async () => {
      const mailbox = fullMailbox();
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "acc_1", alreadyExisted: true, warmupStatus: undefined },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "MANUAL" as never, USER_ID);

      expect(result.success).toBe(true);
      // warmupStatus ?? 0 = 0, which is < 1, so existingWarmupOn is false
      // skipWarmupStart = false || false = false, so warmupStatus = "PENDING"
      expect(sequencerRepo.createSequencerMailbox).toHaveBeenCalledWith(
        expect.objectContaining({ warmupStatus: "PENDING" }),
      );
    });

    it("should handle alreadyExisted=false with warmupStatus=0 (no skip)", async () => {
      jest.useFakeTimers();
      const mailbox = fullMailbox();
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "acc_1", alreadyExisted: false, warmupStatus: 0 },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });
      warmupOverrides.resolveWarmupConfig.mockResolvedValue(null); // Will exit warmup early

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "MANUAL" as never, USER_ID);

      expect(result.success).toBe(true);
      expect(sequencerRepo.createSequencerMailbox).toHaveBeenCalledWith(
        expect.objectContaining({ warmupStatus: "PENDING" }),
      );

      await jest.advanceTimersByTimeAsync(30_000);
      jest.useRealTimers();
    });

    it("should handle null data on addResult (data?.providerAccountId)", async () => {
      jest.useFakeTimers();
      const mailbox = fullMailbox();
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: null,
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "MANUAL" as never, USER_ID);

      expect(result.success).toBe(true);
      // data?.alreadyExisted = undefined, data?.inaccessible = undefined
      // data?.warmupStatus = undefined, data?.providerAccountId = undefined
      expect(sequencerRepo.createSequencerMailbox).toHaveBeenCalledWith(
        expect.objectContaining({
          warmupStatus: "PENDING",
          providerAccountId: undefined,
        }),
      );

      await jest.advanceTimersByTimeAsync(30_000);
      jest.useRealTimers();
    });

    it("should handle smtpPassword fallback chain (mailbox.smtpPassword ?? mailPassword ?? '')", async () => {
      // mailPassword returns null (both password and appPassword result in null from getMailPassword)
      const { getMailPassword } = require("@/lib/mail-server-config");
      (getMailPassword as jest.Mock<any>).mockReturnValueOnce(null);
      const mailbox = fullMailbox({ smtpPassword: null, imapPassword: null });
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "acc_1", alreadyExisted: true, warmupStatus: 1 },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "MANUAL" as never, USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.addMailbox).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(String),
        expect.any(String),
        expect.any(String),
        expect.objectContaining({
          smtpPassword: "",
          imapPassword: "",
        }),
      );
    });
  });

  // ─── enableMailboxWarmup — branch coverage ───────────────────────────────

  describe("enableMailboxWarmup — branch coverage", () => {
    it("should fail with no links (L356-357)", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([]);

      const result = await enableMailboxWarmup("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toContain("not connected");
    });

    it("should not update status when startWarmup fails (result.success false)", async () => {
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

    it("should use warmupConfig fallback when ctdGuard.data is null", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: null,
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
      ctdGuard.guardCtdConfig.mockResolvedValue({ success: true, data: null });
      sequencerRepo.updateSequencerMailboxStatus.mockResolvedValue(undefined);

      const result = await enableMailboxWarmup("mb_1", USER_ID);

      expect(result.success).toBe(true);
      // providerAccountId ?? mailbox.emailAddress = "test@example.com" (fallback)
      expect(mockProvider.startWarmup).toHaveBeenCalledWith(
        "test-api-key-123",
        "test@example.com",
        { limit: 20 }, // warmupConfig used as fallback since ctdGuard.data is null
      );
    });
  });

  // ─── disableMailboxWarmup — branch coverage ──────────────────────────────

  describe("disableMailboxWarmup — branch coverage", () => {
    it("should fail with no links (L396-397)", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([]);

      const result = await disableMailboxWarmup("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toContain("not connected");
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

    it("should use providerAccountId when it is truthy", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "real-acc-id",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      sequencerRepo.updateSequencerMailboxStatus.mockResolvedValue(undefined);

      const result = await disableMailboxWarmup("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.pauseWarmup).toHaveBeenCalledWith("test-api-key-123", "real-acc-id");
    });
  });

  // ─── getMailboxWarmupAnalytics — branch coverage ─────────────────────────

  describe("getMailboxWarmupAnalytics — branch coverage", () => {
    it("should use empty string when providerAccountId is null", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: null,
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));

      await getMailboxWarmupAnalytics("mb_1", USER_ID);

      expect(mockProvider.getWarmupAnalytics).toHaveBeenCalledWith("test-api-key-123", [""]);
    });
  });

  // ─── retryMailboxOnProvider — branch coverage ────────────────────────────

  describe("retryMailboxOnProvider — branch coverage", () => {
    it("should skip remove when link has no providerAccountId", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: null,
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      const mailbox = fullMailbox();
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.removeMailbox).not.toHaveBeenCalled();
      expect(mockProvider.addMailbox).toHaveBeenCalled();
    });

    it("should use fallback error messages when addResult.error is undefined", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      const mailbox = fullMailbox();
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);
      mockProvider.addMailbox.mockResolvedValue({ success: false });

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to re-add mailbox to provider.");
      expect(sequencerRepo.updateSequencerMailboxHealth).toHaveBeenCalledWith(
        "sm_1",
        "UNHEALTHY",
        "Retry failed: Unknown error",
      );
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
      const mailbox = fullMailbox({ provider: "MICROSOFT365" });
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

    it("should handle unknown provider (smtpConfig undefined)", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      const mailbox = fullMailbox({ provider: "UNKNOWN_PROVIDER" });
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.addMailbox).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(String),
        "John",
        "Doe",
        undefined,
      );
    });

    it("should handle custom SMTP/IMAP overrides in retry", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      const mailbox = fullMailbox({
        smtpHost: "my-smtp.com",
        smtpPort: 465,
        smtpUsername: "sm-user",
        smtpPassword: "sm-pass",
        imapHost: "my-imap.com",
        imapPort: 994,
        imapUsername: "im-user",
        imapPassword: "im-pass",
      });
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
          smtpHost: "my-smtp.com",
          smtpPort: 465,
          smtpUsername: "sm-user",
          smtpPassword: "sm-pass",
          imapHost: "my-imap.com",
          imapPort: 994,
          imapUsername: "im-user",
          imapPassword: "im-pass",
        }),
      );
    });

    it("should use fallback for virtualProfile fields when undefined", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      const mailbox = fullMailbox({ virtualProfile: undefined });
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.addMailbox).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(String),
        "", // virtualProfile?.firstName ?? ""
        "", // virtualProfile?.lastName ?? ""
        expect.anything(),
      );
    });

    it("should use fallback when smtpPassword and mailPassword are both null in retry", async () => {
      const { getMailPassword } = require("@/lib/mail-server-config");
      (getMailPassword as jest.Mock<any>).mockReturnValueOnce(null);
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      const mailbox = fullMailbox({ smtpPassword: null, imapPassword: null });
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.addMailbox).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(String),
        expect.any(String),
        expect.any(String),
        expect.objectContaining({
          smtpPassword: "",
          imapPassword: "",
        }),
      );
    });
  });

  // ─── updateMailboxWarmupConfig — branch coverage ─────────────────────────

  describe("updateMailboxWarmupConfig — branch coverage", () => {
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
    };

    it("should use warmupConfig fallback when ctdResult.data is null", async () => {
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
      warmupStrategy.resolveProviderTagIds.mockReturnValue([]);
      warmupStrategy.toWarmupConfig.mockReturnValue({ limit: 30 });
      ctdGuard.extractEmailDomain.mockReturnValue("example.com");
      ctdGuard.enforceCtdConfig.mockResolvedValue({ success: true, data: null });

      const result = await updateMailboxWarmupConfig("mb_1", USER_ID, configData);

      expect(result.success).toBe(true);
      expect(mockProvider.startWarmup).toHaveBeenCalledWith(
        "test-api-key-123",
        "acc_1",
        { limit: 30 }, // warmupConfig used as fallback
      );
    });

    it("should handle providerAccountId null using empty string fallback", async () => {
      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: null,
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      warmupOverrides.persistWarmupOverrides.mockResolvedValue(undefined);
      warmupOverrides.toIncomingConfig.mockReturnValue(configData);
      warmupStrategy.resolveProviderTagIds.mockReturnValue([]);
      warmupStrategy.toWarmupConfig.mockReturnValue({ limit: 30 });
      ctdGuard.extractEmailDomain.mockReturnValue("");
      ctdGuard.enforceCtdConfig.mockResolvedValue({ success: true, data: { limit: 30 } });

      const result = await updateMailboxWarmupConfig("mb_1", USER_ID, configData);

      expect(result.success).toBe(true);
      expect(mockProvider.startWarmup).toHaveBeenCalledWith("test-api-key-123", "", expect.anything());
    });

    it("should handle tagIds as empty array (truthy length check)", async () => {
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
      warmupStrategy.resolveProviderTagIds.mockReturnValue([]);
      warmupStrategy.toWarmupConfig.mockReturnValue({ limit: 30 });
      ctdGuard.extractEmailDomain.mockReturnValue("example.com");
      ctdGuard.enforceCtdConfig.mockResolvedValue({ success: true, data: { limit: 30 } });

      const result = await updateMailboxWarmupConfig("mb_1", USER_ID, {
        ...configData,
        tagIds: [],
      });

      expect(result.success).toBe(true);
      // tagIds is empty, so findTagsByIds should NOT be called
      expect(tagRepo.findTagsByIds).not.toHaveBeenCalled();
    });
  });

  // ─── disconnectMailboxFromSequencer — additional branch ──────────────────

  describe("disconnectMailboxFromSequencer — sequencer not found", () => {
    it("should fail when sequencer is not found", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(null);

      const result = await disconnectMailboxFromSequencer("mb_1", "seq_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Sequencer not found.");
    });
  });

  // ─── revalidateSequencer — not found branch (L135) ──────────────────────

  describe("revalidateSequencer — branch coverage", () => {
    it("should fail when sequencer is not found (L135)", async () => {
      sequencerRepo.findSequencerById.mockResolvedValue(null);

      const result = await revalidateSequencer("nonexistent", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Sequencer not found.");
    });
  });

  // ─── connectMailboxToSequencer — providerCode ?? 1 fallback (L181) ──────

  describe("connectMailboxToSequencer — provider code fallback", () => {
    it("should use providerCode 1 for provider in PROVIDER_MAIL_CONFIG but not in providerCodeMap (L181)", async () => {
      // Temporarily add a provider to the PROVIDER_MAIL_CONFIG mock
      const mailConfig = require("@/lib/mail-server-config");
      mailConfig.PROVIDER_MAIL_CONFIG.OTHER_PROVIDER = {
        smtpHost: "smtp.other.com",
        smtpPort: 587,
        imapHost: "imap.other.com",
        imapPort: 993,
      };

      const mailbox = fullMailbox({ provider: "OTHER_PROVIDER" });
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "acc_1", alreadyExisted: true, warmupStatus: 1 },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "MANUAL" as never, USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.addMailbox).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(String),
        expect.any(String),
        expect.any(String),
        expect.objectContaining({ providerCode: 1 }),
      );

      // Cleanup
      delete mailConfig.PROVIDER_MAIL_CONFIG.OTHER_PROVIDER;
    });
  });

  // ─── connectMailboxToSequencer — warmupStatus ?? 0 branch (L198) ────────

  describe("connectMailboxToSequencer — warmupStatus branches", () => {
    it("should evaluate warmupStatus=0 through left arm of ?? (not the fallback)", async () => {
      jest.useFakeTimers();
      const mailbox = fullMailbox();
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      // warmupStatus=0 is a real value (not null/undefined), so ?? doesn't trigger
      // but 0 >= 1 is false, so existingWarmupOn = false
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "acc_1", alreadyExisted: true, warmupStatus: 0 },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });
      warmupOverrides.resolveWarmupConfig.mockResolvedValue(null);

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "MANUAL" as never, USER_ID);

      expect(result.success).toBe(true);
      // warmupStatus=0, so existingWarmupOn=false, inaccessible=false => PENDING
      expect(sequencerRepo.createSequencerMailbox).toHaveBeenCalledWith(
        expect.objectContaining({ warmupStatus: "PENDING" }),
      );

      await jest.advanceTimersByTimeAsync(30_000);
      jest.useRealTimers();
    });

    it("should handle warmupStatus=null triggering ?? fallback to 0", async () => {
      const mailbox = fullMailbox();
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "acc_1", alreadyExisted: true, warmupStatus: null },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });

      jest.useFakeTimers();
      const result = await connectMailboxToSequencer("mb_1", "seq_1", "MANUAL" as never, USER_ID);
      expect(result.success).toBe(true);
      // warmupStatus null => ?? 0, so 0 >= 1 = false => PENDING
      expect(sequencerRepo.createSequencerMailbox).toHaveBeenCalledWith(
        expect.objectContaining({ warmupStatus: "PENDING" }),
      );
      await jest.advanceTimersByTimeAsync(30_000);
      jest.useRealTimers();
    });

    it("should handle alreadyExisted=false so && short-circuits warmupStatus eval", async () => {
      jest.useFakeTimers();
      const mailbox = fullMailbox();
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "acc_1", alreadyExisted: false, inaccessible: false },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });
      warmupOverrides.resolveWarmupConfig.mockResolvedValue(null);

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "MANUAL" as never, USER_ID);

      expect(result.success).toBe(true);
      expect(sequencerRepo.createSequencerMailbox).toHaveBeenCalledWith(
        expect.objectContaining({ warmupStatus: "PENDING" }),
      );

      await jest.advanceTimersByTimeAsync(30_000);
      jest.useRealTimers();
    });

    it("should handle data with no warmupStatus property at all (optional chaining branch)", async () => {
      const mailbox = fullMailbox();
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      // data object exists but has no warmupStatus key — triggers ?. branch
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "acc_1", alreadyExisted: true },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });

      jest.useFakeTimers();
      const result = await connectMailboxToSequencer("mb_1", "seq_1", "MANUAL" as never, USER_ID);
      expect(result.success).toBe(true);
      // warmupStatus missing => undefined => ?? 0 => 0 >= 1 false => PENDING
      expect(sequencerRepo.createSequencerMailbox).toHaveBeenCalledWith(
        expect.objectContaining({ warmupStatus: "PENDING" }),
      );
      await jest.advanceTimersByTimeAsync(30_000);
      jest.useRealTimers();
    });

    it("should mark WARMING when inaccessible=true (different workspace)", async () => {
      const mailbox = fullMailbox();
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1", status: "ACTIVE" }));
      sequencerRepo.findSequencerMailbox.mockResolvedValue(null);
      mockProvider.addMailbox.mockResolvedValue({
        success: true,
        data: { providerAccountId: "acc_1", alreadyExisted: false, inaccessible: true },
      });
      sequencerRepo.createSequencerMailbox.mockResolvedValue({ id: "sm_1" });

      const result = await connectMailboxToSequencer("mb_1", "seq_1", "MANUAL" as never, USER_ID);
      expect(result.success).toBe(true);
      // inaccessible=true → skipWarmupStart=true → WARMING
      expect(sequencerRepo.createSequencerMailbox).toHaveBeenCalledWith(
        expect.objectContaining({
          warmupStatus: "WARMING",
          warmupStartedAt: expect.any(Date),
        }),
      );
    });
  });

  // ─── retryMailboxOnProvider — providerCode ?? 1 fallback (L535) ─────────

  describe("retryMailboxOnProvider — provider code fallback", () => {
    it("should use providerCode 1 for provider in config but not in codeMap (L535)", async () => {
      const mailConfig = require("@/lib/mail-server-config");
      mailConfig.PROVIDER_MAIL_CONFIG.ZOHO = {
        smtpHost: "smtp.zoho.com",
        smtpPort: 587,
        imapHost: "imap.zoho.com",
        imapPort: 993,
      };

      sequencerRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "acc_1",
          sequencer: { id: "seq_1", apiKey: "key", type: "INSTANTLY" },
        },
      ]);
      sequencerRepo.findSequencerById.mockResolvedValue(buildSequencer({ id: "seq_1" }));
      const mailbox = fullMailbox({ provider: "ZOHO" });
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);

      const result = await retryMailboxOnProvider("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.addMailbox).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(String),
        expect.any(String),
        expect.any(String),
        expect.objectContaining({ providerCode: 1 }),
      );

      delete mailConfig.PROVIDER_MAIL_CONFIG.ZOHO;
    });
  });
});
