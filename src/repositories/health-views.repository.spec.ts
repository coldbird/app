/**
 * Health Views Repository Tests — Sparklines, heatmaps, paginated views
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  mailbox: {
    findMany: jest.fn<any>(),
    count: jest.fn<any>(),
  },
  mailboxDailySummary: {
    findMany: jest.fn<any>(),
  },
  $queryRaw: jest.fn<any>(),
  $queryRawUnsafe: jest.fn<any>(),
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import {
  getSparklineData,
  getHeatmapData,
  findAllMailboxesWithHealth,
  findMailboxesHealthPaginated,
} from "./health-views.repository";

describe("HealthViewsRepository", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("getSparklineData", () => {
    it("should return sparkline map for mailbox ids", async () => {
      mockPrisma.$queryRawUnsafe.mockResolvedValue([
        { mailboxId: "mb1", date: new Date("2026-02-19"), inboxRate: 0.92 },
        { mailboxId: "mb1", date: new Date("2026-02-18"), inboxRate: 0.88 },
      ]);

      const result = await getSparklineData(["mb1"]);

      expect(result).toBeInstanceOf(Map);
    });

    it("should return empty map for empty mailbox ids", async () => {
      const result = await getSparklineData([]);

      expect(result).toBeInstanceOf(Map);
      expect(result.size).toBe(0);
      expect(mockPrisma.$queryRawUnsafe).not.toHaveBeenCalled();
    });
  });

  describe("getHeatmapData", () => {
    it("should return heatmap cells", async () => {
      mockPrisma.$queryRaw.mockResolvedValue([
        { mailboxId: "mb1", emailAddress: "test@example.com", date: new Date("2026-02-19"), inboxRate: 0.9 },
      ]);

      const result = await getHeatmapData("user_1", 7);

      expect(result).toHaveLength(1);
    });
  });

  describe("findAllMailboxesWithHealth", () => {
    it("should return all active mailboxes with health data", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([
        { id: "mb1", healthScore: 0.9, isDegraded: false },
      ]);

      const result = await findAllMailboxesWithHealth("user_1");

      expect(result).toHaveLength(1);
    });
  });

  describe("findMailboxesHealthPaginated", () => {
    it("should return paginated results", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);

      const result = await findMailboxesHealthPaginated({
        userId: "user_1",
        page: 1,
      });

      expect(result.items).toEqual([]);
      expect(result.total).toBe(0);
    });

    it("should apply search filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);

      await findMailboxesHealthPaginated({
        userId: "user_1",
        page: 1,
        search: "test",
      });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalled();
    });

    it("should apply status=degraded filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);

      await findMailboxesHealthPaginated({
        userId: "user_1",
        status: "degraded",
      });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ isDegraded: true }),
        }),
      );
    });

    it("should apply status=healthy filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);

      await findMailboxesHealthPaginated({
        userId: "user_1",
        status: "healthy",
      });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ isDegraded: false }),
        }),
      );
    });

    it("should apply domainId filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);

      await findMailboxesHealthPaginated({
        userId: "user_1",
        page: 1,
        domainId: "d1",
      });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ domainId: "d1" }),
        }),
      );
    });

    it("should apply provider filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);

      await findMailboxesHealthPaginated({
        userId: "user_1",
        page: 1,
        provider: "INSTANTLY",
      });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            sequencerMailboxes: expect.objectContaining({
              some: expect.objectContaining({
                sequencer: expect.objectContaining({ type: "INSTANTLY" }),
              }),
            }),
          }),
        }),
      );
    });

    it("should apply warmupDaysMin and warmupDaysMax filters", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);

      await findMailboxesHealthPaginated({
        userId: "user_1",
        page: 1,
        warmupDaysMin: 5,
        warmupDaysMax: 30,
      });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            sequencerMailboxes: expect.objectContaining({
              some: expect.objectContaining({
                warmupStartedAt: expect.any(Object),
              }),
            }),
          }),
        }),
      );
    });
  });
});
