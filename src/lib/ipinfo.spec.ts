/**
 * IP Info Tests — geolocation lookup
 */

import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";

const mockHttpGet = jest.fn<any>();
jest.mock("@/lib/http", () => ({ httpGet: mockHttpGet }));

import { getGeoFromIp } from "./ipinfo";

const ORIGINAL_ENV = { ...process.env };

describe("getGeoFromIp", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.IPINFO_TOKEN = "test-token";
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  it("should return null when IPINFO_TOKEN is not set", async () => {
    delete process.env.IPINFO_TOKEN;
    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    const result = await getGeoFromIp("1.2.3.4");
    expect(result).toBeNull();
    consoleSpy.mockRestore();
  });

  it("should return GeoData on successful response", async () => {
    mockHttpGet.mockResolvedValue({
      ip: "1.2.3.4",
      city: "Mumbai",
      region: "Maharashtra",
      country: "IN",
      timezone: "Asia/Kolkata",
    });

    const result = await getGeoFromIp("1.2.3.4");
    expect(result).toEqual({
      country: "IN",
      state: "Maharashtra",
      city: "Mumbai",
      timezone: "Asia/Kolkata",
      ip: "1.2.3.4",
    });
  });

  it("should call httpGet with correct URL including token", async () => {
    mockHttpGet.mockResolvedValue(null);
    await getGeoFromIp("8.8.8.8");
    expect(mockHttpGet).toHaveBeenCalledWith("https://ipinfo.io/8.8.8.8/json?token=test-token");
  });

  it("should return null when httpGet returns null", async () => {
    mockHttpGet.mockResolvedValue(null);
    const result = await getGeoFromIp("1.2.3.4");
    expect(result).toBeNull();
  });

  it("should handle missing optional fields with fallbacks", async () => {
    mockHttpGet.mockResolvedValue({
      ip: "1.2.3.4",
      city: undefined,
      region: undefined,
      country: undefined,
      timezone: undefined,
    });

    const result = await getGeoFromIp("1.2.3.4");
    expect(result).toEqual({
      country: "",
      state: "",
      city: "",
      timezone: "",
      ip: "1.2.3.4",
    });
  });

  it("should fall back to input IP when data.ip is undefined", async () => {
    mockHttpGet.mockResolvedValue({
      country: "IN",
      region: "MH",
      city: "Mumbai",
      timezone: "Asia/Kolkata",
    });

    const result = await getGeoFromIp("9.9.9.9");
    expect(result).toEqual({
      country: "IN",
      state: "MH",
      city: "Mumbai",
      timezone: "Asia/Kolkata",
      ip: "9.9.9.9",
    });
  });
});
