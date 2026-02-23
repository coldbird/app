/**
 * API Routes Tests — Coverage for Next.js route handlers at 0 %
 *
 * Covers:
 *  - POST / GET  /api/webhooks/instantly
 *  - GET         /api/cron/health-summary
 *  - GET         /api/cron/health-check
 *  - POST        /api/health-check/stream
 */

import { describe, it, expect, jest, beforeEach, afterEach, afterAll } from "@jest/globals";

// ─── Mock next/server (hoisted before any route import) ────────────────────

jest.mock("next/server", () => ({
  NextResponse: {
    json: jest.fn<any>().mockImplementation(
      (data: unknown, init?: { status?: number }) => ({
        status: init?.status ?? 200,
        json: async () => data,
      }),
    ),
  },
}));

// ─── Mock every service / repo / lib used by route files ───────────────────

jest.mock("@/repositories/sequencer.repository", () => ({
  findSequencerMailboxByProviderAccountId: jest.fn<any>(),
  updateSequencerMailboxHealth: jest.fn<any>(),
}));

jest.mock("@/services/health-dashboard.service", () => ({
  populateDailySummaries: jest.fn<any>(),
}));

jest.mock("@/repositories/health.repository", () => ({
  deleteSnapshotsOlderThan: jest.fn<any>(),
}));

jest.mock("@/services/health-check.service", () => ({
  runHealthCheck: jest.fn<any>(),
}));

jest.mock("@/lib/auth", () => ({
  auth: jest.fn<any>(),
}));

jest.mock("@/services/health-check-streaming.service", () => ({
  runUserHealthCheckWithProgress: jest.fn<any>(),
}));

jest.mock("@sentry/nextjs", () => ({
  captureCheckIn: jest.fn<any>().mockReturnValue("check-in-id"),
  captureException: jest.fn<any>(),
}));

// ─── Grab mocked references via require ────────────────────────────────────

const sequencerRepo = require("@/repositories/sequencer.repository") as {
  findSequencerMailboxByProviderAccountId: jest.Mock<any>;
  updateSequencerMailboxHealth: jest.Mock<any>;
};

const healthDashService = require("@/services/health-dashboard.service") as {
  populateDailySummaries: jest.Mock<any>;
};

const healthRepo = require("@/repositories/health.repository") as {
  deleteSnapshotsOlderThan: jest.Mock<any>;
};

const healthCheckService = require("@/services/health-check.service") as {
  runHealthCheck: jest.Mock<any>;
};

const authMock = require("@/lib/auth") as {
  auth: jest.Mock<any>;
};

const streamingService = require("@/services/health-check-streaming.service") as {
  runUserHealthCheckWithProgress: jest.Mock<any>;
};

// ─── Polyfill Response / ReadableStream (jsdom lacks these) ────────────────

const _origResponse = globalThis.Response;
const _origReadableStream = globalThis.ReadableStream;

class MockResponse {
  body: unknown;
  status: number;
  private _h: Record<string, string>;

  constructor(
    body: unknown,
    init?: { status?: number; headers?: Record<string, string> },
  ) {
    this.body = body;
    this.status = init?.status ?? 200;
    this._h = init?.headers ?? {};
  }

  async json() {
    if (typeof this.body === "string") return JSON.parse(this.body);
    throw new Error("Body is not a JSON string");
  }

  get headers() {
    const h = this._h;
    return { get: (n: string) => h[n] ?? null };
  }
}

class MockReadableStream {
  _promise: Promise<void>;

  constructor(config: { start: (ctrl: unknown) => Promise<void> }) {
    const ctrl = { enqueue: jest.fn<any>(), close: jest.fn<any>() };
    this._promise = config.start(ctrl);
  }
}

globalThis.Response = MockResponse as unknown as typeof Response;
globalThis.ReadableStream = MockReadableStream as unknown as typeof ReadableStream;

afterAll(() => {
  if (_origResponse) globalThis.Response = _origResponse;
  if (_origReadableStream) globalThis.ReadableStream = _origReadableStream;
});

// ─── Helpers ───────────────────────────────────────────────────────────────

/** Fake object accepted by the webhook route (needs .json()). */
function fakeNextRequest(
  body?: unknown,
  opts?: { throwOnJson?: boolean },
) {
  return {
    url: "http://localhost/api/webhooks/instantly",
    headers: { get: () => null },
    json: opts?.throwOnJson
      ? async () => { throw new SyntaxError("Unexpected token"); }
      : async () => body,
  };
}

/** Fake object accepted by cron routes (needs .headers.get + .url). */
function fakeRequest(url: string, headers?: Record<string, string>) {
  const h = headers ?? {};
  return {
    url,
    headers: { get: (n: string) => h[n] ?? null },
  };
}

// ─── Import route handlers (after all mocks are in place) ──────────────────

import {
  POST as webhookPOST,
  GET as webhookGET,
} from "@/app/api/webhooks/instantly/route";

import { GET as healthSummaryGET } from "@/app/api/cron/health-summary/route";
import { GET as healthCheckGET } from "@/app/api/cron/health-check/route";
import { POST as streamPOST } from "@/app/api/health-check/stream/route";

// ════════════════════════════════════════════════════════════════════════════
// POST /api/webhooks/instantly
// ════════════════════════════════════════════════════════════════════════════

describe("POST /api/webhooks/instantly", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it("marks mailbox UNHEALTHY on valid account_error", async () => {
    sequencerRepo.findSequencerMailboxByProviderAccountId.mockResolvedValue({ id: "sm_1" });
    sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);

    const req = fakeNextRequest({
      event_type: "account_error",
      event_data: {
        email: "test@x.com",
        error_type: "auth_failed",
        error_message: "Bad creds",
        status: 0,
      },
    });

    const res = await (webhookPOST as any)(req);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(sequencerRepo.updateSequencerMailboxHealth).toHaveBeenCalledWith(
      "sm_1",
      "UNHEALTHY",
      expect.stringContaining("auth_failed"),
    );
  });

  it("returns 400 when event_type is missing", async () => {
    const res = await (webhookPOST as any)(fakeNextRequest({}));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.ok).toBe(false);
    expect(body.error).toContain("Missing event_type");
  });

  it("ignores unknown event types (200)", async () => {
    const res = await (webhookPOST as any)(
      fakeNextRequest({ event_type: "campaign_started" }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it("skips update when email is missing from event_data", async () => {
    await (webhookPOST as any)(
      fakeNextRequest({ event_type: "account_error", event_data: { status: 0 } }),
    );
    expect(sequencerRepo.updateSequencerMailboxHealth).not.toHaveBeenCalled();
  });

  it("skips update when event_data is absent", async () => {
    await (webhookPOST as any)(fakeNextRequest({ event_type: "account_error" }));
    expect(sequencerRepo.updateSequencerMailboxHealth).not.toHaveBeenCalled();
  });

  it("skips update when no SequencerMailbox found", async () => {
    sequencerRepo.findSequencerMailboxByProviderAccountId.mockResolvedValue(null);

    await (webhookPOST as any)(
      fakeNextRequest({
        event_type: "account_error",
        event_data: { email: "gone@x.com", error_type: "auth" },
      }),
    );
    expect(sequencerRepo.findSequencerMailboxByProviderAccountId).toHaveBeenCalledWith("gone@x.com");
    expect(sequencerRepo.updateSequencerMailboxHealth).not.toHaveBeenCalled();
  });

  it("uses fallback error message when error_message missing", async () => {
    sequencerRepo.findSequencerMailboxByProviderAccountId.mockResolvedValue({ id: "sm_2" });
    sequencerRepo.updateSequencerMailboxHealth.mockResolvedValue(undefined);

    await (webhookPOST as any)(
      fakeNextRequest({
        event_type: "account_error",
        event_data: { email: "a@b.com", status: 5 },
      }),
    );
    expect(sequencerRepo.updateSequencerMailboxHealth).toHaveBeenCalledWith(
      "sm_2",
      "UNHEALTHY",
      expect.stringContaining("Account error"),
    );
  });

  it("catches json parse errors and still returns 200", async () => {
    const res = await (webhookPOST as any)(fakeNextRequest(null, { throwOnJson: true }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });
});

// ════════════════════════════════════════════════════════════════════════════
// GET /api/webhooks/instantly
// ════════════════════════════════════════════════════════════════════════════

describe("GET /api/webhooks/instantly", () => {
  it("returns status=ok with provider and timestamp", async () => {
    const res = await (webhookGET as any)();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.status).toBe("ok");
    expect(body.provider).toBe("instantly");
    expect(typeof body.timestamp).toBe("string");
  });
});

// ════════════════════════════════════════════════════════════════════════════
// GET /api/cron/health-summary
// ════════════════════════════════════════════════════════════════════════════

describe("GET /api/cron/health-summary", () => {
  const SAVED_SECRET = process.env.CRON_SECRET;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.CRON_SECRET = "test-secret";
  });

  afterEach(() => {
    if (SAVED_SECRET !== undefined) process.env.CRON_SECRET = SAVED_SECRET;
    else delete process.env.CRON_SECRET;
  });

  it("returns 401 without auth header", async () => {
    const res = await (healthSummaryGET as any)(
      fakeRequest("http://localhost/api/cron/health-summary"),
    );
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Unauthorized" });
  });

  it("returns 401 with wrong bearer token", async () => {
    const res = await (healthSummaryGET as any)(
      fakeRequest("http://localhost/api/cron/health-summary", {
        authorization: "Bearer wrong",
      }),
    );
    expect(res.status).toBe(401);
  });

  it("returns 401 when CRON_SECRET is unset", async () => {
    delete process.env.CRON_SECRET;
    const res = await (healthSummaryGET as any)(
      fakeRequest("http://localhost/api/cron/health-summary", {
        authorization: "Bearer test-secret",
      }),
    );
    expect(res.status).toBe(401);
  });

  it("populates daily summaries and deletes old snapshots", async () => {
    healthDashService.populateDailySummaries.mockResolvedValue(5);
    healthRepo.deleteSnapshotsOlderThan.mockResolvedValue(0);

    const res = await (healthSummaryGET as any)(
      fakeRequest("http://localhost/api/cron/health-summary", {
        authorization: "Bearer test-secret",
      }),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body).toEqual({ success: true, processed: 5, backfill: false });
    expect(healthRepo.deleteSnapshotsOlderThan).toHaveBeenCalledWith(expect.any(Date));
  });

  it("supports backfill=true query param", async () => {
    healthDashService.populateDailySummaries.mockResolvedValue(100);
    healthRepo.deleteSnapshotsOlderThan.mockResolvedValue(0);

    const res = await (healthSummaryGET as any)(
      fakeRequest("http://localhost/api/cron/health-summary?backfill=true", {
        authorization: "Bearer test-secret",
      }),
    );
    const body = await res.json();

    expect(body.backfill).toBe(true);
    expect(healthDashService.populateDailySummaries).toHaveBeenCalledWith(undefined);
  });

  it("rethrows on service error (Sentry captures)", async () => {
    healthDashService.populateDailySummaries.mockRejectedValue(new Error("DB down"));

    await expect(
      (healthSummaryGET as any)(
        fakeRequest("http://localhost/api/cron/health-summary", {
          authorization: "Bearer test-secret",
        }),
      ),
    ).rejects.toThrow("DB down");
  });
});

// ════════════════════════════════════════════════════════════════════════════
// GET /api/cron/health-check
// ════════════════════════════════════════════════════════════════════════════

describe("GET /api/cron/health-check", () => {
  const SAVED_SECRET = process.env.CRON_SECRET;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.CRON_SECRET = "test-secret";
  });

  afterEach(() => {
    if (SAVED_SECRET !== undefined) process.env.CRON_SECRET = SAVED_SECRET;
    else delete process.env.CRON_SECRET;
  });

  it("returns 401 without auth", async () => {
    const res = await (healthCheckGET as any)(
      fakeRequest("http://localhost/api/cron/health-check"),
    );
    expect(res.status).toBe(401);
  });

  it("returns health-check results on success", async () => {
    healthCheckService.runHealthCheck.mockResolvedValue({
      success: true,
      data: { checked: 10, degraded: 2, recovered: 1 },
    });

    const res = await (healthCheckGET as any)(
      fakeRequest("http://localhost/api/cron/health-check", {
        authorization: "Bearer test-secret",
      }),
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data.checked).toBe(10);
  });

  it("returns 500 when runHealthCheck reports failure", async () => {
    healthCheckService.runHealthCheck.mockResolvedValue({
      success: false,
      error: "Something broke",
    });

    const res = await (healthCheckGET as any)(
      fakeRequest("http://localhost/api/cron/health-check", {
        authorization: "Bearer test-secret",
      }),
    );
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error).toContain("Something broke");
  });

  it("returns default error message when error field is undefined", async () => {
    healthCheckService.runHealthCheck.mockResolvedValue({ success: false });

    const res = await (healthCheckGET as any)(
      fakeRequest("http://localhost/api/cron/health-check", {
        authorization: "Bearer test-secret",
      }),
    );
    const body = await res.json();
    expect(body.error).toBe("Health check failed.");
  });

  it("rethrows unexpected errors (Sentry captures)", async () => {
    healthCheckService.runHealthCheck.mockRejectedValue(new Error("timeout"));

    await expect(
      (healthCheckGET as any)(
        fakeRequest("http://localhost/api/cron/health-check", {
          authorization: "Bearer test-secret",
        }),
      ),
    ).rejects.toThrow("timeout");
  });
});

// ════════════════════════════════════════════════════════════════════════════
// POST /api/health-check/stream
// ════════════════════════════════════════════════════════════════════════════

describe("POST /api/health-check/stream", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it("returns 401 when session is null", async () => {
    authMock.auth.mockResolvedValue(null);

    const res = await (streamPOST as any)();
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Unauthorized" });
  });

  it("returns 401 when session.user.id is missing", async () => {
    authMock.auth.mockResolvedValue({ user: {} });

    const res = await (streamPOST as any)();
    expect(res.status).toBe(401);
  });

  it("returns SSE stream for authenticated user", async () => {
    authMock.auth.mockResolvedValue({ user: { id: "u_1" } });
    streamingService.runUserHealthCheckWithProgress.mockResolvedValue(undefined);

    const res = await (streamPOST as any)();

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("text/event-stream");
    expect(res.headers.get("Cache-Control")).toBe("no-cache");

    // Let the async start callback complete
    await new Promise((r) => setTimeout(r, 20));

    expect(streamingService.runUserHealthCheckWithProgress).toHaveBeenCalledWith(
      "u_1",
      expect.any(Function),
    );
  });

  it("passes progress callback that encodes SSE events", async () => {
    authMock.auth.mockResolvedValue({ user: { id: "u_2" } });

    const capturedChunks: Uint8Array[] = [];

    streamingService.runUserHealthCheckWithProgress.mockImplementation(
      async (_uid: string, onProgress: (p: unknown) => void) => {
        onProgress({ phase: "loading", current: 0, total: 5, message: "Loading" });
        onProgress({ phase: "done", current: 5, total: 5, message: "Done" });
      },
    );

    // Override ReadableStream to capture chunks
    const PrevRS = globalThis.ReadableStream;
    globalThis.ReadableStream = class CaptureStream {
      _promise: Promise<void>;
      constructor(config: { start: (ctrl: unknown) => Promise<void> }) {
        const ctrl = {
          enqueue: (chunk: Uint8Array) => capturedChunks.push(chunk),
          close: jest.fn<any>(),
        };
        this._promise = config.start(ctrl);
      }
    } as unknown as typeof ReadableStream;

    try {
      const res = await (streamPOST as any)();
      expect(res.status).toBe(200);

      // Wait for async start to complete
      await new Promise((r) => setTimeout(r, 20));

      const text = capturedChunks.map((c) => new TextDecoder().decode(c)).join("");
      expect(text).toContain("data:");
      expect(text).toContain("loading");
      expect(text).toContain("done");
    } finally {
      globalThis.ReadableStream = PrevRS;
    }
  });
});
