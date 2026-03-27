/**
 * Spam Test Service — getSpamDashboard aggregation tests
 *
 * Verifies that day summaries aggregate ALL completed tests per day
 * (not just the first match), producing correct inbox rates.
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/spam-test.repository");

import { getSpamDashboard } from "./spam-test.service";

const repo = require("@/repositories/spam-test.repository") as {
  findSpamTestDashboardData: jest.Mock<any>;
};

const USER_ID = "user-1";
const MAILBOX_ID = "mb-1";
const MAILBOX_EMAIL = "test@example.com";

function makeTestRow(overrides: Record<string, unknown> = {}) {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: "test-1",
    configId: "cfg-1",
    mailboxId: MAILBOX_ID,
    mailbox: { id: MAILBOX_ID, emailAddress: MAILBOX_EMAIL },
    status: "COMPLETED",
    scheduledAt: new Date(`${today}T10:00:00Z`),
    runAt: new Date(`${today}T10:01:00Z`),
    completedAt: new Date(`${today}T10:02:00Z`),
    inboxCount: 3,
    spamCount: 1,
    promotionsCount: 0,
    socialCount: 0,
    updatesCount: 0,
    otherCount: 0,
    totalCount: 4,
    inboxRate: 0.75,
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("getSpamDashboard — day aggregation", () => {
  it("returns a single completed test as-is with only that day in summaries", async () => {
    const today = new Date().toISOString().slice(0, 10);
    repo.findSpamTestDashboardData.mockResolvedValue([makeTestRow()]);

    const result = await getSpamDashboard(USER_ID, 4);

    expect(result.success).toBe(true);
    const item = result.data![0];
    expect(item.daySummaries).toHaveLength(1);
    expect(item.daySummaries[0]).toMatchObject({
      date: today,
      inboxCount: 3,
      spamCount: 1,
      totalCount: 4,
      inboxRate: 0.75,
      testCount: 1,
    });
    expect(item.daySummaries[0].testId).toBe("test-1");
  });

  it("aggregates multiple tests on the same day", async () => {
    const today = new Date().toISOString().slice(0, 10);
    const tests = [
      makeTestRow({ id: "t1", inboxCount: 3, spamCount: 1, totalCount: 4, inboxRate: 0.75 }),
      makeTestRow({ id: "t2", inboxCount: 0, spamCount: 4, totalCount: 4, inboxRate: 0.0 }),
      makeTestRow({ id: "t3", inboxCount: 1, spamCount: 3, totalCount: 4, inboxRate: 0.25 }),
    ];
    repo.findSpamTestDashboardData.mockResolvedValue(tests);

    const result = await getSpamDashboard(USER_ID, 4);

    expect(result.success).toBe(true);
    const todaySummary = result.data![0].daySummaries.find((d: any) => d.date === today);
    // 3+0+1 = 4 inbox, 1+4+3 = 8 spam, 4+4+4 = 12 total → 4/12 ≈ 0.333
    expect(todaySummary).toMatchObject({
      inboxCount: 4,
      spamCount: 8,
      totalCount: 12,
      testCount: 3,
    });
    expect(todaySummary!.inboxRate).toBeCloseTo(4 / 12, 5);
  });

  it("avgInboxRate reflects all tests (consistent with aggregated day summaries)", async () => {
    const today = new Date().toISOString().slice(0, 10);
    const tests = [
      makeTestRow({ id: "t1", inboxRate: 0.75 }),
      makeTestRow({ id: "t2", inboxRate: 0.0 }),
      makeTestRow({ id: "t3", inboxRate: 0.25 }),
    ];
    repo.findSpamTestDashboardData.mockResolvedValue(tests);

    const result = await getSpamDashboard(USER_ID, 4);

    // avg of 0.75, 0, 0.25 = 1/3 ≈ 0.333
    expect(result.data![0].avgInboxRate).toBeCloseTo(1 / 3, 5);
  });

  it("skips PENDING tests in day aggregation", async () => {
    const today = new Date().toISOString().slice(0, 10);
    const tests = [
      makeTestRow({ id: "t1", status: "COMPLETED", inboxCount: 3, totalCount: 4 }),
      makeTestRow({ id: "t2", status: "PENDING", inboxCount: 0, totalCount: 0 }),
    ];
    repo.findSpamTestDashboardData.mockResolvedValue(tests);

    const result = await getSpamDashboard(USER_ID, 4);

    const todaySummary = result.data![0].daySummaries.find((d: any) => d.date === today);
    expect(todaySummary!.testCount).toBe(1);
    expect(todaySummary!.inboxCount).toBe(3);
    expect(todaySummary!.totalCount).toBe(4);
  });

  it("returns testId from the first (most recent) test", async () => {
    const today = new Date().toISOString().slice(0, 10);
    const tests = [
      makeTestRow({ id: "latest", scheduledAt: new Date(`${today}T12:00:00Z`) }),
      makeTestRow({ id: "earlier", scheduledAt: new Date(`${today}T08:00:00Z`) }),
    ];
    // repo returns in scheduledAt desc order
    repo.findSpamTestDashboardData.mockResolvedValue(tests);

    const result = await getSpamDashboard(USER_ID, 4);

    const todaySummary = result.data![0].daySummaries.find((d: any) => d.date === today);
    expect(todaySummary!.testId).toBe("latest");
  });

  it("aggregates social + updates + other into otherCount", async () => {
    const today = new Date().toISOString().slice(0, 10);
    const tests = [
      makeTestRow({ id: "t1", otherCount: 1, socialCount: 2, updatesCount: 3 }),
      makeTestRow({ id: "t2", otherCount: 0, socialCount: 1, updatesCount: 1 }),
    ];
    repo.findSpamTestDashboardData.mockResolvedValue(tests);

    const result = await getSpamDashboard(USER_ID, 4);

    const todaySummary = result.data![0].daySummaries.find((d: any) => d.date === today);
    // (1+2+3) + (0+1+1) = 8
    expect(todaySummary!.otherCount).toBe(8);
  });

  it("excludes days with no completed tests", async () => {
    // Only today has a completed test — no empty day entries should appear
    repo.findSpamTestDashboardData.mockResolvedValue([makeTestRow()]);

    const result = await getSpamDashboard(USER_ID, 4);

    const dates = result.data![0].daySummaries.map((d: any) => d.date);
    expect(dates).toHaveLength(1);

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    expect(dates).not.toContain(yesterday.toISOString().slice(0, 10));
  });

  it("returns summaries for multiple days in chronological order", async () => {
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    const twoDaysAgo = new Date();
    twoDaysAgo.setDate(today.getDate() - 2);

    const todayStr = today.toISOString().slice(0, 10);
    const yesterdayStr = yesterday.toISOString().slice(0, 10);
    const twoDaysAgoStr = twoDaysAgo.toISOString().slice(0, 10);

    const tests = [
      makeTestRow({ id: "t-today", scheduledAt: new Date(`${todayStr}T10:00:00Z`), inboxCount: 4, totalCount: 4, inboxRate: 1.0 }),
      makeTestRow({ id: "t-yesterday", scheduledAt: new Date(`${yesterdayStr}T10:00:00Z`), inboxCount: 2, totalCount: 4, inboxRate: 0.5 }),
      makeTestRow({ id: "t-2d", scheduledAt: new Date(`${twoDaysAgoStr}T10:00:00Z`), inboxCount: 0, totalCount: 4, inboxRate: 0.0 }),
    ];
    repo.findSpamTestDashboardData.mockResolvedValue(tests);

    const result = await getSpamDashboard(USER_ID, 4);

    const summaries = result.data![0].daySummaries;
    expect(summaries).toHaveLength(3);
    // Chronological: oldest first
    expect(summaries[0].date).toBe(twoDaysAgoStr);
    expect(summaries[1].date).toBe(yesterdayStr);
    expect(summaries[2].date).toBe(todayStr);
    expect(summaries[0].inboxRate).toBe(0);
    expect(summaries[1].inboxRate).toBe(0.5);
    expect(summaries[2].inboxRate).toBe(1.0);
  });

  it("returns empty array when no tests", async () => {
    repo.findSpamTestDashboardData.mockResolvedValue([]);

    const result = await getSpamDashboard(USER_ID, 4);

    expect(result.success).toBe(true);
    expect(result.data).toEqual([]);
  });
});
