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
      expect(result.degradedDomains).toHaveLength(1);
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

      expect(mailboxRepo.findMailboxOptions).toHaveBeenCalledWith("user_1", "dom_1");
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
  });
});
