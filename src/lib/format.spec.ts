/**
 * Format Utilities Tests — date formatting and warmup age
 */

import { describe, it, expect, beforeEach, afterEach } from "@jest/globals";
import { formatRelativeDate, formatShortDateTime, getWarmupAge } from "./format";

describe("formatRelativeDate", () => {
  let realDateNow: () => number;

  beforeEach(() => {
    realDateNow = Date.now;
  });

  afterEach(() => {
    Date.now = realDateNow;
  });

  it("should return 'Just now' for dates less than 1 minute ago", () => {
    const now = new Date();
    const result = formatRelativeDate(now.toISOString());
    expect(result).toBe("Just now");
  });

  it("should return minutes ago for dates less than 1 hour ago", () => {
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
    const result = formatRelativeDate(fiveMinAgo.toISOString());
    expect(result).toBe("5m ago");
  });

  it("should return hours ago for dates less than 24 hours ago", () => {
    const threeHrsAgo = new Date(Date.now() - 3 * 60 * 60 * 1000);
    const result = formatRelativeDate(threeHrsAgo.toISOString());
    expect(result).toBe("3h ago");
  });

  it("should return days ago for dates less than 7 days ago", () => {
    const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
    const result = formatRelativeDate(twoDaysAgo.toISOString());
    expect(result).toBe("2d ago");
  });

  it("should return locale date for dates 7+ days ago", () => {
    const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
    const result = formatRelativeDate(tenDaysAgo.toISOString());
    // Should be a locale date string, not relative
    expect(result).not.toContain("ago");
    expect(result).not.toBe("Just now");
  });
});

describe("formatShortDateTime", () => {
  it("should format date as short locale date+time", () => {
    const result = formatShortDateTime("2026-01-15T14:30:00Z");
    // Should contain month and numeric day
    expect(result).toContain("Jan");
    expect(result).toContain("15");
  });

  it("should handle different dates", () => {
    const result = formatShortDateTime("2026-06-22T09:15:00Z");
    expect(result).toContain("Jun");
    expect(result).toContain("22");
  });
});

describe("getWarmupAge", () => {
  let realDateNow: () => number;

  beforeEach(() => {
    realDateNow = Date.now;
  });

  afterEach(() => {
    Date.now = realDateNow;
  });

  it("should return null when warmupStartedAt is null", () => {
    expect(getWarmupAge(null)).toBeNull();
  });

  it("should return isWarming true for warmup less than 14 days", () => {
    const fiveDaysAgo = new Date(Date.now() - 5 * 86_400_000).toISOString();
    const result = getWarmupAge(fiveDaysAgo);
    expect(result).toEqual({ label: "5d warmup", isWarming: true });
  });

  it("should return isWarming false for warmup 14+ days", () => {
    const twentyDaysAgo = new Date(Date.now() - 20 * 86_400_000).toISOString();
    const result = getWarmupAge(twentyDaysAgo);
    expect(result).toEqual({ label: "20d warmup", isWarming: false });
  });

  it("should return 0d warmup for today", () => {
    const today = new Date().toISOString();
    const result = getWarmupAge(today);
    expect(result).toEqual({ label: "0d warmup", isWarming: true });
  });

  it("should return isWarming false at exactly 14 days", () => {
    const fourteenDaysAgo = new Date(Date.now() - 14 * 86_400_000).toISOString();
    const result = getWarmupAge(fourteenDaysAgo);
    expect(result?.isWarming).toBe(false);
  });
});
