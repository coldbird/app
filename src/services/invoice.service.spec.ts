import { describe, it, expect, jest, beforeEach } from "@jest/globals";

// ── Mocks ─────────────────────────────────────────────────────────────────────

const mockInvoiceRepo = {
  findBillWithProfile: jest.fn<any>(),
  getAndIncrementInvoiceSequence: jest.fn<any>(),
  saveInvoiceFields: jest.fn<any>(),
};

const mockS3 = {
  uploadBufferToS3: jest.fn<any>(),
  getPresignedDownloadUrl: jest.fn<any>(),
};

const mockRenderToBuffer = jest.fn<any>();

jest.mock("@/repositories/invoice.repository", () => mockInvoiceRepo);
jest.mock("@/services/s3.service", () => mockS3);
jest.mock("@react-pdf/renderer", () => ({
  renderToBuffer: mockRenderToBuffer,
}));
jest.mock("@/lib/invoice-pdf", () => ({
  InvoicePdf: () => null,
}));

import {
  computeInvoiceTaxType,
  buildInvoiceLineItems,
  generateInvoice,
  getInvoiceDownloadUrl,
} from "./invoice.service";
import type { BillLineItem } from "@/types/billing.types";

// ── Fixtures ──────────────────────────────────────────────────────────────────

/** A minimal BillingProfile record as returned by Prisma (via findBillWithProfile). */
const baseProfile = {
  id: "prof_1",
  userId: "user_1",
  companyName: "VA-BIZ SOLUTIONS",
  addressLine1: "NEW ASHOK VIHAR 6 A",
  addressLine2: "SAINT GREGORIOUS SCHOOL KE PAS UDAIPUR",
  city: "Udaipur",
  state: "Rajasthan",
  country: "India",
  postalCode: "313001",
  applyGst: true,
  gstNumber: "08CWDPB8730K1ZE",
  gstStateCode: "08",
  currency: "INR",
  billingStartDate: new Date("2026-02-13T00:00:00.000Z"),
  gsuiteListedPrice: 190,
  gsuiteBilledPrice: 190,
  outlookListedPrice: 0,
  outlookBilledPrice: 0,
  smtpListedPrice: 0,
  smtpBilledPrice: 0,
  vaEnabled: false,
  vaCount: 1,
  vaRateType: "MONTHLY",
  vaRate: 0,
  placementTestingEnabled: false,
  placementTestingRatePerMailbox: 0,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const makeLineItem = (
  provider: string,
  billedAmount: number,
  overrides: Partial<BillLineItem> = {},
): BillLineItem => ({
  mailboxId: `mb_${provider}`,
  emailAddress: `test@${provider}.com`,
  provider,
  customerId: "cust_1",
  customerName: "Test",
  customerPrimaryDomain: null,
  domainName: `${provider}.com`,
  mailboxCreatedAt: new Date().toISOString(),
  mailboxActiveFrom: new Date().toISOString(),
  mailboxActiveTo: new Date().toISOString(),
  activeDays: 30,
  listedPricePerMonth: billedAmount,
  billedPricePerMonth: billedAmount,
  listedAmount: billedAmount,
  billedAmount,
  placementRatePerMonth: 0,
  placementAmount: 0,
  ...overrides,
});

/** Full bill record as returned from findBillWithProfile. */
const makeBillRecord = (profileOverrides: Record<string, unknown> = {}, billOverrides: Record<string, unknown> = {}) => ({
  id: "bill_1",
  userId: "user_1",
  periodStart: new Date("2026-02-13T00:00:00.000Z"),
  periodEnd: new Date("2026-03-12T23:59:59.999Z"),
  periodDays: 28,
  currency: "INR",
  applyGst: true,
  gstRate: 0.18,
  gsuiteListedPrice: 190,
  gsuiteBilledPrice: 190,
  outlookListedPrice: 0,
  outlookBilledPrice: 0,
  smtpListedPrice: 0,
  smtpBilledPrice: 0,
  vaEnabled: false,
  vaCount: 0,
  vaRateType: "MONTHLY",
  vaRate: 0,
  placementEnabled: false,
  placementRatePerMailbox: 0,
  mailboxDiscount: 0,
  vaDiscount: 0,
  placementDiscount: 0,
  discountNote: null,
  mailboxCount: 2,
  lineItems: [
    makeLineItem("GSUITE", 190),
    makeLineItem("GSUITE", 190),
  ] as BillLineItem[],
  mailboxSubtotal: 380,
  vaSubtotal: 0,
  placementSubtotal: 0,
  subtotal: 380,
  gstAmount: 68.4,
  total: 448.4,
  generatedAt: new Date("2026-03-13T00:00:00.000Z"),
  invoiceNumber: null,
  invoicePath: null,
  invoiceGeneratedAt: null,
  user: {
    billingProfile: { ...baseProfile, ...profileOverrides },
  },
  ...billOverrides,
});

// ── computeInvoiceTaxType ────────────────────────────────────────────────────

describe("computeInvoiceTaxType", () => {
  it("returns CGST_SGST when applyGst=true and stateCode matches seller (08)", () => {
    expect(computeInvoiceTaxType(true, "08")).toBe("CGST_SGST");
  });

  it("returns IGST when applyGst=true and stateCode is different from seller (06)", () => {
    expect(computeInvoiceTaxType(true, "06")).toBe("IGST");
  });

  it("returns IGST when applyGst=true and stateCode is null (inter-state assumed)", () => {
    expect(computeInvoiceTaxType(true, null)).toBe("IGST");
  });

  it("returns NONE when applyGst=false regardless of stateCode", () => {
    expect(computeInvoiceTaxType(false, "08")).toBe("NONE");
    expect(computeInvoiceTaxType(false, null)).toBe("NONE");
  });
});

// ── buildInvoiceLineItems ────────────────────────────────────────────────────

describe("buildInvoiceLineItems", () => {
  it("groups mailboxes by provider and produces one line per provider", () => {
    const lineItems: BillLineItem[] = [
      makeLineItem("GSUITE", 190),
      makeLineItem("GSUITE", 190),
      makeLineItem("MICROSOFT365", 200),
    ];
    const result = buildInvoiceLineItems({ lineItems, mailboxDiscount: 0, gsuiteBilledPrice: 190, outlookBilledPrice: 0, smtpBilledPrice: 0, coldinfraBilledPrice: 0, vaEnabled: false, vaSubtotal: 0, vaDiscount: 0, placementEnabled: false, placementSubtotal: 0, placementDiscount: 0 }, "CGST_SGST");
    // All 4 providers always appear; 2 have mailboxes, SMTP and coldInfra have qty 0
    expect(result).toHaveLength(4);
    const g = result.find((l) => l.description.includes("Gsuite") || l.description.includes("Google"));
    const o = result.find((l) => l.description.includes("Outlook") || l.description.includes("Microsoft"));
    const smtp = result.find((l) => l.description.includes("SMTP"));
    expect(g?.qty).toBe(2);
    expect(o?.qty).toBe(1);
    expect(smtp?.qty).toBe(0);
    expect(g?.taxableValue).toBe(380); // 2 × 190
    expect(o?.taxableValue).toBe(200);
  });

  it("shows all 4 providers even when some have zero mailboxes", () => {
    const lineItems: BillLineItem[] = [
      makeLineItem("GSUITE", 190),
    ];
    const result = buildInvoiceLineItems({ lineItems, mailboxDiscount: 0, gsuiteBilledPrice: 190, outlookBilledPrice: 0, smtpBilledPrice: 0, coldinfraBilledPrice: 0, vaEnabled: false, vaSubtotal: 0, vaDiscount: 0, placementEnabled: false, placementSubtotal: 0, placementDiscount: 0 }, "CGST_SGST");
    expect(result).toHaveLength(4);
    const smtp = result.find((l) => l.description.includes("SMTP"));
    const m365 = result.find((l) => l.description.includes("Microsoft"));
    const ci = result.find((l) => l.description.includes("coldInfra"));
    expect(smtp?.qty).toBe(0);
    expect(m365?.qty).toBe(0);
    expect(ci?.qty).toBe(0);
  });

  it("distributes mailboxDiscount proportionally across providers", () => {
    // 2 GSUITE (380) + 1 MICROSOFT365 (200) = 580 total; discount = 58
    const lineItems: BillLineItem[] = [
      makeLineItem("GSUITE", 190),
      makeLineItem("GSUITE", 190),
      makeLineItem("MICROSOFT365", 200),
    ];
    const result = buildInvoiceLineItems({ lineItems, mailboxDiscount: 58, gsuiteBilledPrice: 190, outlookBilledPrice: 0, smtpBilledPrice: 0, coldinfraBilledPrice: 0, vaEnabled: false, vaSubtotal: 0, vaDiscount: 0, placementEnabled: false, placementSubtotal: 0, placementDiscount: 0 }, "NONE");
    const totalTaxable = result.reduce((a, l) => a + l.taxableValue, 0);
    // 580 - 58 = 522
    expect(Math.round(totalTaxable * 100) / 100).toBe(522);
  });

  it("applies CGST and SGST correctly (9% each)", () => {
    const lineItems: BillLineItem[] = [makeLineItem("GSUITE", 100)];
    const [item] = buildInvoiceLineItems({ lineItems, mailboxDiscount: 0, gsuiteBilledPrice: 190, outlookBilledPrice: 0, smtpBilledPrice: 0, coldinfraBilledPrice: 0, vaEnabled: false, vaSubtotal: 0, vaDiscount: 0, placementEnabled: false, placementSubtotal: 0, placementDiscount: 0 }, "CGST_SGST");
    expect(item.cgst).toBe(9);
    expect(item.sgst).toBe(9);
    expect(item.igst).toBe(0);
    expect(item.total).toBeCloseTo(118, 1);
  });

  it("applies IGST correctly (18%)", () => {
    const lineItems: BillLineItem[] = [makeLineItem("GSUITE", 100)];
    const [item] = buildInvoiceLineItems({ lineItems, mailboxDiscount: 0, gsuiteBilledPrice: 190, outlookBilledPrice: 0, smtpBilledPrice: 0, coldinfraBilledPrice: 0, vaEnabled: false, vaSubtotal: 0, vaDiscount: 0, placementEnabled: false, placementSubtotal: 0, placementDiscount: 0 }, "IGST");
    expect(item.cgst).toBe(0);
    expect(item.sgst).toBe(0);
    expect(item.igst).toBe(18);
    expect(item.total).toBeCloseTo(118, 1);
  });

  it("adds VA line item when vaEnabled=true and vaSubtotal>0", () => {
    const lineItems: BillLineItem[] = [makeLineItem("GSUITE", 190)];
    const result = buildInvoiceLineItems({ lineItems, mailboxDiscount: 0, gsuiteBilledPrice: 190, outlookBilledPrice: 0, smtpBilledPrice: 0, coldinfraBilledPrice: 0, vaEnabled: true, vaSubtotal: 750, vaDiscount: 0, placementEnabled: false, placementSubtotal: 0, placementDiscount: 0 }, "NONE");
    const vaLine = result.find((l) => l.description.toLowerCase().includes("virtual assistant") || l.description.toLowerCase().includes("va"));
    expect(vaLine).toBeDefined();
    expect(vaLine?.taxableValue).toBe(750);
  });

  it("adds Placement line item when placementEnabled=true and placementSubtotal>0", () => {
    const lineItems: BillLineItem[] = [makeLineItem("GSUITE", 190, { placementAmount: 5 })];
    const result = buildInvoiceLineItems({ lineItems, mailboxDiscount: 0, gsuiteBilledPrice: 190, outlookBilledPrice: 0, smtpBilledPrice: 0, coldinfraBilledPrice: 0, vaEnabled: false, vaSubtotal: 0, vaDiscount: 0, placementEnabled: true, placementSubtotal: 5, placementDiscount: 0 }, "NONE");
    const placementLine = result.find((l) => l.description.toLowerCase().includes("placement"));
    expect(placementLine).toBeDefined();
    expect(placementLine?.taxableValue).toBe(5);
  });
});

// ── generateInvoice ───────────────────────────────────────────────────────────

describe("generateInvoice", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRenderToBuffer.mockResolvedValue(Buffer.from("pdf-bytes"));
    mockS3.uploadBufferToS3.mockResolvedValue(undefined);
    mockS3.getPresignedDownloadUrl.mockResolvedValue("https://s3.example.com/invoice.pdf?signed=1");
    mockInvoiceRepo.getAndIncrementInvoiceSequence.mockResolvedValue(1);
    mockInvoiceRepo.saveInvoiceFields.mockResolvedValue(undefined);
  });

  it("returns error when bill not found", async () => {
    mockInvoiceRepo.findBillWithProfile.mockResolvedValue(null);
    const result = await generateInvoice("bill_x");
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/not found/i);
  });

  it("returns error when BillingProfile is missing", async () => {
    mockInvoiceRepo.findBillWithProfile.mockResolvedValue({ ...makeBillRecord(), user: { billingProfile: null } });
    const result = await generateInvoice("bill_1");
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/billing profile/i);
  });

  it("returns error when companyName is missing", async () => {
    mockInvoiceRepo.findBillWithProfile.mockResolvedValue(makeBillRecord({ companyName: "" }));
    const result = await generateInvoice("bill_1");
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/company name/i);
  });

  it("returns error when address is incomplete", async () => {
    mockInvoiceRepo.findBillWithProfile.mockResolvedValue(makeBillRecord({ addressLine1: "", city: "" }));
    const result = await generateInvoice("bill_1");
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/address/i);
  });

  it("generates a new invoice with sequential number for new bill", async () => {
    mockInvoiceRepo.findBillWithProfile.mockResolvedValue(makeBillRecord());
    mockInvoiceRepo.getAndIncrementInvoiceSequence.mockResolvedValue(3);

    const result = await generateInvoice("bill_1");

    expect(result.success).toBe(true);
    // Period start is Feb 2026 → month = "202602"
    expect(result.data?.invoiceNumber).toMatch(/INV-202602-00003/);
    expect(result.data?.downloadUrl).toBe("https://s3.example.com/invoice.pdf?signed=1");
    expect(mockInvoiceRepo.saveInvoiceFields).toHaveBeenCalledWith(
      "bill_1",
      expect.objectContaining({ invoiceNumber: "INV-202602-00003" }),
    );
  });

  it("regenerates invoice with same invoice number when bill already has one", async () => {
    const existingRecord = makeBillRecord({}, { invoiceNumber: "INV-202602-00003", invoicePath: "invoices/user_1/bill_1.pdf" });
    mockInvoiceRepo.findBillWithProfile.mockResolvedValue(existingRecord);

    await generateInvoice("bill_1");

    // Should NOT call getAndIncrementInvoiceSequence
    expect(mockInvoiceRepo.getAndIncrementInvoiceSequence).not.toHaveBeenCalled();
    expect(mockInvoiceRepo.saveInvoiceFields).toHaveBeenCalledWith(
      "bill_1",
      expect.objectContaining({ invoiceNumber: "INV-202602-00003" }),
    );
  });

  it("uploads PDF to deterministic S3 key invoices/{userId}/{billId}.pdf", async () => {
    mockInvoiceRepo.findBillWithProfile.mockResolvedValue(makeBillRecord());

    await generateInvoice("bill_1");

    expect(mockS3.uploadBufferToS3).toHaveBeenCalledWith(
      "invoices/user_1/bill_1.pdf",
      expect.any(Buffer),
      "application/pdf",
    );
  });
});

// ── getInvoiceDownloadUrl ─────────────────────────────────────────────────────

describe("getInvoiceDownloadUrl", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it("returns error when bill not found", async () => {
    mockInvoiceRepo.findBillWithProfile.mockResolvedValue(null);
    const result = await getInvoiceDownloadUrl("bill_x");
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/not found/i);
  });

  it("returns error when invoice has not been generated yet", async () => {
    mockInvoiceRepo.findBillWithProfile.mockResolvedValue(makeBillRecord());
    const result = await getInvoiceDownloadUrl("bill_1");
    expect(result.success).toBe(false);
    expect(result.error).toBe("Invoice has not yet been generated for this bill");
  });

  it("returns presigned download URL when invoicePath exists", async () => {
    const record = makeBillRecord({}, { invoicePath: "invoices/user_1/bill_1.pdf" });
    mockInvoiceRepo.findBillWithProfile.mockResolvedValue(record);
    mockS3.getPresignedDownloadUrl.mockResolvedValue("https://s3.example.com/signed-url");

    const result = await getInvoiceDownloadUrl("bill_1");

    expect(result.success).toBe(true);
    expect(result.data).toBe("https://s3.example.com/signed-url");
    expect(mockS3.getPresignedDownloadUrl).toHaveBeenCalledWith("invoices/user_1/bill_1.pdf");
  });
});
