/**
 * Health Repository Tests — Snapshots + dashboard aggregates
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  mailboxHealthSnapshot: {
    create: jest.fn<any>(),
    createMany: jest.fn<any>(),
    findMany: jest.fn<any>(),
    deleteMany: jest.fn<any>(),
  },
  mailbox: {
    update: jest.fn<any>(),
    findMany: jest.fn<any>(),
    count: jest.fn<any>(),
  },
  domain: {
    findMany: jest.fn<any>(),
    count: jest.fn<any>(),
  },
  $queryRaw: jest.fn<any>(),
  $executeRaw: jest.fn<any>(),
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import {
  createHealthSnapshot,
  createManyHealthSnapshots,
  updateMailboxHealthFields,
  bulkUpdateMailboxHealthFields,
  bulkUpdateDomainHealthFields,
  deleteSnapshotsOlderThan,
  findDegradedMailboxes,
  findDegradedDomains,
  findHealthSnapshots,
  findLatestSnapshots,
  getHealthSummary,
} from "./health.repository";

describe("HealthRepository", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("createHealthSnapshot", () => {
    it("should create a single snapshot", async () => {
      mockPrisma.mailboxHealthSnapshot.create.mockResolvedValue({
        id: "hs1",
        mailboxId: "mb1",
        healthScore: 0.95,
      });

      const result = await createHealthSnapshot({
        mailbox: { connect: { id: "mb1" } },
        healthScore: 0.95,
        inboxRate: 0.94,
        spamRate: 0.06,
        sent: 50,
        landedInbox: 47,
        landedSpam: 3,
        replied: 0,
        isDegraded: false,
      });

      expect(result.healthScore).toBe(0.95);
    });
  });

  describe("createManyHealthSnapshots", () => {
    it("should bulk-create snapshots", async () => {
      mockPrisma.mailboxHealthSnapshot.createMany.mockResolvedValue({ count: 10 });

      const result = await createManyHealthSnapshots(
        Array.from({ length: 10 }, (_, i) => ({
          mailboxId: `mb_${i}`,
          healthScore: 0.9,
          inboxRate: 0.9,
          spamRate: 0.1,
          sent: 50,
          landedInbox: 45,
          landedSpam: 5,
          replied: 0,
          isDegraded: false,
        })),
      );

      expect(result.count).toBe(10);
    });
  });

  describe("updateMailboxHealthFields", () => {
    it("should update health fields on mailbox", async () => {
      mockPrisma.mailbox.update.mockResolvedValue({
        id: "mb1",
        healthScore: 0.85,
        isDegraded: false,
      });

      const result = await updateMailboxHealthFields("mb1", {
        healthScore: 0.85,
        isDegraded: false,
        lastHealthCheck: new Date(),
      });

      expect(result.healthScore).toBe(0.85);
    });
  });

  describe("deleteSnapshotsOlderThan", () => {
    it("should delete old snapshots", async () => {
      mockPrisma.mailboxHealthSnapshot.deleteMany.mockResolvedValue({ count: 100 });

      const cutoff = new Date("2025-01-01");
      const result = await deleteSnapshotsOlderThan(cutoff);

      expect(result).toBe(100);
    });
  });

  describe("findDegradedMailboxes", () => {
    it("should return degraded mailboxes", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([
        { id: "mb1", isDegraded: true, healthScore: 0.3 },
      ]);

      const result = await findDegradedMailboxes("user_1");

      expect(result).toHaveLength(1);
      expect(result[0].isDegraded).toBe(true);
    });
  });

  describe("findDegradedDomains", () => {
    it("should return degraded domains", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([
        { id: "d1", isDegraded: true },
      ]);

      const result = await findDegradedDomains("user_1");

      expect(result).toHaveLength(1);
    });
  });

  describe("findHealthSnapshots", () => {
    it("should return snapshots for mailbox with date filter", async () => {
      mockPrisma.mailboxHealthSnapshot.findMany.mockResolvedValue([
        { id: "hs1", healthScore: 0.9 },
        { id: "hs2", healthScore: 0.85 },
      ]);

      const result = await findHealthSnapshots("mb1", {
        from: new Date("2026-02-01"),
        to: new Date("2026-02-19"),
      });

      expect(result).toHaveLength(2);
    });
  });

  describe("getHealthSummary", () => {
    it("should return dashboard aggregates", async () => {
      mockPrisma.mailbox.count
        .mockResolvedValueOnce(100)  // totalActive
        .mockResolvedValueOnce(5)    // totalDegraded
        .mockResolvedValueOnce(95);  // totalHealthy
      mockPrisma.domain.count.mockResolvedValue(3);

      const result = await getHealthSummary("user_1");

      expect(result.totalActive).toBe(100);
      expect(result.totalDegraded).toBe(5);
    });

    it("should work without userId (admin/unscoped)", async () => {
      mockPrisma.mailbox.count
        .mockResolvedValueOnce(200)
        .mockResolvedValueOnce(10)
        .mockResolvedValueOnce(190);
      mockPrisma.domain.count.mockResolvedValue(5);

      const result = await getHealthSummary();

      expect(result.totalActive).toBe(200);
      expect(result.degradedDomains).toBe(5);
    });
  });

  describe("createManyHealthSnapshots (empty)", () => {
    it("should return count 0 for empty array", async () => {
      const result = await createManyHealthSnapshots([]);

      expect(result.count).toBe(0);
      expect(mockPrisma.mailboxHealthSnapshot.createMany).not.toHaveBeenCalled();
    });
  });

  describe("bulkUpdateMailboxHealthFields", () => {
    it("should skip update for empty array", async () => {
      await bulkUpdateMailboxHealthFields([]);

      expect(mockPrisma.$executeRaw).not.toHaveBeenCalled();
    });

    it("should execute raw SQL for non-empty updates", async () => {
      mockPrisma.$executeRaw.mockResolvedValue(1);

      await bulkUpdateMailboxHealthFields([
        { mailboxId: "mb1", healthScore: 0.9, isDegraded: false, lastHealthCheck: new Date() },
      ]);

      expect(mockPrisma.$executeRaw).toHaveBeenCalled();
    });

    it("should handle degradedAt when provided (?? left branch)", async () => {
      mockPrisma.$executeRaw.mockResolvedValue(1);

      await bulkUpdateMailboxHealthFields([
        { mailboxId: "mb1", healthScore: 0.5, isDegraded: true, lastHealthCheck: new Date(), degradedAt: new Date() },
      ]);

      expect(mockPrisma.$executeRaw).toHaveBeenCalled();
    });
  });

  describe("bulkUpdateDomainHealthFields", () => {
    it("should skip update for empty array", async () => {
      await bulkUpdateDomainHealthFields([]);

      expect(mockPrisma.$executeRaw).not.toHaveBeenCalled();
    });

    it("should execute raw SQL for non-empty updates", async () => {
      mockPrisma.$executeRaw.mockResolvedValue(1);

      await bulkUpdateDomainHealthFields([
        { domainId: "d1", isDegraded: true, degradedMailboxCount: 2, totalActiveMailboxCount: 10 },
      ]);

      expect(mockPrisma.$executeRaw).toHaveBeenCalled();
    });
  });

  describe("findHealthSnapshots without filters", () => {
    it("should return snapshots without date filter", async () => {
      mockPrisma.mailboxHealthSnapshot.findMany.mockResolvedValue([{ id: "hs1" }]);

      const result = await findHealthSnapshots("mb1");

      expect(result).toHaveLength(1);
    });

    it("should filter with only 'from' date", async () => {
      mockPrisma.mailboxHealthSnapshot.findMany.mockResolvedValue([]);

      const result = await findHealthSnapshots("mb1", { from: new Date("2026-02-01") });

      expect(result).toEqual([]);
    });

    it("should filter with only 'to' date", async () => {
      mockPrisma.mailboxHealthSnapshot.findMany.mockResolvedValue([]);

      const result = await findHealthSnapshots("mb1", { to: new Date("2026-02-19") });

      expect(result).toEqual([]);
    });
  });

  describe("findDegradedMailboxes without userId", () => {
    it("should return all degraded mailboxes (unscoped)", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([{ id: "mb1" }, { id: "mb2" }]);

      const result = await findDegradedMailboxes();

      expect(result).toHaveLength(2);
    });
  });

  describe("findDegradedDomains without userId", () => {
    it("should return all degraded domains (unscoped)", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([{ id: "d1" }]);

      const result = await findDegradedDomains();

      expect(result).toHaveLength(1);
    });
  });

  describe("findLatestSnapshots", () => {
    it("should return empty for no mailbox ids", async () => {
      const result = await findLatestSnapshots([]);

      expect(result).toEqual([]);
      expect(mockPrisma.$queryRaw).not.toHaveBeenCalled();
    });

    it("should return latest snapshot per mailbox", async () => {
      mockPrisma.$queryRaw.mockResolvedValue([{ id: "hs1", mailboxId: "mb1" }]);

      const result = await findLatestSnapshots(["mb1"]);

      expect(result).toHaveLength(1);
    });
  });
});
