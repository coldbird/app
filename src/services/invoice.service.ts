import React, { type ReactElement, type JSXElementConstructor } from "react";
import { renderToBuffer, type DocumentProps } from "@react-pdf/renderer";
import type { ActionResult } from "@/types";
import type { BillLineItem } from "@/types/billing.types";
import { COMPANY, GST_RATE, GST_HALF_RATE, HSN_SAC_CODE } from "@/lib/constants";
import { InvoicePdf, type InvoiceLineItem, type InvoiceTaxType, type InvoiceRenderData, type BuyerInfo } from "@/lib/invoice-pdf";
import { uploadBufferToS3, getPresignedDownloadUrl } from "@/services/s3.service";
import {
  findBillWithProfile,
  getAndIncrementInvoiceSequence,
  saveInvoiceFields,
} from "@/repositories/invoice.repository";

// ── Helpers ───────────────────────────────────────────────────────────────────

function roundCents(v: number): number {
  return Math.round(v * 100) / 100;
}

function toNum(v: unknown): number {
  if (typeof v === "number") return v;
  if (v && typeof (v as { toNumber: () => number }).toNumber === "function") {
    return (v as { toNumber: () => number }).toNumber();
  }
  return Number(v);
}

function formatDisplayDate(date: Date): string {
  const d = String(date.getUTCDate()).padStart(2, "0");
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const y = date.getUTCFullYear();
  return `${d}-${m}-${y}`;
}

function formatMonthKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${y}${m}`;
}

function padSeq(n: number): string {
  return String(n).padStart(5, "0");
}

const PROVIDER_LABELS: Record<string, string> = {
  GSUITE: "Google Workspace Mailboxes",
  MICROSOFT365: "Microsoft 365 Mailboxes",
  SMTP: "SMTP Mailboxes",
  COLD_INFRA: "coldInfra Mailboxes",
};

/** Per-provider configured billed price, used as rate when qty = 0. */
const PROVIDER_RATE_FIELD: Record<string, keyof BillInputForLines> = {
  GSUITE: "gsuiteBilledPrice",
  MICROSOFT365: "outlookBilledPrice",
  SMTP: "smtpBilledPrice",
  COLD_INFRA: "coldinfraBilledPrice",
};

/** All mailbox providers shown on the invoice, in display order. */
const ALL_PROVIDERS = ["GSUITE", "MICROSOFT365", "SMTP", "COLD_INFRA"] as const;

// Simple number-to-words (INR, sufficient up to ~99 lakh)
function amountInWords(amount: number): string {
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen",
    "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  function say(n: number): string {
    if (n === 0) return "";
    if (n < 20) return ones[n] ?? "";
    if (n < 100) return (tens[Math.floor(n / 10)] ?? "") + (n % 10 ? " " + (ones[n % 10] ?? "") : "");
    if (n < 1000) return (ones[Math.floor(n / 100)] ?? "") + " Hundred" + (n % 100 ? " " + say(n % 100) : "");
    if (n < 100_000) return say(Math.floor(n / 1000)) + " Thousand" + (n % 1000 ? " " + say(n % 1000) : "");
    if (n < 10_000_000) return say(Math.floor(n / 100_000)) + " Lakh" + (n % 100_000 ? " " + say(n % 100_000) : "");
    return say(Math.floor(n / 10_000_000)) + " Crore" + (n % 10_000_000 ? " " + say(n % 10_000_000) : "");
  }

  const rupees = Math.floor(amount);
  const paise = Math.round((amount - rupees) * 100);
  const parts = [say(rupees) + (rupees > 0 ? " Rupees" : "")];
  if (paise > 0) parts.push(say(paise) + " Paise");
  if (parts[0] === " Rupees" || parts[0] === "") return "Zero Rupees";
  return parts.filter(Boolean).join(" and ") + " Only";
}

// ── computeInvoiceTaxType ─────────────────────────────────────────────────────

/**
 * Determines the GST tax type for the invoice:
 * - CGST_SGST: intra-state (buyer state code === seller "08")
 * - IGST: inter-state (different state or unknown)
 * - NONE: GST not applicable
 */
export function computeInvoiceTaxType(
  applyGst: boolean,
  buyerGstStateCode: string | null,
): InvoiceTaxType {
  if (!applyGst) return "NONE";
  return buyerGstStateCode === COMPANY.stateCode ? "CGST_SGST" : "IGST";
}

// ── buildInvoiceLineItems ─────────────────────────────────────────────────────

interface BillInputForLines {
  readonly lineItems: BillLineItem[];
  readonly mailboxDiscount: number;
  readonly gsuiteBilledPrice: number;
  readonly outlookBilledPrice: number;
  readonly smtpBilledPrice: number;
  readonly coldinfraBilledPrice: number;
  readonly vaEnabled: boolean;
  readonly vaSubtotal: number;
  readonly vaDiscount: number;
  readonly placementEnabled: boolean;
  readonly placementSubtotal: number;
  readonly placementDiscount: number;
}

/**
 * Converts a MonthlyBill's data into invoice line items.
 * Groups mailboxes by provider; distributes mailboxDiscount proportionally.
 */
export function buildInvoiceLineItems(
  bill: BillInputForLines,
  taxType: InvoiceTaxType,
): InvoiceLineItem[] {
  const items: InvoiceLineItem[] = [];

  // ── Mailbox lines grouped by provider ──────────────────────────────────────
  const providerMap = new Map<string, { qty: number; rawTotal: number }>();
  for (const li of bill.lineItems) {
    const existing = providerMap.get(li.provider);
    if (existing) {
      existing.qty += 1;
      existing.rawTotal += li.billedAmount;
    } else {
      providerMap.set(li.provider, { qty: 1, rawTotal: li.billedAmount });
    }
  }

  const totalRaw = Array.from(providerMap.values()).reduce((a, v) => a + v.rawTotal, 0);

  for (const provider of ALL_PROVIDERS) {
    const entry = providerMap.get(provider);
    const qty = entry?.qty ?? 0;
    const rawTotal = entry?.rawTotal ?? 0;

    // Proportional discount (only meaningful when qty > 0)
    const proportion = totalRaw > 0 ? rawTotal / totalRaw : 0;
    const lineDiscount = roundCents(bill.mailboxDiscount * proportion);
    const taxableValue = roundCents(rawTotal - lineDiscount);
    // Use configured billed price as rate when no mailboxes were purchased
    const rateField = PROVIDER_RATE_FIELD[provider];
    const configuredRate = rateField !== undefined ? toNum(bill[rateField] ?? 0) : 0;
    const rate = qty > 0 ? roundCents(rawTotal / qty) : configuredRate;

    const label = PROVIDER_LABELS[provider] ?? `${provider} Mailboxes`;
    items.push(makeLine(label, qty, rate, taxableValue, taxType));
  }

  // ── VA line ────────────────────────────────────────────────────────────────
  if (bill.vaEnabled) {
    const taxable = roundCents(Math.max(0, bill.vaSubtotal - bill.vaDiscount));
    items.push(makeLine("Virtual Assistant Services", 1, taxable, taxable, taxType));
  }

  // ── Placement line ─────────────────────────────────────────────────────────
  if (bill.placementEnabled) {
    const taxable = roundCents(Math.max(0, bill.placementSubtotal - bill.placementDiscount));
    items.push(makeLine("Placement Testing Services", 1, taxable, taxable, taxType));
  }

  return items;
}

function makeLine(
  description: string,
  qty: number,
  rate: number,
  taxableValue: number,
  taxType: InvoiceTaxType,
): InvoiceLineItem {
  const grossAmount = roundCents(qty * rate);
  const cgst = taxType === "CGST_SGST" ? roundCents(taxableValue * GST_HALF_RATE) : 0;
  const sgst = taxType === "CGST_SGST" ? roundCents(taxableValue * GST_HALF_RATE) : 0;
  const igst = taxType === "IGST" ? roundCents(taxableValue * GST_RATE) : 0;
  const total = roundCents(taxableValue + cgst + sgst + igst);
  return { description, hsnSac: HSN_SAC_CODE, qty, rate, grossAmount, taxableValue, cgst, sgst, igst, total };
}

// ── generateInvoice ───────────────────────────────────────────────────────────

export async function generateInvoice(
  billId: string,
): Promise<ActionResult<{ invoiceNumber: string; downloadUrl: string }>> {
  const record = await findBillWithProfile(billId);
  if (!record) return { success: false, error: "Bill not found" };

  const profile = record.user.billingProfile;
  if (!profile) return { success: false, error: "Billing profile is missing for this user" };
  if (!profile.companyName?.trim()) return { success: false, error: "Company name is required on the billing profile" };
  if (!profile.addressLine1?.trim() || !profile.city?.trim()) {
    return { success: false, error: "Complete address (address line 1 + city) is required on the billing profile" };
  }

  // ── Resolve invoice number ──────────────────────────────────────────────────
  let invoiceNumber = record.invoiceNumber;
  if (!invoiceNumber) {
    const month = formatMonthKey(record.periodStart);
    const seq = await getAndIncrementInvoiceSequence(month);
    invoiceNumber = `INV-${month}-${padSeq(seq)}`;
  }

  // ── Build invoice data ──────────────────────────────────────────────────────
  const taxType = computeInvoiceTaxType(record.applyGst, profile.gstStateCode);

  const lineItems = buildInvoiceLineItems(
    {
      lineItems: record.lineItems as unknown as BillLineItem[],
      mailboxDiscount: toNum(record.mailboxDiscount),
      gsuiteBilledPrice: toNum(record.gsuiteBilledPrice),
      outlookBilledPrice: toNum(record.outlookBilledPrice),
      smtpBilledPrice: toNum(record.smtpBilledPrice),
      coldinfraBilledPrice: toNum(record.coldinfraBilledPrice),
      vaEnabled: record.vaEnabled,
      vaSubtotal: toNum(record.vaSubtotal),
      vaDiscount: toNum(record.vaDiscount),
      placementEnabled: record.placementEnabled,
      placementSubtotal: toNum(record.placementSubtotal),
      placementDiscount: toNum(record.placementDiscount),
    },
    taxType,
  );

  const totalTaxableValue = roundCents(lineItems.reduce((a, l) => a + l.taxableValue, 0));
  const totalGross = roundCents(lineItems.reduce((a, l) => a + l.grossAmount, 0));
  const mailboxDiscount = toNum(record.mailboxDiscount);
  const vaDiscount = record.vaEnabled ? toNum(record.vaDiscount) : 0;
  const placementDiscount = record.placementEnabled ? toNum(record.placementDiscount) : 0;
  const totalDiscount = roundCents(totalGross - totalTaxableValue);
  const totalCgst = roundCents(lineItems.reduce((a, l) => a + l.cgst, 0));
  const totalSgst = roundCents(lineItems.reduce((a, l) => a + l.sgst, 0));
  const totalIgst = roundCents(lineItems.reduce((a, l) => a + l.igst, 0));
  const totalTaxAmount = roundCents(totalCgst + totalSgst + totalIgst);
  const rawTotal = roundCents(totalTaxableValue + totalTaxAmount);
  const finalAmount = Math.round(rawTotal);
  const roundOff = roundCents(finalAmount - rawTotal);

  const invoiceDate = new Date();
  const dueDate = new Date(invoiceDate);
  dueDate.setUTCDate(dueDate.getUTCDate() + 2);

  const addressParts = [
    profile.addressLine1,
    profile.addressLine2,
    profile.city,
    profile.state,
    profile.country,
    profile.postalCode,
  ].filter(Boolean);

  const buyer: BuyerInfo = {
    name: profile.companyName,
    address: addressParts.join(", "),
    gstin: profile.gstNumber ?? null,
    stateCode: profile.gstStateCode ?? null,
    state: profile.state ?? null,
  };

  const renderData: InvoiceRenderData = {
    invoiceNumber,
    invoiceDate: formatDisplayDate(invoiceDate),
    dueDate: formatDisplayDate(dueDate),
    buyer,
    taxType,
    lineItems,
    totalTaxableValue,
    mailboxDiscount,
    vaDiscount,
    placementDiscount,
    totalDiscount,
    totalCgst,
    totalSgst,
    totalIgst,
    totalTaxAmount,
    roundOff,
    finalAmount,
    currency: record.currency,
    amountInWords: amountInWords(finalAmount),
  };

  // ── Render PDF ──────────────────────────────────────────────────────────────
  const element = React.createElement(InvoicePdf, { data: renderData }) as unknown as ReactElement<DocumentProps, string | JSXElementConstructor<unknown>>;
  const pdfBuffer = await renderToBuffer(element);
  const s3Key = `invoices/${record.userId}/${record.id}.pdf`;

  await uploadBufferToS3(s3Key, Buffer.from(pdfBuffer), "application/pdf");
  await saveInvoiceFields(billId, {
    invoiceNumber,
    invoicePath: s3Key,
    invoiceGeneratedAt: invoiceDate,
  });

  const downloadUrl = await getPresignedDownloadUrl(s3Key);

  return { success: true, data: { invoiceNumber, downloadUrl } };
}

// ── getInvoiceDownloadUrl ─────────────────────────────────────────────────────

export async function getInvoiceDownloadUrl(
  billId: string,
): Promise<ActionResult<string>> {
  const record = await findBillWithProfile(billId);
  if (!record) return { success: false, error: "Bill not found" };
  if (!record.invoicePath) return { success: false, error: "Invoice has not yet been generated for this bill" };

  const url = await getPresignedDownloadUrl(record.invoicePath);
  return { success: true, data: url };
}
