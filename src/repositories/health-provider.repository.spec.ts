/**
 * Health Provider Repository Tests — Per-provider aggregated metrics
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  $queryRaw: jest.fn<any>(),
  $queryRawUnsafe: jest.fn<any>(),
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import { getProviderMetrics } from "./health-provider.repository";

describe("HealthProviderRepository", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("getProviderMetrics", () => {
    it("should return metrics grouped by provider type", async () => {
      mockPrisma.$queryRawUnsafe.mockResolvedValue([
        {
          provider: "INSTANTLY",
          totalMailboxes: 50,
          degradedMailboxes: 3,
          avgInboxRate: 0.91,
        },
        {
          provider: "SMARTLEAD",
          totalMailboxes: 30,
          degradedMailboxes: 1,
          avgInboxRate: 0.95,
        },
      ]);

      const result = await getProviderMetrics("user_1");

      expect(result).toHaveLength(2);
      expect(result[0].provider).toBe("INSTANTLY");
    });

    it("should return empty when no mailboxes", async () => {
      mockPrisma.$queryRawUnsafe.mockResolvedValue([]);

      const result = await getProviderMetrics("user_1");

      expect(result).toEqual([]);
    });
  });
});
