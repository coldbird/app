/**
 * Health Computation Service Tests — Pure computation logic for health scoring
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/health-check.repository");
jest.mock("@/repositories/health.repository");

import {
  HEALTH_CONSTANTS,
  resolveThresholds,
  computeMailboxHealth,
  recomputeDomainHealth,
} from "./health-computation.service";

import type { WarmupAnalyticsEntry } from "@/services/sequencer-providers/types";

const healthCheckRepo = require("@/repositories/health-check.repository") as {
  getDomainMailboxCounts: jest.Mock<any>;
};

const healthRepo = require("@/repositories/health.repository") as {
  bulkUpdateDomainHealthFields: jest.Mock<any>;
};

describe("HealthComputationService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ─── HEALTH_CONSTANTS ──────────────────────────────────────────────────────

  describe("HEALTH_CONSTANTS", () => {
    it("should have correct default values", () => {
      expect(HEALTH_CONSTANTS.INBOX_RATE_THRESHOLD).toBe(0.9);
      expect(HEALTH_CONSTANTS.DOMAIN_DEGRADED_RATIO).toBe(0.75);
      expect(HEALTH_CONSTANTS.CHECK_INTERVAL_HOURS).toBe(6);
      expect(HEALTH_CONSTANTS.ANALYTICS_LOOKBACK_DAYS).toBe(7);
      expect(HEALTH_CONSTANTS.MIN_SENT_FOR_EVALUATION).toBe(10);
    });
  });

  // ─── resolveThresholds ─────────────────────────────────────────────────────

  describe("resolveThresholds", () => {
    it("should return user-specific thresholds when available", () => {
      const settingsMap = new Map([
        [
          "user_1",
          {
            autoSuspend: true,
            inboxRateThreshold: 0.85,
            domainDegradationRatio: 0.6,
          },
        ],
      ]);

      const result = resolveThresholds(settingsMap, "user_1");

      expect(result.inboxRateThreshold).toBe(0.85);
      expect(result.domainDegradationRatio).toBe(0.6);
      expect(result.autoSuspend).toBe(true);
    });

    it("should fallback to defaults for unknown user", () => {
      const settingsMap = new Map();

      const result = resolveThresholds(settingsMap, "unknown_user");

      expect(result.inboxRateThreshold).toBe(0.9);
      expect(result.domainDegradationRatio).toBe(0.75);
      expect(result.autoSuspend).toBe(false);
    });

    it("should fallback individual fields when settings has null values", () => {
      const settingsMap = new Map([
        ["user_1", { autoSuspend: null, inboxRateThreshold: null, domainDegradationRatio: null } as any],
      ]);

      const result = resolveThresholds(settingsMap, "user_1");

      expect(result.inboxRateThreshold).toBe(0.9);
      expect(result.domainDegradationRatio).toBe(0.75);
      expect(result.autoSuspend).toBe(false);
    });
  });

  // ─── computeMailboxHealth ──────────────────────────────────────────────────

  describe("computeMailboxHealth", () => {
    const thresholds = {
      inboxRateThreshold: 0.9,
      domainDegradationRatio: 0.75,
      autoSuspend: false,
    };

    const now = new Date("2026-02-19T12:00:00Z");

    it("should compute healthy score when inbox rate is above threshold", () => {
      const entries: WarmupAnalyticsEntry[] = [
        { email: "test@example.com", date: "2026-02-18", sent: 20, landed_inbox: 19, landed_spam: 1, replied: 5, health_score: 0.95 },
        { email: "test@example.com", date: "2026-02-17", sent: 15, landed_inbox: 14, landed_spam: 1, replied: 3, health_score: 0.93 },
      ];

      const result = computeMailboxHealth(
        "mb_1", "test@example.com", "dom_1", "user_1",
        false, null, entries, thresholds, now, null,
      );

      expect(result.healthScore).toBeGreaterThanOrEqual(0.9);
      expect(result.isDegraded).toBe(false);
    });

    it("should mark mailbox as degraded when inbox rate drops below threshold", () => {
      const entries: WarmupAnalyticsEntry[] = [
        { email: "test@example.com", date: "2026-02-18", sent: 20, landed_inbox: 10, landed_spam: 10, replied: 1, health_score: 0.5 },
        { email: "test@example.com", date: "2026-02-17", sent: 20, landed_inbox: 12, landed_spam: 8, replied: 2, health_score: 0.6 },
      ];

      const result = computeMailboxHealth(
        "mb_1", "test@example.com", "dom_1", "user_1",
        false, null, entries, thresholds, now, null,
      );

      expect(result.isDegraded).toBe(true);
      expect(result.degradedAt).toBeDefined();
    });

    it("should keep healthy when fewer than MIN_SENT_FOR_EVALUATION emails", () => {
      const entries: WarmupAnalyticsEntry[] = [
        { email: "test@example.com", date: "2026-02-18", sent: 3, landed_inbox: 1, landed_spam: 2, replied: 0, health_score: 0.33 },
      ];

      const result = computeMailboxHealth(
        "mb_1", "test@example.com", "dom_1", "user_1",
        false, null, entries, thresholds, now, null,
      );

      expect(result.healthScore).toBe(1);
      expect(result.isDegraded).toBe(false);
    });

    it("should mark recovered when previously degraded and inbox rate improves", () => {
      const entries: WarmupAnalyticsEntry[] = [
        { email: "test@example.com", date: "2026-02-18", sent: 20, landed_inbox: 19, landed_spam: 1, replied: 5, health_score: 0.95 },
      ];

      const result = computeMailboxHealth(
        "mb_1", "test@example.com", "dom_1", "user_1",
        true, new Date("2026-02-15"), entries, thresholds, now, null,
      );

      expect(result.isDegraded).toBe(false);
      expect(result.degradedAt).toBeNull();
    });

    it("should handle empty analytics entries", () => {
      const result = computeMailboxHealth(
        "mb_1", "test@example.com", "dom_1", "user_1",
        false, null, [], thresholds, now, null,
      );

      expect(result.healthScore).toBe(1);
      expect(result.isDegraded).toBe(false);
    });

    it("should incorporate account info into result", () => {
      const entries: WarmupAnalyticsEntry[] = [
        { email: "test@example.com", date: "2026-02-18", sent: 20, landed_inbox: 19, landed_spam: 1, replied: 5, health_score: 0.95 },
      ];

      const result = computeMailboxHealth(
        "mb_1", "test@example.com", "dom_1", "user_1",
        false, null, entries, thresholds, now,
        { email: "test@example.com", status: -1, warmup_status: 0, warmup_score: null, daily_limit: null },
      );

      // Source stores account status but doesn't factor it into isDegraded
      expect(result.accountStatus).toBe("disabled");
      expect(result.isDegraded).toBe(false);
    });

    it("should map account status -2 to banned", () => {
      const entries: WarmupAnalyticsEntry[] = [
        { email: "test@example.com", date: "2026-02-18", sent: 20, landed_inbox: 19, landed_spam: 1, replied: 5, health_score: 0.95 },
      ];

      const result = computeMailboxHealth(
        "mb_1", "test@example.com", "dom_1", "user_1",
        false, null, entries, thresholds, now,
        { email: "test@example.com", status: -2, warmup_status: 0, warmup_score: null, daily_limit: null },
      );

      expect(result.accountStatus).toBe("banned");
    });

    it("should map unknown account status to 'unknown'", () => {
      const entries: WarmupAnalyticsEntry[] = [
        { email: "test@example.com", date: "2026-02-18", sent: 20, landed_inbox: 19, landed_spam: 1, replied: 5, health_score: 0.95 },
      ];

      const result = computeMailboxHealth(
        "mb_1", "test@example.com", "dom_1", "user_1",
        false, null, entries, thresholds, now,
        { email: "test@example.com", status: 99, warmup_status: 0, warmup_score: null, daily_limit: null },
      );

      expect(result.accountStatus).toBe("unknown");
    });

    it("should map account status 1 to active", () => {
      const entries: WarmupAnalyticsEntry[] = [
        { email: "test@example.com", date: "2026-02-18", sent: 20, landed_inbox: 19, landed_spam: 1, replied: 5, health_score: 0.95 },
      ];

      const result = computeMailboxHealth(
        "mb_1", "test@example.com", "dom_1", "user_1",
        false, null, entries, thresholds, now,
        { email: "test@example.com", status: 1, warmup_status: 1, warmup_score: 85, daily_limit: 50 },
      );

      expect(result.accountStatus).toBe("active");
    });

    it("should default inboxRate to 1 when totalDelivered is 0", () => {
      const entries: WarmupAnalyticsEntry[] = [
        { email: "test@example.com", date: "2026-02-18", sent: 15, landed_inbox: 0, landed_spam: 0, replied: 0, health_score: 0 },
      ];

      const result = computeMailboxHealth(
        "mb_1", "test@example.com", "dom_1", "user_1",
        false, null, entries, thresholds, now, null,
      );

      expect(result.inboxRate).toBe(1);
      expect(result.spamRate).toBe(0);
      expect(result.isDegraded).toBe(false);
    });

    it("should keep existing degradedAt when isDegraded and wasDegraded", () => {
      const existingDegradedAt = new Date("2026-02-10T00:00:00Z");
      const entries: WarmupAnalyticsEntry[] = [
        { email: "test@example.com", date: "2026-02-18", sent: 20, landed_inbox: 5, landed_spam: 15, replied: 0, health_score: 0.25 },
      ];

      const result = computeMailboxHealth(
        "mb_1", "test@example.com", "dom_1", "user_1",
        true, existingDegradedAt, entries, thresholds, now, null,
      );

      expect(result.isDegraded).toBe(true);
      expect(result.degradedAt).toBe(existingDegradedAt);
    });

    it("should filter out entries older than lookback window", () => {
      const entries: WarmupAnalyticsEntry[] = [
        // Old entry beyond 7-day lookback
        { email: "test@example.com", date: "2026-01-01", sent: 50, landed_inbox: 5, landed_spam: 45, replied: 0, health_score: 0.1 },
        // Recent entry within window
        { email: "test@example.com", date: "2026-02-18", sent: 5, landed_inbox: 5, landed_spam: 0, replied: 2, health_score: 1 },
      ];

      const result = computeMailboxHealth(
        "mb_1", "test@example.com", "dom_1", "user_1",
        false, null, entries, thresholds, now, null,
      );

      // Only 5 sent within window, below MIN_SENT_FOR_EVALUATION → treated as healthy
      expect(result.totalSent).toBe(5);
      expect(result.healthScore).toBe(1);
      expect(result.isDegraded).toBe(false);
    });
  });

  // ─── recomputeDomainHealth ─────────────────────────────────────────────────

  describe("recomputeDomainHealth", () => {
    it("should mark domain as degraded when ratio exceeds threshold", async () => {
      healthCheckRepo.getDomainMailboxCounts.mockResolvedValue([
        { domainId: "dom_1", isDegraded: false, count: 2 },
        { domainId: "dom_1", isDegraded: true, count: 8 },
      ]);
      healthRepo.bulkUpdateDomainHealthFields.mockResolvedValue(undefined);

      await recomputeDomainHealth(["dom_1"]);

      expect(healthRepo.bulkUpdateDomainHealthFields).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ domainId: "dom_1", isDegraded: true }),
        ]),
      );
    });

    it("should mark domain as healthy when ratio is below threshold", async () => {
      healthCheckRepo.getDomainMailboxCounts.mockResolvedValue([
        { domainId: "dom_1", isDegraded: false, count: 8 },
        { domainId: "dom_1", isDegraded: true, count: 2 },
      ]);
      healthRepo.bulkUpdateDomainHealthFields.mockResolvedValue(undefined);

      await recomputeDomainHealth(["dom_1"]);

      expect(healthRepo.bulkUpdateDomainHealthFields).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ domainId: "dom_1", isDegraded: false }),
        ]),
      );
    });

    it("should handle empty domain list", async () => {
      await recomputeDomainHealth([]);

      expect(healthCheckRepo.getDomainMailboxCounts).not.toHaveBeenCalled();
    });

    it("should use custom degradation ratio from settingsMap and domainUserMap", async () => {
      healthCheckRepo.getDomainMailboxCounts.mockResolvedValue([
        { domainId: "dom_1", isDegraded: false, count: 5 },
        { domainId: "dom_1", isDegraded: true, count: 5 },
      ]);
      healthRepo.bulkUpdateDomainHealthFields.mockResolvedValue(undefined);

      const settingsMap = new Map([
        ["user_1", { autoSuspend: false, inboxRateThreshold: 0.9, domainDegradationRatio: 0.3 }],
      ]);
      const domainUserMap = new Map([["dom_1", "user_1"]]);

      await recomputeDomainHealth(["dom_1"], settingsMap, domainUserMap);

      // ratio = 5/10 = 0.5, > customRatio 0.3 → degraded
      expect(healthRepo.bulkUpdateDomainHealthFields).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ domainId: "dom_1", isDegraded: true }),
        ]),
      );
    });

    it("should treat zero total mailbox count as not degraded", async () => {
      healthCheckRepo.getDomainMailboxCounts.mockResolvedValue([]);
      healthRepo.bulkUpdateDomainHealthFields.mockResolvedValue(undefined);

      await recomputeDomainHealth(["dom_1"]);

      expect(healthRepo.bulkUpdateDomainHealthFields).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            domainId: "dom_1",
            isDegraded: false,
            degradedMailboxCount: 0,
            totalActiveMailboxCount: 0,
          }),
        ]),
      );
    });

    it("should use default thresholds when settingsMap is not provided", async () => {
      healthCheckRepo.getDomainMailboxCounts.mockResolvedValue([
        { domainId: "dom_1", isDegraded: false, count: 2 },
        { domainId: "dom_1", isDegraded: true, count: 8 },
      ]);
      healthRepo.bulkUpdateDomainHealthFields.mockResolvedValue(undefined);

      // No settingsMap or domainUserMap → should use HEALTH_CONSTANTS defaults (0.75)
      // ratio = 8/10 = 0.8 > 0.75 → degraded
      await recomputeDomainHealth(["dom_1"], undefined, undefined);

      expect(healthRepo.bulkUpdateDomainHealthFields).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ domainId: "dom_1", isDegraded: true }),
        ]),
      );
    });

    it("should ignore count rows with domainId not in input list", async () => {
      healthCheckRepo.getDomainMailboxCounts.mockResolvedValue([
        { domainId: "dom_1", isDegraded: true, count: 5 },
        { domainId: "dom_unknown", isDegraded: true, count: 10 },
      ]);
      healthRepo.bulkUpdateDomainHealthFields.mockResolvedValue(undefined);

      await recomputeDomainHealth(["dom_1"]);

      const updates = healthRepo.bulkUpdateDomainHealthFields.mock.calls[0][0] as Array<{ domainId: string }>;
      expect(updates).toHaveLength(1);
      expect(updates[0].domainId).toBe("dom_1");
    });

    it("should use default ratio when domainUserMap has no entry for domain", async () => {
      healthCheckRepo.getDomainMailboxCounts.mockResolvedValue([
        { domainId: "dom_1", isDegraded: false, count: 2 },
        { domainId: "dom_1", isDegraded: true, count: 8 },
      ]);
      healthRepo.bulkUpdateDomainHealthFields.mockResolvedValue(undefined);

      const settingsMap = new Map([["other_user", { autoSuspend: false, inboxRateThreshold: 0.5, domainDegradationRatio: 0.5 }]]);
      const domainUserMap = new Map<string, string>(); // dom_1 not mapped

      await recomputeDomainHealth(["dom_1"], settingsMap, domainUserMap);

      // Without userId mapping, falls back to HEALTH_CONSTANTS.DOMAIN_DEGRADED_RATIO = 0.75
      expect(healthRepo.bulkUpdateDomainHealthFields).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ domainId: "dom_1", isDegraded: true }),
        ]),
      );
    });
  });

  // ─── Branch coverage: mapAccountStatus, degradedAt ─────────────────────

  describe("computeMailboxHealth — branch coverage", () => {
    const thresholds = {
      inboxRateThreshold: 0.9,
      domainDegradationRatio: 0.75,
      autoSuspend: false,
    };
    const now = new Date("2026-02-19T12:00:00Z");

    it("should set degradedAt to now when newly degraded (wasDegraded=false)", () => {
      const entries: WarmupAnalyticsEntry[] = [
        { email: "t@e.com", date: "2026-02-18", sent: 20, landed_inbox: 5, landed_spam: 15, replied: 0, health_score: 0.25 },
      ];

      const result = computeMailboxHealth(
        "mb_1", "t@e.com", "dom_1", "user_1",
        false, null, entries, thresholds, now, null,
      );

      expect(result.isDegraded).toBe(true);
      expect(result.degradedAt).toEqual(now);
    });

    it("should return null warmupScore and dailyLimit when accountInfo is null", () => {
      const entries: WarmupAnalyticsEntry[] = [
        { email: "t@e.com", date: "2026-02-18", sent: 5, landed_inbox: 5, landed_spam: 0, replied: 0, health_score: 1 },
      ];

      const result = computeMailboxHealth(
        "mb_1", "t@e.com", "dom_1", "user_1",
        false, null, entries, thresholds, now, null,
      );

      expect(result.warmupScore).toBeNull();
      expect(result.dailyLimit).toBeNull();
      expect(result.accountStatus).toBeNull();
    });

    it("should return accountInfo values in early return when accountInfo is non-null but sent < MIN_SENT", () => {
      const entries: WarmupAnalyticsEntry[] = [
        { email: "t@e.com", date: "2026-02-18", sent: 3, landed_inbox: 3, landed_spam: 0, replied: 0, health_score: 1 },
      ];

      const accountInfo = { warmup_score: 75, daily_limit: 50, status: 1 } as any;

      const result = computeMailboxHealth(
        "mb_1", "t@e.com", "dom_1", "user_1",
        false, null, entries, thresholds, now, accountInfo,
      );

      expect(result.warmupScore).toBe(75);
      expect(result.dailyLimit).toBe(50);
      expect(result.accountStatus).toBe("active");
      // Still healthy by default since not enough data
      expect(result.healthScore).toBe(1);
      expect(result.isDegraded).toBe(false);
    });
  });

  // ─── Spam Test Integration ──────────────────────────────────────────────

  describe("computeMailboxHealth — spam test integration", () => {
    const thresholds = {
      inboxRateThreshold: 0.9,
      domainDegradationRatio: 0.75,
      autoSuspend: false,
    };
    const now = new Date("2026-02-19T12:00:00Z");

    it("should degrade when spam test inbox rate is below threshold (priority over warmup)", () => {
      // Warmup shows 95% inbox — healthy
      const entries: WarmupAnalyticsEntry[] = [
        { email: "t@e.com", date: "2026-02-18", sent: 20, landed_inbox: 19, landed_spam: 1, replied: 5, health_score: 0.95 },
      ];
      // Spam test shows 25% inbox — degraded
      const spamData = { inboxRate: 0.25, testCount: 4, inboxCount: 1, totalCount: 4 };

      const result = computeMailboxHealth(
        "mb_1", "t@e.com", "dom_1", "user_1",
        false, null, entries, thresholds, now, null, spamData,
      );

      expect(result.isDegraded).toBe(true);
      expect(result.degradationReason).toContain("Spam test");
      expect(result.degradationReason).toContain("25%");
      // Health score should be MIN(warmup, spam) = 0.25
      expect(result.healthScore).toBeLessThanOrEqual(0.25);
    });

    it("should stay healthy when spam test inbox rate is above threshold", () => {
      const entries: WarmupAnalyticsEntry[] = [
        { email: "t@e.com", date: "2026-02-18", sent: 20, landed_inbox: 19, landed_spam: 1, replied: 5, health_score: 0.95 },
      ];
      const spamData = { inboxRate: 0.95, testCount: 4, inboxCount: 19, totalCount: 20 };

      const result = computeMailboxHealth(
        "mb_1", "t@e.com", "dom_1", "user_1",
        false, null, entries, thresholds, now, null, spamData,
      );

      expect(result.isDegraded).toBe(false);
      expect(result.degradationReason).toBeNull();
    });

    it("should ignore spam test data when testCount < MIN_SPAM_TESTS_FOR_EVALUATION", () => {
      const entries: WarmupAnalyticsEntry[] = [
        { email: "t@e.com", date: "2026-02-18", sent: 20, landed_inbox: 19, landed_spam: 1, replied: 5, health_score: 0.95 },
      ];
      // Only 1 test — below minimum
      const spamData = { inboxRate: 0.0, testCount: 1, inboxCount: 0, totalCount: 1 };

      const result = computeMailboxHealth(
        "mb_1", "t@e.com", "dom_1", "user_1",
        false, null, entries, thresholds, now, null, spamData,
      );

      // Should use warmup only — 95% inbox → healthy
      expect(result.isDegraded).toBe(false);
      expect(result.degradationReason).toBeNull();
    });

    it("should use warmup for degradation reason when no spam test data", () => {
      const entries: WarmupAnalyticsEntry[] = [
        { email: "t@e.com", date: "2026-02-18", sent: 20, landed_inbox: 10, landed_spam: 10, replied: 1, health_score: 0.5 },
      ];

      const result = computeMailboxHealth(
        "mb_1", "t@e.com", "dom_1", "user_1",
        false, null, entries, thresholds, now, null, null,
      );

      expect(result.isDegraded).toBe(true);
      expect(result.degradationReason).toContain("Warmup");
      expect(result.degradationReason).toContain("50%");
    });

    it("should use spam test inbox rate even when no warmup data but sufficient spam tests", () => {
      // No warmup data
      const entries: WarmupAnalyticsEntry[] = [];
      const spamData = { inboxRate: 0.5, testCount: 4, inboxCount: 2, totalCount: 4 };

      const result = computeMailboxHealth(
        "mb_1", "t@e.com", "dom_1", "user_1",
        false, null, entries, thresholds, now, null, spamData,
      );

      expect(result.isDegraded).toBe(true);
      expect(result.degradationReason).toContain("Spam test");
      expect(result.healthScore).toBe(0.5);
    });

    it("should set healthScore to MIN of warmup and spam test inbox rates", () => {
      const entries: WarmupAnalyticsEntry[] = [
        { email: "t@e.com", date: "2026-02-18", sent: 20, landed_inbox: 18, landed_spam: 2, replied: 5, health_score: 0.9 },
      ];
      const spamData = { inboxRate: 0.7, testCount: 10, inboxCount: 7, totalCount: 10 };

      const result = computeMailboxHealth(
        "mb_1", "t@e.com", "dom_1", "user_1",
        false, null, entries, thresholds, now, null, spamData,
      );

      // warmupRate = 18/20 = 0.9, spamRate = 0.7 → min = 0.7
      expect(result.healthScore).toBe(0.7);
    });

    it("should set degradationReason to null when healthy from both signals", () => {
      const entries: WarmupAnalyticsEntry[] = [
        { email: "t@e.com", date: "2026-02-18", sent: 20, landed_inbox: 19, landed_spam: 1, replied: 5, health_score: 0.95 },
      ];
      const spamData = { inboxRate: 0.95, testCount: 5, inboxCount: 19, totalCount: 20 };

      const result = computeMailboxHealth(
        "mb_1", "t@e.com", "dom_1", "user_1",
        false, null, entries, thresholds, now, null, spamData,
      );

      expect(result.isDegraded).toBe(false);
      expect(result.degradationReason).toBeNull();
    });
  });
});
