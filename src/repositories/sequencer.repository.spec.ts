/**
 * Sequencer Repository Tests — CRUD + SequencerMailbox links
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  sequencer: {
    findMany: jest.fn<any>(),
    findFirst: jest.fn<any>(),
    findUnique: jest.fn<any>(),
    create: jest.fn<any>(),
    update: jest.fn<any>(),
    delete: jest.fn<any>(),
  },
  sequencerMailbox: {
    findFirst: jest.fn<any>(),
    findMany: jest.fn<any>(),
    findUnique: jest.fn<any>(),
    create: jest.fn<any>(),
    update: jest.fn<any>(),
    delete: jest.fn<any>(),
    count: jest.fn<any>(),
  },
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import {
  findAllSequencers,
  findSequencerById,
  createSequencer,
  updateSequencer,
  deleteSequencer,
  findSequencerMailbox,
  createSequencerMailbox,
  updateSequencerMailboxStatus,
  deleteSequencerMailbox,
  deleteSequencerMailboxByPair,
  findSequencerMailboxesByMailbox,
  findSequencerByWebhookId,
  countMailboxesByWarmupStatus,
  findSequencerByTypeAndApiKey,
  updateSequencerMailboxHealth,
  findSequencersByCustomerId,
  findGlobalSequencers,
  findActiveSequencersForCustomer,
  findSequencerMailboxesBySequencer,
  findSequencerMailboxByProviderAccountId,
} from "./sequencer.repository";

describe("SequencerRepository", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("findAllSequencers", () => {
    it("should return all sequencers for user", async () => {
      mockPrisma.sequencer.findMany.mockResolvedValue([{ id: "seq1", name: "Instantly" }]);

      const result = await findAllSequencers("user_1");

      expect(result).toHaveLength(1);
    });
  });

  describe("findSequencerById", () => {
    it("should find by id with user scope", async () => {
      mockPrisma.sequencer.findFirst.mockResolvedValue({ id: "seq1" });

      const result = await findSequencerById("seq1", "user_1");

      expect(result?.id).toBe("seq1");
    });
  });

  describe("createSequencer", () => {
    it("should create sequencer", async () => {
      mockPrisma.sequencer.create.mockResolvedValue({ id: "seq2", name: "Smartlead" });

      const result = await createSequencer({
        userId: "user_1",
        name: "Smartlead",
        type: "SMARTLEAD",
        apiKey: "key-123",
        isGlobal: true,
      });

      expect(result.name).toBe("Smartlead");
    });
  });

  describe("updateSequencer", () => {
    it("should update sequencer fields", async () => {
      mockPrisma.sequencer.update.mockResolvedValue({ id: "seq1", name: "Renamed" });

      const result = await updateSequencer("seq1", { name: "Renamed" });

      expect(result.name).toBe("Renamed");
    });
  });

  describe("deleteSequencer", () => {
    it("should delete sequencer by id", async () => {
      mockPrisma.sequencer.delete.mockResolvedValue({ id: "seq1" });

      await deleteSequencer("seq1");

      expect(mockPrisma.sequencer.delete).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: "seq1" } }),
      );
    });
  });

  describe("SequencerMailbox links", () => {
    it("should find link by composite key", async () => {
      mockPrisma.sequencerMailbox.findUnique.mockResolvedValue({ id: "sm1" });

      const result = await findSequencerMailbox("seq1", "mb1");

      expect(result?.id).toBe("sm1");
    });

    it("should create a sequencer-mailbox link", async () => {
      mockPrisma.sequencerMailbox.create.mockResolvedValue({ id: "sm2" });

      const result = await createSequencerMailbox({
        sequencerId: "seq1",
        mailboxId: "mb1",
        linkMethod: "MANUAL",
      });

      expect(result.id).toBe("sm2");
    });

    it("should update warmup status", async () => {
      mockPrisma.sequencerMailbox.update.mockResolvedValue({ id: "sm1", warmupStatus: "WARMING" });

      const result = await updateSequencerMailboxStatus("sm1", "WARMING");

      expect(result.warmupStatus).toBe("WARMING");
    });

    it("should include warmupStartedAt when provided (truthy ternary branch)", async () => {
      const startDate = new Date("2026-03-01");
      mockPrisma.sequencerMailbox.update.mockResolvedValue({ id: "sm1", warmupStatus: "WARMING", warmupStartedAt: startDate });

      await updateSequencerMailboxStatus("sm1", "WARMING", startDate);

      expect(mockPrisma.sequencerMailbox.update).toHaveBeenCalledWith({
        where: { id: "sm1" },
        data: { warmupStatus: "WARMING", warmupStartedAt: startDate },
      });
    });

    it("should delete by id", async () => {
      mockPrisma.sequencerMailbox.delete.mockResolvedValue({ id: "sm1" });

      await deleteSequencerMailbox("sm1");

      expect(mockPrisma.sequencerMailbox.delete).toHaveBeenCalled();
    });

    it("should delete by pair", async () => {
      mockPrisma.sequencerMailbox.delete.mockResolvedValue({ id: "sm1" });

      await deleteSequencerMailboxByPair("seq1", "mb1");

      expect(mockPrisma.sequencerMailbox.delete).toHaveBeenCalled();
    });

    it("should find all links for a mailbox", async () => {
      mockPrisma.sequencerMailbox.findMany.mockResolvedValue([{ id: "sm1" }, { id: "sm2" }]);

      const result = await findSequencerMailboxesByMailbox("mb1");

      expect(result).toHaveLength(2);
    });
  });

  describe("findSequencerByWebhookId", () => {
    it("should find by webhook id", async () => {
      mockPrisma.sequencer.findFirst.mockResolvedValue({ id: "seq1" });

      const result = await findSequencerByWebhookId("wh_123");

      expect(result?.id).toBe("seq1");
    });
  });

  describe("countMailboxesByWarmupStatus", () => {
    it("should count by warmup status", async () => {
      mockPrisma.sequencerMailbox.count.mockResolvedValue(7);

      const result = await countMailboxesByWarmupStatus("user_1", "WARMING");

      expect(result).toBe(7);
    });
  });

  describe("findSequencerByTypeAndApiKey", () => {
    it("should find sequencer by type and API key", async () => {
      mockPrisma.sequencer.findFirst.mockResolvedValue({ id: "seq1", type: "INSTANTLY" });

      const result = await findSequencerByTypeAndApiKey("INSTANTLY", "key-123");

      expect(result?.id).toBe("seq1");
    });

    it("should return null when not found", async () => {
      mockPrisma.sequencer.findFirst.mockResolvedValue(null);

      const result = await findSequencerByTypeAndApiKey("INSTANTLY", "bad-key");

      expect(result).toBeNull();
    });
  });

  describe("updateSequencerMailboxHealth", () => {
    it("should update health status and reason", async () => {
      mockPrisma.sequencerMailbox.update.mockResolvedValue({ id: "sm1", healthStatus: "DEGRADED" });

      const result = await updateSequencerMailboxHealth("sm1", "DEGRADED" as any, "Low inbox rate");

      expect(result.healthStatus).toBe("DEGRADED");
    });
  });

  describe("findSequencersByCustomerId", () => {
    it("should return sequencers for customer and user", async () => {
      mockPrisma.sequencer.findMany.mockResolvedValue([{ id: "seq1" }]);

      const result = await findSequencersByCustomerId("cust_1", "user_1");

      expect(result).toHaveLength(1);
    });
  });

  describe("findGlobalSequencers", () => {
    it("should return active global sequencers for user", async () => {
      mockPrisma.sequencer.findMany.mockResolvedValue([{ id: "seq1", isGlobal: true }]);

      const result = await findGlobalSequencers("user_1");

      expect(result).toHaveLength(1);
    });
  });

  describe("findActiveSequencersForCustomer", () => {
    it("should return active sequencers for customer", async () => {
      mockPrisma.sequencer.findMany.mockResolvedValue([{ id: "seq1" }]);

      const result = await findActiveSequencersForCustomer("cust_1", "user_1");

      expect(result).toHaveLength(1);
    });
  });

  describe("findSequencerMailboxesBySequencer", () => {
    it("should return links for a sequencer with mailbox data", async () => {
      mockPrisma.sequencerMailbox.findMany.mockResolvedValue([{ id: "sm1", mailbox: { id: "mb1", emailAddress: "a@b.com" } }]);

      const result = await findSequencerMailboxesBySequencer("seq1");

      expect(result).toHaveLength(1);
    });
  });

  describe("findSequencerMailboxByProviderAccountId", () => {
    it("should find link by provider account id", async () => {
      mockPrisma.sequencerMailbox.findFirst.mockResolvedValue({ id: "sm1", providerAccountId: "acc@test.com" });

      const result = await findSequencerMailboxByProviderAccountId("acc@test.com");

      expect(result?.id).toBe("sm1");
    });

    it("should return null when not found", async () => {
      mockPrisma.sequencerMailbox.findFirst.mockResolvedValue(null);

      const result = await findSequencerMailboxByProviderAccountId("unknown@test.com");

      expect(result).toBeNull();
    });
  });
});
