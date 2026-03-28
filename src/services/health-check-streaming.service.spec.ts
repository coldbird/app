import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import type { ComputedMailboxHealth, HealthCheckProgress } from "@/types/health.types";

// ─── Mocks ──────────────────────────────────────────────────────────────

const mockFindActiveMailboxes = jest.fn<any>();
const mockFindHealthSettings = jest.fn<any>();
jest.mock("@/repositories/health-check.repository", () => ({
  findActiveMailboxesWithSequencerForUser: mockFindActiveMailboxes,
}));
jest.mock("@/repositories/health-settings.repository", () => ({
  findHealthSettingsByUserId: mockFindHealthSettings,
}));

const mockResolveThresholds = jest.fn<any>();
const mockComputeMailboxHealth = jest.fn<any>();
const mockRecomputeDomainHealth = jest.fn<any>();
jest.mock("@/services/health-computation.service", () => ({
  resolveThresholds: mockResolveThresholds,
  computeMailboxHealth: mockComputeMailboxHealth,
  HEALTH_CONSTANTS: { ANALYTICS_LOOKBACK_DAYS: 7, MIN_SENT_FOR_EVALUATION: 10 },
  recomputeDomainHealth: mockRecomputeDomainHealth,
}));

const mockPersistHealthResults = jest.fn<any>();
const mockPersistDailySummaries = jest.fn<any>();
const mockApplyHealthUpdates = jest.fn<any>();
jest.mock("@/services/health-persistence.service", () => ({
  persistHealthResults: mockPersistHealthResults,
  persistDailySummariesFromEntries: mockPersistDailySummaries,
  applyHealthUpdates: mockApplyHealthUpdates,
}));

const mockGetWarmupAnalytics = jest.fn<any>();
const mockGetAccount = jest.fn<any>();
jest.mock("@/services/sequencer-providers", () => ({
  getProvider: jest.fn<any>().mockReturnValue({
    getWarmupAnalytics: mockGetWarmupAnalytics,
    getAccount: mockGetAccount,
  }),
}));

import { runUserHealthCheckWithProgress } from "@/services/health-check-streaming.service";

// ─── Helpers ────────────────────────────────────────────────────────────

const USER_ID = "user-1";

const makeMailbox = (overrides: Record<string, unknown> = {}) => ({
  id: "mb-1",
  emailAddress: "test@example.com",
  domainId: "dom-1",
  isDegraded: false,
  degradedAt: null,
  sequencerMailboxes: [
    {
      sequencer: { id: "seq-1", apiKey: "key-1", type: "INSTANTLY" },
    },
  ],
  ...overrides,
});

const makeComputedHealth = (
  overrides: Partial<ComputedMailboxHealth> = {},
): ComputedMailboxHealth => ({
  mailboxId: "mb-1",
  email: "test@example.com",
  domainId: "dom-1",
  userId: USER_ID,
  totalSent: 100,
  totalInbox: 90,
  totalSpam: 5,
  totalReplied: 10,
  inboxRate: 0.9,
  spamRate: 0.05,
  healthScore: 85,
  isDegraded: false,
  wasDegraded: false,
  degradedAt: null,
  degradationReason: null,
  warmupScore: 70,
  dailyLimit: 50,
  accountStatus: "active",
  ...overrides,
});

const makeAnalyticsEntry = (overrides: Record<string, unknown> = {}) => ({
  email: "test@example.com",
  date: new Date().toISOString(),
  sent: 20,
  landedInbox: 18,
  landedSpam: 1,
  replied: 3,
  ...overrides,
});

const defaultThresholds = {
  autoSuspend: false,
  inboxRateThreshold: 0.7,
  domainDegradationRatio: 0.75,
};

// ─── Setup ──────────────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();

  mockFindHealthSettings.mockResolvedValue(null);
  mockResolveThresholds.mockReturnValue(defaultThresholds);
  mockApplyHealthUpdates.mockResolvedValue({ degradedCount: 0, recoveredCount: 0 });
  mockPersistHealthResults.mockResolvedValue(undefined);
  mockPersistDailySummaries.mockResolvedValue(undefined);
  mockRecomputeDomainHealth.mockResolvedValue(undefined);
  mockGetAccount.mockResolvedValue({ success: true, data: { status: "active" } });
});

// ─── Tests ──────────────────────────────────────────────────────────────

describe("runUserHealthCheckWithProgress", () => {
  it("calls onProgress with loading then done when no mailboxes", async () => {
    mockFindActiveMailboxes.mockResolvedValue([]);
    const onProgress = jest.fn<any>();

    await runUserHealthCheckWithProgress(USER_ID, onProgress);

    expect(onProgress).toHaveBeenCalledTimes(2);
    expect(onProgress).toHaveBeenNthCalledWith(1, expect.objectContaining({ phase: "loading" }));
    expect(onProgress).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        phase: "done",
        result: { checked: 0, degraded: 0, recovered: 0, errors: [], warnings: [] },
      }),
    );
  });

  it("runs full happy path with correct progress phases", async () => {
    const mb = makeMailbox();
    mockFindActiveMailboxes.mockResolvedValue([mb]);
    mockGetWarmupAnalytics.mockResolvedValue({
      success: true,
      data: [makeAnalyticsEntry()],
    });

    const computed = makeComputedHealth();
    mockComputeMailboxHealth.mockReturnValue(computed);

    const onProgress = jest.fn<any>();
    await runUserHealthCheckWithProgress(USER_ID, onProgress);

    const phases = onProgress.mock.calls.map(
      (call) => (call[0] as HealthCheckProgress).phase,
    );

    expect(phases[0]).toBe("loading");
    expect(phases).toContain("fetching");
    expect(phases).toContain("processing");
    expect(phases).toContain("updating");
    expect(phases[phases.length - 1]).toBe("done");
  });

  it("persists results and recomputes domain health on happy path", async () => {
    const mb = makeMailbox();
    mockFindActiveMailboxes.mockResolvedValue([mb]);
    mockGetWarmupAnalytics.mockResolvedValue({
      success: true,
      data: [makeAnalyticsEntry()],
    });
    mockComputeMailboxHealth.mockReturnValue(makeComputedHealth());

    const onProgress = jest.fn<any>();
    await runUserHealthCheckWithProgress(USER_ID, onProgress);

    expect(mockPersistHealthResults).toHaveBeenCalledTimes(1);
    expect(mockPersistDailySummaries).toHaveBeenCalledTimes(1);
    expect(mockApplyHealthUpdates).toHaveBeenCalledTimes(1);
    expect(mockRecomputeDomainHealth).toHaveBeenCalledTimes(1);
  });

  it("records error but continues when analytics fetch fails", async () => {
    const mb = makeMailbox();
    mockFindActiveMailboxes.mockResolvedValue([mb]);
    mockGetWarmupAnalytics.mockResolvedValue({
      success: false,
      error: "Provider timeout",
      data: null,
    });
    mockComputeMailboxHealth.mockReturnValue(makeComputedHealth());

    const onProgress = jest.fn<any>();
    await runUserHealthCheckWithProgress(USER_ID, onProgress);

    const doneCall = onProgress.mock.calls.find(
      (call) => (call[0] as HealthCheckProgress).phase === "done",
    );
    expect(doneCall).toBeDefined();

    const result = (doneCall![0] as HealthCheckProgress).result;
    expect(result!.errors.length).toBeGreaterThanOrEqual(1);
    expect(result!.errors[0]).toContain("Failed to fetch analytics");
  });

  it("ignores getAccount failure and continues processing", async () => {
    const mb = makeMailbox();
    mockFindActiveMailboxes.mockResolvedValue([mb]);
    mockGetWarmupAnalytics.mockResolvedValue({
      success: true,
      data: [makeAnalyticsEntry()],
    });
    mockGetAccount.mockRejectedValue(new Error("Account API down"));
    mockComputeMailboxHealth.mockReturnValue(makeComputedHealth());

    const onProgress = jest.fn<any>();
    await runUserHealthCheckWithProgress(USER_ID, onProgress);

    const doneCall = onProgress.mock.calls.find(
      (call) => (call[0] as HealthCheckProgress).phase === "done",
    );
    expect(doneCall).toBeDefined();

    const result = (doneCall![0] as HealthCheckProgress).result;
    expect(result!.checked).toBe(1);
    expect(result!.errors).toHaveLength(0);
  });

  it("calls onProgress with error phase when exception thrown", async () => {
    mockFindActiveMailboxes.mockRejectedValue(new Error("DB connection lost"));

    const onProgress = jest.fn<any>();
    await runUserHealthCheckWithProgress(USER_ID, onProgress);

    const errorCall = onProgress.mock.calls.find(
      (call) => (call[0] as HealthCheckProgress).phase === "error",
    );
    expect(errorCall).toBeDefined();
    expect((errorCall![0] as HealthCheckProgress).message).toBe("DB connection lost");
  });

  it("groups mailboxes from different sequencers correctly", async () => {
    const mb1 = makeMailbox({
      id: "mb-1",
      emailAddress: "a@example.com",
      sequencerMailboxes: [
        { sequencer: { id: "seq-1", apiKey: "key-1", type: "INSTANTLY" } },
      ],
    });
    const mb2 = makeMailbox({
      id: "mb-2",
      emailAddress: "b@other.com",
      domainId: "dom-2",
      sequencerMailboxes: [
        { sequencer: { id: "seq-2", apiKey: "key-2", type: "SMARTLEAD" } },
      ],
    });

    mockFindActiveMailboxes.mockResolvedValue([mb1, mb2]);
    mockGetWarmupAnalytics.mockResolvedValue({
      success: true,
      data: [makeAnalyticsEntry({ email: "a@example.com" })],
    });
    mockComputeMailboxHealth.mockReturnValue(makeComputedHealth());

    const onProgress = jest.fn<any>();
    await runUserHealthCheckWithProgress(USER_ID, onProgress);

    // getWarmupAnalytics called once per sequencer group (2 groups)
    expect(mockGetWarmupAnalytics).toHaveBeenCalledTimes(2);
    expect(mockGetWarmupAnalytics).toHaveBeenCalledWith("key-1", ["a@example.com"]);
    expect(mockGetWarmupAnalytics).toHaveBeenCalledWith("key-2", ["b@other.com"]);
  });

  it("generates warning when no analytics data returned for a mailbox", async () => {
    const mb = makeMailbox();
    mockFindActiveMailboxes.mockResolvedValue([mb]);
    // Analytics returns empty — no data for this mailbox
    mockGetWarmupAnalytics.mockResolvedValue({ success: true, data: [] });
    mockComputeMailboxHealth.mockReturnValue(makeComputedHealth());

    const onProgress = jest.fn<any>();
    await runUserHealthCheckWithProgress(USER_ID, onProgress);

    const doneCall = onProgress.mock.calls.find(
      (call) => (call[0] as HealthCheckProgress).phase === "done",
    );
    expect(doneCall).toBeDefined();

    const result = (doneCall![0] as HealthCheckProgress).result;
    expect(result!.warnings.length).toBeGreaterThanOrEqual(1);
    expect(result!.warnings[0]).toContain("No analytics data");
  });

  it("generates warning when too few emails sent in lookback window", async () => {
    const mb = makeMailbox();
    mockFindActiveMailboxes.mockResolvedValue([mb]);
    // Entry with only 3 sent (below MIN_SENT_FOR_EVALUATION = 10)
    mockGetWarmupAnalytics.mockResolvedValue({
      success: true,
      data: [makeAnalyticsEntry({ sent: 3 })],
    });
    mockComputeMailboxHealth.mockReturnValue(makeComputedHealth());

    const onProgress = jest.fn<any>();
    await runUserHealthCheckWithProgress(USER_ID, onProgress);

    const doneCall = onProgress.mock.calls.find(
      (call) => (call[0] as HealthCheckProgress).phase === "done",
    );
    expect(doneCall).toBeDefined();

    const result = (doneCall![0] as HealthCheckProgress).result;
    expect(result!.warnings.length).toBeGreaterThanOrEqual(1);
    expect(result!.warnings[0]).toContain("Only 3 emails sent");
  });

  it("reports correct degraded and recovered counts from applyHealthUpdates", async () => {
    const mb = makeMailbox();
    mockFindActiveMailboxes.mockResolvedValue([mb]);
    mockGetWarmupAnalytics.mockResolvedValue({
      success: true,
      data: [makeAnalyticsEntry()],
    });
    mockComputeMailboxHealth.mockReturnValue(makeComputedHealth({ isDegraded: true }));
    mockApplyHealthUpdates.mockResolvedValue({ degradedCount: 1, recoveredCount: 2 });

    const onProgress = jest.fn<any>();
    await runUserHealthCheckWithProgress(USER_ID, onProgress);

    const doneCall = onProgress.mock.calls.find(
      (call) => (call[0] as HealthCheckProgress).phase === "done",
    );
    expect(doneCall).toBeDefined();

    const result = (doneCall![0] as HealthCheckProgress).result;
    expect(result!.degraded).toBe(1);
    expect(result!.recovered).toBe(2);
  });

  it("passes thresholds from user health settings to computeMailboxHealth", async () => {
    const customSettings = {
      autoSuspend: true,
      inboxRateThreshold: 0.8,
      domainDegradationRatio: 0.5,
    };
    mockFindHealthSettings.mockResolvedValue(customSettings);
    mockResolveThresholds.mockReturnValue(customSettings);

    const mb = makeMailbox();
    mockFindActiveMailboxes.mockResolvedValue([mb]);
    mockGetWarmupAnalytics.mockResolvedValue({
      success: true,
      data: [makeAnalyticsEntry()],
    });
    mockComputeMailboxHealth.mockReturnValue(makeComputedHealth());

    const onProgress = jest.fn<any>();
    await runUserHealthCheckWithProgress(USER_ID, onProgress);

    expect(mockResolveThresholds).toHaveBeenCalledTimes(1);
    expect(mockComputeMailboxHealth).toHaveBeenCalledWith(
      "mb-1",
      "test@example.com",
      "dom-1",
      USER_ID,
      false,
      null,
      expect.any(Array),
      customSettings,
      expect.any(Date),
      expect.anything(),
    );
  });

  it("skips mailboxes with no sequencer link", async () => {
    const mbNoSeq = makeMailbox({ sequencerMailboxes: [] });
    mockFindActiveMailboxes.mockResolvedValue([mbNoSeq]);
    mockComputeMailboxHealth.mockReturnValue(makeComputedHealth());

    const onProgress = jest.fn<any>();
    await runUserHealthCheckWithProgress(USER_ID, onProgress);

    // No sequencer group means no analytics fetch
    expect(mockGetWarmupAnalytics).not.toHaveBeenCalled();
  });

  it("sends error phase with generic message for non-Error throws", async () => {
    mockFindActiveMailboxes.mockImplementation(() => {
      throw "unexpected string error";
    });

    const onProgress = jest.fn<any>();
    await runUserHealthCheckWithProgress(USER_ID, onProgress);

    const errorCall = onProgress.mock.calls.find(
      (call) => (call[0] as HealthCheckProgress).phase === "error",
    );
    expect(errorCall).toBeDefined();
    expect((errorCall![0] as HealthCheckProgress).message).toBe("Health check failed.");
  });

  it("groups multiple mailboxes with the same sequencer into one group (L73-74 branch)", async () => {
    const mb1 = makeMailbox({
      id: "mb-1",
      emailAddress: "a@example.com",
      sequencerMailboxes: [
        { sequencer: { id: "seq-1", apiKey: "key-1", type: "INSTANTLY" } },
      ],
    });
    const mb2 = makeMailbox({
      id: "mb-2",
      emailAddress: "b@example.com",
      domainId: "dom-2",
      sequencerMailboxes: [
        { sequencer: { id: "seq-1", apiKey: "key-1", type: "INSTANTLY" } },
      ],
    });

    mockFindActiveMailboxes.mockResolvedValue([mb1, mb2]);
    mockGetWarmupAnalytics.mockResolvedValue({
      success: true,
      data: [
        makeAnalyticsEntry({ email: "a@example.com" }),
        makeAnalyticsEntry({ email: "b@example.com" }),
      ],
    });
    mockComputeMailboxHealth.mockReturnValue(makeComputedHealth());

    const onProgress = jest.fn<any>();
    await runUserHealthCheckWithProgress(USER_ID, onProgress);

    // Same apiKey+type → single group → single analytics call
    expect(mockGetWarmupAnalytics).toHaveBeenCalledTimes(1);
    expect(mockGetWarmupAnalytics).toHaveBeenCalledWith("key-1", [
      "a@example.com",
      "b@example.com",
    ]);
  });
});
