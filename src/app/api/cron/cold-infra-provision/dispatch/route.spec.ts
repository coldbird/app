import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { SQSClient, SendMessageCommand } from "@aws-sdk/client-sqs";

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

const mockFindDomainsEligibleForAutoProvision = jest.fn<any>();
const mockCreateColdInfraProvision = jest.fn<any>();

jest.mock("@/repositories/cold-infra.repository", () => ({
  findDomainsEligibleForAutoProvision: mockFindDomainsEligibleForAutoProvision,
  createColdInfraProvision: mockCreateColdInfraProvision,
}));

jest.mock("@aws-sdk/client-sqs");

jest.mock("@sentry/nextjs", () => ({
  captureException: jest.fn<any>(),
}));

// ─── SUT ──────────────────────────────────────────────────────────────────────

import { POST } from "./route";

// ─── Helpers ─────────────────────────────────────────────────────────────────

const CRON_SECRET = "test-secret";
const QUEUE_URL = "https://sqs.us-east-1.amazonaws.com/123456789/ColdInfraAutoProvisionQueue";

process.env.CRON_SECRET = CRON_SECRET;
process.env.COLD_INFRA_AUTO_PROVISION_QUEUE_URL = QUEUE_URL;

const mockSend = jest.fn<any>();

beforeEach(() => {
  jest.clearAllMocks();
  mockCreateColdInfraProvision.mockResolvedValue({});
  (SQSClient as jest.Mock).mockImplementation(() => ({ send: mockSend }));
  (SendMessageCommand as unknown as jest.Mock).mockImplementation((input: unknown) => ({ input }));
});

function makeRequest(token: string | null = CRON_SECRET) {
  return {
    headers: { get: (h: string) => (h === "authorization" ? (token ? `Bearer ${token}` : null) : null) },
    json: async () => ({}),
  } as never;
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("POST /api/cron/cold-infra-provision/dispatch", () => {
  it("returns 401 when missing auth", async () => {
    const req = {
      headers: { get: () => null },
      json: async () => ({}),
    } as never;
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns 401 when token is wrong", async () => {
    const res = await POST(makeRequest("bad-token"));
    expect(res.status).toBe(401);
  });

  it("returns 500 when queue URL is not configured", async () => {
    const saved = process.env.COLD_INFRA_AUTO_PROVISION_QUEUE_URL;
    delete process.env.COLD_INFRA_AUTO_PROVISION_QUEUE_URL;

    const res = await POST(makeRequest());
    expect(res.status).toBe(500);

    process.env.COLD_INFRA_AUTO_PROVISION_QUEUE_URL = saved;
  });

  it("returns enqueued:0 when no eligible domains", async () => {
    mockFindDomainsEligibleForAutoProvision.mockResolvedValue([]);
    mockSend.mockResolvedValue({});

    const res = await POST(makeRequest());
    expect(res.status).toBe(200);
    const data = await res.json() as Record<string, unknown>;
    expect(data.enqueued).toBe(0);
    expect(data.domains).toEqual([]);
    expect(mockSend).not.toHaveBeenCalled();
  });

  it("enqueues one SQS message per eligible domain", async () => {
    const domains = [
      { id: "dom-1", name: "alpha.com", customerId: "cust-1", hasColdInfraProvision: true },
      { id: "dom-2", name: "beta.com",  customerId: "cust-2", hasColdInfraProvision: true },
    ];
    mockFindDomainsEligibleForAutoProvision.mockResolvedValue(domains);
    mockSend.mockResolvedValue({});

    const res = await POST(makeRequest());
    expect(res.status).toBe(200);
    const data = await res.json() as Record<string, unknown>;
    expect(data.enqueued).toBe(2);
    expect(data.domains).toEqual(["alpha.com", "beta.com"]);
    expect(mockSend).toHaveBeenCalledTimes(2);
    // No provision records to create
    expect(mockCreateColdInfraProvision).not.toHaveBeenCalled();

    // Verify message shape for first call
    const [[firstCmd]] = (mockSend as jest.Mock).mock.calls as unknown[][];
    const payload = (firstCmd as { input: { QueueUrl: string; MessageBody: string } }).input;
    expect(payload.QueueUrl).toBe(QUEUE_URL);
    const body = JSON.parse(payload.MessageBody) as Record<string, unknown>;
    expect(body.domainId).toBe("dom-1");
    expect(body.domainName).toBe("alpha.com");
    expect(typeof body.enqueuedAt).toBe("string");
  });

  it("auto-creates provision record for domains that don't have one", async () => {
    const domains = [
      { id: "dom-3", name: "new.com", customerId: "cust-3", hasColdInfraProvision: false },
    ];
    mockFindDomainsEligibleForAutoProvision.mockResolvedValue(domains);
    mockSend.mockResolvedValue({});

    const res = await POST(makeRequest());
    expect(res.status).toBe(200);
    const data = await res.json() as Record<string, unknown>;
    expect(data.enqueued).toBe(1);
    // Must create the provision record before enqueueing
    expect(mockCreateColdInfraProvision).toHaveBeenCalledWith("cust-3", "dom-3", "new.com");
    expect(mockSend).toHaveBeenCalledTimes(1);
  });
});
