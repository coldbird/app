import { prisma } from "@/lib/db";
import type { BillLineItem } from "@/types/billing.types";

// ── Query helpers ─────────────────────────────────────────────────────────────

/**
 * Returns all mailboxes that were active during [periodStart, periodEnd] for a user.
 *
 * Inclusion rules:
 * - Non-deleted: must have a billable status (ACTIVE | WARMING | PAUSED)
 * - Soft-deleted mid-period: included regardless of status (billed until deletedAt)
 * - mailbox.createdAt <= periodEnd (didn't come into existence after the period)
 * - domain must not be soft-deleted
 */
export async function findMailboxesForBillingPeriod(
  userId: string,
  periodStart: Date,
  periodEnd: Date,
) {
  return prisma.mailbox.findMany({
    where: {
      domain: {
        deletedAt: null,
        customer: {
          userId,
        },
      },
      createdAt: { lte: periodEnd },
      OR: [
        {
          deletedAt: null,
          status: { in: ["ACTIVE", "WARMING", "PAUSED"] },
        },
        {
          deletedAt: { gte: periodStart, lte: periodEnd },
        },
      ],
    },
    select: {
      id: true,
      emailAddress: true,
      provider: true,
      createdAt: true,
      deletedAt: true,
      domain: {
        select: {
          name: true,
          customer: {
            select: {
              id: true,
              name: true,
              primaryDomain: true,
            },
          },
        },
      },
    },
  });
}

// ── MonthlyBill mutations ──────────────────────────────────────────────────────

interface CreateMonthlyBillData {
  readonly userId: string;
  readonly periodStart: Date;
  readonly periodEnd: Date;
  readonly periodDays: number;
  readonly currency: string;
  readonly applyGst: boolean;
  readonly gstRate: number;
  readonly gsuiteListedPrice: number;
  readonly gsuiteBilledPrice: number;
  readonly outlookListedPrice: number;
  readonly outlookBilledPrice: number;
  readonly smtpListedPrice: number;
  readonly smtpBilledPrice: number;
  readonly coldinfraListedPrice: number;
  readonly coldinfraBilledPrice: number;
  readonly vaEnabled: boolean;
  readonly vaCount: number;
  readonly vaRateType: string;
  readonly vaRate: number;
  readonly placementEnabled: boolean;
  readonly placementRatePerMailbox: number;
  readonly mailboxCount: number;
  readonly lineItems: BillLineItem[];
  readonly mailboxSubtotal: number;
  readonly vaSubtotal: number;
  readonly placementSubtotal: number;
  readonly subtotal: number;
  readonly gstAmount: number;
  readonly total: number;
}

/**
 * Creates a MonthlyBill record. Idempotent — if a bill already exists for
 * (userId, periodStart) the existing record is returned without error.
 */
export async function createMonthlyBill(data: CreateMonthlyBillData) {
  try {
    return await prisma.monthlyBill.create({
      data: {
        userId: data.userId,
        periodStart: data.periodStart,
        periodEnd: data.periodEnd,
        periodDays: data.periodDays,
        currency: data.currency,
        applyGst: data.applyGst,
        gstRate: data.gstRate,
        gsuiteListedPrice: data.gsuiteListedPrice,
        gsuiteBilledPrice: data.gsuiteBilledPrice,
        outlookListedPrice: data.outlookListedPrice,
        outlookBilledPrice: data.outlookBilledPrice,
        smtpListedPrice: data.smtpListedPrice,
        smtpBilledPrice: data.smtpBilledPrice,
        coldinfraListedPrice: data.coldinfraListedPrice,
        coldinfraBilledPrice: data.coldinfraBilledPrice,
        vaEnabled: data.vaEnabled,
        vaCount: data.vaCount,
        vaRateType: data.vaRateType,
        vaRate: data.vaRate,
        placementEnabled: data.placementEnabled,
        placementRatePerMailbox: data.placementRatePerMailbox,
        mailboxCount: data.mailboxCount,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        lineItems: data.lineItems as any,
        mailboxSubtotal: data.mailboxSubtotal,
        vaSubtotal: data.vaSubtotal,
        placementSubtotal: data.placementSubtotal,
        subtotal: data.subtotal,
        gstAmount: data.gstAmount,
        total: data.total,
      },
    });
  } catch (err: unknown) {
    // Unique constraint violation — bill already exists for this period
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code: string }).code === "P2002"
    ) {
      return prisma.monthlyBill.findUniqueOrThrow({
        where: { userId_periodStart: { userId: data.userId, periodStart: data.periodStart } },
      });
    }
    throw err;
  }
}

// ── MonthlyBill queries ───────────────────────────────────────────────────────

/**
 * Returns summary rows for all bills of a user, newest first.
 * Does NOT select lineItems JSON to keep payload small.
 */
export async function findBillsByUser(userId: string) {
  return prisma.monthlyBill.findMany({
    where: { userId },
    select: {
      id: true,
      userId: true,
      periodStart: true,
      periodEnd: true,
      periodDays: true,
      currency: true,
      mailboxCount: true,
      mailboxSubtotal: true,
      vaSubtotal: true,
      placementSubtotal: true,
      subtotal: true,
      gstAmount: true,
      total: true,
      generatedAt: true,
      invoiceNumber: true,
      invoicePath: true,
      invoiceGeneratedAt: true,
    },
    orderBy: { periodStart: "desc" },
  });
}

/** Returns a single bill with full lineItems JSON. */
export async function findBillDetail(billId: string) {
  return prisma.monthlyBill.findUnique({ where: { id: billId } });
}

/** Whether a bill already exists for the given user + period start. */
export async function billExistsForPeriod(userId: string, periodStart: Date): Promise<boolean> {
  const count = await prisma.monthlyBill.count({
    where: { userId, periodStart },
  });
  return count > 0;
}

/** Updates discount fields and recomputed effective totals on an existing bill. */
export async function updateBillDiscounts(
  billId: string,
  data: {
    readonly mailboxDiscount: number;
    readonly vaDiscount: number;
    readonly placementDiscount: number;
    readonly discountNote: string | null;
    readonly subtotal: number;
    readonly gstAmount: number;
    readonly total: number;
  },
) {
  return prisma.monthlyBill.update({
    where: { id: billId },
    data: {
      mailboxDiscount: data.mailboxDiscount,
      vaDiscount: data.vaDiscount,
      placementDiscount: data.placementDiscount,
      discountNote: data.discountNote,
      subtotal: data.subtotal,
      gstAmount: data.gstAmount,
      total: data.total,
    },
  });
}
