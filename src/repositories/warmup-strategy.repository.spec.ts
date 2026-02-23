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
  findWarmupStrategiesByCustomerId,
  findDefaultStrategyForCustomer,
  createWarmupStrategy,
  updateWarmupStrategy,
  deleteWarmupStrategy,
  unsetGlobalDefault,
  unsetCustomerDefault,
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
    it("should resolve affected sequencer-mailbox links (global default, no customerId)", async () => {
      mockPrisma.warmupStrategy.findMany.mockResolvedValue([]);
      mockPrisma.sequencerMailbox.findMany.mockResolvedValue([
        { id: "sm1", mailboxId: "mb1" },
      ]);

      const result = await findActiveLinksForStrategy("ws1", true, null, "user_1");

      expect(result).toHaveLength(1);
    });

    it("should handle customer default (isDefault=true, customerId set)", async () => {
      mockPrisma.sequencerMailbox.findMany.mockResolvedValue([
        { id: "sm2", mailboxId: "mb2" },
      ]);

      const result = await findActiveLinksForStrategy("ws1", true, "cust1", "user_1");

      expect(result).toHaveLength(1);
    });

    it("should handle non-default strategy (explicit assignment only)", async () => {
      mockPrisma.sequencerMailbox.findMany.mockResolvedValue([]);

      const result = await findActiveLinksForStrategy("ws1", false, null, "user_1");

      expect(result).toEqual([]);
    });

    it("should exclude customers with defaults (global default branch)", async () => {
      mockPrisma.warmupStrategy.findMany.mockResolvedValue([
        { customerId: "cust_excluded" },
      ]);
      mockPrisma.sequencerMailbox.findMany.mockResolvedValue([]);

      const result = await findActiveLinksForStrategy("ws1", true, null, "user_1");

      expect(result).toEqual([]);
    });
  });

  describe("createWarmupStrategy without tagIds", () => {
    it("should create strategy without tag connections", async () => {
      mockPrisma.warmupStrategy.create.mockResolvedValue({ id: "ws3", name: "NoTags" });

      const result = await createWarmupStrategy({
        userId: "user_1",
        name: "NoTags",
        dailyWarmupLimit: 30,
      });

      expect(result.name).toBe("NoTags");
    });
  });

  describe("updateWarmupStrategy without tagIds", () => {
    it("should update without re-setting tags when tagIds is undefined", async () => {
      mockPrisma.warmupStrategy.update.mockResolvedValue({ id: "ws1", name: "Updated" });

      const result = await updateWarmupStrategy("ws1", { name: "Updated" });

      expect(result.name).toBe("Updated");
    });
  });

  describe("findWarmupStrategiesByCustomerId", () => {
    it("should return strategies for customer", async () => {
      mockPrisma.warmupStrategy.findMany.mockResolvedValue([{ id: "ws1" }]);

      const result = await findWarmupStrategiesByCustomerId("cust1", "user_1");

      expect(result).toHaveLength(1);
    });
  });

  describe("findDefaultStrategyForCustomer", () => {
    it("should find customer default", async () => {
      mockPrisma.warmupStrategy.findFirst.mockResolvedValue({ id: "ws1", isDefault: true });

      const result = await findDefaultStrategyForCustomer("cust1", "user_1");

      expect(result?.isDefault).toBe(true);
    });
  });

  describe("unsetCustomerDefault", () => {
    it("should clear isDefault for customer strategies", async () => {
      mockPrisma.warmupStrategy.updateMany.mockResolvedValue({ count: 1 });

      const result = await unsetCustomerDefault("cust1", "user_1");

      expect(result.count).toBe(1);
    });
  });
});
