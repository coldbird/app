/**
 * Health Check Service Tests — User Flow Step J: Analytics (Cron) health monitoring
 *
 * Tests the cron-driven health check that fetches warmup analytics from
 * sequencer providers and computes mailbox/domain health scores.
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/health-check.repository");
jest.mock("@/repositories/health.repository");
jest.mock("@/repositories/health-settings.repository");
jest.mock("@/services/health-suspend.service");
jest.mock("@/services/health-computation.service");
jest.mock("@/services/health-persistence.service");
jest.mock("@/services/sequencer-providers");

import { runHealthCheck, runSingleMailboxCheck } from "./health-check.service";

const healthCheckRepo = require("@/repositories/health-check.repository") as {
  findDistinctUserIdsWithActiveMailboxes: jest.Mock<any>;
  findActiveMailboxesWithSequencerForUser: jest.Mock<any>;
  findActiveMailboxWithSequencer: jest.Mock<any>;
};

const healthSettingsRepo = require("@/repositories/health-settings.repository") as {
  findAllHealthSettings: jest.Mock<any>;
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
  };
};

const healthPersistence = require("@/services/health-persistence.service") as {
  persistHealthResults: jest.Mock<any>;
  persistDailySummariesFromEntries: jest.Mock<any>;
  applyHealthUpdates: jest.Mock<any>;
};

const providers = require("@/services/sequencer-providers") as { getProvider: jest.Mock };

describe("HealthCheckService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    healthComputation.HEALTH_CONSTANTS = {
      INBOX_RATE_THRESHOLD: 0.9,
      DOMAIN_DEGRADED_RATIO: 0.75,
      CHECK_INTERVAL_HOURS: 6,
      ANALYTICS_LOOKBACK_DAYS: 7,
      MIN_SENT_FOR_EVALUATION: 10,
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
  });
});
