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

const mockAutoConfirmProvisionedMailbox = jest.fn<any>();

jest.mock("@/services/cold-infra-provision.service", () => ({
  autoConfirmProvisionedMailbox: mockAutoConfirmProvisionedMailbox,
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

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("POST /api/cron/cold-infra-provision/provision-mailbox", () => {
  it("returns 401 when missing auth", async () => {
    const req = {
      headers: { get: () => null },
      json: async () => ({ mailboxId: "mb-1" }),
    } as never;
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns 401 when token is wrong", async () => {
    const res = await POST(makeRequest({ mailboxId: "mb-1" }, "wrong"));
    expect(res.status).toBe(401);
  });

  it("returns 400 when body is invalid", async () => {
    const res = await POST(makeRequest({}));
    expect(res.status).toBe(400);
  });

  it("returns { ok: true } on success", async () => {
    mockAutoConfirmProvisionedMailbox.mockResolvedValue(undefined);

    const res = await POST(makeRequest({ mailboxId: "mb-1" }));

    expect(res.status).toBe(200);
    const data = await res.json() as Record<string, unknown>;
    expect(data.ok).toBe(true);
    expect(mockAutoConfirmProvisionedMailbox).toHaveBeenCalledWith("mb-1");
  });

  it("returns { ok: false, error } with 500 when service throws", async () => {
    mockAutoConfirmProvisionedMailbox.mockRejectedValue(new Error("Azure down"));

    const res = await POST(makeRequest({ mailboxId: "mb-1" }));

    expect(res.status).toBe(500);
    const data = await res.json() as Record<string, unknown>;
    expect(data.ok).toBe(false);
    expect(data.error).toBe("Azure down");
  });
});
