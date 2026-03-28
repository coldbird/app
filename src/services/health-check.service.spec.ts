/**
 * Health Check Service Tests — User Flow Step J: Analytics (Cron) health monitoring
 *
 * Tests the cron-driven health check that fetches warmup analytics from
 * sequencer providers and computes mailbox/domain health scores.
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/health-check.repository");
jest.mock("@/repositories/health.repository");
jest.mock("@/repositories/health-deliverability.repository");
jest.mock("@/repositories/health-settings.repository");
jest.mock("@/services/health-suspend.service");
jest.mock("@/services/health-computation.service");
jest.mock("@/services/health-persistence.service");
jest.mock("@/services/sequencer-providers");

import { runHealthCheck, runSingleMailboxCheck } from "./health-check.service";

import { buildMailbox } from "@/test-utils";

const healthCheckRepo = require("@/repositories/health-check.repository") as {
  findDistinctUserIdsWithActiveMailboxes: jest.Mock<any>;
  findActiveMailboxesWithSequencerForUser: jest.Mock<any>;
  findActiveMailboxWithSequencer: jest.Mock<any>;
};

const healthSettingsRepo = require("@/repositories/health-settings.repository") as {
  findAllHealthSettings: jest.Mock<any>;
  findHealthSettingsByUserId: jest.Mock<any>;
};

const healthComputation = require("@/services/health-computation.service") as {
  resolveThresholds: jest.Mock<any>;
  computeMailboxHealth: jest.Mock<any>;
  recomputeDomainHealth: jest.Mock<any>;
  HEALTH_CONSTANTS: {
    INBOX_RATE_THRESHOLD: number;
    DOMAIN_DEGRADED_RATIO: number;
    CHECK_INTERVAL_HOURS: number;
    ANALYTICS_LOOKBACK_DAYS: number;
    MIN_SENT_FOR_EVALUATION: number;
    MIN_SPAM_TESTS_FOR_EVALUATION: number;
  };
};

const healthPersistence = require("@/services/health-persistence.service") as {
  persistHealthResults: jest.Mock<any>;
  persistDailySummariesFromEntries: jest.Mock<any>;
  applyHealthUpdates: jest.Mock<any>;
};

const providers = require("@/services/sequencer-providers") as { getProvider: jest.Mock };

const deliverabilityRepo = require("@/repositories/health-deliverability.repository") as {
  getSpamTestInboxRates: jest.Mock<any>;
};

describe("HealthCheckService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    deliverabilityRepo.getSpamTestInboxRates.mockResolvedValue(new Map());
    healthComputation.HEALTH_CONSTANTS = {
      INBOX_RATE_THRESHOLD: 0.9,
      DOMAIN_DEGRADED_RATIO: 0.75,
      CHECK_INTERVAL_HOURS: 6,
      ANALYTICS_LOOKBACK_DAYS: 7,
      MIN_SENT_FOR_EVALUATION: 10,
      MIN_SPAM_TESTS_FOR_EVALUATION: 2,
    };
    healthComputation.resolveThresholds.mockReturnValue({
      inboxRateThreshold: 0.9,
      domainDegradationRatio: 0.75,
      autoSuspend: false,
    });
  });

  // ─── runHealthCheck ────────────────────────────────────────────────────────

  describe("runHealthCheck", () => {
    it("should process all users and return aggregated results", async () => {
      healthCheckRepo.findDistinctUserIdsWithActiveMailboxes.mockResolvedValue(["user_1"]);
      healthSettingsRepo.findAllHealthSettings.mockResolvedValue([]);

      healthCheckRepo.findActiveMailboxesWithSequencerForUser.mockResolvedValue([
        {
          id: "mb_1",
          emailAddress: "test@example.com",
          domainId: "dom_1",
          isDegraded: false,
          degradedAt: null,
          sequencerMailboxes: [{ sequencer: { type: "INSTANTLY", apiKey: "key" } }],
        },
      ]);

      const mockProvider = {
        getWarmupAnalytics: jest.fn(async () => ({ success: true, data: [] })),
        getAccount: jest.fn(async () => ({ success: true, data: null })),
      };
      providers.getProvider.mockReturnValue(mockProvider);

      healthComputation.computeMailboxHealth.mockReturnValue({
        mailboxId: "mb_1",
        email: "test@example.com",
        domainId: "dom_1",
        userId: "user_1",
        healthScore: 1.0,
        inboxRate: 0.95,
        isDegraded: false,
        degradedAt: null,
      });

      healthPersistence.persistHealthResults.mockResolvedValue(undefined);
      healthPersistence.persistDailySummariesFromEntries.mockResolvedValue(undefined);
      healthPersistence.applyHealthUpdates.mockResolvedValue({
        degradedCount: 0,
        recoveredCount: 0,
      });
      healthComputation.recomputeDomainHealth.mockResolvedValue(undefined);

      const result = await runHealthCheck();

      expect(result.success).toBe(true);
      expect(result.data).toEqual(
        expect.objectContaining({
          checked: expect.any(Number),
        }),
      );
    });

    it("should handle no active mailboxes", async () => {
      healthCheckRepo.findDistinctUserIdsWithActiveMailboxes.mockResolvedValue([]);
      healthSettingsRepo.findAllHealthSettings.mockResolvedValue([]);

      const result = await runHealthCheck();

      expect(result.success).toBe(true);
      expect(result.data?.checked).toBe(0);
    });

    it("should warn when entries exist but recentSent < minimum", async () => {
      healthCheckRepo.findDistinctUserIdsWithActiveMailboxes.mockResolvedValue(["user_1"]);
      healthSettingsRepo.findAllHealthSettings.mockResolvedValue([]);
      healthCheckRepo.findActiveMailboxesWithSequencerForUser.mockResolvedValue([
        {
          id: "mb1",
          emailAddress: "test@example.com",
          domainId: "dom1",
          isDegraded: false,
          degradedAt: null,
          sequencerMailboxes: [{ sequencer: { type: "INSTANTLY", apiKey: "k1" } }],
        },
      ]);

      const recentDate = new Date();
      const mockProvider = {
        getWarmupAnalytics: jest.fn<any>().mockResolvedValue({
          success: true,
          data: [{ email: "test@example.com", date: recentDate.toISOString(), sent: 3, inbox: 2, spam: 0, replied: 0 }],
        }),
        getAccount: jest.fn<any>().mockResolvedValue({ success: true, data: { warmupScore: 80, dailyLimit: 20, accountStatus: "active" } }),
      };
      providers.getProvider.mockReturnValue(mockProvider);

      healthComputation.computeMailboxHealth.mockReturnValue({
        mailboxId: "mb1",
        email: "test@example.com",
        domainId: "dom1",
        userId: "user_1",
        healthScore: 0.9,
        inboxRate: 0.67,
        isDegraded: false,
        degradedAt: null,
      });
      healthPersistence.persistHealthResults.mockResolvedValue(undefined);
      healthPersistence.persistDailySummariesFromEntries.mockResolvedValue(undefined);
      healthPersistence.applyHealthUpdates.mockResolvedValue({ degradedCount: 0, recoveredCount: 0 });
      healthComputation.recomputeDomainHealth.mockResolvedValue(undefined);

      const result = await runHealthCheck();

      expect(result.success).toBe(true);
      expect(result.data?.warnings?.length).toBeGreaterThan(0);
      expect(result.data?.warnings?.[0]).toContain("Only 3 emails sent");
    });

    it("should handle provider API errors gracefully", async () => {
      healthCheckRepo.findDistinctUserIdsWithActiveMailboxes.mockResolvedValue(["user_1"]);
      healthSettingsRepo.findAllHealthSettings.mockResolvedValue([]);
      healthCheckRepo.findActiveMailboxesWithSequencerForUser.mockResolvedValue([
        {
          id: "mb_1",
          emailAddress: "test@example.com",
          domainId: "dom_1",
          isDegraded: false,
          degradedAt: null,
          sequencerMailboxes: [{ sequencer: { type: "INSTANTLY", apiKey: "key" } }],
        },
      ]);

      const mockProvider = {
        getWarmupAnalytics: jest.fn(async () => ({
          success: false,
          error: "API rate limit exceeded",
        })),
        getAccount: jest.fn(async () => ({ success: true, data: null })),
      };
      providers.getProvider.mockReturnValue(mockProvider);

      healthComputation.computeMailboxHealth.mockReturnValue({
        mailboxId: "mb_1",
        email: "test@example.com",
        domainId: "dom_1",
        userId: "user_1",
        healthScore: 1.0,
        inboxRate: 1.0,
        isDegraded: false,
        degradedAt: null,
      });
      healthPersistence.persistHealthResults.mockResolvedValue(undefined);
      healthPersistence.persistDailySummariesFromEntries.mockResolvedValue(undefined);
      healthPersistence.applyHealthUpdates.mockResolvedValue({ degradedCount: 0, recoveredCount: 0 });
      healthComputation.recomputeDomainHealth.mockResolvedValue(undefined);

      const result = await runHealthCheck();

      expect(result.success).toBe(true);
      // Should still return without crashing
      expect(result.data?.errors).toBeDefined();
    });
  });

  // ─── runSingleMailboxCheck ─────────────────────────────────────────────────

  describe("runSingleMailboxCheck", () => {
    it("should check a single mailbox and persist results", async () => {
      healthCheckRepo.findActiveMailboxWithSequencer.mockResolvedValue({
        id: "mb_1",
        emailAddress: "test@example.com",
        domainId: "dom_1",
        isDegraded: false,
        degradedAt: null,
        domain: { customer: { userId: "user_1" } },
        sequencerMailboxes: [{ sequencer: { type: "INSTANTLY", apiKey: "key" } }],
      });

      const mockProvider = {
        getWarmupAnalytics: jest.fn(async () => ({
          success: true,
          data: [{ email: "test@example.com", date: "2026-02-19", sent: 20, landed_inbox: 18, landed_spam: 2, replied: 5, health_score: 0.9 }],
        })),
        getAccount: jest.fn(async () => ({
          success: true,
          data: { email: "test@example.com", status: 1, warmup_status: 1, warmup_score: null, daily_limit: null },
        })),
      };
      providers.getProvider.mockReturnValue(mockProvider);

      healthComputation.computeMailboxHealth.mockReturnValue({
        mailboxId: "mb_1",
        email: "test@example.com",
        domainId: "dom_1",
        userId: "user_1",
        healthScore: 0.9,
        inboxRate: 0.9,
        isDegraded: false,
        degradedAt: null,
      });

      healthPersistence.persistHealthResults.mockResolvedValue(undefined);
      healthPersistence.persistDailySummariesFromEntries.mockResolvedValue(undefined);
      healthComputation.recomputeDomainHealth.mockResolvedValue(undefined);

      const result = await runSingleMailboxCheck("mb_1");

      expect(result.success).toBe(true);
    });

    it("should fail if mailbox not found", async () => {
      healthCheckRepo.findActiveMailboxWithSequencer.mockResolvedValue(null);

      const result = await runSingleMailboxCheck("nonexistent");

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });

    it("should fail when mailbox has no active sequencer connection", async () => {
      healthCheckRepo.findActiveMailboxWithSequencer.mockResolvedValue({
        id: "mb_1",
        emailAddress: "test@example.com",
        domainId: "dom_1",
        isDegraded: false,
        degradedAt: null,
        domain: { customer: { userId: "user_1" } },
        sequencerMailboxes: [],
      });

      const result = await runSingleMailboxCheck("mb_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("No active sequencer");
    });

    it("should fail when analytics fetch returns error", async () => {
      healthCheckRepo.findActiveMailboxWithSequencer.mockResolvedValue({
        id: "mb_1",
        emailAddress: "test@example.com",
        domainId: "dom_1",
        isDegraded: false,
        degradedAt: null,
        domain: { customer: { userId: "user_1" } },
        sequencerMailboxes: [{ sequencer: { type: "INSTANTLY", apiKey: "key" } }],
      });

      const { findHealthSettingsByUserId } = require("@/repositories/health-settings.repository") as { findHealthSettingsByUserId: jest.Mock<any> };
      findHealthSettingsByUserId.mockResolvedValue(null);

      const mockProvider = {
        getWarmupAnalytics: jest.fn(async () => ({ success: false, error: "API down" })),
        getAccount: jest.fn(async () => ({ success: true, data: null })),
      };
      providers.getProvider.mockReturnValue(mockProvider);

      const result = await runSingleMailboxCheck("mb_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("API down");
    });

    it("should use fallback message for non-Error exception in catch", async () => {
      healthCheckRepo.findActiveMailboxWithSequencer.mockRejectedValue("raw thrown");

      const result = await runSingleMailboxCheck("mb_1");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Health check failed.");
    });

    it("should use Error message when catch receives an Error instance", async () => {
      healthCheckRepo.findActiveMailboxWithSequencer.mockRejectedValue(
        new Error("DB connection lost"),
      );

      const result = await runSingleMailboxCheck("mb_1");

      expect(result.success).toBe(false);
      expect(result.error).toBe("DB connection lost");
    });
  });

  // ─── runHealthCheck — branch coverage ───────────────────────────────────

  describe("runHealthCheck — branch coverage", () => {
    it("should use fallback message for non-Error exception in catch", async () => {
      healthCheckRepo.findDistinctUserIdsWithActiveMailboxes.mockRejectedValue(42);

      const result = await runHealthCheck();

      expect(result.success).toBe(false);
      expect(result.error).toBe("Unknown error during health check.");
    });

    it("should use Error message when catch receives an Error instance", async () => {
      healthCheckRepo.findDistinctUserIdsWithActiveMailboxes.mockRejectedValue(
        new Error("DB connection failed"),
      );

      const result = await runHealthCheck();

      expect(result.success).toBe(false);
      expect(result.error).toBe("DB connection failed");
    });

    it("should skip users with no active mailboxes", async () => {
      healthCheckRepo.findDistinctUserIdsWithActiveMailboxes.mockResolvedValue(["user_1", "user_2"]);
      healthSettingsRepo.findAllHealthSettings.mockResolvedValue([]);
      healthCheckRepo.findActiveMailboxesWithSequencerForUser
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      const result = await runHealthCheck();

      expect(result.success).toBe(true);
      expect(result.data?.checked).toBe(0);
    });

    it("should use user-specific health settings from settingsMap", async () => {
      const mailbox = buildMailbox({ id: "mb-1", emailAddress: "a@test.com" });
      healthCheckRepo.findDistinctUserIdsWithActiveMailboxes.mockResolvedValue(["user_1"]);
      healthSettingsRepo.findAllHealthSettings.mockResolvedValue([
        { userId: "user_1", minInboxRate: 0.5, maxSpamRate: 0.3, autoSuspend: false },
      ]);
      healthCheckRepo.findActiveMailboxesWithSequencerForUser.mockResolvedValue([
        { ...mailbox, sequencerMailboxes: [{ sequencer: { type: "INSTANTLY", apiKey: "key" } }] },
      ]);
      providers.getProvider.mockReturnValue({
        getWarmupAnalytics: jest.fn<any>().mockResolvedValue({
          success: true,
          data: [{ email: "a@test.com", sent: 100, landed_inbox: 80, landed_spam: 5, replied: 10, email_date_data: [] }],
        }),
        getAccount: jest.fn<any>().mockResolvedValue({ success: true, data: { warmup_status: "active" } }),
      });

      healthComputation.computeMailboxHealth.mockReturnValue({
        mailboxId: "mb-1",
        emailAddress: "a@test.com",
        domainId: "dom-1",
        userId: "user_1",
        healthScore: 0.8,
        isDegraded: false,
        wasDegraded: false,
        degradedAt: null,
      });

      const result = await runHealthCheck();

      expect(result.success).toBe(true);
    });
  });

  // ─── runSingleMailboxCheck — additional branch coverage ─────────────

  describe("runSingleMailboxCheck — branch coverage", () => {
    const baseMb = {
      ...buildMailbox({ id: "mb-1", emailAddress: "a@test.com" }),
      isDegraded: false,
      degradedAt: null,
      domain: { id: "dom-1", customer: { userId: "user_1" } },
      sequencerMailboxes: [{ sequencer: { type: "INSTANTLY", apiKey: "key" } }],
    };

    beforeEach(() => {
      healthCheckRepo.findActiveMailboxWithSequencer.mockResolvedValue(baseMb);
      healthComputation.resolveThresholds.mockReturnValue({
        minInboxRate: 0.9,
        maxSpamRate: 0.05,
        autoSuspend: true,
      });
    });

    it("should return error when computeMailboxHealth returns null", async () => {
      healthSettingsRepo.findHealthSettingsByUserId.mockResolvedValue(null);
      providers.getProvider.mockReturnValue({
        getWarmupAnalytics: jest.fn<any>().mockResolvedValue({
          success: true,
          data: [{ email: "a@test.com", sent: 5, landed_inbox: 3, landed_spam: 0, replied: 0, email_date_data: [] }],
        }),
        getAccount: jest.fn<any>().mockResolvedValue({ success: true, data: null }),
      });
      healthComputation.computeMailboxHealth.mockReturnValue(null);

      const result = await runSingleMailboxCheck("mb-1" as never);

      expect(result.success).toBe(false);
      expect(result.error).toContain("Insufficient data");
    });

    it("should return fallback error when analytics fetch fails with no error message", async () => {
      healthSettingsRepo.findHealthSettingsByUserId.mockResolvedValue(null);
      providers.getProvider.mockReturnValue({
        getWarmupAnalytics: jest.fn<any>().mockResolvedValue({
          success: false,
        }),
        getAccount: jest.fn<any>().mockResolvedValue({ success: true, data: null }),
      });

      const result = await runSingleMailboxCheck("mb-1" as never);

      expect(result.success).toBe(false);
      expect(result.error).toContain("Failed to fetch analytics");
    });

    it("should catch non-Error thrown and return generic message", async () => {
      healthSettingsRepo.findHealthSettingsByUserId.mockRejectedValue("string error");

      const result = await runSingleMailboxCheck("mb-1" as never);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Health check failed.");
    });

    it("should use non-null health settings in settingsMap (truthy branch)", async () => {
      const settings = { inboxRateThreshold: 0.85, spamRateThreshold: 0.1, autoSuspend: false };
      healthSettingsRepo.findHealthSettingsByUserId.mockResolvedValue(settings);
      providers.getProvider.mockReturnValue({
        getWarmupAnalytics: jest.fn<any>().mockResolvedValue({
          success: true,
          data: [{ email: "a@test.com", sent: 50, landed_inbox: 45, landed_spam: 2, replied: 5, email_date_data: [] }],
        }),
        getAccount: jest.fn<any>().mockResolvedValue({ success: true, data: { warmup_score: 80, daily_limit: 50, status: 1 } }),
      });
      healthComputation.computeMailboxHealth.mockReturnValue({
        mailboxId: "mb-1", email: "a@test.com", domainId: "dom-1", userId: "user_1",
        totalSent: 50, totalInbox: 45, totalSpam: 2, totalReplied: 5,
        inboxRate: 0.9, spamRate: 0.04, healthScore: 0.9,
        isDegraded: false, wasDegraded: false, degradedAt: null,
        warmupScore: 80, dailyLimit: 50, accountStatus: "ACTIVE",
      });
      healthPersistence.persistHealthResults.mockResolvedValue(undefined);
      healthPersistence.persistDailySummariesFromEntries.mockResolvedValue(undefined);
      healthComputation.recomputeDomainHealth.mockResolvedValue(undefined);

      const result = await runSingleMailboxCheck("mb-1" as never);

      expect(result.success).toBe(true);
    });

    it("should handle getAccount returning success=false (accountInfo=null)", async () => {
      healthSettingsRepo.findHealthSettingsByUserId.mockResolvedValue(null);
      providers.getProvider.mockReturnValue({
        getWarmupAnalytics: jest.fn<any>().mockResolvedValue({
          success: true,
          data: [{ email: "a@test.com", sent: 50, landed_inbox: 45, landed_spam: 2, replied: 5, email_date_data: [] }],
        }),
        getAccount: jest.fn<any>().mockResolvedValue({ success: false, error: "Not found" }),
      });
      healthComputation.computeMailboxHealth.mockReturnValue({
        mailboxId: "mb-1", email: "a@test.com", domainId: "dom-1", userId: "user_1",
        totalSent: 50, totalInbox: 45, totalSpam: 2, totalReplied: 5,
        inboxRate: 0.9, spamRate: 0.04, healthScore: 0.9,
        isDegraded: false, wasDegraded: false, degradedAt: null,
        warmupScore: null, dailyLimit: null, accountStatus: null,
      });

      const result = await runSingleMailboxCheck("mb-1" as never);

      expect(result.success).toBe(true);
    });

    it("should suspend mailbox when newly degraded and autoSuspend is enabled", async () => {
      const healthSuspend = require("@/services/health-suspend.service") as { suspendMailbox: jest.Mock<any> };
      healthSuspend.suspendMailbox.mockResolvedValue(undefined);

      healthSettingsRepo.findHealthSettingsByUserId.mockResolvedValue({
        inboxRateThreshold: 0.9,
        domainDegradationRatio: 0.75,
        autoSuspend: true,
      });
      healthComputation.resolveThresholds.mockReturnValue({
        inboxRateThreshold: 0.9,
        domainDegradationRatio: 0.75,
        autoSuspend: true,
      });
      providers.getProvider.mockReturnValue({
        getWarmupAnalytics: jest.fn<any>().mockResolvedValue({
          success: true,
          data: [{ email: "a@test.com", sent: 50, landed_inbox: 20, landed_spam: 25, replied: 1, email_date_data: [] }],
        }),
        getAccount: jest.fn<any>().mockResolvedValue({ success: true, data: null }),
      });
      healthComputation.computeMailboxHealth.mockReturnValue({
        mailboxId: "mb-1", email: "a@test.com", domainId: "dom-1", userId: "user_1",
        totalSent: 50, totalInbox: 20, totalSpam: 25, totalReplied: 1,
        inboxRate: 0.44, spamRate: 0.55, healthScore: 0.44,
        isDegraded: true, wasDegraded: false, degradedAt: new Date(),
        warmupScore: null, dailyLimit: null, accountStatus: null,
      });

      const result = await runSingleMailboxCheck("mb-1" as never);

      expect(result.success).toBe(true);
      expect(healthSuspend.suspendMailbox).toHaveBeenCalledWith("mb-1");
    });
  });

  // ─── fetchAnalyticsBySequencer — branch coverage ──────────────────────

  describe("runHealthCheck — fetchAnalyticsBySequencer branch coverage", () => {
    it("should skip mailboxes without sequencer in fetchAnalyticsBySequencer", async () => {
      healthCheckRepo.findDistinctUserIdsWithActiveMailboxes.mockResolvedValue(["user_1"]);
      healthSettingsRepo.findAllHealthSettings.mockResolvedValue([]);
      healthCheckRepo.findActiveMailboxesWithSequencerForUser.mockResolvedValue([
        {
          id: "mb_no_seq",
          emailAddress: "nosq@test.com",
          domainId: "dom_1",
          isDegraded: false,
          degradedAt: null,
          sequencerMailboxes: [],
        },
        {
          id: "mb_with_seq",
          emailAddress: "withsq@test.com",
          domainId: "dom_1",
          isDegraded: false,
          degradedAt: null,
          sequencerMailboxes: [{ sequencer: { type: "INSTANTLY", apiKey: "key" } }],
        },
        {
          id: "mb_same_seq",
          emailAddress: "same@test.com",
          domainId: "dom_1",
          isDegraded: false,
          degradedAt: null,
          sequencerMailboxes: [{ sequencer: { type: "INSTANTLY", apiKey: "key" } }],
        },
      ]);

      const mockProvider = {
        getWarmupAnalytics: jest.fn<any>().mockResolvedValue({
          success: true,
          data: [
            { email: "withsq@test.com", date: "2026-02-18", sent: 5, landed_inbox: 5, landed_spam: 0, replied: 1, health_score: 1 },
            { email: "withsq@test.com", date: "2026-02-17", sent: 3, landed_inbox: 3, landed_spam: 0, replied: 0, health_score: 1 },
          ],
        }),
        getAccount: jest.fn<any>().mockResolvedValue({ success: true, data: null }),
      };
      providers.getProvider.mockReturnValue(mockProvider);

      healthComputation.computeMailboxHealth.mockReturnValue({
        mailboxId: "mb_with_seq",
        email: "withsq@test.com",
        domainId: "dom_1",
        userId: "user_1",
        healthScore: 1.0,
        isDegraded: false,
        degradedAt: null,
      });
      healthPersistence.persistHealthResults.mockResolvedValue(undefined);
      healthPersistence.persistDailySummariesFromEntries.mockResolvedValue(undefined);
      healthPersistence.applyHealthUpdates.mockResolvedValue({ degradedCount: 0, recoveredCount: 0 });
      healthComputation.recomputeDomainHealth.mockResolvedValue(undefined);

      const result = await runHealthCheck();

      expect(result.success).toBe(true);
      // Both mailboxes with sequencer are batched together
      expect(mockProvider.getWarmupAnalytics).toHaveBeenCalledWith("key", ["withsq@test.com", "same@test.com"]);
    });

    it("should continue when getAccount throws (non-critical catch)", async () => {
      healthCheckRepo.findDistinctUserIdsWithActiveMailboxes.mockResolvedValue(["user_1"]);
      healthSettingsRepo.findAllHealthSettings.mockResolvedValue([]);
      healthCheckRepo.findActiveMailboxesWithSequencerForUser.mockResolvedValue([
        {
          id: "mb_1",
          emailAddress: "err@test.com",
          domainId: "dom_1",
          isDegraded: false,
          degradedAt: null,
          sequencerMailboxes: [{ sequencer: { type: "INSTANTLY", apiKey: "key" } }],
        },
      ]);

      const mockProvider = {
        getWarmupAnalytics: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
        getAccount: jest.fn<any>().mockRejectedValue(new Error("connection timeout")),
      };
      providers.getProvider.mockReturnValue(mockProvider);

      healthComputation.computeMailboxHealth.mockReturnValue({
        mailboxId: "mb_1",
        email: "err@test.com",
        domainId: "dom_1",
        userId: "user_1",
        healthScore: 1.0,
        isDegraded: false,
        degradedAt: null,
      });
      healthPersistence.persistHealthResults.mockResolvedValue(undefined);
      healthPersistence.persistDailySummariesFromEntries.mockResolvedValue(undefined);
      healthPersistence.applyHealthUpdates.mockResolvedValue({ degradedCount: 0, recoveredCount: 0 });
      healthComputation.recomputeDomainHealth.mockResolvedValue(undefined);

      const result = await runHealthCheck();

      expect(result.success).toBe(true);
      // getAccount threw but health check should still complete
      expect(result.data?.checked).toBe(1);
    });
  });
});
