/**
 * Admin M365 OAuth Callback Route Tests
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import type { NextRequest } from "next/server";

// ─── Mocks ──────────────────────────────────────────────────────────────────

const mockIsAdminAuthenticated = jest.fn<any>().mockResolvedValue(true);
jest.mock("@/actions/admin.actions", () => ({
  isAdminAuthenticated: (...a: unknown[]) => mockIsAdminAuthenticated(...a),
}));

const mockDecodeM365State = jest.fn<any>();
const mockExchangeM365Code = jest.fn<any>();
jest.mock("@/lib/m365-oauth", () => ({
  decodeM365State: (...a: unknown[]) => mockDecodeM365State(...a),
  exchangeM365Code: (...a: unknown[]) => mockExchangeM365Code(...a),
}));

const mockSaveMailboxOAuthTokens = jest.fn<any>().mockResolvedValue(undefined);
jest.mock("@/repositories/admin.repository", () => ({
  saveMailboxOAuthTokens: (...a: unknown[]) => mockSaveMailboxOAuthTokens(...a),
}));

// Mock NextResponse.redirect — prevents loading the real next/server which
// requires the Web API Request global (unavailable in Node.js Jest environment).
const mockRedirect = jest.fn<any>().mockImplementation((url: URL) => ({
  status: 307,
  headers: { get: (name: string) => name === "location" ? url.toString() : null },
}));
jest.mock("next/server", () => ({
  NextResponse: {
    redirect: (...args: unknown[]) => mockRedirect(...args),
  },
}));

import { GET } from "./route";

// ─── Helpers ────────────────────────────────────────────────────────────────

function makeRequest(params: Record<string, string | null> = {}): NextRequest {
  const url = new URL("https://app.coldbirds.com/api/admin/oauth/m365/callback");
  for (const [key, value] of Object.entries(params)) {
    if (value !== null) url.searchParams.set(key, value);
  }
  return {
    url: url.toString(),
    nextUrl: { searchParams: url.searchParams },
  } as unknown as NextRequest;
}

describe("GET /api/admin/oauth/m365/callback", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIsAdminAuthenticated.mockResolvedValue(true);
    mockDecodeM365State.mockReturnValue({ mailboxId: "mbx-1" });
    mockExchangeM365Code.mockResolvedValue({
      accessToken: "act",
      refreshToken: "rft",
      expiresAt: new Date(),
    });
  });

  // ─── Auth guard ────────────────────────────────────────────────────────────

  it("redirects to /admin/login when not authenticated", async () => {
    mockIsAdminAuthenticated.mockResolvedValue(false);
    const req = makeRequest({ code: "c", state: "s" });
    const res = await GET(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/admin/login");
  });

  // ─── Microsoft error responses ─────────────────────────────────────────────

  it("redirects with oauthError when Microsoft returns error param", async () => {
    const req = makeRequest({ error: "access_denied", state: "s" });
    const res = await GET(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("oauthError=1");
  });

  it("redirects with oauthError when code is missing", async () => {
    const req = makeRequest({ state: "s" });
    const res = await GET(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("oauthError=1");
  });

  it("redirects with oauthError when state is missing", async () => {
    const req = makeRequest({ code: "c" });
    const res = await GET(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("oauthError=1");
  });

  it("uses mailboxId from decoded state in error redirect when state is present but error occurred", async () => {
    mockDecodeM365State.mockReturnValue({ mailboxId: "mbx-42" });
    const req = makeRequest({ error: "access_denied", state: "some-state" });
    const res = await GET(req);
    expect(res.status).toBe(307);
    const location = res.headers.get("location")!;
    expect(location).toContain("mbx-42");
    expect(location).toContain("oauthError=1");
  });

  it("falls back to /admin/mailboxes when state decode fails during error path", async () => {
    mockDecodeM365State.mockImplementation(() => { throw new Error("decode failed"); });
    const req = makeRequest({ error: "access_denied", state: "bad-state" });
    const res = await GET(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/admin/mailboxes?oauthError=1");
  });

  // ─── State decode failure on success path ──────────────────────────────────

  it("redirects with oauthError when state decode fails on code exchange path", async () => {
    mockDecodeM365State.mockImplementation(() => { throw new Error("invalid JWT"); });
    const req = makeRequest({ code: "valid-code", state: "bad-state" });
    const res = await GET(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/admin/mailboxes?oauthError=1");
  });

  // ─── Success path ──────────────────────────────────────────────────────────

  it("saves tokens and redirects with oauthConnected on success", async () => {
    const req = makeRequest({ code: "auth-code", state: "valid-state" });
    const res = await GET(req);
    expect(mockExchangeM365Code).toHaveBeenCalledWith("auth-code");
    expect(mockSaveMailboxOAuthTokens).toHaveBeenCalledWith("mbx-1", expect.any(Object));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("oauthConnected=1");
    expect(res.headers.get("location")).toContain("mbx-1");
  });

  // ─── Code exchange failure ─────────────────────────────────────────────────

  it("redirects with oauthError when code exchange throws", async () => {
    mockExchangeM365Code.mockRejectedValue(new Error("invalid_grant"));
    const req = makeRequest({ code: "bad-code", state: "valid-state" });
    const res = await GET(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("oauthError=1");
    expect(res.headers.get("location")).toContain("mbx-1");
  });
});
