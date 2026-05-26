import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import type { MailboxCounts, SerializedBillingProfile } from "@/types/billing.types";

// ── Mocks ─────────────────────────────────────────────────────────────────────

const mockRepo = {
  findAllUsersForBilling: jest.fn<any>(),
  findUserForBillingProfile: jest.fn<any>(),
  upsertBillingProfile: jest.fn<any>(),
};

const mockEmailService = {
  sendBillingPaymentDetailsEmail: jest.fn<any>(),
};

jest.mock("@/repositories/billing.repository", () => mockRepo);
jest.mock("@/services/email.service", () => mockEmailService);

import {
  listUsersForBilling,
  getBillingProfileData,
  saveBillingProfile,
  computeMonthlyBill,
  sendBillingPaymentDetails,
} from "./billing.service";

// ── Fixtures ──────────────────────────────────────────────────────────────────

const baseProfile = {
  id: "bp_1",
  userId: "user_1",
  companyName: "Acme",
  addressLine1: "123 St",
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
  gsuiteListedPrice: { toNumber: () => 5 },
  gsuiteBilledPrice: { toNumber: () => 2.45 },
  outlookListedPrice: { toNumber: () => 5 },
  outlookBilledPrice: { toNumber: () => 3 },
  smtpListedPrice: { toNumber: () => 5 },
  smtpBilledPrice: { toNumber: () => 5 },
  coldinfraListedPrice: { toNumber: () => 1.5 },
  coldinfraBilledPrice: { toNumber: () => 1.5 },
  vaEnabled: true,
  vaCount: 1,
  vaRateType: "MONTHLY",
  vaRate: { toNumber: () => 750 },
  placementTestingEnabled: true,
  placementTestingRatePerMailbox: { toNumber: () => 0.5 },
  createdAt: new Date("2026-01-01"),
  updatedAt: new Date("2026-01-01"),
};

const buildUser = (profile: typeof baseProfile | null = baseProfile) => ({
  id: "user_1",
  name: "Alice",
  email: "alice@example.com",
  billingProfile: profile,
  customers: [
    {
      domains: [
        {
          mailboxes: [
            { id: "mb_1", provider: "GSUITE", status: "ACTIVE" },
            { id: "mb_2", provider: "MICROSOFT365", status: "WARMING" },
            { id: "mb_3", provider: "SMTP", status: "DISABLED" }, // excluded
          ],
        },
      ],
    },
  ],
});

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("BillingService", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  // ── computeMonthlyBill ──────────────────────────────────────────────────────

  describe("computeMonthlyBill", () => {
    const profile: SerializedBillingProfile = {
      id: "bp_1", userId: "u1", companyName: "Acme",
      addressLine1: "123 St", addressLine2: null, city: "Mumbai",
      state: null, country: "India", postalCode: null,
      applyGst: false, gstNumber: null, gstStateCode: null, currency: "USD",
      billingStartDate: "2026-01-15T00:00:00.000Z",
      gsuiteListedPrice: 5, gsuiteBilledPrice: 2,
      outlookListedPrice: 5, outlookBilledPrice: 3,
      smtpListedPrice: 5, smtpBilledPrice: 5,
      coldinfraListedPrice: 1.5, coldinfraBilledPrice: 1.5,
      vaEnabled: false, vaCount: 1, vaRateType: "MONTHLY", vaRate: 750,
      placementTestingEnabled: false, placementTestingRatePerMailbox: 0.5,
      createdAt: "2026-01-01", updatedAt: "2026-01-01",
    };

    const counts: MailboxCounts = { gsuite: 10, outlook: 5, smtp: 2, coldinfra: 3, total: 20 };

    it("should compute mailbox subtotal correctly", () => {
      const bill = computeMonthlyBill(profile, counts);
      // 10*2 + 5*3 + 2*5 + 3*1.5 = 20 + 15 + 10 + 4.5 = 49.5
      expect(bill.mailboxSubtotal).toBeCloseTo(49.5);
    });

    it("should add VA cost when vaEnabled=true (MONTHLY)", () => {
      const bill = computeMonthlyBill({ ...profile, vaEnabled: true, vaCount: 2, vaRateType: "MONTHLY", vaRate: 750 }, counts);
      expect(bill.vaSubtotal).toBeCloseTo(1500);
    });

    it("should convert DAILY rate to monthly (×30)", () => {
      const bill = computeMonthlyBill({ ...profile, vaEnabled: true, vaCount: 1, vaRateType: "DAILY", vaRate: 25 }, counts);
      // 1 * 25 * 30 = 750
      expect(bill.vaSubtotal).toBeCloseTo(750);
    });

    it("should convert HOURLY rate to monthly (×240)", () => {
      const bill = computeMonthlyBill({ ...profile, vaEnabled: true, vaCount: 1, vaRateType: "HOURLY", vaRate: 3 }, counts);
      // 1 * 3 * 240 = 720
      expect(bill.vaSubtotal).toBeCloseTo(720);
    });

    it("should add placement testing cost when enabled", () => {
      const bill = computeMonthlyBill({ ...profile, placementTestingEnabled: true, placementTestingRatePerMailbox: 0.5 }, counts);
      // 20 * 0.5 = 10
      expect(bill.placementSubtotal).toBeCloseTo(10);
    });

    it("should apply GST of 18% when applyGst=true", () => {
      const bill = computeMonthlyBill({ ...profile, applyGst: true }, counts);
      const expectedGst = bill.subtotal * 0.18;
      expect(bill.gstAmount).toBeCloseTo(expectedGst);
      expect(bill.total).toBeCloseTo(bill.subtotal + expectedGst);
    });

    it("should not apply GST when applyGst=false", () => {
      const bill = computeMonthlyBill(profile, counts);
      expect(bill.gstAmount).toBe(0);
      expect(bill.total).toBeCloseTo(bill.subtotal);
    });
  });

  // ── listUsersForBilling ─────────────────────────────────────────────────────

  describe("listUsersForBilling", () => {
    it("should return success with mapped user rows", async () => {
      mockRepo.findAllUsersForBilling.mockResolvedValue([buildUser()]);
      const result = await listUsersForBilling();
      expect(result.success).toBe(true);
      if (!result.success) throw new Error("Expected success");
      expect(result.data!).toHaveLength(1);
      expect(result.data![0].hasProfile).toBe(true);
      expect(result.data![0].counts.gsuite).toBe(1);
      expect(result.data![0].counts.outlook).toBe(1);
      // DISABLED smtp excluded
      expect(result.data![0].counts.smtp).toBe(0);
    });

    it("should mark hasProfile=false when no profile", async () => {
      mockRepo.findAllUsersForBilling.mockResolvedValue([buildUser(null)]);
      const result = await listUsersForBilling();
      expect(result.success).toBe(true);
      if (!result.success) throw new Error("Expected success");
      expect(result.data![0].hasProfile).toBe(false);
      expect(result.data![0].bill).toBeNull();
    });
  });

  // ── getBillingProfileData ───────────────────────────────────────────────────

  describe("getBillingProfileData", () => {
    it("should return profile data for existing user", async () => {
      mockRepo.findUserForBillingProfile.mockResolvedValue(buildUser());
      const result = await getBillingProfileData("user_1");
      expect(result.success).toBe(true);
      if (!result.success) throw new Error("Expected success");
      expect(result.data!.profile).not.toBeNull();
      expect(result.data!.userEmail).toBe("alice@example.com");
    });

    it("should return null profile for user without billing profile", async () => {
      mockRepo.findUserForBillingProfile.mockResolvedValue(buildUser(null));
      const result = await getBillingProfileData("user_1");
      expect(result.success).toBe(true);
      if (!result.success) throw new Error("Expected success");
      expect(result.data!.profile).toBeNull();
    });

    it("should return error when user not found", async () => {
      mockRepo.findUserForBillingProfile.mockResolvedValue(null);
      const result = await getBillingProfileData("unknown");
      expect(result.success).toBe(false);
    });
  });

  // ── saveBillingProfile ──────────────────────────────────────────────────────

  describe("saveBillingProfile", () => {
    it("should call upsert and return success", async () => {
      mockRepo.upsertBillingProfile.mockResolvedValue({ ...baseProfile });
      const data = {
        userId: "user_1",
        companyName: "Acme",
        addressLine1: "123 St",
        city: "Mumbai",
        country: "India",
        applyGst: true,
        billingStartDate: new Date("2026-01-15"),
        gsuiteListedPrice: 5, gsuiteBilledPrice: 2.45,
        outlookListedPrice: 5, outlookBilledPrice: 3,
        smtpListedPrice: 5, smtpBilledPrice: 5,
        vaEnabled: true, vaCount: 1, vaRateType: "MONTHLY" as const, vaRate: 750,
        placementTestingEnabled: false, placementTestingRatePerMailbox: 0.5,
        addressLine2: undefined, state: undefined, postalCode: undefined,
      };
      const result = await saveBillingProfile("user_1", data);
      expect(result.success).toBe(true);
      expect(mockRepo.upsertBillingProfile).toHaveBeenCalledWith("user_1", data);
    });
  });

  describe("sendBillingPaymentDetails", () => {
    it("should return error when user is not found", async () => {
      mockRepo.findUserForBillingProfile.mockResolvedValue(null);

      const result = await sendBillingPaymentDetails("missing_user");

      expect(result.success).toBe(false);
      expect(result.error).toBe("User not found.");
      expect(mockEmailService.sendBillingPaymentDetailsEmail).not.toHaveBeenCalled();
    });

    it("should return error when billing profile is missing", async () => {
      mockRepo.findUserForBillingProfile.mockResolvedValue(buildUser(null));

      const result = await sendBillingPaymentDetails("user_1");

      expect(result.success).toBe(false);
      expect(result.error).toMatch(/billing profile/i);
      expect(mockEmailService.sendBillingPaymentDetailsEmail).not.toHaveBeenCalled();
    });

    it("should return error when customer billing details are incomplete", async () => {
      mockRepo.findUserForBillingProfile.mockResolvedValue(
        buildUser({ ...baseProfile, companyName: "", addressLine1: "", city: "" }),
      );

      const result = await sendBillingPaymentDetails("user_1");

      expect(result.success).toBe(false);
      expect(result.error).toMatch(/customer billing details/i);
      expect(mockEmailService.sendBillingPaymentDetailsEmail).not.toHaveBeenCalled();
    });

    it("should send payment details email to the customer", async () => {
      mockRepo.findUserForBillingProfile.mockResolvedValue(buildUser());
      mockEmailService.sendBillingPaymentDetailsEmail.mockResolvedValue({ success: true });

      const result = await sendBillingPaymentDetails("user_1");

      expect(result.success).toBe(true);
      expect(mockEmailService.sendBillingPaymentDetailsEmail).toHaveBeenCalledWith(
        "alice@example.com",
        expect.objectContaining({
          customerName: "Acme",
          customerEmail: "alice@example.com",
          billingCycleDay: 15,
          tax: expect.objectContaining({ shouldApply: true, country: "India" }),
          providers: expect.arrayContaining([
            expect.objectContaining({ provider: "Google Workspace", listedPrice: 5, discountedPrice: 2.45 }),
            expect.objectContaining({ provider: "Microsoft 365", listedPrice: 5, discountedPrice: 3 }),
            expect.objectContaining({ provider: "SMTP", listedPrice: 5, discountedPrice: null }),
          ]),
          virtualAssistant: expect.objectContaining({ enabled: true, count: 1, monthlyCost: 750 }),
          placementTesting: expect.objectContaining({ enabled: true, ratePerMailbox: 0.5, mailboxCount: 2 }),
        }),
      );
    });

    it("should return error when the email send fails", async () => {
      mockRepo.findUserForBillingProfile.mockResolvedValue(buildUser());
      mockEmailService.sendBillingPaymentDetailsEmail.mockResolvedValue({
        success: false,
        error: "Email provider down",
      });

      const result = await sendBillingPaymentDetails("user_1");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Email provider down");
    });
  });
});
