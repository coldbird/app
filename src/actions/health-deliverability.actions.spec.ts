/**
 * Health Deliverability Actions Tests
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/lib/auth");
jest.mock("@/services/health-deliverability.service");

import { getEspDeliverabilityAction } from "./health-deliverability.actions";
import { mockSession, mockNoSession } from "@/test-utils/action-helpers";

const deliveryService = require("@/services/health-deliverability.service") as {
  getEspDeliverabilityData: jest.Mock<any>;
};

describe("getEspDeliverabilityAction", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSession("user_1");
  });

  it("should return deliverability data on success", async () => {
    const mockData = {
      placementMatrix: [{ sendingProvider: "GSUITE", receivingEsp: "Gmail", inboxRate: 0.9, spamRate: 0.05, promotionsRate: 0.05, testCount: 20 }],
      receivingBreakdown: [{ esp: "Gmail", inboxCount: 18, spamCount: 1, promotionsCount: 1, otherCount: 0, totalCount: 20, inboxRate: 0.9 }],
      providerTrends: [],
    };
    deliveryService.getEspDeliverabilityData.mockResolvedValue(mockData);

    const result = await getEspDeliverabilityAction();

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data!.placementMatrix).toHaveLength(1);
      expect(result.data!.receivingBreakdown).toHaveLength(1);
    }
  });

  it("should return empty arrays when no data", async () => {
    deliveryService.getEspDeliverabilityData.mockResolvedValue({
      placementMatrix: [], receivingBreakdown: [], providerTrends: [],
    });

    const result = await getEspDeliverabilityAction();

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data!.placementMatrix).toEqual([]);
    }
  });

  it("should return error when not authenticated", async () => {
    mockNoSession();

    const result = await getEspDeliverabilityAction();

    expect(result.success).toBe(false);
  });

  it("should pass filters to service", async () => {
    deliveryService.getEspDeliverabilityData.mockResolvedValue({
      placementMatrix: [], receivingBreakdown: [], providerTrends: [],
    });

    const filters = { customerId: "c-1", profileId: "p-1", domainId: "d-1", mailboxId: "m-1" };
    await getEspDeliverabilityAction(filters);

    expect(deliveryService.getEspDeliverabilityData).toHaveBeenCalledWith(
      "user_1",
      expect.objectContaining(filters),
    );
  });

  it("should handle partial filters", async () => {
    deliveryService.getEspDeliverabilityData.mockResolvedValue({
      placementMatrix: [], receivingBreakdown: [], providerTrends: [],
    });

    await getEspDeliverabilityAction({ customerId: "c-1" });

    expect(deliveryService.getEspDeliverabilityData).toHaveBeenCalledWith(
      "user_1",
      expect.objectContaining({ customerId: "c-1" }),
    );
  });
});
