import { prisma } from "@/lib/db";
import {
  findMailboxesForBillingPeriod,
  createMonthlyBill,
  findBillsByUser,
  findBillDetail,
  billExistsForPeriod,
} from "./billing-run.repository";

jest.mock("@/lib/db", () => ({
  prisma: {
    mailbox: { findMany: jest.fn() },
    monthlyBill: {
      create: jest.fn(),
      findUniqueOrThrow: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
  },
}));

const mockPrisma = prisma as jest.Mocked<typeof prisma>;

afterEach(() => jest.clearAllMocks());

// ── findMailboxesForBillingPeriod ─────────────────────────────────────────────

describe("findMailboxesForBillingPeriod", () => {
  it("queries with correct where clause shape", async () => {
    (mockPrisma.mailbox.findMany as jest.Mock).mockResolvedValue([]);
    const periodStart = new Date("2024-02-13T00:00:00.000Z");
    const periodEnd = new Date("2024-03-12T23:59:59.999Z");

    await findMailboxesForBillingPeriod("user-1", periodStart, periodEnd);

    expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          domain: expect.objectContaining({ deletedAt: null }),
          createdAt: { lte: periodEnd },
          OR: expect.arrayContaining([
            expect.objectContaining({ deletedAt: null }),
            expect.objectContaining({ deletedAt: expect.objectContaining({ gte: periodStart }) }),
          ]),
        }),
      }),
    );
  });
});

// ── createMonthlyBill ─────────────────────────────────────────────────────────

describe("createMonthlyBill", () => {
  const baseData = {
    userId: "user-1",
    periodStart: new Date("2024-02-13"),
    periodEnd: new Date("2024-03-12"),
    periodDays: 29,
    currency: "USD",
    applyGst: false,
    gstRate: 0.18,
    gsuiteListedPrice: 5,
    gsuiteBilledPrice: 5,
    outlookListedPrice: 5,
    outlookBilledPrice: 5,
    smtpListedPrice: 5,
    smtpBilledPrice: 5,
    coldinfraListedPrice: 1.5,
    coldinfraBilledPrice: 1.5,
    vaEnabled: false,
    vaCount: 0,
    vaRateType: "MONTHLY",
    vaRate: 0,
    placementEnabled: false,
    placementRatePerMailbox: 0,
    mailboxCount: 1,
    lineItems: [],
    mailboxSubtotal: 3.80,
    vaSubtotal: 0,
    placementSubtotal: 0,
    subtotal: 3.80,
    gstAmount: 0,
    total: 3.80,
  };

  it("creates a new bill record", async () => {
    const created = { id: "bill-1", ...baseData };
    (mockPrisma.monthlyBill.create as jest.Mock).mockResolvedValue(created);

    const result = await createMonthlyBill(baseData);
    expect(result).toEqual(created);
    expect(mockPrisma.monthlyBill.create).toHaveBeenCalledTimes(1);
  });

  it("is idempotent — returns existing bill on P2002 unique constraint error", async () => {
    const uniqueError = Object.assign(new Error("Unique constraint"), { code: "P2002" });
    (mockPrisma.monthlyBill.create as jest.Mock).mockRejectedValue(uniqueError);
    const existing = { id: "bill-existing", ...baseData };
    (mockPrisma.monthlyBill.findUniqueOrThrow as jest.Mock).mockResolvedValue(existing);

    const result = await createMonthlyBill(baseData);
    expect(result).toEqual(existing);
  });

  it("rethrows non-unique errors", async () => {
    const dbError = new Error("Connection lost");
    (mockPrisma.monthlyBill.create as jest.Mock).mockRejectedValue(dbError);

    await expect(createMonthlyBill(baseData)).rejects.toThrow("Connection lost");
  });
});

// ── findBillsByUser ───────────────────────────────────────────────────────────

describe("findBillsByUser", () => {
  it("queries by userId ordered desc", async () => {
    (mockPrisma.monthlyBill.findMany as jest.Mock).mockResolvedValue([]);
    await findBillsByUser("user-1");
    expect(mockPrisma.monthlyBill.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-1" },
        orderBy: { periodStart: "desc" },
      }),
    );
  });
});

// ── findBillDetail ────────────────────────────────────────────────────────────

describe("findBillDetail", () => {
  it("finds by billId", async () => {
    (mockPrisma.monthlyBill.findUnique as jest.Mock).mockResolvedValue({ id: "bill-1" });
    const result = await findBillDetail("bill-1");
    expect(result).toEqual({ id: "bill-1" });
    expect(mockPrisma.monthlyBill.findUnique).toHaveBeenCalledWith({ where: { id: "bill-1" } });
  });
});

// ── billExistsForPeriod ───────────────────────────────────────────────────────

describe("billExistsForPeriod", () => {
  it("returns true when count > 0", async () => {
    (mockPrisma.monthlyBill.count as jest.Mock).mockResolvedValue(1);
    expect(await billExistsForPeriod("user-1", new Date())).toBe(true);
  });

  it("returns false when count = 0", async () => {
    (mockPrisma.monthlyBill.count as jest.Mock).mockResolvedValue(0);
    expect(await billExistsForPeriod("user-1", new Date())).toBe(false);
  });
});
