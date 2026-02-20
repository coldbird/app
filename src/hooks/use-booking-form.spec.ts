/**
 * Booking Form Helpers Tests — pure utility functions
 */

import { describe, it, expect } from "@jest/globals";
import { getTimezoneList, removeAllSpecialCharacters } from "./use-booking-form";

describe("getTimezoneList", () => {
  it("should return an array of timezone strings", () => {
    const list = getTimezoneList();
    expect(Array.isArray(list)).toBe(true);
    expect(list.length).toBeGreaterThan(5);
  });

  it("should include common timezones", () => {
    const list = getTimezoneList();
    expect(list).toContain("America/New_York");
    expect(list).toContain("Europe/London");
    expect(list).toContain("Asia/Kolkata");
    expect(list).toContain("Asia/Tokyo");
  });

  it("should include user timezone at start if not already present", () => {
    const list = getTimezoneList();
    const userTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    expect(list).toContain(userTz);
  });

  it("should not have duplicate entries", () => {
    const list = getTimezoneList();
    const unique = new Set(list);
    expect(unique.size).toBe(list.length);
  });
});

describe("removeAllSpecialCharacters", () => {
  it("should remove spaces", () => {
    expect(removeAllSpecialCharacters("hello world")).toBe("helloworld");
  });

  it("should remove special characters", () => {
    expect(removeAllSpecialCharacters("hello@world!")).toBe("helloworld");
  });

  it("should lowercase the result", () => {
    expect(removeAllSpecialCharacters("HelloWorld")).toBe("helloworld");
  });

  it("should keep digits", () => {
    expect(removeAllSpecialCharacters("test123")).toBe("test123");
  });

  it("should handle empty string", () => {
    expect(removeAllSpecialCharacters("")).toBe("");
  });

  it("should remove hyphens and underscores", () => {
    expect(removeAllSpecialCharacters("hello-world_test")).toBe("helloworldtest");
  });

  it("should handle all special characters", () => {
    expect(removeAllSpecialCharacters("!@#$%^&*()")).toBe("");
  });
});
