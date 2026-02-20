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
  });
});
