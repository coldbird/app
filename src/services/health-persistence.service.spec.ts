/**
 * Health Persistence Service Tests
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockCreateManyHealthSnapshots = jest.fn<any>().mockResolvedValue(undefined);
const mockBulkUpdateMailboxHealthFields = jest.fn<any>().mockResolvedValue(undefined);
const mockUpsertDailySummaries = jest.fn<any>().mockResolvedValue(undefined);
const mockSuspendMailbox = jest.fn<any>().mockResolvedValue(undefined);

jest.mock("@/repositories/health.repository", () => ({
  createManyHealthSnapshots: mockCreateManyHealthSnapshots,
  bulkUpdateMailboxHealthFields: mockBulkUpdateMailboxHealthFields,
}));

jest.mock("@/repositories/health-analytics.repository", () => ({
  upsertDailySummaries: mockUpsertDailySummaries,
}));

jest.mock("@/services/health-suspend.service", () => ({
  suspendMailbox: mockSuspendMailbox,
}));

jest.mock("@/services/health-computation.service", () => ({
  resolveThresholds: jest.fn<any>().mockReturnValue({ autoSuspend: true, inboxRateThreshold: 0.7, domainDegradationRatio: 0.75 }),
  HEALTH_CONSTANTS: { INBOX_RATE_THRESHOLD: 0.7 },
}));

import {
  persistHealthResults,
  persistDailySummariesFromEntries,
  applyHealthUpdates,
} from "./health-persistence.service";

import type { ComputedMailboxHealth, HealthSettingsData } from "@/types/health.types";

const makeHealthResult = (overrides: Partial<ComputedMailboxHealth> = {}): ComputedMailboxHealth => ({
  mailboxId: "mb-1",
  email: "test@example.com",
  domainId: "dom-1",
  userId: "user-1",
  healthScore: 0.95,
  inboxRate: 0.95,
  spamRate: 0.05,
  totalSent: 100,
  totalInbox: 95,
  totalSpam: 5,
  totalReplied: 10,
  isDegraded: false,
  wasDegraded: false,
  warmupScore: 85,
  dailyLimit: 50,
  accountStatus: "active",
  degradedAt: null,
  degradationReason: null,
  ...overrides,
});

describe("persistHealthResults", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it("should skip when results are empty", async () => {
    await persistHealthResults([], new Date());
    expect(mockCreateManyHealthSnapshots).not.toHaveBeenCalled();
  });

  it("should create snapshots for each result", async () => {
    const now = new Date("2026-03-15T10:00:00Z");
    await persistHealthResults([makeHealthResult()], now);
    expect(mockCreateManyHealthSnapshots).toHaveBeenCalledTimes(1);
    expect(mockCreateManyHealthSnapshots).toHaveBeenCalledWith([
      expect.objectContaining({
        mailboxId: "mb-1",
        healthScore: 0.95,
        checkedAt: now,
      }),
    ]);
  });

  it("should map all fields correctly", async () => {
    const result = makeHealthResult({ warmupScore: 90, dailyLimit: 40, accountStatus: "paused" });
    await persistHealthResults([result], new Date());
    const arg = (mockCreateManyHealthSnapshots.mock.calls[0]![0] as Record<string, unknown>[])[0] as Record<string, unknown>;
    expect(arg.warmupScore).toBe(90);
    expect(arg.dailyLimit).toBe(40);
    expect(arg.accountStatus).toBe("paused");
  });

  it("should include degradationReason in snapshot", async () => {
    const result = makeHealthResult({ degradationReason: "Spam test inbox rate 25% (below 90% threshold)" });
    await persistHealthResults([result], new Date());
    const arg = (mockCreateManyHealthSnapshots.mock.calls[0]![0] as Record<string, unknown>[])[0] as Record<string, unknown>;
    expect(arg.degradationReason).toBe("Spam test inbox rate 25% (below 90% threshold)");
  });
});

describe("persistDailySummariesFromEntries", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it("should skip when no summaries built", async () => {
    const analytics = new Map<string, any[]>();
    await persistDailySummariesFromEntries(analytics, [], []);
    expect(mockUpsertDailySummaries).not.toHaveBeenCalled();
  });

  it("should build summaries from analytics entries", async () => {
    const analytics = new Map<string, any[]>();
    analytics.set("user@example.com", [
      { date: "2026-03-15", sent: 10, landed_inbox: 8, landed_spam: 2, replied: 1 },
    ]);

    const mailboxes = [{ id: "mb-1", emailAddress: "user@example.com" }];
    const healthResults = [makeHealthResult()];

    await persistDailySummariesFromEntries(analytics, mailboxes, healthResults);
    expect(mockUpsertDailySummaries).toHaveBeenCalledTimes(1);
    const summaries = mockUpsertDailySummaries.mock.calls[0]![0] as Array<Record<string, unknown>>;
    expect(summaries).toHaveLength(1);
    expect(summaries[0]!.mailboxId).toBe("mb-1");
    expect(summaries[0]!.sent).toBe(10);
    expect(summaries[0]!.landedInbox).toBe(8);
  });

  it("should skip analytics for unknown emails", async () => {
    const analytics = new Map<string, any[]>();
    analytics.set("unknown@example.com", [
      { date: "2026-03-15", sent: 5, landed_inbox: 4, landed_spam: 1, replied: 0 },
    ]);

    await persistDailySummariesFromEntries(analytics, [], []);
    expect(mockUpsertDailySummaries).not.toHaveBeenCalled();
  });
});

describe("applyHealthUpdates", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it("should bulk update all mailbox health fields", async () => {
    const now = new Date();
    await applyHealthUpdates([makeHealthResult()], new Map(), now);
    expect(mockBulkUpdateMailboxHealthFields).toHaveBeenCalledTimes(1);
  });

  it("should include degradationReason in bulk updates", async () => {
    const now = new Date();
    const result = makeHealthResult({ degradationReason: "Spam test inbox rate 30% (below 90% threshold)" });
    await applyHealthUpdates([result], new Map(), now);
    const updates = mockBulkUpdateMailboxHealthFields.mock.calls[0]![0] as Array<Record<string, unknown>>;
    expect(updates[0]!.degradationReason).toBe("Spam test inbox rate 30% (below 90% threshold)");
  });

  it("should count newly degraded mailboxes", async () => {
    const result = makeHealthResult({ isDegraded: true, wasDegraded: false });
    const { degradedCount } = await applyHealthUpdates([result], new Map(), new Date());
    expect(degradedCount).toBe(1);
  });

  it("should count recovered mailboxes", async () => {
    const result = makeHealthResult({ isDegraded: false, wasDegraded: true });
    const { recoveredCount } = await applyHealthUpdates([result], new Map(), new Date());
    expect(recoveredCount).toBe(1);
  });

  it("should auto-suspend newly degraded mailboxes when enabled", async () => {
    const result = makeHealthResult({ isDegraded: true, wasDegraded: false });
    await applyHealthUpdates([result], new Map(), new Date());
    expect(mockSuspendMailbox).toHaveBeenCalledWith("mb-1");
  });

  it("should not suspend already-degraded mailboxes", async () => {
    const result = makeHealthResult({ isDegraded: true, wasDegraded: true });
    await applyHealthUpdates([result], new Map(), new Date());
    expect(mockSuspendMailbox).not.toHaveBeenCalled();
  });

  it("should return zero counts when no state changes", async () => {
    const result = makeHealthResult({ isDegraded: false, wasDegraded: false });
    const { degradedCount, recoveredCount } = await applyHealthUpdates([result], new Map(), new Date());
    expect(degradedCount).toBe(0);
    expect(recoveredCount).toBe(0);
  });

  it("should not auto-suspend when autoSuspend is disabled", async () => {
    const { resolveThresholds } = require("@/services/health-computation.service") as { resolveThresholds: jest.Mock<any> };
    resolveThresholds.mockReturnValue({ autoSuspend: false, inboxRateThreshold: 0.7, domainDegradationRatio: 0.75 });

    const result = makeHealthResult({ isDegraded: true, wasDegraded: false });
    await applyHealthUpdates([result], new Map(), new Date());

    expect(mockSuspendMailbox).not.toHaveBeenCalled();
  });

  it("should handle multiple results with mixed states", async () => {
    const results = [
      makeHealthResult({ mailboxId: "mb-1", isDegraded: true, wasDegraded: false }),
      makeHealthResult({ mailboxId: "mb-2", isDegraded: false, wasDegraded: true }),
      makeHealthResult({ mailboxId: "mb-3", isDegraded: false, wasDegraded: false }),
    ];

    const { degradedCount, recoveredCount } = await applyHealthUpdates(results, new Map(), new Date());

    expect(degradedCount).toBe(1);
    expect(recoveredCount).toBe(1);
  });
});

// ─── persistDailySummariesFromEntries — additional branch coverage ───────────

describe("persistDailySummariesFromEntries — branch coverage", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it("should aggregate duplicate dates for the same email", async () => {
    const analytics = new Map<string, any[]>();
    analytics.set("user@example.com", [
      { date: "2026-03-15", sent: 5, landed_inbox: 4, landed_spam: 1, replied: 0 },
      { date: "2026-03-15", sent: 3, landed_inbox: 2, landed_spam: 1, replied: 1 },
    ]);

    const mailboxes = [{ id: "mb-1", emailAddress: "user@example.com" }];
    const healthResults = [makeHealthResult()];

    await persistDailySummariesFromEntries(analytics, mailboxes, healthResults);
    expect(mockUpsertDailySummaries).toHaveBeenCalledTimes(1);
    const summaries = mockUpsertDailySummaries.mock.calls[0]![0] as Array<Record<string, unknown>>;
    expect(summaries).toHaveLength(1);
    expect(summaries[0]!.sent).toBe(8);
    expect(summaries[0]!.landedInbox).toBe(6);
    expect(summaries[0]!.landedSpam).toBe(2);
    expect(summaries[0]!.replied).toBe(1);
  });

  it("should use null for warmupScore/dailyLimit/accountStatus when no matching health result", async () => {
    const analytics = new Map<string, any[]>();
    analytics.set("user@example.com", [
      { date: "2026-03-15", sent: 10, landed_inbox: 10, landed_spam: 0, replied: 0 },
    ]);

    const mailboxes = [{ id: "mb-1", emailAddress: "user@example.com" }];
    // Empty healthResults means no computed match
    await persistDailySummariesFromEntries(analytics, mailboxes, []);
    expect(mockUpsertDailySummaries).toHaveBeenCalledTimes(1);
    const summaries = mockUpsertDailySummaries.mock.calls[0]![0] as Array<Record<string, unknown>>;
    expect(summaries[0]!.warmupScore).toBeNull();
    expect(summaries[0]!.dailyLimit).toBeNull();
    expect(summaries[0]!.accountStatus).toBeNull();
  });

  it("should handle zero delivered emails (inboxRate=1, spamRate=0)", async () => {
    const analytics = new Map<string, any[]>();
    analytics.set("user@example.com", [
      { date: "2026-03-15", sent: 5, landed_inbox: 0, landed_spam: 0, replied: 0 },
    ]);

    const mailboxes = [{ id: "mb-1", emailAddress: "user@example.com" }];
    await persistDailySummariesFromEntries(analytics, mailboxes, [makeHealthResult()]);
    expect(mockUpsertDailySummaries).toHaveBeenCalledTimes(1);
    const summaries = mockUpsertDailySummaries.mock.calls[0]![0] as Array<Record<string, unknown>>;
    expect(summaries[0]!.inboxRate).toBe(1);
    expect(summaries[0]!.spamRate).toBe(0);
  });
});
