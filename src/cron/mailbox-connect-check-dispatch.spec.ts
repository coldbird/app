import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";

const mockFetch = jest.fn<any>();
const mockConsoleInfo = jest.spyOn(console, "info").mockImplementation(() => {});

(global as any).fetch = mockFetch;

import { handler } from "./mailbox-connect-check-dispatch";

describe("mailbox-connect-check-dispatch cron handler", () => {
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

  it("calls the dispatch endpoint with bearer auth", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: jest.fn<any>().mockResolvedValue({ success: true, dispatched: 3 }),
    });

    await handler();

    expect(mockFetch).toHaveBeenCalledWith(
      "https://app.coldbirds.com/api/cron/mailbox-connect-check",
      expect.objectContaining({
        headers: { Authorization: "Bearer test-secret" },
      }),
    );
  });

  it("logs the response body", async () => {
    const body = { success: true, dispatched: 5 };
    mockFetch.mockResolvedValue({
      ok: true,
      json: jest.fn<any>().mockResolvedValue(body),
    });

    await handler();

    expect(mockConsoleInfo).toHaveBeenCalledWith(
      "[mailbox-connect-check-dispatch]",
      JSON.stringify(body),
    );
  });

  it("throws when the endpoint returns a non-ok status", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 500,
      json: jest.fn<any>().mockResolvedValue({ error: "Internal server error" }),
    });

    await expect(handler()).rejects.toThrow(
      "Mailbox connect check dispatch failed with status 500",
    );
  });
});
