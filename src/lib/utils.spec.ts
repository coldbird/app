/**
 * Unit tests for src/lib/utils.ts
 *
 * Tests pure utility functions: cn, getInitials, generateSecurePassword,
 * toAsciiUnderscore, serializeForClient.
 */

import { describe, it, expect } from "@jest/globals";
import { cn, getInitials, generateSecurePassword, toAsciiUnderscore, serializeForClient, errorFallback, boolText, toArmSafeLocalPart } from "./utils";

/* ── cn (class name merger) ───────────────────────────────────────────────── */

describe("cn", () => {
  it("should merge multiple class strings", () => {
    const result = cn("px-2", "py-4");
    expect(result).toBe("px-2 py-4");
  });

  it("should handle conditional classes", () => {
    const result = cn("base", false && "hidden", "visible");
    expect(result).toBe("base visible");
  });

  it("should resolve Tailwind conflicts (last wins)", () => {
    const result = cn("px-2", "px-4");
    expect(result).toBe("px-4");
  });

  it("should return empty string when no inputs", () => {
    const result = cn();
    expect(result).toBe("");
  });

  it("should handle undefined and null values", () => {
    const result = cn("base", undefined, null, "end");
    expect(result).toBe("base end");
  });
});

/* ── getInitials ──────────────────────────────────────────────────────────── */

describe("getInitials", () => {
  it("should return two-letter initials from full name", () => {
    expect(getInitials("John Doe")).toBe("JD");
  });

  it("should return single initial for single name", () => {
    expect(getInitials("Alice")).toBe("A");
  });

  it("should limit to two characters for long names", () => {
    expect(getInitials("John Michael Doe")).toBe("JM");
  });

  it("should handle empty string", () => {
    expect(getInitials("")).toBe("");
  });

  it("should uppercase lowercase names", () => {
    expect(getInitials("john doe")).toBe("JD");
  });

  it("should handle extra whitespace", () => {
    expect(getInitials("  John   Doe  ")).toBe("JD");
  });

  it("should handle single-character parts", () => {
    expect(getInitials("A B C")).toBe("AB");
  });
});

/* ── generateSecurePassword ───────────────────────────────────────────────── */

describe("generateSecurePassword", () => {
  it("should generate password of default length (14)", () => {
    const password = generateSecurePassword();
    expect(password).toHaveLength(14);
  });

  it("should generate password of custom length", () => {
    const password = generateSecurePassword(20);
    expect(password).toHaveLength(20);
  });

  it("should only contain valid charset characters", () => {
    const validChars = /^[a-zA-Z0-9!@#$%]+$/;
    const password = generateSecurePassword(100);
    expect(password).toMatch(validChars);
  });

  it("should generate different passwords on each call", () => {
    const p1 = generateSecurePassword();
    const p2 = generateSecurePassword();
    // Extremely unlikely to be equal with 14 random chars
    expect(p1).not.toBe(p2);
  });
});

/* ── toAsciiUnderscore ────────────────────────────────────────────────────── */

describe("toAsciiUnderscore", () => {
  it("should convert spaces to underscores and lowercase", () => {
    expect(toAsciiUnderscore("John Doe")).toBe("john_doe");
  });

  it("should strip diacritics", () => {
    expect(toAsciiUnderscore("José García")).toBe("jose_garcia");
  });

  it("should remove non-alphanumeric characters", () => {
    expect(toAsciiUnderscore("hello-world!")).toBe("helloworld");
  });

  it("should collapse multiple spaces to single underscore", () => {
    expect(toAsciiUnderscore("John   Michael   Doe")).toBe("john_michael_doe");
  });

  it("should return 'unknown' for empty string", () => {
    expect(toAsciiUnderscore("")).toBe("unknown");
  });

  it("should return 'unknown' for all-special characters", () => {
    expect(toAsciiUnderscore("!!!")).toBe("unknown");
  });

  it("should trim leading/trailing whitespace", () => {
    expect(toAsciiUnderscore("  hello  ")).toBe("hello");
  });
});

/* ── serializeForClient ───────────────────────────────────────────────────── */

describe("serializeForClient", () => {
  it("should convert Date objects to ISO strings", () => {
    const input = { createdAt: new Date("2026-01-01T00:00:00.000Z") };
    const result = serializeForClient(input);
    expect(result.createdAt).toBe("2026-01-01T00:00:00.000Z");
    expect(typeof result.createdAt).toBe("string");
  });

  it("should preserve primitive values", () => {
    const input = { id: "123", name: "Test", count: 42, active: true };
    const result = serializeForClient(input);
    expect(result).toEqual(input);
  });

  it("should handle nested objects with dates", () => {
    const input = {
      user: {
        name: "Test",
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    };
    const result = serializeForClient(input);
    expect(result.user.createdAt).toBe("2026-01-01T00:00:00.000Z");
  });

  it("should handle arrays of objects", () => {
    const input = [
      { id: "1", date: new Date("2026-01-01T00:00:00.000Z") },
      { id: "2", date: new Date("2026-02-01T00:00:00.000Z") },
    ];
    const result = serializeForClient(input);
    expect(result).toHaveLength(2);
    expect(result[0].date).toBe("2026-01-01T00:00:00.000Z");
    expect(result[1].date).toBe("2026-02-01T00:00:00.000Z");
  });

  it("should handle null and undefined values", () => {
    const input = { name: "Test", deleted: null };
    const result = serializeForClient(input);
    expect(result.deleted).toBeNull();
  });
});

/* ── errorFallback ────────────────────────────────────────────────────────── */

describe("errorFallback", () => {
  it("returns the error string when present", () => {
    expect(errorFallback("Custom Error", "default")).toBe("Custom Error");
  });

  it("returns fallback when error is undefined", () => {
    expect(errorFallback(undefined, "default")).toBe("default");
  });

  it("returns fallback when error is null", () => {
    expect(errorFallback(null, "default")).toBe("default");
  });

  it("returns fallback when error is empty string", () => {
    expect(errorFallback("", "default")).toBe("default");
  });
});

/* ── boolText ─────────────────────────────────────────────────────────── */

describe("boolText", () => {
  it("returns trueText when condition is true", () => {
    expect(boolText(true, "yes", "no")).toBe("yes");
  });

  it("returns falseText when condition is false", () => {
    expect(boolText(false, "yes", "no")).toBe("no");
  });
});

/* ── toArmSafeLocalPart ───────────────────────────────────────────────────── */

describe("toArmSafeLocalPart", () => {
  it("replaces dots with hyphens", () => {
    expect(toArmSafeLocalPart("nick.saa@coldbird.online")).toBe("nick-saa");
  });

  it("replaces underscores and dots with hyphens", () => {
    expect(toArmSafeLocalPart("mary_jane.watson@x.com")).toBe("mary-jane-watson");
  });

  it("returns unchanged local part when already ARM-safe", () => {
    expect(toArmSafeLocalPart("user@x.com")).toBe("user");
  });

  it("trims leading and trailing hyphens", () => {
    expect(toArmSafeLocalPart("-bad-@x.com")).toBe("bad");
  });

  it("collapses consecutive special chars to a single hyphen", () => {
    expect(toArmSafeLocalPart("a..b@x.com")).toBe("a-b");
  });

  it("truncates to 63 chars", () => {
    const long = "a".repeat(70) + "@x";
    expect(toArmSafeLocalPart(long).length).toBeLessThanOrEqual(63);
  });

  it("does not leave a trailing hyphen after truncation", () => {
    // 63 'a's followed by a dot would slice to 63 chars with the dot turned to '-'
    const local = "a".repeat(62) + ".b";
    const result = toArmSafeLocalPart(`${local}@x`);
    expect(result).not.toMatch(/-$/);
  });

  it("returns empty string when local part is all special chars", () => {
    expect(toArmSafeLocalPart("...@x.com")).toBe("");
  });
});
