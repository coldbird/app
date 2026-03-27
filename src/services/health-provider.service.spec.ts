/**
 * Health Provider Service Tests
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockGetProviderMetrics = jest.fn<any>();

jest.mock("@/repositories/health-provider.repository", () => ({
  getProviderMetrics: mockGetProviderMetrics,
}));

import { getProviderComparison } from "./health-provider.service";

describe("getProviderComparison", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it("should return empty array when no providers", async () => {
    mockGetProviderMetrics.mockResolvedValue([]);
    const result = await getProviderComparison("user-1");
    expect(result).toEqual([]);
  });

  it("should map raw provider metrics to typed output", async () => {
    mockGetProviderMetrics.mockResolvedValue([
      {
        provider: "INSTANTLY",
        mailbox_count: BigInt(5),
        avg_inbox_rate: 0.923456,
        avg_spam_rate: 0.076544,
        avg_health_score: 0.912345,
        total_sent: BigInt(500),
        total_replied: BigInt(50),
        avg_warmup_score: 85.5,
        degraded_count: BigInt(1),
      },
    ]);

    const result = await getProviderComparison("user-1");
    expect(result).toHaveLength(1);
    expect(result[0].provider).toBe("INSTANTLY");
    expect(result[0].mailboxCount).toBe(5);
    expect(result[0].avgInboxRate).toBe(0.9235);
    expect(result[0].avgSpamRate).toBe(0.0765);
    expect(result[0].avgHealthScore).toBe(0.9123);
    expect(result[0].totalSent).toBe(500);
    expect(result[0].totalReplied).toBe(50);
    expect(result[0].replyRate).toBe(0.1);
    expect(result[0].avgWarmupScore).toBe(85.5);
    expect(result[0].degradedCount).toBe(1);
  });

  it("should handle null averages", async () => {
    mockGetProviderMetrics.mockResolvedValue([
      {
        provider: "SMARTLEAD",
        mailbox_count: BigInt(0),
        avg_inbox_rate: null,
        avg_spam_rate: null,
        avg_health_score: null,
        total_sent: BigInt(0),
        total_replied: BigInt(0),
        avg_warmup_score: null,
        degraded_count: BigInt(0),
      },
    ]);

    const result = await getProviderComparison("user-1");
    expect(result[0].avgInboxRate).toBe(0);
    expect(result[0].avgSpamRate).toBe(0);
    expect(result[0].avgHealthScore).toBe(0);
    expect(result[0].replyRate).toBe(0);
    expect(result[0].avgWarmupScore).toBeNull();
  });

  it("should calculate reply rate correctly", async () => {
    mockGetProviderMetrics.mockResolvedValue([
      {
        provider: "INSTANTLY",
        mailbox_count: BigInt(3),
        avg_inbox_rate: 0.9,
        avg_spam_rate: 0.1,
        avg_health_score: 0.9,
        total_sent: BigInt(200),
        total_replied: BigInt(40),
        avg_warmup_score: null,
        degraded_count: BigInt(0),
      },
    ]);

    const result = await getProviderComparison("user-1");
    expect(result[0].replyRate).toBe(0.2); // 40/200
  });

  it("should pass filters to repository", async () => {
    mockGetProviderMetrics.mockResolvedValue([]);

    const filters = { customerId: "c-1", domainId: "d-1" };
    await getProviderComparison("user-1", filters);

    expect(mockGetProviderMetrics).toHaveBeenCalledWith("user-1", filters);
  });
});
