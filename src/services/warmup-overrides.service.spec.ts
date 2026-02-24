/**
 * Warmup Overrides Service Tests — Per-mailbox warmup configuration overrides
 *
 * Breaking Point Analysis:
 * - warmup-strategy.service: resolveWarmupStrategy
 * - mailbox.repository: updateMailboxWarmupOverrides, clearMailboxWarmupOverrides, findMailboxWarmupOverrides
 * - Pure function tests: mergeWarmupConfig, computeWarmupOverrides, toIncomingConfig
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/services/warmup-strategy.service");
jest.mock("@/repositories/mailbox.repository");

import {
  mergeWarmupConfig,
  computeWarmupOverrides,
  toIncomingConfig,
  resolveWarmupConfig,
  persistWarmupOverrides,
  getWarmupOverrides,
  clearWarmupOverrides,
} from "./warmup-overrides.service";

import type { WarmupStrategyConfig, MailboxWarmupOverrides } from "@/types/warmup.types";

const warmupStrategyService = require("@/services/warmup-strategy.service") as {
  resolveWarmupStrategy: jest.Mock<any>;
};

const mailboxRepo = require("@/repositories/mailbox.repository") as {
  findMailboxWarmupOverrides: jest.Mock<any>;
  updateMailboxWarmupOverrides: jest.Mock<any>;
  clearMailboxWarmupOverrides: jest.Mock<any>;
};

describe("WarmupOverridesService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ─── mergeWarmupConfig ─────────────────────────────────────────────────────

  describe("mergeWarmupConfig", () => {
    const baseStrategy: WarmupStrategyConfig = {
      dailyWarmupLimit: 20,
      incrementPerDay: 2,
      disableSlowRamp: true,
      weekdaysOnly: false,
      readEmulation: true,
      warmCustomTrackingDomain: false,
      openRate: 87,
      replyRate: 87,
      spamProtection: 100,
      markImportant: 36,
    };

    it("should return base strategy when no overrides present", () => {
      const overrides: MailboxWarmupOverrides = {
        warmupDailyLimit: null,
        warmupIncrementPerDay: null,
        warmupDisableSlowRamp: null,
        warmupWeekdaysOnly: null,
        warmupReadEmulation: null,
        warmupCustomTrackingDomain: null,
        warmupOpenRate: null,
        warmupReplyRate: null,
        warmupSpamProtection: null,
        warmupMarkImportant: null,
        warmupHasOverrides: false,
      };

      const result = mergeWarmupConfig(baseStrategy, overrides);

      expect(result).toEqual(baseStrategy);
    });

    it("should override specific fields while keeping others from strategy", () => {
      const overrides: MailboxWarmupOverrides = {
        warmupDailyLimit: 50,
        warmupIncrementPerDay: null,
        warmupDisableSlowRamp: null,
        warmupWeekdaysOnly: true,
        warmupReadEmulation: null,
        warmupCustomTrackingDomain: null,
        warmupOpenRate: 95,
        warmupReplyRate: null,
        warmupSpamProtection: null,
        warmupMarkImportant: null,
        warmupHasOverrides: true,
      };

      const result = mergeWarmupConfig(baseStrategy, overrides);

      expect(result.dailyWarmupLimit).toBe(50);
      expect(result.weekdaysOnly).toBe(true);
      expect(result.openRate).toBe(95);
      // Non-overridden fields should remain from strategy
      expect(result.incrementPerDay).toBe(2);
      expect(result.replyRate).toBe(87);
      expect(result.spamProtection).toBe(100);
    });

    it("should override all fields when all overrides are set", () => {
      const overrides: MailboxWarmupOverrides = {
        warmupDailyLimit: 100,
        warmupIncrementPerDay: 5,
        warmupDisableSlowRamp: false,
        warmupWeekdaysOnly: true,
        warmupReadEmulation: false,
        warmupCustomTrackingDomain: true,
        warmupOpenRate: 50,
        warmupReplyRate: 50,
        warmupSpamProtection: 50,
        warmupMarkImportant: 50,
        warmupHasOverrides: true,
      };

      const result = mergeWarmupConfig(baseStrategy, overrides);

      expect(result.dailyWarmupLimit).toBe(100);
      expect(result.incrementPerDay).toBe(5);
      expect(result.disableSlowRamp).toBe(false);
      expect(result.weekdaysOnly).toBe(true);
      expect(result.readEmulation).toBe(false);
      expect(result.warmCustomTrackingDomain).toBe(true);
      expect(result.openRate).toBe(50);
      expect(result.replyRate).toBe(50);
      expect(result.spamProtection).toBe(50);
      expect(result.markImportant).toBe(50);
    });
  });

  // ─── computeWarmupOverrides ────────────────────────────────────────────────

  describe("computeWarmupOverrides", () => {
    const strategy: WarmupStrategyConfig = {
      dailyWarmupLimit: 20,
      incrementPerDay: 2,
      disableSlowRamp: true,
      weekdaysOnly: false,
      readEmulation: true,
      warmCustomTrackingDomain: false,
      openRate: 87,
      replyRate: 87,
      spamProtection: 100,
      markImportant: 36,
    };

    it("should return all nulls when incoming matches strategy exactly", () => {
      const incoming = { ...strategy };

      const result = computeWarmupOverrides(strategy, incoming);

      expect(result.warmupDailyLimit).toBeNull();
      expect(result.warmupIncrementPerDay).toBeNull();
      expect(result.warmupOpenRate).toBeNull();
    });

    it("should store only the changed fields", () => {
      const incoming: WarmupStrategyConfig = {
        ...strategy,
        dailyWarmupLimit: 50,
        openRate: 95,
      };

      const result = computeWarmupOverrides(strategy, incoming);

      expect(result.warmupDailyLimit).toBe(50);
      expect(result.warmupOpenRate).toBe(95);
      // Unchanged fields should be null
      expect(result.warmupIncrementPerDay).toBeNull();
      expect(result.warmupReplyRate).toBeNull();
    });
  });

  // ─── toIncomingConfig ──────────────────────────────────────────────────────

  describe("toIncomingConfig", () => {
    it("should normalize form data to WarmupStrategyConfig shape", () => {
      const formData = {
        dailyWarmupLimit: 30,
        incrementPerDay: 3,
        disableSlowRamp: false,
        weekdaysOnly: true,
        readEmulation: true,
        warmCustomTrackingDomain: false,
        openRate: 90,
        replyRate: 85,
        spamProtection: 95,
        markImportant: 40,
      };

      const result = toIncomingConfig(formData);

      expect(result).toEqual({
        dailyWarmupLimit: 30,
        incrementPerDay: 3,
        disableSlowRamp: false,
        weekdaysOnly: true,
        readEmulation: true,
        warmCustomTrackingDomain: false,
        openRate: 90,
        replyRate: 85,
        spamProtection: 95,
        markImportant: 40,
      });
    });
  });

  // ─── resolveWarmupConfig ───────────────────────────────────────────────────

  describe("resolveWarmupConfig", () => {
    const strategyConfig: WarmupStrategyConfig = {
      dailyWarmupLimit: 20,
      incrementPerDay: 2,
      disableSlowRamp: true,
      weekdaysOnly: false,
      readEmulation: true,
      warmCustomTrackingDomain: false,
      openRate: 87,
      replyRate: 87,
      spamProtection: 100,
      markImportant: 36,
    };

    it("should return null when no strategy is found", async () => {
      warmupStrategyService.resolveWarmupStrategy.mockResolvedValue(null);

      const result = await resolveWarmupConfig("mb_1", "user_1");

      expect(result).toBeNull();
    });

    it("should return strategy when no overrides exist", async () => {
      warmupStrategyService.resolveWarmupStrategy.mockResolvedValue(strategyConfig);
      mailboxRepo.findMailboxWarmupOverrides.mockResolvedValue(null);

      const result = await resolveWarmupConfig("mb_1", "user_1");

      expect(result).toEqual(strategyConfig);
    });

    it("should return strategy when overrides have warmupHasOverrides=false", async () => {
      warmupStrategyService.resolveWarmupStrategy.mockResolvedValue(strategyConfig);
      mailboxRepo.findMailboxWarmupOverrides.mockResolvedValue({
        warmupHasOverrides: false,
        warmupDailyLimit: 50,
        warmupIncrementPerDay: null,
        warmupDisableSlowRamp: null,
        warmupWeekdaysOnly: null,
        warmupReadEmulation: null,
        warmupCustomTrackingDomain: null,
        warmupOpenRate: null,
        warmupReplyRate: null,
        warmupSpamProtection: null,
        warmupMarkImportant: null,
      });

      const result = await resolveWarmupConfig("mb_1", "user_1");

      expect(result).toEqual(strategyConfig);
    });

    it("should return merged config when overrides have warmupHasOverrides=true", async () => {
      warmupStrategyService.resolveWarmupStrategy.mockResolvedValue(strategyConfig);
      mailboxRepo.findMailboxWarmupOverrides.mockResolvedValue({
        warmupHasOverrides: true,
        warmupDailyLimit: 50,
        warmupIncrementPerDay: null,
        warmupDisableSlowRamp: null,
        warmupWeekdaysOnly: null,
        warmupReadEmulation: null,
        warmupCustomTrackingDomain: null,
        warmupOpenRate: null,
        warmupReplyRate: null,
        warmupSpamProtection: null,
        warmupMarkImportant: null,
      });

      const result = await resolveWarmupConfig("mb_1", "user_1");

      expect(result).not.toBeNull();
      expect(result!.dailyWarmupLimit).toBe(50);
      expect(result!.incrementPerDay).toBe(2); // from strategy
    });
  });

  // ─── persistWarmupOverrides ────────────────────────────────────────────────

  describe("persistWarmupOverrides", () => {
    const strategyConfig: WarmupStrategyConfig = {
      dailyWarmupLimit: 20,
      incrementPerDay: 2,
      disableSlowRamp: true,
      weekdaysOnly: false,
      readEmulation: true,
      warmCustomTrackingDomain: false,
      openRate: 87,
      replyRate: 87,
      spamProtection: 100,
      markImportant: 36,
    };

    it("should return early when no strategy is found", async () => {
      warmupStrategyService.resolveWarmupStrategy.mockResolvedValue(null);

      await persistWarmupOverrides("mb_1", "user_1", strategyConfig);

      expect(mailboxRepo.updateMailboxWarmupOverrides).not.toHaveBeenCalled();
    });

    it("should compute and persist overrides when strategy exists", async () => {
      warmupStrategyService.resolveWarmupStrategy.mockResolvedValue(strategyConfig);
      mailboxRepo.updateMailboxWarmupOverrides.mockResolvedValue(undefined);

      const incoming: WarmupStrategyConfig = { ...strategyConfig, dailyWarmupLimit: 50 };

      await persistWarmupOverrides("mb_1", "user_1", incoming);

      expect(mailboxRepo.updateMailboxWarmupOverrides).toHaveBeenCalledWith(
        "mb_1",
        expect.objectContaining({ warmupDailyLimit: 50 }),
      );
    });
  });

  // ─── getWarmupOverrides ────────────────────────────────────────────────────

  describe("getWarmupOverrides", () => {
    it("should return null when no overrides exist", async () => {
      mailboxRepo.findMailboxWarmupOverrides.mockResolvedValue(null);

      const result = await getWarmupOverrides("mb_1");

      expect(result).toBeNull();
    });

    it("should return overrides data when they exist", async () => {
      const overrides = {
        warmupDailyLimit: 50,
        warmupIncrementPerDay: null,
        warmupDisableSlowRamp: null,
        warmupWeekdaysOnly: true,
        warmupReadEmulation: null,
        warmupCustomTrackingDomain: null,
        warmupOpenRate: null,
        warmupReplyRate: null,
        warmupSpamProtection: null,
        warmupMarkImportant: null,
        warmupHasOverrides: true,
      };
      mailboxRepo.findMailboxWarmupOverrides.mockResolvedValue(overrides);

      const result = await getWarmupOverrides("mb_1");

      expect(result).toEqual(overrides);
      expect(result?.warmupDailyLimit).toBe(50);
      expect(result?.warmupHasOverrides).toBe(true);
    });
  });

  // ─── clearWarmupOverrides — branch coverage ───────────────────────────────

  describe("clearWarmupOverrides", () => {
    it("should clear overrides via dynamic import", async () => {
      const { clearWarmupOverrides } = await import("./warmup-overrides.service");
      const mbRepo = require("@/repositories/mailbox.repository") as {
        clearMailboxWarmupOverrides: jest.Mock<any>;
      };
      mbRepo.clearMailboxWarmupOverrides = jest.fn<any>().mockResolvedValue(undefined);

      await clearWarmupOverrides("mb_1");

      expect(mbRepo.clearMailboxWarmupOverrides).toHaveBeenCalledWith("mb_1");
    });
  });

  // ─── mergeWarmupConfig — null coalescing branch coverage ──────────────────

  describe("mergeWarmupConfig — edge cases", () => {
    const strategy: WarmupStrategyConfig = {
      dailyWarmupLimit: 20,
      incrementPerDay: 2,
      disableSlowRamp: true,
      weekdaysOnly: false,
      readEmulation: true,
      warmCustomTrackingDomain: false,
      openRate: 87,
      replyRate: 87,
      spamProtection: 100,
      markImportant: 36,
    };

    it("should use false override for boolean fields (not null-coalesce to strategy)", () => {
      const overrides: MailboxWarmupOverrides = {
        warmupDailyLimit: null,
        warmupIncrementPerDay: null,
        warmupDisableSlowRamp: false,
        warmupWeekdaysOnly: null,
        warmupReadEmulation: false,
        warmupCustomTrackingDomain: null,
        warmupOpenRate: null,
        warmupReplyRate: null,
        warmupSpamProtection: null,
        warmupMarkImportant: null,
        warmupHasOverrides: true,
      };

      const result = mergeWarmupConfig(strategy, overrides);

      expect(result.disableSlowRamp).toBe(false);
      expect(result.readEmulation).toBe(false);
    });

    it("should use 0 override for numeric fields (not null-coalesce to strategy)", () => {
      const overrides: MailboxWarmupOverrides = {
        warmupDailyLimit: 0,
        warmupIncrementPerDay: 0,
        warmupDisableSlowRamp: null,
        warmupWeekdaysOnly: null,
        warmupReadEmulation: null,
        warmupCustomTrackingDomain: null,
        warmupOpenRate: 0,
        warmupReplyRate: 0,
        warmupSpamProtection: 0,
        warmupMarkImportant: 0,
        warmupHasOverrides: true,
      };

      const result = mergeWarmupConfig(strategy, overrides);

      // 0 is falsy but should NOT trigger ?? fallback to strategy value
      // This test verifies we use ?? correctly (null/undefined only, not 0/false)
      expect(result.dailyWarmupLimit).toBe(0);
      expect(result.incrementPerDay).toBe(0);
      expect(result.openRate).toBe(0);
    });
  });

  // ─── computeWarmupOverrides — additional branch coverage ──────────────

  describe("computeWarmupOverrides — all fields differ", () => {
    it("should return all non-null values when every field differs from strategy", () => {
      const strategy: Parameters<typeof import("./warmup-overrides.service").computeWarmupOverrides>[0] = {
        dailyWarmupLimit: 25,
        incrementPerDay: 3,
        disableSlowRamp: false,
        weekdaysOnly: false,
        readEmulation: true,
        warmCustomTrackingDomain: false,
        openRate: 87,
        replyRate: 87,
        spamProtection: 100,
        markImportant: 36,
      };
      const incoming = {
        dailyWarmupLimit: 50,
        incrementPerDay: 5,
        disableSlowRamp: true,
        weekdaysOnly: true,
        readEmulation: false,
        warmCustomTrackingDomain: true,
        openRate: 50,
        replyRate: 50,
        spamProtection: 80,
        markImportant: 50,
      };

      const result = computeWarmupOverrides(strategy, incoming);

      // Every field should be non-null since all differ
      expect(result.warmupDailyLimit).toBe(50);
      expect(result.warmupIncrementPerDay).toBe(5);
      expect(result.warmupDisableSlowRamp).toBe(true);
      expect(result.warmupWeekdaysOnly).toBe(true);
      expect(result.warmupReadEmulation).toBe(false);
      expect(result.warmupCustomTrackingDomain).toBe(true);
      expect(result.warmupOpenRate).toBe(50);
      expect(result.warmupReplyRate).toBe(50);
      expect(result.warmupSpamProtection).toBe(80);
      expect(result.warmupMarkImportant).toBe(50);
    });
  });

  // ─── persistWarmupOverrides — additional branch coverage ──────────────

  describe("persistWarmupOverrides — branch coverage", () => {
    it("should skip persistence when strategy is null", async () => {
      warmupStrategyService.resolveWarmupStrategy.mockResolvedValue(null);

      await persistWarmupOverrides("mb_1", "user_1", {
        dailyWarmupLimit: 50,
        incrementPerDay: 5,
        disableSlowRamp: false,
        weekdaysOnly: false,
        readEmulation: true,
        warmCustomTrackingDomain: false,
        openRate: 87,
        replyRate: 87,
        spamProtection: 100,
        markImportant: 36,
      });

      expect(mailboxRepo.updateMailboxWarmupOverrides).not.toHaveBeenCalled();
    });
  });

  // ─── clearWarmupOverrides — additional branch coverage ───────────────

  describe("clearWarmupOverrides — branch coverage", () => {
    it("should delegate to clearMailboxWarmupOverrides repository", async () => {
      await clearWarmupOverrides("mb_1");

      // Verifies the dynamic import + delegation path
      expect(mailboxRepo.clearMailboxWarmupOverrides).toHaveBeenCalledWith("mb_1");
    });
  });
});
