/**
 * Health Deliverability Service Tests
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockGetEspPlacementMatrix = jest.fn<any>();
const mockGetReceivingEspBreakdown = jest.fn<any>();
const mockGetMailboxProviderTrends = jest.fn<any>();

jest.mock("@/repositories/health-deliverability.repository", () => ({
  getEspPlacementMatrix: mockGetEspPlacementMatrix,
  getReceivingEspBreakdown: mockGetReceivingEspBreakdown,
  getMailboxProviderTrends: mockGetMailboxProviderTrends,
}));

import { getEspDeliverabilityData } from "./health-deliverability.service";

describe("getEspDeliverabilityData", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it("should return empty arrays when no data", async () => {
    mockGetEspPlacementMatrix.mockResolvedValue([]);
    mockGetReceivingEspBreakdown.mockResolvedValue([]);
    mockGetMailboxProviderTrends.mockResolvedValue([]);

    const result = await getEspDeliverabilityData("user-1");

    expect(result.placementMatrix).toEqual([]);
    expect(result.receivingBreakdown).toEqual([]);
    expect(result.providerTrends).toEqual([]);
  });

  it("should map placement matrix rows with bigint conversion", async () => {
    mockGetEspPlacementMatrix.mockResolvedValue([
      {
        sending_provider: "GSUITE",
        receiving_esp: "Gmail",
        inbox_count: BigInt(80),
        spam_count: BigInt(10),
        promo_count: BigInt(5),
        total_count: BigInt(100),
      },
    ]);
    mockGetReceivingEspBreakdown.mockResolvedValue([]);
    mockGetMailboxProviderTrends.mockResolvedValue([]);

    const result = await getEspDeliverabilityData("user-1");

    expect(result.placementMatrix).toHaveLength(1);
    expect(result.placementMatrix[0].sendingProvider).toBe("GSUITE");
    expect(result.placementMatrix[0].receivingEsp).toBe("Gmail");
    expect(result.placementMatrix[0].inboxRate).toBe(0.8);
    expect(result.placementMatrix[0].spamRate).toBe(0.1);
    expect(result.placementMatrix[0].promotionsRate).toBe(0.05);
    expect(result.placementMatrix[0].testCount).toBe(100);
  });

  it("should handle zero total count in placement matrix", async () => {
    mockGetEspPlacementMatrix.mockResolvedValue([
      {
        sending_provider: "SMTP",
        receiving_esp: "Yahoo",
        inbox_count: BigInt(0),
        spam_count: BigInt(0),
        promo_count: BigInt(0),
        total_count: BigInt(0),
      },
    ]);
    mockGetReceivingEspBreakdown.mockResolvedValue([]);
    mockGetMailboxProviderTrends.mockResolvedValue([]);

    const result = await getEspDeliverabilityData("user-1");

    expect(result.placementMatrix[0].inboxRate).toBe(0);
    expect(result.placementMatrix[0].spamRate).toBe(0);
    expect(result.placementMatrix[0].promotionsRate).toBe(0);
  });

  it("should map receiving breakdown rows", async () => {
    mockGetEspPlacementMatrix.mockResolvedValue([]);
    mockGetReceivingEspBreakdown.mockResolvedValue([
      {
        esp: "Gmail",
        inbox_count: BigInt(40),
        spam_count: BigInt(5),
        promo_count: BigInt(3),
        other_count: BigInt(2),
        total_count: BigInt(50),
      },
    ]);
    mockGetMailboxProviderTrends.mockResolvedValue([]);

    const result = await getEspDeliverabilityData("user-1");

    expect(result.receivingBreakdown).toHaveLength(1);
    expect(result.receivingBreakdown[0].esp).toBe("Gmail");
    expect(result.receivingBreakdown[0].inboxCount).toBe(40);
    expect(result.receivingBreakdown[0].spamCount).toBe(5);
    expect(result.receivingBreakdown[0].promotionsCount).toBe(3);
    expect(result.receivingBreakdown[0].otherCount).toBe(2);
    expect(result.receivingBreakdown[0].totalCount).toBe(50);
    expect(result.receivingBreakdown[0].inboxRate).toBe(0.8);
  });

  it("should handle zero total in receiving breakdown", async () => {
    mockGetEspPlacementMatrix.mockResolvedValue([]);
    mockGetReceivingEspBreakdown.mockResolvedValue([
      {
        esp: "Unknown",
        inbox_count: BigInt(0),
        spam_count: BigInt(0),
        promo_count: BigInt(0),
        other_count: BigInt(0),
        total_count: BigInt(0),
      },
    ]);
    mockGetMailboxProviderTrends.mockResolvedValue([]);

    const result = await getEspDeliverabilityData("user-1");
    expect(result.receivingBreakdown[0].inboxRate).toBe(0);
  });

  it("should map provider trend rows with date formatting", async () => {
    mockGetEspPlacementMatrix.mockResolvedValue([]);
    mockGetReceivingEspBreakdown.mockResolvedValue([]);
    mockGetMailboxProviderTrends.mockResolvedValue([
      {
        date: new Date("2026-02-01T00:00:00Z"),
        provider: "GSUITE",
        avg_inbox_rate: 0.923456,
        avg_spam_rate: 0.043210,
        mailbox_count: BigInt(10),
      },
    ]);

    const result = await getEspDeliverabilityData("user-1");

    expect(result.providerTrends).toHaveLength(1);
    expect(result.providerTrends[0].date).toBe("2026-02-01");
    expect(result.providerTrends[0].provider).toBe("GSUITE");
    expect(result.providerTrends[0].avgInboxRate).toBe(0.9235);
    expect(result.providerTrends[0].avgSpamRate).toBe(0.0432);
    expect(result.providerTrends[0].mailboxCount).toBe(10);
  });

  it("should handle null avg_inbox_rate in trends", async () => {
    mockGetEspPlacementMatrix.mockResolvedValue([]);
    mockGetReceivingEspBreakdown.mockResolvedValue([]);
    mockGetMailboxProviderTrends.mockResolvedValue([
      {
        date: new Date("2026-02-01T00:00:00Z"),
        provider: "SMTP",
        avg_inbox_rate: null,
        avg_spam_rate: null,
        mailbox_count: BigInt(0),
      },
    ]);

    const result = await getEspDeliverabilityData("user-1");

    expect(result.providerTrends[0].avgInboxRate).toBe(0);
    expect(result.providerTrends[0].avgSpamRate).toBe(0);
  });

  it("should call all repository functions with correct userId", async () => {
    mockGetEspPlacementMatrix.mockResolvedValue([]);
    mockGetReceivingEspBreakdown.mockResolvedValue([]);
    mockGetMailboxProviderTrends.mockResolvedValue([]);

    await getEspDeliverabilityData("user-42");

    expect(mockGetEspPlacementMatrix).toHaveBeenCalledWith("user-42", {});
    expect(mockGetReceivingEspBreakdown).toHaveBeenCalledWith("user-42", {});
    expect(mockGetMailboxProviderTrends).toHaveBeenCalledWith("user-42", {});
  });

  it("should pass filters to all repository functions", async () => {
    mockGetEspPlacementMatrix.mockResolvedValue([]);
    mockGetReceivingEspBreakdown.mockResolvedValue([]);
    mockGetMailboxProviderTrends.mockResolvedValue([]);

    const filters = { customerId: "c-1", profileId: "p-1", domainId: "d-1", mailboxId: "m-1" };
    await getEspDeliverabilityData("user-42", filters);

    expect(mockGetEspPlacementMatrix).toHaveBeenCalledWith("user-42", filters);
    expect(mockGetReceivingEspBreakdown).toHaveBeenCalledWith("user-42", filters);
    expect(mockGetMailboxProviderTrends).toHaveBeenCalledWith("user-42", filters);
  });

  it("should round rates to 4 decimal places", async () => {
    mockGetEspPlacementMatrix.mockResolvedValue([
      {
        sending_provider: "GSUITE",
        receiving_esp: "Gmail",
        inbox_count: BigInt(1),
        spam_count: BigInt(1),
        promo_count: BigInt(1),
        total_count: BigInt(3),
      },
    ]);
    mockGetReceivingEspBreakdown.mockResolvedValue([]);
    mockGetMailboxProviderTrends.mockResolvedValue([]);

    const result = await getEspDeliverabilityData("user-1");

    // 1/3 = 0.33333... rounded to 4 decimals = 0.3333
    expect(result.placementMatrix[0].inboxRate).toBe(0.3333);
  });
});
