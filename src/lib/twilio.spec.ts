/**
 * Twilio Utility Tests — OTP generation, expiry, and SMS sending
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("twilio", () => {
  const mockCreate = jest.fn<any>().mockResolvedValue({ sid: "SM123" });
  return {
    __esModule: true,
    default: () => ({
      messages: { create: mockCreate },
    }),
    _mockCreate: mockCreate,
  };
});

import { sendSms, generateOtp, getOtpExpiry } from "./twilio";

describe("generateOtp", () => {
  it("should return a 6-digit string", () => {
    const otp = generateOtp();
    expect(otp).toMatch(/^\d{6}$/);
  });

  it("should return numeric string between 100000 and 999999", () => {
    const otp = generateOtp();
    const num = Number(otp);
    expect(num).toBeGreaterThanOrEqual(100000);
    expect(num).toBeLessThanOrEqual(999999);
  });

  it("should generate different OTPs on successive calls", () => {
    const otps = new Set(Array.from({ length: 10 }, () => generateOtp()));
    // Statistically, 10 random 6-digit codes should not all be the same
    expect(otps.size).toBeGreaterThan(1);
  });
});

describe("getOtpExpiry", () => {
  it("should return a date ~5 minutes in the future", () => {
    const before = Date.now();
    const expiry = getOtpExpiry();
    const after = Date.now();

    const expectedMin = before + 5 * 60 * 1000;
    const expectedMax = after + 5 * 60 * 1000;

    expect(expiry.getTime()).toBeGreaterThanOrEqual(expectedMin);
    expect(expiry.getTime()).toBeLessThanOrEqual(expectedMax);
  });

  it("should return a Date instance", () => {
    expect(getOtpExpiry()).toBeInstanceOf(Date);
  });
});

describe("sendSms", () => {
  const ORIGINAL_ENV = { ...process.env };

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.TWILLIO_A_SID = "test-sid";
    process.env.TWILLIO_AUTH_SECRET = "test-secret";
    process.env.TWILLIO_FROM_NUMBER = "+15551234567";
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  it("should return success when SMS sends", async () => {
    const result = await sendSms("+15559876543", "Hello");
    expect(result).toEqual({ success: true });
  });

  it("should handle non-Error exceptions in sendSms", async () => {
    const twilio = require("twilio");
    twilio._mockCreate.mockRejectedValueOnce({ code: 123 });
    const result = await sendSms("+15559876543", "Hello");
    expect(result.success).toBe(false);
    expect(result.error).toBe("Failed to send SMS.");
  });

  it("should return error when credentials not configured", async () => {
    delete process.env.TWILLIO_A_SID;
    delete process.env.TWILLIO_AUTH_SECRET;
    // This reloads the module so getClient() picks up missing env
    jest.resetModules();
    const mod = await import("./twilio");
    const result = await mod.sendSms("+15559876543", "Hello");
    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });
});
