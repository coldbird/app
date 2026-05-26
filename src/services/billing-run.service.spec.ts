import { describe, it, expect, jest, beforeEach } from "@jest/globals";

// ── Mocks ─────────────────────────────────────────────────────────────────────

const mockBillingRepo = {
  findBillingProfile: jest.fn<any>(),
  findAllBillingProfiles: jest.fn<any>(),
  upsertBillingProfile: jest.fn<any>(),
};

const mockBillingRunRepo = {
  findMailboxesForBillingPeriod: jest.fn<any>(),
  createMonthlyBill: jest.fn<any>(),
  findBillsByUser: jest.fn<any>(),
  findBillDetail: jest.fn<any>(),
  billExistsForPeriod: jest.fn<any>(),
  updateBillDiscounts: jest.fn<any>(),
};

jest.mock("@/repositories/billing.repository", () => mockBillingRepo);
jest.mock("@/repositories/billing-run.repository", () => mockBillingRunRepo);

import {
  computeBillingPeriod,
  isBillingCycleDay,
  computeVaSubtotal,
  computeMailboxLineItem,
  generateBillForUser,
  runBillingCycle,
  computePastCycleDates,
  backfillMissingBills,
  applyBillDiscounts,
} from "./billing-run.service";

// ── Fixtures ──────────────────────────────────────────────────────────────────

/** Pruned billing profile with only fields used by billing-run service. */
const baseProfile = {
  userId: "user_1",
  billingStartDate: new Date("2024-02-13T00:00:00.000Z"),
  currency: "USD",
  applyGst: false,
  gsuiteListedPrice: 5,
  gsuiteBilledPrice: 5,
  outlookListedPrice: 5,
  outlookBilledPrice: 5,
  smtpListedPrice: 5,
  smtpBilledPrice: 5,
  coldinfraListedPrice: 1.5,
  coldinfraBilledPrice: 1.5,
  vaEnabled: false,
  vaCount: 1,
  vaRateType: "MONTHLY",
  vaRate: 750,
  placementTestingEnabled: false,
  placementTestingRatePerMailbox: 0,
};

/** A mailbox present the full period (Feb 13 – Mar 12, 29 days). */
const fullPeriodMailbox = {
  id: "mb_1",
  emailAddress: "test@example.com",
  provider: "GSUITE",
  createdAt: new Date("2024-01-01T00:00:00.000Z"), // before period
  deletedAt: null,
  domain: { name: "example.com", customer: { id: "cust_1", name: "Acme", primaryDomain: "acme.com" } },
};

/** Returns a mock bill record from createMonthlyBill. */
const makeBillRecord = (
  overrides: Record<string, unknown> = {},
) => ({
  id: "bill_1",
  userId: "user_1",
  periodStart: new Date("2024-02-13T00:00:00.000Z"),
  periodEnd: new Date("2024-03-12T23:59:59.999Z"),
  periodDays: 29,
  currency: "USD",
  mailboxCount: 1,
  mailboxSubtotal: 5,
  vaSubtotal: 0,
  placementSubtotal: 0,
  subtotal: 5,
  gstAmount: 0,
  total: 5,
  generatedAt: new Date("2024-03-13T00:00:00.000Z"),
  ...overrides,
});

// ── computeBillingPeriod ──────────────────────────────────────────────────────

describe("computeBillingPeriod", () => {
  it("standard case: cycle=13, asOf=Mar13 2024 → Feb13–Mar12, 29 days", () => {
    const cycleStart = new Date("2024-02-13T00:00:00.000Z");
    const asOf = new Date("2024-03-13T00:00:00.000Z");
    const result = computeBillingPeriod(cycleStart, asOf);

    expect(result.periodStart).toEqual(new Date("2024-02-13T00:00:00.000Z"));
    expect(result.periodEnd).toEqual(new Date("2024-03-12T23:59:59.999Z"));
    expect(result.periodDays).toBe(29);
  });

  it("short-month edge case: cycle=31, asOf=Mar1 2024 → Jan31–Feb29, 30 days", () => {
    const cycleStart = new Date("2024-01-31T00:00:00.000Z");
    const asOf = new Date("2024-03-01T00:00:00.000Z");
    const result = computeBillingPeriod(cycleStart, asOf);

    expect(result.periodStart).toEqual(new Date("2024-01-31T00:00:00.000Z"));
    expect(result.periodEnd).toEqual(new Date("2024-02-29T23:59:59.999Z"));
    expect(result.periodDays).toBe(30);
  });

  it("cycle=31, asOf=Mar31 2024 → Feb29–Mar30, 31 days", () => {
    const cycleStart = new Date("2024-01-31T00:00:00.000Z");
    const asOf = new Date("2024-03-31T00:00:00.000Z");
    const result = computeBillingPeriod(cycleStart, asOf);

    expect(result.periodStart).toEqual(new Date("2024-02-29T00:00:00.000Z"));
    expect(result.periodEnd).toEqual(new Date("2024-03-30T23:59:59.999Z"));
    expect(result.periodDays).toBe(31);
  });
});

// ── isBillingCycleDay ─────────────────────────────────────────────────────────

describe("isBillingCycleDay", () => {
  it("cycle=31 fires on Feb 28 in a non-leap year", () => {
    const cycleStart = new Date("2025-01-31T00:00:00.000Z");
    const today = new Date("2025-02-28T00:00:00.000Z");
    expect(isBillingCycleDay(cycleStart, today)).toBe(true);
  });

  it("cycle=31 fires on Feb 29 in a leap year", () => {
    const cycleStart = new Date("2024-01-31T00:00:00.000Z");
    const today = new Date("2024-02-29T00:00:00.000Z");
    expect(isBillingCycleDay(cycleStart, today)).toBe(true);
  });

  it("cycle=31 fires on Mar 31", () => {
    const cycleStart = new Date("2024-01-31T00:00:00.000Z");
    const today = new Date("2024-03-31T00:00:00.000Z");
    expect(isBillingCycleDay(cycleStart, today)).toBe(true);
  });

  it("cycle=31 does NOT fire on Mar 1", () => {
    const cycleStart = new Date("2024-01-31T00:00:00.000Z");
    const today = new Date("2024-03-01T00:00:00.000Z");
    expect(isBillingCycleDay(cycleStart, today)).toBe(false);
  });

  it("cycle=13 fires on the 13th of any month", () => {
    const cycleStart = new Date("2024-02-13T00:00:00.000Z");
    expect(isBillingCycleDay(cycleStart, new Date("2024-03-13T00:00:00.000Z"))).toBe(true);
    expect(isBillingCycleDay(cycleStart, new Date("2024-03-14T00:00:00.000Z"))).toBe(false);
  });
});

// ── computeVaSubtotal ─────────────────────────────────────────────────────────

describe("computeVaSubtotal", () => {
  it("returns 0 when VA is disabled", () => {
    expect(computeVaSubtotal(false, 2, 500, "DAILY", 29)).toBe(0);
  });

  it("MONTHLY: vaCount × vaRate (no periodDays factor)", () => {
    expect(computeVaSubtotal(true, 2, 750, "MONTHLY", 29)).toBe(1500);
  });

  it("DAILY: vaCount × vaRate × periodDays", () => {
    // 1 VA × 500/day × 29 days = 14500
    expect(computeVaSubtotal(true, 1, 500, "DAILY", 29)).toBe(14500);
  });

  it("HOURLY: vaCount × vaRate × periodDays × 8 hrs/day", () => {
    // 1 VA × 50/hr × 29 days × 8 = 11600
    expect(computeVaSubtotal(true, 1, 50, "HOURLY", 29)).toBe(11600);
  });
});

// ── computeMailboxLineItem ────────────────────────────────────────────────────

describe("computeMailboxLineItem", () => {
  // Period: Feb 13 – Mar 12 2024, 29 days, billedPrice = $5/mo
  const period = {
    periodStart: new Date("2024-02-13T00:00:00.000Z"),
    periodEnd: new Date("2024-03-12T23:59:59.999Z"),
    periodDays: 29,
  };
  const rates = {
    gsuiteListedPrice: 5,
    gsuiteBilledPrice: 5,
    outlookListedPrice: 5,
    outlookBilledPrice: 5,
    smtpListedPrice: 5,
    smtpBilledPrice: 5,
    coldinfraListedPrice: 1.5,
    coldinfraBilledPrice: 1.5,
    placementEnabled: false,
    placementRatePerMailbox: 0,
  };

  it("mailbox created mid-period (Feb 20): activeDays=22, billedAmount=5.00 (flat)", () => {
    const mailbox = {
      ...fullPeriodMailbox,
      createdAt: new Date("2024-02-20T00:00:00.000Z"),
    };
    const item = computeMailboxLineItem(mailbox, period, rates);

    expect(item.activeDays).toBe(22);
    expect(item.billedAmount).toBe(5);
  });

  it("mailbox deleted mid-period (Feb 25): activeDays=13, billedAmount=5.00 (flat)", () => {
    const mailbox = {
      ...fullPeriodMailbox,
      createdAt: new Date("2024-01-01T00:00:00.000Z"), // before period
      deletedAt: new Date("2024-02-25T00:00:00.000Z"),
    };
    const item = computeMailboxLineItem(mailbox, period, rates);

    expect(item.activeDays).toBe(13);
    expect(item.billedAmount).toBe(5);
  });

  it("mailbox active full period: activeDays=29, billedAmount=5.00", () => {
    const item = computeMailboxLineItem(fullPeriodMailbox, period, rates);

    expect(item.activeDays).toBe(29);
    expect(item.billedAmount).toBe(5);
  });

  it("mailbox active 1 day still charges full monthly rate", () => {
    const mailbox = {
      ...fullPeriodMailbox,
      createdAt: new Date("2024-03-12T00:00:00.000Z"), // last day of period
    };
    const item = computeMailboxLineItem(mailbox, period, rates);

    expect(item.activeDays).toBe(1);
    expect(item.billedAmount).toBe(5);
  });

  it("includes placement amount when placement is enabled", () => {
    const ratesWithPlacement = { ...rates, placementEnabled: true, placementRatePerMailbox: 1.5 };
    const item = computeMailboxLineItem(fullPeriodMailbox, period, ratesWithPlacement);

    // flat monthly rate — no pro-ration
    expect(item.placementAmount).toBe(1.5);
    expect(item.placementRatePerMonth).toBe(1.5);
  });

  it("populates all metadata fields", () => {
    const item = computeMailboxLineItem(fullPeriodMailbox, period, rates);

    expect(item.mailboxId).toBe("mb_1");
    expect(item.emailAddress).toBe("test@example.com");
    expect(item.provider).toBe("GSUITE");
    expect(item.customerId).toBe("cust_1");
    expect(item.customerName).toBe("Acme");
    expect(item.customerPrimaryDomain).toBe("acme.com");
    expect(item.domainName).toBe("example.com");
    expect(item.mailboxCreatedAt).toBe("2024-01-01T00:00:00.000Z");
  });
});

// ── generateBillForUser ───────────────────────────────────────────────────────

describe("generateBillForUser", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns error when no billing profile found", async () => {
    mockBillingRepo.findBillingProfile.mockResolvedValue(null);

    const result = await generateBillForUser("user_1", new Date("2024-03-13T00:00:00.000Z"));

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/no billing profile/i);
  });

  it("first-cycle guard: returns success without data when periodStart < billingStartDate", async () => {
    // billingStartDate is March 1st, but computed period starts in February
    const profile = {
      ...baseProfile,
      billingStartDate: new Date("2024-03-01T00:00:00.000Z"),
    };
    mockBillingRepo.findBillingProfile.mockResolvedValue(profile);

    // asOf = Mar 13, cycle day = 1st of month → period would start Feb 1, which
    // is before billingStartDate (Mar 1)
    const result = await generateBillForUser("user_1", new Date("2024-03-13T00:00:00.000Z"));

    expect(result.success).toBe(true);
    expect(result.data).toBeUndefined();
    expect(mockBillingRunRepo.createMonthlyBill).not.toHaveBeenCalled();
  });

  it("creates a bill and returns summary on success", async () => {
    mockBillingRepo.findBillingProfile.mockResolvedValue(baseProfile);
    mockBillingRunRepo.findMailboxesForBillingPeriod.mockResolvedValue([fullPeriodMailbox]);
    mockBillingRunRepo.createMonthlyBill.mockResolvedValue(makeBillRecord());

    const result = await generateBillForUser("user_1", new Date("2024-03-13T00:00:00.000Z"));

    expect(result.success).toBe(true);
    expect(result.data?.id).toBe("bill_1");
    expect(result.data?.mailboxCount).toBe(1);
    expect(mockBillingRunRepo.createMonthlyBill).toHaveBeenCalledTimes(1);
  });

  it("is idempotent — calling twice does not throw (createMonthlyBill handles dedup)", async () => {
    mockBillingRepo.findBillingProfile.mockResolvedValue(baseProfile);
    mockBillingRunRepo.findMailboxesForBillingPeriod.mockResolvedValue([]);
    mockBillingRunRepo.createMonthlyBill.mockResolvedValue(makeBillRecord({ mailboxCount: 0 }));

    const asOf = new Date("2024-03-13T00:00:00.000Z");
    await generateBillForUser("user_1", asOf);
    const second = await generateBillForUser("user_1", asOf);

    expect(second.success).toBe(true);
    expect(mockBillingRunRepo.createMonthlyBill).toHaveBeenCalledTimes(2);
  });

  it("computes GST when applyGst=true", async () => {
    const profile = {
      ...baseProfile,
      applyGst: true,
    };
    const billRecord = makeBillRecord({ gstAmount: 0.9, total: 5.9 });
    mockBillingRepo.findBillingProfile.mockResolvedValue(profile);
    mockBillingRunRepo.findMailboxesForBillingPeriod.mockResolvedValue([fullPeriodMailbox]);
    mockBillingRunRepo.createMonthlyBill.mockResolvedValue(billRecord);

    const result = await generateBillForUser("user_1", new Date("2024-03-13T00:00:00.000Z"));

    expect(result.success).toBe(true);
    // Verify createMonthlyBill was called with gstRate=0.18
    const callArg = mockBillingRunRepo.createMonthlyBill.mock.calls[0][0] as Record<
      string,
      unknown
    >;
    expect(callArg.gstRate).toBe(0.18);
  });
});

// ── runBillingCycle ───────────────────────────────────────────────────────────

describe("runBillingCycle", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns processed=0 when no profiles match today", async () => {
    mockBillingRepo.findAllBillingProfiles.mockResolvedValue([
      { userId: "user_1", billingStartDate: new Date("2024-01-15T00:00:00.000Z") },
    ]);

    // asOf = Mar 13 — not the 15th
    const result = await runBillingCycle(new Date("2024-03-13T00:00:00.000Z"));

    expect(result.processed).toBe(0);
    expect(result.errors).toHaveLength(0);
    expect(mockBillingRepo.findBillingProfile).not.toHaveBeenCalled();
  });

  it("generates a bill for a matching user and increments processed", async () => {
    mockBillingRepo.findAllBillingProfiles.mockResolvedValue([
      { userId: "user_1", billingStartDate: new Date("2024-02-13T00:00:00.000Z") },
    ]);
    mockBillingRepo.findBillingProfile.mockResolvedValue(baseProfile);
    mockBillingRunRepo.findMailboxesForBillingPeriod.mockResolvedValue([]);
    mockBillingRunRepo.createMonthlyBill.mockResolvedValue(makeBillRecord({ mailboxCount: 0 }));

    // asOf = Mar 13 — matches cycle day 13
    const result = await runBillingCycle(new Date("2024-03-13T00:00:00.000Z"));

    expect(result.processed).toBe(1);
    expect(result.errors).toHaveLength(0);
  });

  it("records an error string when generateBillForUser throws", async () => {
    mockBillingRepo.findAllBillingProfiles.mockResolvedValue([
      { userId: "user_err", billingStartDate: new Date("2024-02-13T00:00:00.000Z") },
    ]);
    mockBillingRepo.findBillingProfile.mockRejectedValue(new Error("DB timeout"));

    const result = await runBillingCycle(new Date("2024-03-13T00:00:00.000Z"));

    expect(result.processed).toBe(0);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toContain("user_err");
    expect(result.errors[0]).toContain("DB timeout");
  });

  it("processes multiple users independently, collecting errors without aborting", async () => {
    mockBillingRepo.findAllBillingProfiles.mockResolvedValue([
      { userId: "user_ok", billingStartDate: new Date("2024-02-13T00:00:00.000Z") },
      { userId: "user_fail", billingStartDate: new Date("2024-02-13T00:00:00.000Z") },
    ]);
    mockBillingRepo.findBillingProfile
      .mockResolvedValueOnce(baseProfile)
      .mockRejectedValueOnce(new Error("fail"));
    mockBillingRunRepo.findMailboxesForBillingPeriod.mockResolvedValue([]);
    mockBillingRunRepo.createMonthlyBill.mockResolvedValue(makeBillRecord({ mailboxCount: 0 }));

    const result = await runBillingCycle(new Date("2024-03-13T00:00:00.000Z"));

    expect(result.processed).toBe(1);
    expect(result.errors).toHaveLength(1);
  });
});

// ── computePastCycleDates ─────────────────────────────────────────────────────

describe("computePastCycleDates", () => {
  it("returns [Feb11, Mar11, Apr11] for cycle=11 Jan2026, asOf=Apr11 2026", () => {
    const billingStart = new Date("2026-01-11T00:00:00.000Z");
    const asOf = new Date("2026-04-11T00:00:00.000Z");
    const dates = computePastCycleDates(billingStart, asOf);

    expect(dates).toHaveLength(3);
    expect(dates[0]).toEqual(new Date("2026-02-11T00:00:00.000Z"));
    expect(dates[1]).toEqual(new Date("2026-03-11T00:00:00.000Z"));
    expect(dates[2]).toEqual(new Date("2026-04-11T00:00:00.000Z"));
  });

  it("returns [Feb28] for cycle=31 Jan2025, asOf=Mar05 2025 (non-leap year)", () => {
    const billingStart = new Date("2025-01-31T00:00:00.000Z");
    const asOf = new Date("2025-03-05T00:00:00.000Z");
    const dates = computePastCycleDates(billingStart, asOf);

    expect(dates).toHaveLength(1);
    expect(dates[0]).toEqual(new Date("2025-02-28T00:00:00.000Z"));
  });

  it("returns empty array when asOf is in the same month as billingStartDate", () => {
    const billingStart = new Date("2026-03-11T00:00:00.000Z");
    const asOf = new Date("2026-03-15T00:00:00.000Z");
    const dates = computePastCycleDates(billingStart, asOf);

    expect(dates).toHaveLength(0);
  });

  it("returns empty array when asOf is just before the first cycle date", () => {
    const billingStart = new Date("2026-03-11T00:00:00.000Z");
    const asOf = new Date("2026-04-10T00:00:00.000Z"); // one day before Apr 11
    const dates = computePastCycleDates(billingStart, asOf);

    expect(dates).toHaveLength(0);
  });
});

// ── backfillMissingBills ──────────────────────────────────────────────────────

describe("backfillMissingBills", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns error when no billing profile found", async () => {
    mockBillingRepo.findBillingProfile.mockResolvedValue(null);

    const result = await backfillMissingBills("user_1", undefined, new Date("2026-04-11T00:00:00.000Z"));

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/no billing profile/i);
  });

  it("returns generated=0 when all past bills already exist", async () => {
    // cycle day = 11 Jan 2026, asOf = Apr 11 → 3 cycle dates: Feb/Mar/Apr 11
    const profile = {
      ...baseProfile,
      billingStartDate: new Date("2026-01-11T00:00:00.000Z"),
    };
    mockBillingRepo.findBillingProfile.mockResolvedValue(profile);
    // All bills already exist
    mockBillingRunRepo.billExistsForPeriod.mockResolvedValue(true);

    const result = await backfillMissingBills("user_1", undefined, new Date("2026-04-11T00:00:00.000Z"));

    expect(result.success).toBe(true);
    expect(result.data?.generated).toBe(0);
    expect(result.data?.errors).toHaveLength(0);
    expect(mockBillingRunRepo.createMonthlyBill).not.toHaveBeenCalled();
  });

  it("generates all missing bills when none exist", async () => {
    const profile = {
      ...baseProfile,
      billingStartDate: new Date("2026-01-11T00:00:00.000Z"),
    };
    mockBillingRepo.findBillingProfile.mockResolvedValue(profile);
    // No bills exist
    mockBillingRunRepo.billExistsForPeriod.mockResolvedValue(false);
    mockBillingRunRepo.findMailboxesForBillingPeriod.mockResolvedValue([]);
    mockBillingRunRepo.createMonthlyBill.mockResolvedValue(
      makeBillRecord({ mailboxCount: 0 }),
    );

    const result = await backfillMissingBills("user_1", undefined, new Date("2026-04-11T00:00:00.000Z"));

    expect(result.success).toBe(true);
    // 3 past cycle dates: Feb 11, Mar 11, Apr 11
    expect(result.data?.generated).toBe(3);
    expect(result.data?.errors).toHaveLength(0);
  });

  it("generates only the missing bills when some already exist", async () => {
    const profile = {
      ...baseProfile,
      billingStartDate: new Date("2026-01-11T00:00:00.000Z"),
    };
    mockBillingRepo.findBillingProfile.mockResolvedValue(profile);
    // Feb and Mar bills exist; Apr is missing
    mockBillingRunRepo.billExistsForPeriod
      .mockResolvedValueOnce(true)  // Feb 11 period exists
      .mockResolvedValueOnce(true)  // Mar 11 period exists
      .mockResolvedValueOnce(false); // Apr 11 period missing
    mockBillingRunRepo.findMailboxesForBillingPeriod.mockResolvedValue([]);
    mockBillingRunRepo.createMonthlyBill.mockResolvedValue(
      makeBillRecord({ mailboxCount: 0 }),
    );

    const result = await backfillMissingBills("user_1", undefined, new Date("2026-04-11T00:00:00.000Z"));

    expect(result.success).toBe(true);
    expect(result.data?.generated).toBe(1);
    expect(mockBillingRunRepo.createMonthlyBill).toHaveBeenCalledTimes(1);
  });

  it("collects errors for failed generations without aborting", async () => {
    const profile = {
      ...baseProfile,
      billingStartDate: new Date("2026-02-11T00:00:00.000Z"),
    };
    mockBillingRepo.findBillingProfile.mockResolvedValue(profile);
    mockBillingRunRepo.billExistsForPeriod.mockResolvedValue(false);
    // Simulate DB error during mailbox fetch so generateBillForUser throws
    mockBillingRunRepo.findMailboxesForBillingPeriod.mockRejectedValue(new Error("DB error"));

    const result = await backfillMissingBills("user_1", undefined, new Date("2026-04-11T00:00:00.000Z"));

    expect(result.success).toBe(true);
    expect(result.data?.generated).toBe(0);
    // Both Mar 11 and Apr 11 should fail → 2 errors
    expect(result.data?.errors).toHaveLength(2);
  });

  it("uses fromDate to backfill periods before billingStartDate (Upturnly scenario)", async () => {
    // billingStartDate = Apr 13 2026 (set today), but client live since Jan 2026
    // fromDate = Jan 2026 → should generate Feb 13 and Mar 13 bills
    const profile = {
      ...baseProfile,
      billingStartDate: new Date("2026-04-13T00:00:00.000Z"),
    };
    mockBillingRepo.findBillingProfile.mockResolvedValue(profile);
    mockBillingRunRepo.billExistsForPeriod.mockResolvedValue(false);
    mockBillingRunRepo.findMailboxesForBillingPeriod.mockResolvedValue([]);
    mockBillingRunRepo.createMonthlyBill.mockResolvedValue(
      makeBillRecord({ mailboxCount: 0 }),
    );

    // fromDate = Jan 1 2026, asOf = Apr 11 2026 (today is before the Apr 13 cycle day)
    const result = await backfillMissingBills(
      "user_1",
      new Date("2026-01-01T00:00:00.000Z"),
      new Date("2026-04-11T00:00:00.000Z"),
    );

    expect(result.success).toBe(true);
    // Feb 13 and Mar 13 are before Apr 11; Apr 13 is after Apr 11 (not included)
    expect(result.data?.generated).toBe(2);
    expect(result.data?.errors).toHaveLength(0);
  });

});

// ── applyBillDiscounts ────────────────────────────────────────────────────────

/** Full raw DB record for applyBillDiscounts / getBillDetail tests. */
const makeDetailRecord = (
  overrides: Record<string, unknown> = {},
) => ({
  id: "bill_1",
  userId: "user_1",
  periodStart: new Date("2024-02-13T00:00:00.000Z"),
  periodEnd: new Date("2024-03-12T23:59:59.999Z"),
  periodDays: 29,
  currency: "USD",
  mailboxCount: 2,
  mailboxSubtotal: 100,
  vaSubtotal: 10,
  placementSubtotal: 20,
  subtotal: 130,
  gstAmount: 0,
  total: 130,
  generatedAt: new Date("2024-03-13T00:00:00.000Z"),
  applyGst: false,
  vaEnabled: true,
  vaCount: 1,
  vaRateType: "MONTHLY",
  vaRate: 10,
  placementEnabled: true,
  placementRatePerMailbox: 10,
  mailboxDiscount: 0,
  vaDiscount: 0,
  placementDiscount: 0,
  discountNote: null,
  lineItems: [],
  ...overrides,
});

describe("applyBillDiscounts", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns error when bill not found", async () => {
    mockBillingRunRepo.findBillDetail.mockResolvedValue(null);

    const result = await applyBillDiscounts("bill_x", {
      mailboxDiscount: 0,
      vaDiscount: 0,
      placementDiscount: 0,
      discountNote: null,
    });

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/bill not found/i);
  });

  it("recomputes subtotal/gst/total with discounts applied (no GST)", async () => {
    const record = makeDetailRecord();
    // findBillDetail called twice: once to validate, once inside getBillDetail
    mockBillingRunRepo.findBillDetail
      .mockResolvedValueOnce(record)
      .mockResolvedValueOnce({ ...record, mailboxDiscount: 10, vaDiscount: 10, placementDiscount: 10, discountNote: "Test discount", subtotal: 100, gstAmount: 0, total: 100 });
    mockBillingRunRepo.updateBillDiscounts.mockResolvedValue(undefined);

    const result = await applyBillDiscounts("bill_1", {
      mailboxDiscount: 10,
      vaDiscount: 10,
      placementDiscount: 10,
      discountNote: "Test discount",
    });

    expect(result.success).toBe(true);
    // (100-10) + (10-10) + (20-10) = 90 + 0 + 10 = 100
    expect(result.data?.subtotal).toBe(100);
    expect(result.data?.gstAmount).toBe(0);
    expect(result.data?.total).toBe(100);
    expect(mockBillingRunRepo.updateBillDiscounts).toHaveBeenCalledWith("bill_1", {
      mailboxDiscount: 10,
      vaDiscount: 10,
      placementDiscount: 10,
      discountNote: "Test discount",
      subtotal: 100,
      gstAmount: 0,
      total: 100,
    });
  });

  it("recomputes GST on discounted subtotal when applyGst=true", async () => {
    // mailboxSubtotal=100, vaSubtotal=0, placementSubtotal=0, applyGst=true
    const record = makeDetailRecord({
      applyGst: true,
      vaEnabled: false,
      vaSubtotal: 0,
      placementEnabled: false,
      placementSubtotal: 0,
      subtotal: 100,
      gstAmount: 18,
      total: 118,
    });
    const updatedRecord = { ...record, mailboxDiscount: 10, subtotal: 90, gstAmount: 16.2, total: 106.2 };
    mockBillingRunRepo.findBillDetail
      .mockResolvedValueOnce(record)
      .mockResolvedValueOnce(updatedRecord);
    mockBillingRunRepo.updateBillDiscounts.mockResolvedValue(undefined);

    const result = await applyBillDiscounts("bill_1", {
      mailboxDiscount: 10,
      vaDiscount: 0,
      placementDiscount: 0,
      discountNote: null,
    });

    expect(result.success).toBe(true);
    // subtotal = 100 - 10 = 90; GST = 90 * 0.18 = 16.2; total = 106.2
    expect(result.data?.subtotal).toBe(90);
    expect(result.data?.gstAmount).toBe(16.2);
    expect(result.data?.total).toBe(106.2);
  });

  it("rejects mailbox discount exceeding mailbox subtotal", async () => {
    const record = makeDetailRecord(); // mailboxSubtotal=100
    mockBillingRunRepo.findBillDetail.mockResolvedValue(record);

    const result = await applyBillDiscounts("bill_1", {
      mailboxDiscount: 101,
      vaDiscount: 0,
      placementDiscount: 0,
      discountNote: null,
    });

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/mailbox discount/i);
    expect(mockBillingRunRepo.updateBillDiscounts).not.toHaveBeenCalled();
  });

  it("rejects VA discount exceeding VA subtotal", async () => {
    const record = makeDetailRecord(); // vaSubtotal=10
    mockBillingRunRepo.findBillDetail.mockResolvedValue(record);

    const result = await applyBillDiscounts("bill_1", {
      mailboxDiscount: 0,
      vaDiscount: 11,
      placementDiscount: 0,
      discountNote: null,
    });

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/va discount/i);
    expect(mockBillingRunRepo.updateBillDiscounts).not.toHaveBeenCalled();
  });

  it("rejects placement discount exceeding placement subtotal", async () => {
    const record = makeDetailRecord(); // placementSubtotal=20
    mockBillingRunRepo.findBillDetail.mockResolvedValue(record);

    const result = await applyBillDiscounts("bill_1", {
      mailboxDiscount: 0,
      vaDiscount: 0,
      placementDiscount: 21,
      discountNote: null,
    });

    expect(result.success).toBe(false);
    expect(result.error).toMatch(/placement discount/i);
    expect(mockBillingRunRepo.updateBillDiscounts).not.toHaveBeenCalled();
  });

  it("discount of 0 across all components leaves totals unchanged", async () => {
    const record = makeDetailRecord({ applyGst: false });
    mockBillingRunRepo.findBillDetail.mockResolvedValue(record);
    mockBillingRunRepo.updateBillDiscounts.mockResolvedValue(undefined);

    const result = await applyBillDiscounts("bill_1", {
      mailboxDiscount: 0,
      vaDiscount: 0,
      placementDiscount: 0,
      discountNote: null,
    });

    expect(result.success).toBe(true);
    // 100 + 10 + 20 = 130, no GST
    expect(result.data?.subtotal).toBe(130);
    expect(result.data?.total).toBe(130);
  });
});
