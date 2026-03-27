/**
 * Health Dashboard Service Tests — Dashboard views for health monitoring
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/health.repository");
jest.mock("@/repositories/health-settings.repository");
jest.mock("@/repositories/health-analytics.repository");
jest.mock("@/repositories/domain.repository");
jest.mock("@/repositories/mailbox.repository");
jest.mock("@/services/health-computation.service");

import {
  getHealthDashboard,
  getHealthSettings,
  updateHealthSettings,
  getHealthAnalytics,
  getMailboxHealthHistory,
  getDomainOptionsForUser,
  getMailboxOptionsForUser,
  populateDailySummaries,
} from "./health-dashboard.service";

const healthRepo = require("@/repositories/health.repository") as {
  getHealthSummary: jest.Mock<any>;
  findDegradedMailboxes: jest.Mock<any>;
  findDegradedDomains: jest.Mock<any>;
  findHealthSnapshots: jest.Mock<any>;
};

const healthSettingsRepo = require("@/repositories/health-settings.repository") as {
  findHealthSettingsByUserId: jest.Mock<any>;
  upsertHealthSettings: jest.Mock<any>;
};

const healthAnalyticsRepo = require("@/repositories/health-analytics.repository") as {
  getAggregatedMetrics: jest.Mock<any>;
  upsertDailySummaries: jest.Mock<any>;
  findSnapshotsForBackfill: jest.Mock<any>;
};

const domainRepo = require("@/repositories/domain.repository") as {
  findDomainOptions: jest.Mock<any>;
};

const mailboxRepo = require("@/repositories/mailbox.repository") as {
  findMailboxOptions: jest.Mock<any>;
};

describe("HealthDashboardService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ─── getHealthDashboard ────────────────────────────────────────────────────

  describe("getHealthDashboard", () => {
    it("should return summary, degraded mailboxes, and degraded domains", async () => {
      healthRepo.getHealthSummary.mockResolvedValue({
        totalActive: 10,
        totalDegraded: 2,
        totalHealthy: 8,
        degradedDomains: 1,
      });
      healthRepo.findDegradedMailboxes.mockResolvedValue([
        {
          id: "mb_1",
          emailAddress: "bad@example.com",
          healthScore: 0.5,
          isDegraded: true,
          lastHealthCheck: new Date(),
          degradedAt: new Date(),
          sequencerMailboxes: [],
          healthSnapshots: [],
          domain: { id: "dom_1", name: "example.com" },
          virtualProfile: null,
        },
      ]);
      healthRepo.findDegradedDomains.mockResolvedValue([
        { id: "dom_1", name: "example.com", degradedMailboxCount: 2 },
      ]);

      const result = await getHealthDashboard("user_1");

      expect(result.summary.totalActive).toBe(10);
      expect(result.degradedMailboxes).toHaveLength(1);
      expect(result.degradedMailboxes[0].warmupStartedAt).toBeNull();
      expect(result.degradedMailboxes[0].accountStatus).toBeNull();
      expect(result.degradedMailboxes[0].virtualProfile).toBeNull();
      expect(result.degradedDomains).toHaveLength(1);
    });

    it("should map warmupStartedAt and accountStatus from populated nested arrays", async () => {
      const warmupDate = new Date("2026-01-01");
      healthRepo.getHealthSummary.mockResolvedValue({
        totalActive: 5,
        totalDegraded: 1,
        totalHealthy: 4,
        degradedDomains: 0,
      });
      healthRepo.findDegradedMailboxes.mockResolvedValue([
        {
          id: "mb_1",
          emailAddress: "test@example.com",
          healthScore: 0.5,
          isDegraded: true,
          lastHealthCheck: new Date(),
          degradedAt: new Date(),
          sequencerMailboxes: [{ warmupStartedAt: warmupDate }],
          healthSnapshots: [{ accountStatus: "ACTIVE" }],
          domain: { id: "dom_1", name: "example.com" },
          virtualProfile: { firstName: "Jane", lastName: "Doe" },
        },
      ]);
      healthRepo.findDegradedDomains.mockResolvedValue([]);

      const result = await getHealthDashboard("user_1");

      expect(result.degradedMailboxes[0].warmupStartedAt).toEqual(warmupDate);
      expect(result.degradedMailboxes[0].accountStatus).toBe("ACTIVE");
      expect(result.degradedMailboxes[0].virtualProfile).toEqual({ firstName: "Jane", lastName: "Doe" });
    });

    it("should work without userId parameter", async () => {
      healthRepo.getHealthSummary.mockResolvedValue({
        totalActive: 0,
        totalDegraded: 0,
        totalHealthy: 0,
        degradedDomains: 0,
      });
      healthRepo.findDegradedMailboxes.mockResolvedValue([]);
      healthRepo.findDegradedDomains.mockResolvedValue([]);

      const result = await getHealthDashboard();

      expect(result.summary.totalActive).toBe(0);
      expect(result.degradedMailboxes).toHaveLength(0);
    });
  });

  // ─── getHealthSettings ─────────────────────────────────────────────────────

  describe("getHealthSettings", () => {
    it("should return user settings when they exist", async () => {
      healthSettingsRepo.findHealthSettingsByUserId.mockResolvedValue({
        autoSuspend: true,
        inboxRateThreshold: 0.85,
        domainDegradationRatio: 0.6,
      });

      const result = await getHealthSettings("user_1");

      expect(result.autoSuspend).toBe(true);
      expect(result.inboxRateThreshold).toBe(0.85);
    });

    it("should return defaults when no settings exist", async () => {
      healthSettingsRepo.findHealthSettingsByUserId.mockResolvedValue(null);

      const result = await getHealthSettings("user_1");

      expect(result.autoSuspend).toBe(false);
      expect(result.inboxRateThreshold).toBe(0.9);
      expect(result.domainDegradationRatio).toBe(0.75);
    });
  });

  // ─── updateHealthSettings ──────────────────────────────────────────────────

  describe("updateHealthSettings", () => {
    it("should upsert health settings", async () => {
      healthSettingsRepo.upsertHealthSettings.mockResolvedValue(undefined);

      await updateHealthSettings("user_1", {
        autoSuspend: true,
        inboxRateThreshold: 0.85,
        domainDegradationRatio: 0.6,
      });

      expect(healthSettingsRepo.upsertHealthSettings).toHaveBeenCalledWith("user_1", {
        autoSuspend: true,
        inboxRateThreshold: 0.85,
        domainDegradationRatio: 0.6,
      });
    });
  });

  // ─── getHealthAnalytics ────────────────────────────────────────────────────

  describe("getHealthAnalytics", () => {
    it("should return analytics with trends", async () => {
      healthAnalyticsRepo.getAggregatedMetrics
        .mockResolvedValueOnce([
          { sent: 500, landedInbox: 460, landedSpam: 25, replied: 15, inboxRate: 0.92, spamRate: 0.05, warmupScore: 0.85 },
        ])
        .mockResolvedValueOnce([
          { sent: 400, landedInbox: 352, landedSpam: 32, replied: 8, inboxRate: 0.88, spamRate: 0.08, warmupScore: 0.8 },
        ]);

      const result = await getHealthAnalytics("user_1");

      expect(result.points).toHaveLength(1);
      expect(result.points[0].inboxRate).toBe(0.92);
      expect(result.trends).toBeDefined();
    });

    it("should handle custom date range and granularity", async () => {
      healthAnalyticsRepo.getAggregatedMetrics.mockResolvedValue([]);

      const result = await getHealthAnalytics("user_1", {
        from: "2026-01-01",
        to: "2026-02-01",
        granularity: "week" as const,
        domainId: "dom_1",
      });

      expect(result).toBeDefined();
      expect(result.domainId).toBe("dom_1");
    });

    it("should return null trends when both periods are empty", async () => {
      healthAnalyticsRepo.getAggregatedMetrics
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);

      const result = await getHealthAnalytics("user_1");

      expect(result.trends).toBeNull();
    });

    it("should handle zero previous sent volume for reply rate", async () => {
      healthAnalyticsRepo.getAggregatedMetrics
        .mockResolvedValueOnce([
          { sent: 100, landedInbox: 90, landedSpam: 5, replied: 10, inboxRate: 0.9, spamRate: 0.05, warmupScore: 0.8 },
        ])
        .mockResolvedValueOnce([
          { sent: 0, landedInbox: 0, landedSpam: 0, replied: 0, inboxRate: 0, spamRate: 0, warmupScore: 0.7 },
        ]);

      const result = await getHealthAnalytics("user_1");

      expect(result.trends).toBeDefined();
      expect(result.trends!.replyRate).toBeDefined();
    });

    it("should return null warmupScore trend when all warmup scores are null", async () => {
      healthAnalyticsRepo.getAggregatedMetrics
        .mockResolvedValueOnce([
          { sent: 100, landedInbox: 90, landedSpam: 5, replied: 10, inboxRate: 0.9, spamRate: 0.05, warmupScore: null },
        ])
        .mockResolvedValueOnce([
          { sent: 80, landedInbox: 70, landedSpam: 5, replied: 5, inboxRate: 0.88, spamRate: 0.06, warmupScore: null },
        ]);

      const result = await getHealthAnalytics("user_1");

      expect(result.trends).toBeDefined();
      expect(result.trends!.warmupScore).toBeNull();
    });

    it("should compute flat trends when deltas are near zero", async () => {
      healthAnalyticsRepo.getAggregatedMetrics
        .mockResolvedValueOnce([
          { sent: 100, landedInbox: 90, landedSpam: 5, replied: 10, inboxRate: 0.9, spamRate: 0.05, warmupScore: 0.8 },
        ])
        .mockResolvedValueOnce([
          { sent: 100, landedInbox: 90, landedSpam: 5, replied: 10, inboxRate: 0.9, spamRate: 0.05, warmupScore: 0.8 },
        ]);

      const result = await getHealthAnalytics("user_1");

      expect(result.trends).toBeDefined();
      expect(result.trends!.sentVolume!.direction).toBe("flat");
      expect(result.trends!.inboxRate!.direction).toBe("flat");
    });

    it("should compute down trends when metrics decrease", async () => {
      healthAnalyticsRepo.getAggregatedMetrics
        .mockResolvedValueOnce([
          { sent: 50, landedInbox: 40, landedSpam: 8, replied: 2, inboxRate: 0.8, spamRate: 0.16, warmupScore: 0.6 },
        ])
        .mockResolvedValueOnce([
          { sent: 100, landedInbox: 90, landedSpam: 5, replied: 10, inboxRate: 0.9, spamRate: 0.05, warmupScore: 0.85 },
        ]);

      const result = await getHealthAnalytics("user_1");

      expect(result.trends).toBeDefined();
      expect(result.trends!.sentVolume!.direction).toBe("down");
    });

    it("should include mailboxId in result when provided", async () => {
      healthAnalyticsRepo.getAggregatedMetrics.mockResolvedValue([]);

      const result = await getHealthAnalytics("user_1", {
        mailboxId: "mb_1",
      });

      expect(result.mailboxId).toBe("mb_1");
    });

    it("should compute flat direction when previous is 0 but current is positive", async () => {
      healthAnalyticsRepo.getAggregatedMetrics
        .mockResolvedValueOnce([
          { sent: 100, landedInbox: 90, landedSpam: 5, replied: 10, inboxRate: 0.9, spamRate: 0.05, warmupScore: 0.8 },
        ])
        .mockResolvedValueOnce([
          { sent: 0, landedInbox: 0, landedSpam: 0, replied: 0, inboxRate: 0, spamRate: 0, warmupScore: null },
        ]);

      const result = await getHealthAnalytics("user_1");

      expect(result.trends).toBeDefined();
      // When previous is 0 but current > 0, delta = 0 → flat
      expect(result.trends!.sentVolume!.direction).toBe("flat");
      expect(result.trends!.sentVolume!.delta).toBe(0);
    });

    it("should compute warmupScore trend when only current period has scores", async () => {
      healthAnalyticsRepo.getAggregatedMetrics
        .mockResolvedValueOnce([
          { sent: 100, landedInbox: 90, landedSpam: 5, replied: 10, inboxRate: 0.9, spamRate: 0.05, warmupScore: 0.85 },
        ])
        .mockResolvedValueOnce([
          { sent: 80, landedInbox: 70, landedSpam: 5, replied: 5, inboxRate: 0.88, spamRate: 0.06, warmupScore: null },
        ]);

      const result = await getHealthAnalytics("user_1");

      expect(result.trends).toBeDefined();
      // Only current has warmupScore — previous avg is 0 since no valid scores
      expect(result.trends!.warmupScore).toBeDefined();
    });

    it("should exclude domainId and mailboxId from result when not provided", async () => {
      healthAnalyticsRepo.getAggregatedMetrics.mockResolvedValue([]);

      const result = await getHealthAnalytics("user_1", { from: "2026-01-01", to: "2026-02-01" });

      expect(result.domainId).toBeUndefined();
      expect(result.mailboxId).toBeUndefined();
    });

    it("should return null trends for individual metrics when both periods have all zeros", async () => {
      healthAnalyticsRepo.getAggregatedMetrics
        .mockResolvedValueOnce([
          { sent: 0, landedInbox: 0, landedSpam: 0, replied: 0, inboxRate: 0, spamRate: 0, warmupScore: null },
        ])
        .mockResolvedValueOnce([
          { sent: 0, landedInbox: 0, landedSpam: 0, replied: 0, inboxRate: 0, spamRate: 0, warmupScore: null },
        ]);

      const result = await getHealthAnalytics("user_1");

      expect(result.trends).toBeDefined();
      // buildTrend(0, 0) returns null for each metric
      expect(result.trends!.sentVolume).toBeNull();
      expect(result.trends!.inboxRate).toBeNull();
      expect(result.trends!.spamRate).toBeNull();
      expect(result.trends!.replyRate).toBeNull();
      expect(result.trends!.warmupScore).toBeNull();
    });
  });

  // ─── getMailboxHealthHistory ───────────────────────────────────────────────

  describe("getMailboxHealthHistory", () => {
    it("should return health snapshots for a mailbox", async () => {
      healthRepo.findHealthSnapshots.mockResolvedValue([
        { date: "2026-02-18", healthScore: 0.9, inboxRate: 0.92 },
        { date: "2026-02-19", healthScore: 0.85, inboxRate: 0.88 },
      ]);

      const result = await getMailboxHealthHistory("mb_1");

      expect(result).toHaveLength(2);
    });

    it("should support date range filtering", async () => {
      healthRepo.findHealthSnapshots.mockResolvedValue([]);

      const result = await getMailboxHealthHistory("mb_1", {
        from: new Date("2026-01-01"),
        to: new Date("2026-01-15"),
      });

      expect(healthRepo.findHealthSnapshots).toHaveBeenCalledWith(
        "mb_1",
        expect.objectContaining({ from: expect.any(Date) }),
      );
      expect(result).toHaveLength(0);
    });
  });

  // ─── getDomainOptionsForUser ───────────────────────────────────────────────

  describe("getDomainOptionsForUser", () => {
    it("should return domain dropdown options", async () => {
      domainRepo.findDomainOptions.mockResolvedValue([
        { id: "dom_1", name: "example.com" },
        { id: "dom_2", name: "test.com" },
      ]);

      const result = await getDomainOptionsForUser("user_1");

      expect(result).toHaveLength(2);
    });
  });

  // ─── getMailboxOptionsForUser ──────────────────────────────────────────────

  describe("getMailboxOptionsForUser", () => {
    it("should return mailbox dropdown options", async () => {
      mailboxRepo.findMailboxOptions.mockResolvedValue([
        { id: "mb_1", emailAddress: "a@example.com" },
      ]);

      const result = await getMailboxOptionsForUser("user_1");

      expect(result).toHaveLength(1);
    });

    it("should filter by domain", async () => {
      mailboxRepo.findMailboxOptions.mockResolvedValue([]);

      await getMailboxOptionsForUser("user_1", "dom_1");

      expect(mailboxRepo.findMailboxOptions).toHaveBeenCalledWith("user_1", "dom_1", undefined, undefined);
    });
  });

  // ─── populateDailySummaries ────────────────────────────────────────────────

  describe("populateDailySummaries", () => {
    it("should backfill daily summaries from snapshots", async () => {
      healthAnalyticsRepo.findSnapshotsForBackfill.mockResolvedValue([
        { id: "snap_1" },
        { id: "snap_2" },
      ]);
      healthAnalyticsRepo.upsertDailySummaries.mockResolvedValue(undefined);

      const count = await populateDailySummaries();

      expect(count).toBeGreaterThanOrEqual(0);
    });

    it("should return 0 when no snapshots found", async () => {
      healthAnalyticsRepo.findSnapshotsForBackfill.mockResolvedValue([]);

      const count = await populateDailySummaries();

      expect(count).toBe(0);
      expect(healthAnalyticsRepo.upsertDailySummaries).not.toHaveBeenCalled();
    });

    it("should process snapshots in batches of 50", async () => {
      const snapshots = Array.from({ length: 75 }, (_, i) => ({
        mailboxId: `mb_${i}`,
        day: new Date("2026-02-18"),
        sent: 10,
        landedInbox: 9,
        landedSpam: 0,
        replied: 1,
        inboxRate: 0.9,
        spamRate: 0,
        healthScore: 0.9,
        isDegraded: false,
        warmupScore: 0.8,
        dailyLimit: 50,
        accountStatus: "ACTIVE",
      }));
      healthAnalyticsRepo.findSnapshotsForBackfill.mockResolvedValue(snapshots);
      healthAnalyticsRepo.upsertDailySummaries.mockResolvedValue(undefined);

      const count = await populateDailySummaries(new Date("2026-02-18"));

      expect(count).toBe(75);
      expect(healthAnalyticsRepo.upsertDailySummaries).toHaveBeenCalledTimes(2);
    });
  });
});
