import { describe, it, expect, jest, beforeEach } from "@jest/globals";

// ─── Mock next/server ────────────────────────────────────────────────────────

const mockJsonResponse = (body: unknown, init?: { status?: number }) => ({
  status: init?.status ?? 200,
  json: async () => body,
});

jest.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => mockJsonResponse(body, init),
  },
}));

// ─── Mocks ────────────────────────────────────────────────────────────────────

const mockAdvanceProvisionStep = jest.fn<any>();
const mockFindPendingColdInfraMailboxIdsByDomain = jest.fn<any>();

jest.mock("@/services/cold-infra-provision.service", () => ({
  advanceProvisionStep: mockAdvanceProvisionStep,
}));

jest.mock("@/repositories/cold-infra.repository", () => ({
  findPendingColdInfraMailboxIdsByDomain: mockFindPendingColdInfraMailboxIdsByDomain,
}));

jest.mock("@sentry/nextjs", () => ({
  captureException: jest.fn<any>(),
}));

// ─── SUT ──────────────────────────────────────────────────────────────────────

import { POST } from "./route";

// ─── Helpers ─────────────────────────────────────────────────────────────────

const CRON_SECRET = "test-secret";
process.env.CRON_SECRET = CRON_SECRET;

function makeRequest(body: unknown, token: string | null = CRON_SECRET) {
  return {
    headers: { get: (h: string) => (h === "authorization" ? (token ? `Bearer ${token}` : null) : null) },
    json: async () => body,
  } as never;
}

beforeEach(() => { jest.clearAllMocks(); });

// ─── Tests ───────────────────────────────────────────────────────────────

describe("POST /api/cron/cold-infra-provision/advance", () => {
  it("returns 401 when Authorization header is missing", async () => {
    const req = {
      headers: { get: () => null },
      json: async () => ({ domainId: "dom-1" }),
    } as never;
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns 401 when token is wrong", async () => {
    const res = await POST(makeRequest({ domainId: "dom-1" }, "bad-token"));
    expect(res.status).toBe(401);
  });

  it("returns 400 when body is invalid", async () => {
    const res = await POST(makeRequest({}));
    expect(res.status).toBe(400);
  });

  it("returns status and empty pendingMailboxIds for non-COMPLETED states", async () => {
    mockAdvanceProvisionStep.mockResolvedValue({
      status: "VERIFYING_DOMAIN",
      errorMessage: null,
    });

    const res = await POST(makeRequest({ domainId: "dom-1" }));

    expect(res.status).toBe(200);
    const data = await res.json() as Record<string, unknown>;
    expect(data.status).toBe("VERIFYING_DOMAIN");
    expect(data.pendingMailboxIds).toEqual([]);
    expect(mockFindPendingColdInfraMailboxIdsByDomain).not.toHaveBeenCalled();
  });

  it("returns COMPLETED with pendingMailboxIds from repo when COMPLETED", async () => {
    mockAdvanceProvisionStep.mockResolvedValue({
      status: "COMPLETED",
      errorMessage: null,
    });
    mockFindPendingColdInfraMailboxIdsByDomain.mockResolvedValue(["mb-1", "mb-2"]);

    const res = await POST(makeRequest({ domainId: "dom-1" }));

    expect(res.status).toBe(200);
    const data = await res.json() as Record<string, unknown>;
    expect(data.status).toBe("COMPLETED");
    expect(data.pendingMailboxIds).toEqual(["mb-1", "mb-2"]);
    expect(mockFindPendingColdInfraMailboxIdsByDomain).toHaveBeenCalledWith("dom-1");
  });

  it("propagates errorMessage when provision has an error", async () => {
    mockAdvanceProvisionStep.mockResolvedValue({
      status: "PENDING",
      errorMessage: "Azure auth lag",
    });

    const res = await POST(makeRequest({ domainId: "dom-1" }));
    expect(res.status).toBe(200);
    const data = await res.json() as Record<string, unknown>;
    expect(data.errorMessage).toBe("Azure auth lag");
  });
});

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("POST /api/cron/cold-infra-provision/advance", () => {
  it("returns 401 when Authorization header is missing", async () => {
    const req = {
      headers: { get: () => null },
      json: async () => ({ domainId: "dom-1" }),
    } as never;
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns 401 when token is wrong", async () => {
    const res = await POST(makeRequest({ domainId: "dom-1" }, "bad-token"));
    expect(res.status).toBe(401);
  });

  it("returns 400 when body is invalid", async () => {
    const res = await POST(makeRequest({}));
    expect(res.status).toBe(400);
  });

  it("returns status and empty pendingMailboxIds for non-COMPLETED states", async () => {
    mockAdvanceProvisionStep.mockResolvedValue({
      status: "VERIFYING_DOMAIN",
      errorMessage: null,
    });

    const res = await POST(makeRequest({ domainId: "dom-1" }));

    expect(res.status).toBe(200);
    const data = await res.json() as Record<string, unknown>;
    expect(data.status).toBe("VERIFYING_DOMAIN");
    expect(data.pendingMailboxIds).toEqual([]);
    expect(mockFindPendingColdInfraMailboxIdsByDomain).not.toHaveBeenCalled();
  });

  it("returns COMPLETED with pendingMailboxIds from repo when COMPLETED", async () => {
    mockAdvanceProvisionStep.mockResolvedValue({
      status: "COMPLETED",
      errorMessage: null,
    });
    mockFindPendingColdInfraMailboxIdsByDomain.mockResolvedValue(["mb-1", "mb-2"]);

    const res = await POST(makeRequest({ domainId: "dom-1" }));

    expect(res.status).toBe(200);
    const data = await res.json() as Record<string, unknown>;
    expect(data.status).toBe("COMPLETED");
    expect(data.pendingMailboxIds).toEqual(["mb-1", "mb-2"]);
    expect(mockFindPendingColdInfraMailboxIdsByDomain).toHaveBeenCalledWith("dom-1");
  });

  it("propagates errorMessage when provision has an error", async () => {
    mockAdvanceProvisionStep.mockResolvedValue({
      status: "PENDING",
      errorMessage: "Azure auth lag",
    });

    const res = await POST(makeRequest({ domainId: "dom-1" }));
    expect(res.status).toBe(200);
    const data = await res.json() as Record<string, unknown>;
    expect(data.errorMessage).toBe("Azure auth lag");
  });
});
