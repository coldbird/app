/**
 * Health Summary Cron Handler Tests
 */

import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";

const mockFetch = jest.fn<any>();
const mockConsoleInfo = jest.spyOn(console, "info").mockImplementation(() => {});

(global as any).fetch = mockFetch;

import { handler } from "./health-summary";

describe("health-summary cron handler", () => {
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

  it("should call the health-summary endpoint with bearer auth", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: jest.fn<any>().mockResolvedValue({ ok: true }),
    });

    await handler();

    expect(mockFetch).toHaveBeenCalledWith(
      "https://app.coldbirds.com/api/cron/health-summary",
      expect.objectContaining({
        headers: { Authorization: "Bearer test-secret" },
      }),
    );
  });

  it("should log the response body", async () => {
    const body = { ok: true, summarised: 3 };
    mockFetch.mockResolvedValue({
      ok: true,
      json: jest.fn<any>().mockResolvedValue(body),
    });

    await handler();

    expect(mockConsoleInfo).toHaveBeenCalledWith(
      "[health-summary-cron]",
      JSON.stringify(body),
    );
  });

  it("should throw when response is not ok", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 503,
      json: jest.fn<any>().mockResolvedValue({ error: "Service unavailable" }),
    });

    await expect(handler()).rejects.toThrow("Health summary cron failed with status 503");
  });
});
