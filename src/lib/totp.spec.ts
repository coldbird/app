/**
 * TOTP Utility Tests — code generation and URI parsing
 */

import { describe, it, expect } from "@jest/globals";
import { extractSecretFromUri, generateTotpCode } from "./totp";

describe("extractSecretFromUri", () => {
  it("should extract secret from valid otpauth URI", () => {
    const uri = "otpauth://totp/Test:user@example.com?secret=JBSWY3DPEHPK3PXP&issuer=Test";
    expect(extractSecretFromUri(uri)).toBe("JBSWY3DPEHPK3PXP");
  });

  it("should return null for invalid URI", () => {
    expect(extractSecretFromUri("not-a-uri")).toBeNull();
  });

  it("should return null for URI without secret param", () => {
    const uri = "otpauth://totp/Test:user@example.com?issuer=Test";
    expect(extractSecretFromUri(uri)).toBeNull();
  });

  it("should handle URI with extra parameters", () => {
    const uri = "otpauth://totp/Test?secret=ABC123&digits=6&period=30";
    expect(extractSecretFromUri(uri)).toBe("ABC123");
  });
});

describe("generateTotpCode", () => {
  it("should return a 6-digit code", () => {
    const result = generateTotpCode("JBSWY3DPEHPK3PXP");
    expect(result.code).toMatch(/^\d{6}$/);
  });

  it("should return remaining seconds between 1 and 30", () => {
    const result = generateTotpCode("JBSWY3DPEHPK3PXP");
    expect(result.remainingSeconds).toBeGreaterThan(0);
    expect(result.remainingSeconds).toBeLessThanOrEqual(30);
  });

  it("should handle otpauth:// URI as secret input", () => {
    const uri = "otpauth://totp/Test?secret=JBSWY3DPEHPK3PXP";
    const result = generateTotpCode(uri);
    expect(result.code).toMatch(/^\d{6}$/);
  });

  it("should produce consistent codes for same time window", () => {
    const secret = "JBSWY3DPEHPK3PXP";
    const result1 = generateTotpCode(secret);
    const result2 = generateTotpCode(secret);
    // Same secret and same time window should produce same code
    expect(result1.code).toBe(result2.code);
  });

  it("should handle non-base32 string as UTF-8 fallback", () => {
    // A string that doesn't match base32 pattern falls through to UTF-8
    const result = generateTotpCode("this-is-not-base32!!!");
    expect(result.code).toHaveLength(6);
    expect(result.remainingSeconds).toBeGreaterThan(0);
  });
});
