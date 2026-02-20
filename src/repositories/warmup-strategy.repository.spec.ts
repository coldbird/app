/**
 * Warmup Strategy Repository Tests — CRUD + strategy cascade
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  warmupStrategy: {
    findMany: jest.fn<any>(),
    findFirst: jest.fn<any>(),
    findUnique: jest.fn<any>(),
    create: jest.fn<any>(),
    update: jest.fn<any>(),
    delete: jest.fn<any>(),
    updateMany: jest.fn<any>(),
  },
  sequencerMailbox: {
    findMany: jest.fn<any>(),
  },
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import {
  findAllWarmupStrategies,
  findWarmupStrategyById,
  findDefaultWarmupStrategy,
  createWarmupStrategy,
  updateWarmupStrategy,
  deleteWarmupStrategy,
  unsetGlobalDefault,
  findActiveLinksForStrategy,
} from "./warmup-strategy.repository";

describe("WarmupStrategyRepository", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("findAllWarmupStrategies", () => {
    it("should return all strategies with tags", async () => {
      mockPrisma.warmupStrategy.findMany.mockResolvedValue([
        { id: "ws1", name: "Default", tags: [] },
      ]);

      const result = await findAllWarmupStrategies("user_1");

      expect(result).toHaveLength(1);
    });
  });

  describe("findWarmupStrategyById", () => {
    it("should find strategy by id with user scope", async () => {
      mockPrisma.warmupStrategy.findFirst.mockResolvedValue({ id: "ws1" });

      const result = await findWarmupStrategyById("ws1", "user_1");

      expect(result?.id).toBe("ws1");
    });
  });

  describe("findDefaultWarmupStrategy", () => {
    it("should find global default", async () => {
      mockPrisma.warmupStrategy.findFirst.mockResolvedValue({ id: "ws1", isDefault: true });

      const result = await findDefaultWarmupStrategy("user_1");

      expect(result?.isDefault).toBe(true);
    });

    it("should return null when no default", async () => {
      mockPrisma.warmupStrategy.findFirst.mockResolvedValue(null);

      const result = await findDefaultWarmupStrategy("user_1");

      expect(result).toBeNull();
    });
  });

  describe("createWarmupStrategy", () => {
    it("should create strategy with tag connections", async () => {
      mockPrisma.warmupStrategy.create.mockResolvedValue({
        id: "ws2",
        name: "Aggressive",
      });

      const result = await createWarmupStrategy({
        userId: "user_1",
        name: "Aggressive",
        dailyWarmupLimit: 50,
        tagIds: ["t1", "t2"],
      });

      expect(result.name).toBe("Aggressive");
    });
  });

  describe("updateWarmupStrategy", () => {
    it("should update fields and re-set tags", async () => {
      mockPrisma.warmupStrategy.update.mockResolvedValue({ id: "ws1", name: "Updated" });

      const result = await updateWarmupStrategy("ws1", { name: "Updated", tagIds: ["t3"] });

      expect(result.name).toBe("Updated");
    });
  });

  describe("deleteWarmupStrategy", () => {
    it("should delete strategy", async () => {
      mockPrisma.warmupStrategy.delete.mockResolvedValue({ id: "ws1" });

      await deleteWarmupStrategy("ws1");

      expect(mockPrisma.warmupStrategy.delete).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: "ws1" } }),
      );
    });
  });

  describe("unsetGlobalDefault", () => {
    it("should clear isDefault for all user strategies", async () => {
      mockPrisma.warmupStrategy.updateMany.mockResolvedValue({ count: 1 });

      const result = await unsetGlobalDefault("user_1");

      expect(result.count).toBe(1);
    });
  });

  describe("findActiveLinksForStrategy", () => {
    it("should resolve affected sequencer-mailbox links", async () => {
      mockPrisma.sequencerMailbox.findMany.mockResolvedValue([
        { id: "sm1", mailboxId: "mb1" },
      ]);

      const result = await findActiveLinksForStrategy("ws1", true, null, "user_1");

      expect(result).toHaveLength(1);
    });
  });
});
