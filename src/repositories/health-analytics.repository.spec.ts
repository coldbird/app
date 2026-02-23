/**
 * Health Analytics Repository Tests — Aggregated metrics + daily summaries
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  $queryRaw: jest.fn<any>(),
  $queryRawUnsafe: jest.fn<any>(),
  $executeRaw: jest.fn<any>(),
  mailboxDailySummary: {
    upsert: jest.fn<any>(),
  },
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import {
  upsertDailySummaries,
  getAggregatedMetrics,
  findSnapshotsForBackfill,
} from "./health-analytics.repository";

describe("HealthAnalyticsRepository", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("upsertDailySummaries", () => {
    it("should bulk upsert summaries via raw SQL", async () => {
      mockPrisma.$executeRaw.mockResolvedValue(5);

      await upsertDailySummaries([
        {
          mailboxId: "mb1",
          date: new Date("2026-02-19"),
          sent: 50,
          landedInbox: 47,
          landedSpam: 3,
          replied: 0,
          inboxRate: 0.94,
          spamRate: 0.06,
          healthScore: 0.95,
          isDegraded: false,
          warmupScore: null,
          dailyLimit: null,
          accountStatus: null,
        },
      ]);

      expect(mockPrisma.$executeRaw).toHaveBeenCalled();
    });

    it("should handle empty array", async () => {
      await upsertDailySummaries([]);

      expect(mockPrisma.$executeRaw).not.toHaveBeenCalled();
    });
  });

  describe("getAggregatedMetrics", () => {
    it("should return time-bucketed aggregates", async () => {
      mockPrisma.$queryRawUnsafe.mockResolvedValue([
        {
          bucket: new Date("2026-02-19"),
          avg_inbox_rate: 0.92,
          avg_spam_rate: 0.04,
          avg_health_score: 0.9,
          total_sent: BigInt(500),
          total_inbox: BigInt(460),
          total_spam: BigInt(20),
          total_replied: BigInt(10),
          mailbox_count: BigInt(5),
          avg_warmup_score: null,
          avg_daily_limit: null,
        },
      ]);

      const result = await getAggregatedMetrics({
        userId: "user_1",
        from: new Date("2026-02-01"),
        to: new Date("2026-02-19"),
        granularity: "day",
      });

      expect(result).toHaveLength(1);
    });

    it("should include filters for domainId and mailboxId", async () => {
      mockPrisma.$queryRawUnsafe.mockResolvedValue([
        {
          bucket: new Date("2026-02-19"),
          avg_inbox_rate: 0.85,
          avg_spam_rate: 0.05,
          avg_health_score: 0.88,
          total_sent: BigInt(100),
          total_inbox: BigInt(85),
          total_spam: BigInt(5),
          total_replied: BigInt(2),
          mailbox_count: BigInt(1),
          avg_warmup_score: 75.5,
          avg_daily_limit: 30.0,
        },
      ]);

      const result = await getAggregatedMetrics({
        userId: "user_1",
        from: new Date("2026-02-01"),
        to: new Date("2026-02-19"),
        granularity: "week",
        domainId: "d1",
        mailboxId: "mb1",
      });

      expect(result).toHaveLength(1);
      expect(result[0].warmupScore).toBe(75.5);
      expect(result[0].dailyLimit).toBe(30);
    });

    it("should handle 'month' granularity", async () => {
      mockPrisma.$queryRawUnsafe.mockResolvedValue([]);

      const result = await getAggregatedMetrics({
        userId: "user_1",
        from: new Date("2026-01-01"),
        to: new Date("2026-02-19"),
        granularity: "month",
      });

      expect(result).toEqual([]);
    });
  });

  describe("findSnapshotsForBackfill", () => {
    it("should find latest snapshot per mailbox per day", async () => {
      mockPrisma.$queryRawUnsafe.mockResolvedValue([
        { mailboxId: "mb1", day: new Date("2026-02-19"), healthScore: 0.9 },
      ]);

      const result = await findSnapshotsForBackfill("user_1", new Date("2026-02-19"));

      expect(result).toHaveLength(1);
    });

    it("should work without userId (unscoped)", async () => {
      mockPrisma.$queryRawUnsafe.mockResolvedValue([]);

      const result = await findSnapshotsForBackfill();

      expect(result).toEqual([]);
    });

    it("should work with userId but no targetDate", async () => {
      mockPrisma.$queryRawUnsafe.mockResolvedValue([]);

      const result = await findSnapshotsForBackfill("user_1");

      expect(result).toEqual([]);
    });
  });
});
