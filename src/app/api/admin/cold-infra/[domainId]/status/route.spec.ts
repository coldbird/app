import { describe, it, expect, jest, beforeEach } from "@jest/globals";

// ─── Mock next/server (avoid Web API globals) ─────────────────────────────────

const mockJsonResponse = (body: unknown, init?: { status?: number }) => ({
  status: init?.status ?? 200,
  json: async () => body,
});

jest.mock("next/server", () => ({
  NextRequest: class {},
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) =>
      mockJsonResponse(body, init),
  },
}));

// ─── Mocks ────────────────────────────────────────────────────────────────────

const mockIsAdminAuthenticated = jest.fn<any>();
jest.mock("@/actions/admin.actions", () => ({
  isAdminAuthenticated: mockIsAdminAuthenticated,
}));

const mockFindColdInfraByDomain = jest.fn<any>();
jest.mock("@/repositories/cold-infra.repository", () => ({
  findColdInfraByDomain: mockFindColdInfraByDomain,
}));

const mockAdvanceProvisionStep = jest.fn<any>();
jest.mock("@/services/cold-infra-provision.service", () => ({
  advanceProvisionStep: mockAdvanceProvisionStep,
}));

// ─── SUT ──────────────────────────────────────────────────────────────────────

import { GET, POST } from "./route";

// ─── Helpers ──────────────────────────────────────────────────────────────────

beforeEach(() => { jest.clearAllMocks(); });

const DOMAIN_ID = "dom-1";
const params = Promise.resolve({ domainId: DOMAIN_ID });
const makeRequest = () => ({} as never);

const baseProvision = {
  id: "prov-1",
  status: "VERIFYING_DOMAIN",
  stepLog: [{ step: "ADDING_DOMAIN", status: "ok", at: "2026-01-01T00:00:00Z" }],
  errorMessage: null,
  verificationRecords: { domainTxtValue: "ms-abc" },
};

// ─── GET ─────────────────────────────────────────────────────────────────────

describe("GET", () => {
  it("returns 401 when not authenticated", async () => {
    mockIsAdminAuthenticated.mockResolvedValue(false);

    const res = await GET(makeRequest(), { params });
    const body = await res.json();

    expect(res.status).toBe(401);
    expect(body.error).toBe("Unauthorized");
  });

  it("returns 404 when provision not found", async () => {
    mockIsAdminAuthenticated.mockResolvedValue(true);
    mockFindColdInfraByDomain.mockResolvedValue(null);

    const res = await GET(makeRequest(), { params });
    expect(res.status).toBe(404);
  });

  it("returns provision status fields", async () => {
    mockIsAdminAuthenticated.mockResolvedValue(true);
    mockFindColdInfraByDomain.mockResolvedValue(baseProvision);

    const res = await GET(makeRequest(), { params });
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.status).toBe("VERIFYING_DOMAIN");
    expect(body.verificationRecords).toEqual({ domainTxtValue: "ms-abc" });
    expect(body.errorMessage).toBeNull();
  });
});

// ─── POST ─────────────────────────────────────────────────────────────────────

describe("POST", () => {
  it("returns 401 when not authenticated", async () => {
    mockIsAdminAuthenticated.mockResolvedValue(false);

    const res = await POST(makeRequest(), { params });
    expect(res.status).toBe(401);
  });

  it("advances step and returns updated status", async () => {
    mockIsAdminAuthenticated.mockResolvedValue(true);
    mockAdvanceProvisionStep.mockResolvedValue({
      ...baseProvision,
      status: "CREATING_ACS",
    });

    const res = await POST(makeRequest(), { params });
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.status).toBe("CREATING_ACS");
    expect(mockAdvanceProvisionStep).toHaveBeenCalledWith(DOMAIN_ID);
  });

  it("returns 500 when advance step throws", async () => {
    mockIsAdminAuthenticated.mockResolvedValue(true);
    mockAdvanceProvisionStep.mockRejectedValue(new Error("Azure timeout"));

    const res = await POST(makeRequest(), { params });
    const body = await res.json();

    expect(res.status).toBe(500);
    expect(body.error).toContain("Azure timeout");
  });
});
