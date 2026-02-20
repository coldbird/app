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
} from "./warmup-overrides.service";

import type { WarmupStrategyConfig, MailboxWarmupOverrides } from "@/types/warmup.types";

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
});
