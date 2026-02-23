/**
 * Health Check Repository Tests — Active mailbox discovery for cron
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  mailbox: {
    findMany: jest.fn<any>(),
    findFirst: jest.fn<any>(),
    groupBy: jest.fn<any>(),
  },
  $queryRaw: jest.fn<any>(),
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import {
  findDistinctUserIdsWithActiveMailboxes,
  findActiveMailboxesWithSequencer,
  findActiveMailboxesWithSequencerForUser,
  findActiveMailboxWithSequencer,
  getDomainMailboxCounts,
} from "./health-check.repository";

describe("HealthCheckRepository", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("findDistinctUserIdsWithActiveMailboxes", () => {
    it("should return unique user IDs", async () => {
      mockPrisma.$queryRaw.mockResolvedValue([
        { userId: "u1" },
        { userId: "u2" },
      ]);

      const result = await findDistinctUserIdsWithActiveMailboxes();

      expect(result).toHaveLength(2);
    });
  });

  describe("findActiveMailboxesWithSequencer", () => {
    it("should return active mailboxes with sequencers", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([
        { id: "mb1", status: "ACTIVE", sequencerMailboxes: [{ sequencer: { id: "seq1" } }] },
      ]);

      const result = await findActiveMailboxesWithSequencer();

      expect(result).toHaveLength(1);
    });
  });

  describe("findActiveMailboxesWithSequencerForUser", () => {
    it("should scope by userId", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);

      const result = await findActiveMailboxesWithSequencerForUser("user_1");

      expect(result).toEqual([]);
    });
  });

  describe("findActiveMailboxWithSequencer", () => {
    it("should find single mailbox", async () => {
      mockPrisma.mailbox.findFirst.mockResolvedValue({ id: "mb1" });

      const result = await findActiveMailboxWithSequencer("mb1");

      expect(result?.id).toBe("mb1");
    });

    it("should return null when not found", async () => {
      mockPrisma.mailbox.findFirst.mockResolvedValue(null);

      const result = await findActiveMailboxWithSequencer("xxx");

      expect(result).toBeNull();
    });
  });

  describe("getDomainMailboxCounts", () => {
    it("should return counts grouped by domain and degradation", async () => {
      mockPrisma.mailbox.groupBy.mockResolvedValue([
        { domainId: "d1", isDegraded: false, _count: { id: 10 } },
        { domainId: "d1", isDegraded: true, _count: { id: 2 } },
      ]);

      const result = await getDomainMailboxCounts(["d1"]);

      expect(result).toHaveLength(2);
    });

    it("should return empty array for empty domainIds", async () => {
      const result = await getDomainMailboxCounts([]);

      expect(result).toEqual([]);
      expect(mockPrisma.mailbox.groupBy).not.toHaveBeenCalled();
    });
  });
});
