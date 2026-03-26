/**
 * Health Check Cron Handler Tests
 */

import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";

const mockFetch = jest.fn<any>();
const mockConsoleInfo = jest.spyOn(console, "info").mockImplementation(() => {});

(global as any).fetch = mockFetch;

import { handler } from "./health-check";

describe("health-check cron handler", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = {
      ...originalEnv,
      APP_URL: "https://app.coldbirds.com",
      CRON_SECRET: "test-secret",
    };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("should call the health-check endpoint with bearer auth", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: jest.fn<any>().mockResolvedValue({ ok: true }),
    });

    await handler();

    expect(mockFetch).toHaveBeenCalledWith(
      "https://app.coldbirds.com/api/cron/health-check",
      expect.objectContaining({
        headers: { Authorization: "Bearer test-secret" },
      }),
    );
  });

  it("should log the response body", async () => {
    const body = { ok: true, checked: 5 };
    mockFetch.mockResolvedValue({
      ok: true,
      json: jest.fn<any>().mockResolvedValue(body),
    });

    await handler();

    expect(mockConsoleInfo).toHaveBeenCalledWith(
      "[health-check-cron]",
      JSON.stringify(body),
    );
  });

  it("should throw when response is not ok", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 500,
      json: jest.fn<any>().mockResolvedValue({ error: "Internal server error" }),
    });

    await expect(handler()).rejects.toThrow("Health check cron failed with status 500");
  });
});
