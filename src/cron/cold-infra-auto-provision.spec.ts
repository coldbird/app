import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import type { SQSEvent } from "aws-lambda";

// ─── Mock fetch + sleep ───────────────────────────────────────────────────────

const mockFetch = jest.fn<any>();
global.fetch = mockFetch;

// Fast-forward sleep so tests don't actually wait
jest.mock("timers", () => {
  const actual = jest.requireActual<typeof import("timers")>("timers");
  return { ...actual };
});

// Override the module-level sleep by mocking setTimeout used inside sleep
jest.spyOn(global, "setTimeout").mockImplementation((fn: TimerHandler) => {
  if (typeof fn === "function") fn();
  return 0 as unknown as ReturnType<typeof setTimeout>;
});

// ─── SUT ──────────────────────────────────────────────────────────────────────

import { handler } from "./cold-infra-auto-provision";

// ─── Helpers ─────────────────────────────────────────────────────────────────

const APP_URL = "https://app.coldbirds.com";
const CRON_SECRET = "test-secret";
process.env.APP_URL = APP_URL;
process.env.CRON_SECRET = CRON_SECRET;

function makeSQSEvent(domainId: string, domainName = "example.com"): SQSEvent {
  return {
    Records: [
      {
        messageId: "msg-1",
        receiptHandle: "handle",
        body: JSON.stringify({ domainId, domainName, enqueuedAt: new Date().toISOString() }),
        attributes: {
          ApproximateReceiveCount: "1",
          SentTimestamp: "0",
          SenderId: "x",
          ApproximateFirstReceiveTimestamp: "0",
        },
        messageAttributes: {},
        md5OfBody: "",
        eventSource: "aws:sqs",
        eventSourceARN: "arn:aws:sqs:us-east-1:1:q",
        awsRegion: "us-east-1",
      },
    ],
  };
}

function advanceResponse(
  status: string,
  pendingMailboxIds: string[] = [],
  errorMessage: string | null = null,
) {
  return {
    ok: true,
    status: () => 200,
    json: async () => ({ status, pendingMailboxIds, errorMessage }),
  };
}

function provisionOkResponse() {
  return {
    ok: true,
    status: () => 200,
    json: async () => ({ ok: true }),
  };
}

beforeEach(() => {
  jest.clearAllMocks();
});

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("cold-infra-auto-provision handler", () => {
  it("advances through steps and provisions mailboxes when COMPLETED in one shot", async () => {
    mockFetch
      // 1st advance: CREATING_EMAIL_SERVICE
      .mockResolvedValueOnce(advanceResponse("CREATING_EMAIL_SERVICE"))
      // 2nd advance: COMPLETED with 2 mailboxes
      .mockResolvedValueOnce(advanceResponse("COMPLETED", ["mb-1", "mb-2"]))
      // provision mb-1
      .mockResolvedValueOnce(provisionOkResponse())
      // provision mb-2
      .mockResolvedValueOnce(provisionOkResponse());

    const result = await handler(makeSQSEvent("dom-1"));

    expect(result.batchItemFailures).toHaveLength(0);
    expect(mockFetch).toHaveBeenCalledTimes(4);

    const [firstCall] = mockFetch.mock.calls as [string, RequestInit][];
    expect(firstCall[0]).toBe(`${APP_URL}/api/cron/cold-infra-provision/advance`);
  });

  it("returns batchItemFailure when time budget is exhausted", async () => {
    // Trace of Date.now() calls inside processRecord:
    //   call 1: const deadline = Date.now() + BUDGET_MS
    //   call 2: while (Date.now() < deadline) — must be < deadline to enter loop
    //   call 3: if (Date.now() + delay >= deadline) — must be >= deadline to trigger throw
    const base = 1_000_000;
    let callCount = 0;
    const dateSpy = jest.spyOn(Date, "now").mockImplementation(() => {
      callCount++;
      if (callCount <= 2) return base; // deadline calc + while entry
      return base + 9 * 60 * 1_000;   // inside loop: budget check fires
    });

    mockFetch.mockResolvedValue({
      ok: true,
      status: () => 200,
      json: async () => ({ status: "VERIFYING_DOMAIN", pendingMailboxIds: [], errorMessage: null }),
    });

    const result = await handler(makeSQSEvent("dom-1"));

    expect(result.batchItemFailures).toHaveLength(1);
    expect(result.batchItemFailures[0].itemIdentifier).toBe("msg-1");

    dateSpy.mockRestore();
  });

  it("continues processing other records when advance HTTP fails", async () => {
    mockFetch.mockRejectedValue(new Error("Network error"));

    const result = await handler(makeSQSEvent("dom-1"));

    expect(result.batchItemFailures).toHaveLength(1);
    expect(result.batchItemFailures[0].itemIdentifier).toBe("msg-1");
  });

  it("does NOT batchItemFailure when mailbox provision fails (soft failure)", async () => {
    mockFetch
      .mockResolvedValueOnce(advanceResponse("COMPLETED", ["mb-1"]))
      .mockResolvedValueOnce({
        ok: true,
        status: () => 500,
        json: async () => ({ ok: false, error: "Azure down" }),
      });

    const result = await handler(makeSQSEvent("dom-1"));

    // Soft failure — record is acked, not re-enqueued
    expect(result.batchItemFailures).toHaveLength(0);
  });

  it("handles COMPLETED with no pending mailboxes (already provisioned)", async () => {
    mockFetch.mockResolvedValueOnce(advanceResponse("COMPLETED", []));

    const result = await handler(makeSQSEvent("dom-1"));

    expect(result.batchItemFailures).toHaveLength(0);
    // Only the advance call; no provision-mailbox calls
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("consumes message successfully (no batchItemFailure) when advance returns FAILED", async () => {
    // FAILED is a terminal state for this invocation — message is consumed so
    // the tight loop stops. The dispatch cron will re-enqueue on the next tick.
    mockFetch.mockResolvedValueOnce(
      advanceResponse("FAILED", [], "Cloudflare error 9009: MX record must be a hostname"),
    );

    const result = await handler(makeSQSEvent("dom-1"));

    // Message consumed — NOT requeued via batchItemFailure
    expect(result.batchItemFailures).toHaveLength(0);
    // Advance was called once; no provision-mailbox calls
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });
});
