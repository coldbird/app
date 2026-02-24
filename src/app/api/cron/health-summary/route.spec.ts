import { describe, it, expect, jest, beforeEach, afterAll } from "@jest/globals";

/* ── Mocks ────────────────────────────────────────────────────────────────── */

const mockPopulateDailySummaries = jest.fn<any>();
const mockDeleteSnapshotsOlderThan = jest.fn<any>();

jest.mock("@/services/health-dashboard.service", () => ({
  populateDailySummaries: mockPopulateDailySummaries,
}));
jest.mock("@/repositories/health.repository", () => ({
  deleteSnapshotsOlderThan: mockDeleteSnapshotsOlderThan,
}));
jest.mock("@sentry/nextjs", () => ({
  captureCheckIn: jest.fn<any>().mockReturnValue("check-in-id"),
  captureException: jest.fn<any>(),
}));

const mockJson = jest.fn<any>().mockImplementation((body: unknown, init?: { status?: number }) => ({
  status: init?.status ?? 200,
  json: async () => body,
}));
jest.mock("next/server", () => ({
  NextResponse: { json: (...args: unknown[]) => mockJson(...args) },
}));

import { GET } from "./route";

/* ── Helpers ──────────────────────────────────────────────────────────────── */

const CRON_SECRET = "test-cron-secret";

function makeRequest(url = "https://example.com/api/cron/health-summary", token?: string): Request {
  const headers = new Map<string, string>();
  if (token) headers.set("authorization", `Bearer ${token}`);
  return {
    url,
    headers: { get: (name: string) => headers.get(name) ?? null },
  } as unknown as Request;
}

/* ── Setup ────────────────────────────────────────────────────────────────── */

beforeEach(() => {
  jest.clearAllMocks();
  process.env.CRON_SECRET = CRON_SECRET;
  mockPopulateDailySummaries.mockResolvedValue(5);
  mockDeleteSnapshotsOlderThan.mockResolvedValue(0);
});

afterAll(() => {
  delete process.env.CRON_SECRET;
});

/* ── Tests ────────────────────────────────────────────────────────────────── */

describe("GET /api/cron/health-summary", () => {
  it("should return 401 when no auth token provided", async () => {
    const response = await GET(makeRequest());
    expect(response.status).toBe(401);
    const body = await response.json();
    expect(body.error).toBe("Unauthorized");
  });

  it("should return 401 when token does not match", async () => {
    const response = await GET(makeRequest(undefined, "wrong-token"));
    expect(response.status).toBe(401);
  });

  it("should return 401 when CRON_SECRET is not set", async () => {
    delete process.env.CRON_SECRET;
    const response = await GET(makeRequest(undefined, CRON_SECRET));
    expect(response.status).toBe(401);
  });

  it("should process summaries and return success", async () => {
    const response = await GET(makeRequest(undefined, CRON_SECRET));
    const body = await response.json();
    expect(body).toEqual({ success: true, processed: 5, backfill: false });
    expect(mockPopulateDailySummaries).toHaveBeenCalledWith(expect.any(Date));
  });

  it("should pass undefined to populateDailySummaries when backfill=true", async () => {
    const url = "https://example.com/api/cron/health-summary?backfill=true";
    const response = await GET(makeRequest(url, CRON_SECRET));
    const body = await response.json();
    expect(body.backfill).toBe(true);
    expect(mockPopulateDailySummaries).toHaveBeenCalledWith(undefined);
  });

  it("should log and continue when snapshots are deleted (L48-50 branch)", async () => {
    mockDeleteSnapshotsOlderThan.mockResolvedValue(42);
    const consoleSpy = jest.spyOn(console, "info").mockImplementation(() => {});

    await GET(makeRequest(undefined, CRON_SECRET));

    expect(consoleSpy).toHaveBeenCalledWith(
      expect.stringContaining("Deleted 42 snapshots"),
    );
    consoleSpy.mockRestore();
  });

  it("should not log when no snapshots deleted (L48 false branch)", async () => {
    mockDeleteSnapshotsOlderThan.mockResolvedValue(0);
    const consoleSpy = jest.spyOn(console, "info").mockImplementation(() => {});

    await GET(makeRequest(undefined, CRON_SECRET));

    expect(consoleSpy).not.toHaveBeenCalled();
    consoleSpy.mockRestore();
  });

  it("should rethrow and report to Sentry on error", async () => {
    mockPopulateDailySummaries.mockRejectedValue(new Error("DB failure"));
    const Sentry = require("@sentry/nextjs") as {
      captureException: jest.Mock<any>;
      captureCheckIn: jest.Mock<any>;
    };

    await expect(GET(makeRequest(undefined, CRON_SECRET))).rejects.toThrow("DB failure");
    expect(Sentry.captureException).toHaveBeenCalled();
    expect(Sentry.captureCheckIn).toHaveBeenCalledWith(
      expect.objectContaining({ status: "error" }),
      expect.anything(),
    );
  });
});
