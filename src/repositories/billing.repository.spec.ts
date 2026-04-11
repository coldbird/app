import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  user: {
    findMany: jest.fn<any>(),
    findUnique: jest.fn<any>(),
  },
  billingProfile: {
    findUnique: jest.fn<any>(),
    upsert: jest.fn<any>(),
  },
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import {
  findAllUsersForBilling,
  findUserForBillingProfile,
  findBillingProfile,
  upsertBillingProfile,
} from "./billing.repository";

const baseProfile = {
  id: "bp_1",
  userId: "user_1",
  companyName: "Acme Corp",
  addressLine1: "123 Main St",
  addressLine2: null,
  city: "Mumbai",
  state: "Maharashtra",
  country: "India",
  postalCode: "400001",
  applyGst: true,
  gstNumber: "22AAAAA0000A1Z5",
  gstStateCode: "27",
  currency: "INR",
  billingStartDate: new Date("2026-01-15"),
  gsuiteListedPrice: 5,
  gsuiteBilledPrice: 2.45,
  outlookListedPrice: 5,
  outlookBilledPrice: 3,
  smtpListedPrice: 5,
  smtpBilledPrice: 5,
  vaEnabled: true,
  vaCount: 1,
  vaRateType: "MONTHLY",
  vaRate: 750,
  placementTestingEnabled: true,
  placementTestingRatePerMailbox: 0.5,
  createdAt: new Date("2026-01-01"),
  updatedAt: new Date("2026-01-01"),
};

const baseUser = {
  id: "user_1",
  name: "Alice Smith",
  email: "alice@example.com",
  billingProfile: baseProfile,
  customers: [
    {
      domains: [
        {
          mailboxes: [
            { id: "mb_1", provider: "GSUITE", status: "ACTIVE" },
            { id: "mb_2", provider: "MICROSOFT365", status: "WARMING" },
          ],
        },
      ],
    },
  ],
};

describe("BillingRepository", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("findAllUsersForBilling", () => {
    it("should return all users with billingProfile and mailboxes", async () => {
      mockPrisma.user.findMany.mockResolvedValue([baseUser]);
      const result = await findAllUsersForBilling();
      expect(result).toHaveLength(1);
      expect(mockPrisma.user.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          include: expect.objectContaining({ billingProfile: true }),
        }),
      );
    });

    it("should return empty array when no users", async () => {
      mockPrisma.user.findMany.mockResolvedValue([]);
      const result = await findAllUsersForBilling();
      expect(result).toEqual([]);
    });
  });

  describe("findUserForBillingProfile", () => {
    it("should find user by id with nested data", async () => {
      mockPrisma.user.findUnique.mockResolvedValue(baseUser);
      const result = await findUserForBillingProfile("user_1");
      expect(result?.id).toBe("user_1");
      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: "user_1" } }),
      );
    });

    it("should return null for non-existent user", async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      const result = await findUserForBillingProfile("unknown");
      expect(result).toBeNull();
    });
  });

  describe("findBillingProfile", () => {
    it("should find profile by userId", async () => {
      mockPrisma.billingProfile.findUnique.mockResolvedValue(baseProfile);
      const result = await findBillingProfile("user_1");
      expect(result?.userId).toBe("user_1");
      expect(mockPrisma.billingProfile.findUnique).toHaveBeenCalledWith({
        where: { userId: "user_1" },
      });
    });

    it("should return null when no profile exists", async () => {
      mockPrisma.billingProfile.findUnique.mockResolvedValue(null);
      const result = await findBillingProfile("user_1");
      expect(result).toBeNull();
    });
  });

  describe("upsertBillingProfile", () => {
    it("should upsert and return the profile", async () => {
      mockPrisma.billingProfile.upsert.mockResolvedValue(baseProfile);
      const data = { companyName: "Acme", addressLine1: "123 St", city: "Mumbai", country: "India", applyGst: true, billingStartDate: new Date("2026-01-15"), gsuiteListedPrice: 5, gsuiteBilledPrice: 2.45, outlookListedPrice: 5, outlookBilledPrice: 3, smtpListedPrice: 5, smtpBilledPrice: 5, vaEnabled: true, vaCount: 1, vaRateType: "MONTHLY" as const, vaRate: 750, placementTestingEnabled: false, placementTestingRatePerMailbox: 0.5, addressLine2: undefined, state: undefined, postalCode: undefined };
      const result = await upsertBillingProfile("user_1", data);
      expect(result.userId).toBe("user_1");
      expect(mockPrisma.billingProfile.upsert).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: "user_1" } }),
      );
    });
  });
});
