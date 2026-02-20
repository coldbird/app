/**
 * Warmup Strategy Service Tests — User Flow Step D: Setup Basic Warmup Config
 *
 * Breaking Point Analysis:
 * - warmup-strategy.repository: CRUD + default strategy resolution
 * - sequencer.repository: findSequencerMailboxesBySequencer
 * - sequencer-providers: getProvider
 * - warmup-overrides.service: mergeWarmupConfig
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/warmup-strategy.repository");
jest.mock("@/repositories/sequencer.repository");
jest.mock("@/repositories/tag.repository");
jest.mock("@/services/sequencer-providers");
jest.mock("@/services/warmup-overrides.service");

import {
  listWarmupStrategies,
  addWarmupStrategy,
  editWarmupStrategy,
  removeWarmupStrategy,
  resolveWarmupStrategy,
  toWarmupConfig,
  resolveProviderTagIds,
} from "./warmup-strategy.service";

import { buildWarmupStrategy } from "@/test-utils";

const warmupRepo = require("@/repositories/warmup-strategy.repository") as {
  findAllWarmupStrategies: jest.Mock<any>;
  findWarmupStrategyById: jest.Mock<any>;
  findDefaultWarmupStrategy: jest.Mock<any>;
  findDefaultStrategyForCustomer: jest.Mock<any>;
  createWarmupStrategy: jest.Mock<any>;
  updateWarmupStrategy: jest.Mock<any>;
  deleteWarmupStrategy: jest.Mock<any>;
  unsetGlobalDefault: jest.Mock<any>;
  unsetCustomerDefault: jest.Mock<any>;
  findActiveLinksForStrategy: jest.Mock<any>;
};

const USER_ID = "user_1";

describe("WarmupStrategyService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ─── List Strategies ───────────────────────────────────────────────────────

  describe("listWarmupStrategies", () => {
    it("should return all warmup strategies for user", async () => {
      const strategies = [buildWarmupStrategy(), buildWarmupStrategy({ name: "Aggressive" })];
      warmupRepo.findAllWarmupStrategies.mockResolvedValue(strategies);

      const result = await listWarmupStrategies(USER_ID);

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
    });
  });

  // ─── Add Strategy ──────────────────────────────────────────────────────────

  describe("addWarmupStrategy", () => {
    it("should create a global default warmup strategy", async () => {
      warmupRepo.unsetGlobalDefault.mockResolvedValue(undefined);
      warmupRepo.createWarmupStrategy.mockResolvedValue(buildWarmupStrategy());

      const result = await addWarmupStrategy(USER_ID, {
        name: "Default Strategy",
        isDefault: true,
        dailyWarmupLimit: 20,
        incrementPerDay: 2,
        openRate: 87,
        replyRate: 87,
        spamProtection: 100,
        markImportant: 36,
      });

      expect(result.success).toBe(true);
      expect(warmupRepo.unsetGlobalDefault).toHaveBeenCalledWith(USER_ID);
    });

    it("should create a customer-level strategy", async () => {
      warmupRepo.unsetCustomerDefault.mockResolvedValue(undefined);
      warmupRepo.createWarmupStrategy.mockResolvedValue(buildWarmupStrategy({ customerId: "cust_1" }));

      const result = await addWarmupStrategy(USER_ID, {
        name: "Customer Strategy",
        isDefault: true,
        customerId: "cust_1",
        dailyWarmupLimit: 30,
      });

      expect(result.success).toBe(true);
    });

    it("should create non-default strategy without unsetting others", async () => {
      warmupRepo.createWarmupStrategy.mockResolvedValue(buildWarmupStrategy());

      const result = await addWarmupStrategy(USER_ID, {
        name: "Non-Default",
        isDefault: false,
      });

      expect(result.success).toBe(true);
      expect(warmupRepo.unsetGlobalDefault).not.toHaveBeenCalled();
    });
  });

  // ─── Edit Strategy ─────────────────────────────────────────────────────────

  describe("editWarmupStrategy", () => {
    it("should update strategy with valid data", async () => {
      warmupRepo.findWarmupStrategyById.mockResolvedValue(buildWarmupStrategy({ id: "ws_1" }));
      warmupRepo.updateWarmupStrategy.mockResolvedValue(undefined);

      const result = await editWarmupStrategy("ws_1", USER_ID, {
        name: "Updated Strategy",
        dailyWarmupLimit: 50,
      });

      expect(result.success).toBe(true);
      expect(warmupRepo.updateWarmupStrategy).toHaveBeenCalled();
    });

    it("should fail if strategy not found", async () => {
      warmupRepo.findWarmupStrategyById.mockResolvedValue(null);

      const result = await editWarmupStrategy("nonexistent", USER_ID, { name: "X" });

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });
  });

  // ─── Remove Strategy ───────────────────────────────────────────────────────

  describe("removeWarmupStrategy", () => {
    it("should delete existing strategy", async () => {
      warmupRepo.findWarmupStrategyById.mockResolvedValue(buildWarmupStrategy({ id: "ws_1" }));
      warmupRepo.deleteWarmupStrategy.mockResolvedValue(undefined);

      const result = await removeWarmupStrategy("ws_1", USER_ID);

      expect(result.success).toBe(true);
      expect(warmupRepo.deleteWarmupStrategy).toHaveBeenCalledWith("ws_1");
    });

    it("should fail if strategy not found", async () => {
      warmupRepo.findWarmupStrategyById.mockResolvedValue(null);

      const result = await removeWarmupStrategy("nonexistent", USER_ID);

      expect(result.success).toBe(false);
    });
  });

  // ─── toWarmupConfig ────────────────────────────────────────────────────────

  describe("toWarmupConfig", () => {
    it("should convert strategy to provider warmup config format", () => {
      const config = toWarmupConfig({
        dailyWarmupLimit: 25,
        incrementPerDay: 3,
        disableSlowRamp: true,
        weekdaysOnly: false,
        readEmulation: true,
        warmCustomTrackingDomain: false,
        openRate: 87,
        replyRate: 87,
        spamProtection: 100,
        markImportant: 36,
      });

      expect(config).toEqual(
        expect.objectContaining({
          dailyWarmupLimit: 25,
          incrementPerDay: 3,
          disableSlowRamp: true,
          weekdaysOnly: false,
          readEmulation: true,
          warmCustomTrackingDomain: false,
          openRate: 87,
          replyRate: 87,
          spamProtection: 100,
          markImportant: 36,
        }),
      );
    });
  });

  // ─── resolveProviderTagIds ─────────────────────────────────────────────────

  describe("resolveProviderTagIds", () => {
    it("should resolve tag IDs for a specific sequencer", () => {
      const tags = [
        {
          label: "Warmup",
          providerIds: [
            { sequencerId: "seq_1", providerName: "INSTANTLY", providerTagId: "pt_1" },
            { sequencerId: "seq_2", providerName: "INSTANTLY", providerTagId: "pt_2" },
          ],
        },
        {
          label: "Cold",
          providerIds: [
            { sequencerId: "seq_1", providerName: "INSTANTLY", providerTagId: "pt_3" },
          ],
        },
      ];

      const result = resolveProviderTagIds(tags, "seq_1");

      expect(result).toEqual(["pt_1", "pt_3"]);
    });

    it("should fall back to tag labels when no matching sequencer", () => {
      const tags = [
        {
          label: "Warmup",
          providerIds: [
            { sequencerId: "seq_1", providerName: "INSTANTLY", providerTagId: "pt_1" },
          ],
        },
      ];

      const result = resolveProviderTagIds(tags, "seq_99");

      expect(result).toEqual(["Warmup"]);
    });

    it("should fall back to label when providerIds is undefined", () => {
      const tags = [{ label: "Warmup", providerIds: undefined }];

      const result = resolveProviderTagIds(tags as never, "seq_1");

      expect(result).toEqual(["Warmup"]);
    });
  });
});
