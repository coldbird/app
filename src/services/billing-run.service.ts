import type { ActionResult } from "@/types";
import type {
  BillLineItem,
  MonthlyBillSummary,
  MonthlyBillDetail,
  VaRateType,
} from "@/types/billing.types";
import { HOURS_PER_WORK_DAY } from "@/lib/billing-constants";
import { GST_RATE } from "@/lib/constants";
import {
  findBillingProfile,
  findAllBillingProfiles,
} from "@/repositories/billing.repository";
import {
  findMailboxesForBillingPeriod,
  createMonthlyBill,
  findBillsByUser,
  findBillDetail,
  billExistsForPeriod,
  updateBillDiscounts,
} from "@/repositories/billing-run.repository";

// ── Local types ───────────────────────────────────────────────────────────────

interface BillingPeriod {
  readonly periodStart: Date;
  readonly periodEnd: Date;
  readonly periodDays: number;
}

interface RateSnapshot {
  readonly gsuiteListedPrice: number;
  readonly gsuiteBilledPrice: number;
  readonly outlookListedPrice: number;
  readonly outlookBilledPrice: number;
  readonly smtpListedPrice: number;
  readonly smtpBilledPrice: number;
  readonly coldinfraListedPrice: number;
  readonly coldinfraBilledPrice: number;
  readonly placementEnabled: boolean;
  readonly placementRatePerMailbox: number;
}

// ── Private helpers ───────────────────────────────────────────────────────────

const toNum = (v: { toNumber(): number } | number): number =>
  typeof v === "number" ? v : v.toNumber();

function roundCents(v: number): number {
  return Math.round(v * 100) / 100;
}

function startOfUtcDay(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function getPrices(
  provider: string,
  rates: RateSnapshot,
): { listed: number; billed: number } {
  if (provider === "GSUITE") {
    return { listed: rates.gsuiteListedPrice, billed: rates.gsuiteBilledPrice };
  }
  if (provider === "MICROSOFT365") {
    return { listed: rates.outlookListedPrice, billed: rates.outlookBilledPrice };
  }
  if (provider === "COLD_INFRA") {
    return { listed: rates.coldinfraListedPrice, billed: rates.coldinfraBilledPrice };
  }
  return { listed: rates.smtpListedPrice, billed: rates.smtpBilledPrice };
}

// ── Pure exports (testable without DB) ───────────────────────────────────────

/**
 * Computes the billing period that ends the day before `asOfDate`.
 *
 * The period start is set to the most recent occurrence of the effective
 * cycle day (= min(cycleDay, daysInMonth)) in the month preceding asOfDate's
 * calendar month. This naturally handles months shorter than the cycle day
 * (e.g., cycle=31 in February → Jan 31 start).
 */
export function computeBillingPeriod(cycleStartDate: Date, asOfDate: Date): BillingPeriod {
  const cycleDay = cycleStartDate.getUTCDate();

  // Period ends at midnight-end of the day before asOfDate
  const periodEnd = new Date(
    Date.UTC(
      asOfDate.getUTCFullYear(),
      asOfDate.getUTCMonth(),
      asOfDate.getUTCDate() - 1,
      23,
      59,
      59,
      999,
    ),
  );

  // Search backward from the month BEFORE periodEnd's month for a valid start
  let year = periodEnd.getUTCFullYear();
  let month = periodEnd.getUTCMonth() - 1;
  if (month < 0) {
    month = 11;
    year--;
  }

  for (let attempt = 0; attempt < 24; attempt++) {
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const effDay = Math.min(cycleDay, daysInMonth);
    const candidate = new Date(Date.UTC(year, month, effDay));

    if (candidate <= periodEnd) {
      // Use start-of-day comparison to get exact integer day count
      const periodEndDay = new Date(
        Date.UTC(periodEnd.getUTCFullYear(), periodEnd.getUTCMonth(), periodEnd.getUTCDate()),
      );
      const periodDays =
        Math.round((periodEndDay.getTime() - candidate.getTime()) / 86_400_000) + 1;
      return { periodStart: candidate, periodEnd, periodDays };
    }

    month--;
    if (month < 0) {
      month = 11;
      year--;
    }
  }

  throw new Error("Could not compute billing period from cycleStartDate");
}

/**
 * Returns true when `today` is the effective billing day for the given
 * billing cycle. For months shorter than `cycleDay`, fires on the last day
 * of the month (e.g., cycle=31 fires on Feb 28/29).
 */
export function isBillingCycleDay(billingStartDate: Date, today: Date): boolean {
  const cycleDay = billingStartDate.getUTCDate();
  const year = today.getUTCFullYear();
  const month = today.getUTCMonth();
  const lastDayOfMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const effectiveCycleDay = Math.min(cycleDay, lastDayOfMonth);
  return today.getUTCDate() === effectiveCycleDay;
}

/**
 * Computes the VA cost for the billing period.
 *
 * - MONTHLY: vaCount × vaRate (flat per month)
 * - DAILY:   vaCount × vaRate × periodDays
 * - HOURLY:  vaCount × vaRate × periodDays × HOURS_PER_WORK_DAY
 */
export function computeVaSubtotal(
  vaEnabled: boolean,
  vaCount: number,
  vaRate: number,
  vaRateType: VaRateType,
  periodDays: number,
): number {
  if (!vaEnabled) return 0;
  if (vaRateType === "MONTHLY") return roundCents(vaCount * vaRate);
  if (vaRateType === "DAILY") return roundCents(vaCount * vaRate * periodDays);
  // HOURLY
  return roundCents(vaCount * vaRate * periodDays * HOURS_PER_WORK_DAY);
}

/**
 * Builds a single line item for one mailbox in the billing period.
 * Active days are clamped to [periodStart, periodEnd] and normalised to
 * UTC calendar days (partial days count as full days).
 */
export function computeMailboxLineItem(
  mailbox: {
    id: string;
    emailAddress: string;
    provider: string;
    createdAt: Date;
    deletedAt: Date | null;
    domain: {
      name: string;
      customer: { id: string; name: string; primaryDomain: string | null };
    };
  },
  period: BillingPeriod,
  rates: RateSnapshot,
): BillLineItem {
  const rawFrom =
    mailbox.createdAt > period.periodStart ? mailbox.createdAt : period.periodStart;
  const rawTo =
    mailbox.deletedAt && mailbox.deletedAt < period.periodEnd
      ? mailbox.deletedAt
      : period.periodEnd;

  const activeFrom = startOfUtcDay(rawFrom);
  const activeTo = startOfUtcDay(rawTo);
  const activeDays =
    Math.round((activeTo.getTime() - activeFrom.getTime()) / 86_400_000) + 1;

  const { listed, billed } = getPrices(mailbox.provider, rates);
  const placementRate = rates.placementEnabled ? rates.placementRatePerMailbox : 0;

  return {
    mailboxId: mailbox.id,
    emailAddress: mailbox.emailAddress,
    provider: mailbox.provider,
    customerId: mailbox.domain.customer.id,
    customerName: mailbox.domain.customer.name,
    customerPrimaryDomain: mailbox.domain.customer.primaryDomain,
    domainName: mailbox.domain.name,
    mailboxCreatedAt: mailbox.createdAt.toISOString(),
    mailboxActiveFrom: activeFrom.toISOString(),
    mailboxActiveTo: activeTo.toISOString(),
    activeDays,
    listedPricePerMonth: listed,
    billedPricePerMonth: billed,
    listedAmount: roundCents(listed),
    billedAmount: roundCents(billed),
    placementRatePerMonth: placementRate,
    placementAmount: roundCents(placementRate),
  };
}

// ── Service functions ─────────────────────────────────────────────────────────

/**
 * Generates (or returns existing) the MonthlyBill for `userId` as of today
 * (or the provided `asOfDate`). Idempotent — safe to call multiple times.
 *
 * Returns `{ success: true }` without data when the period hasn't elapsed
 * yet (first-cycle guard).
 */
export async function generateBillForUser(
  userId: string,
  asOfDate?: Date,
  options: { skipFirstCycleGuard?: boolean } = {},
): Promise<ActionResult<MonthlyBillSummary>> {
  const today = asOfDate ?? new Date();

  const profile = await findBillingProfile(userId);
  if (!profile) {
    return { success: false, error: "No billing profile found for user" };
  }

  const { periodStart, periodEnd, periodDays } = computeBillingPeriod(
    profile.billingStartDate,
    today,
  );

  // First-cycle guard: the period hasn't fully elapsed yet.
  // Skipped during manual backfill where billingStartDate may be newer than the periods.
  if (!options.skipFirstCycleGuard && periodStart < profile.billingStartDate) {
    return { success: true };
  }

  const mailboxes = await findMailboxesForBillingPeriod(userId, periodStart, periodEnd);

  const rates: RateSnapshot = {
    gsuiteListedPrice: toNum(profile.gsuiteListedPrice),
    gsuiteBilledPrice: toNum(profile.gsuiteBilledPrice),
    outlookListedPrice: toNum(profile.outlookListedPrice),
    outlookBilledPrice: toNum(profile.outlookBilledPrice),
    smtpListedPrice: toNum(profile.smtpListedPrice),
    smtpBilledPrice: toNum(profile.smtpBilledPrice),
    coldinfraListedPrice: toNum(profile.coldinfraListedPrice),
    coldinfraBilledPrice: toNum(profile.coldinfraBilledPrice),
    placementEnabled: profile.placementTestingEnabled,
    placementRatePerMailbox: toNum(profile.placementTestingRatePerMailbox),
  };

  const lineItems = mailboxes.map((mb) =>
    computeMailboxLineItem(mb, { periodStart, periodEnd, periodDays }, rates),
  );

  const mailboxSubtotal = roundCents(
    lineItems.reduce((s, li) => s + li.billedAmount, 0),
  );
  const placementSubtotal = roundCents(
    lineItems.reduce((s, li) => s + li.placementAmount, 0),
  );
  const vaSubtotal = computeVaSubtotal(
    profile.vaEnabled,
    profile.vaCount,
    toNum(profile.vaRate),
    profile.vaRateType as VaRateType,
    periodDays,
  );

  const subtotal = roundCents(mailboxSubtotal + vaSubtotal + placementSubtotal);
  const gstRate = profile.applyGst ? 0.18 : 0;
  const gstAmount = roundCents(subtotal * gstRate);
  const total = roundCents(subtotal + gstAmount);

  const bill = await createMonthlyBill({
    userId,
    periodStart,
    periodEnd,
    periodDays,
    currency: profile.currency,
    applyGst: profile.applyGst,
    gstRate,
    gsuiteListedPrice: toNum(profile.gsuiteListedPrice),
    gsuiteBilledPrice: toNum(profile.gsuiteBilledPrice),
    outlookListedPrice: toNum(profile.outlookListedPrice),
    outlookBilledPrice: toNum(profile.outlookBilledPrice),
    smtpListedPrice: toNum(profile.smtpListedPrice),
    smtpBilledPrice: toNum(profile.smtpBilledPrice),
    coldinfraListedPrice: toNum(profile.coldinfraListedPrice),
    coldinfraBilledPrice: toNum(profile.coldinfraBilledPrice),
    vaEnabled: profile.vaEnabled,
    vaCount: profile.vaCount,
    vaRateType: profile.vaRateType,
    vaRate: toNum(profile.vaRate),
    placementEnabled: profile.placementTestingEnabled,
    placementRatePerMailbox: toNum(profile.placementTestingRatePerMailbox),
    mailboxCount: lineItems.length,
    lineItems,
    mailboxSubtotal,
    vaSubtotal,
    placementSubtotal,
    subtotal,
    gstAmount,
    total,
  });

  const summary: MonthlyBillSummary = {
    id: bill.id,
    userId: bill.userId,
    periodStart: bill.periodStart.toISOString(),
    periodEnd: bill.periodEnd.toISOString(),
    periodDays: bill.periodDays,
    currency: bill.currency,
    mailboxCount: bill.mailboxCount,
    mailboxSubtotal: toNum(bill.mailboxSubtotal),
    vaSubtotal: toNum(bill.vaSubtotal),
    placementSubtotal: toNum(bill.placementSubtotal),
    subtotal: toNum(bill.subtotal),
    gstAmount: toNum(bill.gstAmount),
    total: toNum(bill.total),
    generatedAt: bill.generatedAt.toISOString(),
    invoiceNumber: bill.invoiceNumber ?? null,
    invoicePath: bill.invoicePath ?? null,
    invoiceGeneratedAt: bill.invoiceGeneratedAt ? bill.invoiceGeneratedAt.toISOString() : null,
  };

  return { success: true, data: summary };
}

/**
 * Iterates all billing profiles and generates a bill for each user whose
 * billing cycle day falls on `asOfDate` (defaults to today, UTC).
 */
export async function runBillingCycle(
  asOfDate?: Date,
): Promise<{ processed: number; errors: string[] }> {
  const today = asOfDate ?? new Date();
  const profiles = await findAllBillingProfiles();

  let processed = 0;
  const errors: string[] = [];

  for (const profile of profiles) {
    if (!isBillingCycleDay(profile.billingStartDate, today)) continue;

    try {
      const result = await generateBillForUser(profile.userId, today);
      if (result.success) {
        processed++;
      } else {
        errors.push(`${profile.userId}: ${result.error ?? "unknown error"}`);
      }
    } catch (err) {
      errors.push(`${profile.userId}: ${String(err)}`);
    }
  }

  return { processed, errors };
}

// ── Bill query services ───────────────────────────────────────────────────────

/** Returns all bills for a user as serialized summaries (newest first). */
export async function listBillsForUser(
  userId: string,
): Promise<ActionResult<MonthlyBillSummary[]>> {
  const bills = await findBillsByUser(userId);
  const data: MonthlyBillSummary[] = bills.map((b) => ({
    id: b.id,
    userId: b.userId,
    periodStart: b.periodStart.toISOString(),
    periodEnd: b.periodEnd.toISOString(),
    periodDays: b.periodDays,
    currency: b.currency,
    mailboxCount: b.mailboxCount,
    mailboxSubtotal: toNum(b.mailboxSubtotal),
    vaSubtotal: toNum(b.vaSubtotal),
    placementSubtotal: toNum(b.placementSubtotal),
    subtotal: toNum(b.subtotal),
    gstAmount: toNum(b.gstAmount),
    total: toNum(b.total),
    generatedAt: b.generatedAt.toISOString(),
    invoiceNumber: b.invoiceNumber ?? null,
    invoicePath: b.invoicePath ?? null,
    invoiceGeneratedAt: b.invoiceGeneratedAt ? b.invoiceGeneratedAt.toISOString() : null,
  }));
  return { success: true, data };
}

/** Returns a single bill with full line items for the detail view. */
export async function getBillDetail(
  billId: string,
): Promise<ActionResult<MonthlyBillDetail>> {
  const bill = await findBillDetail(billId);
  if (!bill) {
    return { success: false, error: "Bill not found" };
  }

  const data: MonthlyBillDetail = {
    id: bill.id,
    userId: bill.userId,
    periodStart: bill.periodStart.toISOString(),
    periodEnd: bill.periodEnd.toISOString(),
    periodDays: bill.periodDays,
    currency: bill.currency,
    mailboxCount: bill.mailboxCount,
    mailboxSubtotal: toNum(bill.mailboxSubtotal),
    vaSubtotal: toNum(bill.vaSubtotal),
    placementSubtotal: toNum(bill.placementSubtotal),
    subtotal: toNum(bill.subtotal),
    gstAmount: toNum(bill.gstAmount),
    total: toNum(bill.total),
    generatedAt: bill.generatedAt.toISOString(),
    invoiceNumber: bill.invoiceNumber ?? null,
    invoicePath: bill.invoicePath ?? null,
    invoiceGeneratedAt: bill.invoiceGeneratedAt ? bill.invoiceGeneratedAt.toISOString() : null,
    applyGst: bill.applyGst,
    vaEnabled: bill.vaEnabled,
    vaCount: bill.vaCount,
    vaRateType: bill.vaRateType,
    vaRate: toNum(bill.vaRate),
    placementEnabled: bill.placementEnabled,
    placementRatePerMailbox: toNum(bill.placementRatePerMailbox),
    mailboxDiscount: toNum(bill.mailboxDiscount),
    vaDiscount: toNum(bill.vaDiscount),
    placementDiscount: toNum(bill.placementDiscount),
    discountNote: bill.discountNote,
    lineItems: bill.lineItems as unknown as BillLineItem[],
  };
  return { success: true, data };
}

// ── Discounts ─────────────────────────────────────────────────────────────────

/**
 * Applies per-component discounts to an existing bill and recomputes
 * subtotal, GST, and total. Validates that no discount exceeds its component.
 */
export async function applyBillDiscounts(
  billId: string,
  input: {
    readonly mailboxDiscount: number;
    readonly vaDiscount: number;
    readonly placementDiscount: number;
    readonly discountNote: string | null;
  },
): Promise<ActionResult<MonthlyBillDetail>> {
  const bill = await findBillDetail(billId);
  if (!bill) return { success: false, error: "Bill not found" };

  const mailboxSubtotal = toNum(bill.mailboxSubtotal);
  const vaSubtotal = toNum(bill.vaSubtotal);
  const placementSubtotal = toNum(bill.placementSubtotal);

  if (input.mailboxDiscount > mailboxSubtotal) {
    return { success: false, error: "Mailbox discount cannot exceed mailbox subtotal" };
  }
  if (input.vaDiscount > vaSubtotal) {
    return { success: false, error: "VA discount cannot exceed VA subtotal" };
  }
  if (input.placementDiscount > placementSubtotal) {
    return { success: false, error: "Placement discount cannot exceed placement subtotal" };
  }

  const gstRate = bill.applyGst ? GST_RATE : 0;
  const subtotal = roundCents(
    (mailboxSubtotal - input.mailboxDiscount) +
    (vaSubtotal - input.vaDiscount) +
    (placementSubtotal - input.placementDiscount),
  );
  const gstAmount = roundCents(subtotal * gstRate);
  const total = roundCents(subtotal + gstAmount);

  await updateBillDiscounts(billId, {
    mailboxDiscount: input.mailboxDiscount,
    vaDiscount: input.vaDiscount,
    placementDiscount: input.placementDiscount,
    discountNote: input.discountNote,
    subtotal,
    gstAmount,
    total,
  });

  return getBillDetail(billId);
}

// ── Backfill ──────────────────────────────────────────────────────────────────
/**
 * Returns every UTC date on which the billing cron should have fired
 * from the first cycle date after `billingStartDate` up to `asOfDate`.
 *
 * These are the `asOfDate` values whose bills may be missing.
 */
export function computePastCycleDates(billingStartDate: Date, asOfDate: Date): Date[] {
  const cycleDay = billingStartDate.getUTCDate();
  const dates: Date[] = [];

  // The first bill is generated on the effective cycle day ONE month after billingStartDate
  let year = billingStartDate.getUTCFullYear();
  let month = billingStartDate.getUTCMonth() + 1;
  if (month > 11) {
    month = 0;
    year++;
  }

  for (;;) {
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const effDay = Math.min(cycleDay, daysInMonth);
    const candidate = new Date(Date.UTC(year, month, effDay));

    if (candidate > asOfDate) break;
    dates.push(candidate);

    month++;
    if (month > 11) {
      month = 0;
      year++;
    }
  }

  return dates;
}

interface BackfillResult {
  readonly generated: number;
  readonly errors: string[];
}

/**
 * Scans all past billing cycle dates for `userId` and generates any bills
 * that are missing. Safe to call multiple times — already-existing bills
 * are skipped. Returns the count of newly created bills.
 */
export async function backfillMissingBills(
  userId: string,
  fromDate?: Date,
  asOfDate?: Date,
): Promise<ActionResult<BackfillResult>> {
  const today = asOfDate ?? new Date();

  const profile = await findBillingProfile(userId);
  if (!profile) {
    return { success: false, error: "No billing profile found for user" };
  }

  // Build a synthetic cycle-start that keeps the correct cycle day (from billingStartDate)
  // but uses fromDate's month/year as the starting point for the date range.
  // This lets admins generate bills for periods before billingStartDate was recorded.
  let cycleStartForRange = profile.billingStartDate;
  if (fromDate) {
    const cycleDay = profile.billingStartDate.getUTCDate();
    const daysInFromMonth = new Date(
      Date.UTC(fromDate.getUTCFullYear(), fromDate.getUTCMonth() + 1, 0),
    ).getUTCDate();
    const effDay = Math.min(cycleDay, daysInFromMonth);
    cycleStartForRange = new Date(
      Date.UTC(fromDate.getUTCFullYear(), fromDate.getUTCMonth(), effDay),
    );
  }

  const cycleDates = computePastCycleDates(cycleStartForRange, today);
  let generated = 0;
  const errors: string[] = [];

  for (const cycleDate of cycleDates) {
    const { periodStart } = computeBillingPeriod(profile.billingStartDate, cycleDate);
    const exists = await billExistsForPeriod(userId, periodStart);
    if (exists) continue;

    try {
      // skipFirstCycleGuard=true because we're explicitly backfilling periods that
      // may pre-date when billingStartDate was recorded in the system.
      const result = await generateBillForUser(userId, cycleDate, { skipFirstCycleGuard: true });
      if (result.success) {
        generated++;
      } else {
        errors.push(`${cycleDate.toISOString().slice(0, 10)}: ${result.error ?? "unknown"}`);
      }
    } catch (err) {
      errors.push(`${cycleDate.toISOString().slice(0, 10)}: ${String(err)}`);
    }
  }

  return { success: true, data: { generated, errors } };
}
