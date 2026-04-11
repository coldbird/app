import { prisma } from "@/lib/db";

// ── findBillWithProfile ───────────────────────────────────────────────────────

export async function findBillWithProfile(billId: string) {
  return prisma.monthlyBill.findUnique({
    where: { id: billId },
    include: {
      user: {
        include: {
          billingProfile: true,
        },
      },
    },
  });
}

// ── getAndIncrementInvoiceSequence ────────────────────────────────────────────

/**
 * Atomically increments the sequential counter for the given billing month
 * and returns the NEW (post-increment) value.
 *
 * Uses a raw UPSERT to avoid read-then-write races under concurrent requests.
 *
 * @param month  "YYYYMM" string (e.g. "202603")
 * @returns      The new lastSeq value (1-indexed, suitable for invoice number)
 */
export async function getAndIncrementInvoiceSequence(month: string): Promise<number> {
  await prisma.$executeRaw`
    INSERT INTO "InvoiceSequence" ("month", "lastSeq")
    VALUES (${month}, 1)
    ON CONFLICT ("month")
    DO UPDATE SET "lastSeq" = "InvoiceSequence"."lastSeq" + 1
  `;

  const row = await prisma.invoiceSequence.findUniqueOrThrow({
    where: { month },
    select: { lastSeq: true },
  });

  return row.lastSeq;
}

// ── saveInvoiceFields ─────────────────────────────────────────────────────────

export async function saveInvoiceFields(
  billId: string,
  data: {
    readonly invoiceNumber: string;
    readonly invoicePath: string;
    readonly invoiceGeneratedAt: Date;
  },
) {
  return prisma.monthlyBill.update({
    where: { id: billId },
    data,
  });
}
