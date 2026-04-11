/**
 * GST Tax Invoice PDF template rendered via @react-pdf/renderer.
 * Supports CGST+SGST (intra-state) and IGST (inter-state) layouts.
 * Consumed by invoice.service.ts — never imported on the client.
 */
import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
} from "@react-pdf/renderer";
import { COMPANY, BANK_DETAILS } from "@/lib/constants";

// ── Styles ──────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 7.5,
    paddingHorizontal: 20,
    paddingVertical: 14,
    color: "#111",
  },
  // ── Header ─────────────────────────────────────────────────────────────
  headerRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 2 },
  tagline: { fontSize: 6.5, color: "#555", textAlign: "center", marginBottom: 3 },
  companyName: { fontSize: 11, fontFamily: "Helvetica-Bold", textAlign: "center", marginBottom: 1 },
  companyMeta: { fontSize: 7, textAlign: "center", color: "#333", marginBottom: 0.5 },
  gstRow: { flexDirection: "row", justifyContent: "center", gap: 12, marginBottom: 1, fontSize: 7 },
  titleBox: {
    textAlign: "center",
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 1,
    marginVertical: 4,
  },
  originalLabel: { textAlign: "right", fontSize: 6.5, color: "#333", marginTop: -10, marginBottom: 2 },
  // ── Meta Table ─────────────────────────────────────────────────────────
  metaGrid: { flexDirection: "row", marginBottom: 3 },
  metaCol: { flex: 1, borderWidth: 0.5, borderColor: "#aaa", padding: 3 },
  metaLabel: { fontSize: 6.5, color: "#555" },
  metaValue: { fontSize: 7, fontFamily: "Helvetica-Bold" },
  // ── Parties ────────────────────────────────────────────────────────────
  partiesRow: { flexDirection: "row", marginBottom: 3, borderWidth: 0.5, borderColor: "#aaa" },
  partyBox: { flex: 1, padding: 4, borderRightWidth: 0.5, borderColor: "#aaa" },
  partyBoxLast: { flex: 1, padding: 4 },
  partyHeader: { fontSize: 7, fontFamily: "Helvetica-Bold", marginBottom: 2, color: "#555", textAlign: "center", textTransform: "uppercase", borderBottomWidth: 0.5, borderColor: "#aaa", paddingBottom: 2 },
  partyField: { fontSize: 7, marginBottom: 2, lineHeight: 1.3 },
  partyBold: { fontFamily: "Helvetica-Bold" },
  // ── Line items table ────────────────────────────────────────────────────
  table: { borderWidth: 0.5, borderColor: "#aaa", marginBottom: 3 },
  tableHead: { flexDirection: "row", backgroundColor: "#f0f0f0", borderBottomWidth: 0.5, borderColor: "#aaa" },
  tableRow: { flexDirection: "row", borderBottomWidth: 0.5, borderColor: "#eee" },
  tableRowLast: { flexDirection: "row" },
  tableTotalsRow: { flexDirection: "row", borderTopWidth: 0.5, borderColor: "#aaa", backgroundColor: "#f8f8f8" },
  th: { fontSize: 6.5, fontFamily: "Helvetica-Bold", padding: 2.5, textAlign: "center" },
  td: { fontSize: 7, padding: 2.5 },
  tdRight: { fontSize: 7, padding: 2.5, textAlign: "right" },
  tdCenter: { fontSize: 7, padding: 2.5, textAlign: "center" },
  // Column widths
  colSr: { width: 20 },
  colName: { flex: 1 },
  colHsn: { width: 38 },
  colQty: { width: 28 },
  colRate: { width: 46 },
  colTaxable: { width: 54 },
  colTaxRate: { width: 30 },
  colTaxAmt: { width: 46 },
  colTotal: { width: 58 },
  // ── Totals summary ──────────────────────────────────────────────────────
  totalsSection: { flexDirection: "row", marginBottom: 3 },
  wordsBox: { flex: 1, borderWidth: 0.5, borderColor: "#aaa", padding: 4 },
  wordsLabel: { fontSize: 6.5, fontFamily: "Helvetica-Bold", marginBottom: 2 },
  wordsText: { fontSize: 7, fontStyle: "italic" },
  summaryTable: { width: 200, borderWidth: 0.5, borderColor: "#aaa" },
  summaryRow: { flexDirection: "row", borderBottomWidth: 0.5, borderColor: "#eee" },
  summaryRowLast: { flexDirection: "row" },
  summaryLabel: { flex: 1, fontSize: 7, padding: 2.5 },
  summaryValue: { width: 80, fontSize: 7, padding: 2.5, textAlign: "right", fontFamily: "Helvetica-Bold" },
  // ── Bank details ─────────────────────────────────────────────────────────
  bankSection: { flexDirection: "row", borderWidth: 0.5, borderColor: "#aaa", marginBottom: 3 },
  bankBox: { flex: 1, padding: 4, borderRightWidth: 0.5, borderColor: "#aaa" },
  bankBoxRight: { width: 200, padding: 4 },
  bankHeader: { fontSize: 7, fontFamily: "Helvetica-Bold", marginBottom: 2, color: "#333" },
  bankRow: { flexDirection: "row", marginBottom: 1.5 },
  bankLabel: { width: 72, fontSize: 6.5, color: "#555" },
  bankValue: { flex: 1, fontSize: 7, fontFamily: "Helvetica-Bold" },
  // ── Footer ─────────────────────────────────────────────────────────────
  footer: { flexDirection: "row", borderTopWidth: 0.5, borderColor: "#aaa", paddingTop: 4 },
  footerLeft: { flex: 1, fontSize: 6.5, color: "#555" },
  footerRight: { width: 160, textAlign: "right", fontSize: 6.5 },
  signatureText: { fontSize: 7, fontFamily: "Helvetica-Bold", marginBottom: 10 },
  authorised: { fontSize: 6.5, color: "#555", borderTopWidth: 0.5, borderColor: "#aaa", paddingTop: 2 },
  thanks: { textAlign: "center", fontSize: 6.5, color: "#777", marginTop: 4 },
});

// ── Types ────────────────────────────────────────────────────────────────────

export type InvoiceTaxType = "CGST_SGST" | "IGST" | "NONE";

export interface InvoiceLineItem {
  readonly description: string;
  readonly hsnSac: string;
  readonly qty: number;
  readonly rate: number;
  /** Pre-discount gross: qty × rate */
  readonly grossAmount: number;
  readonly taxableValue: number;
  /** Pre-computed: taxableValue × half-rate (CGST or SGST only, 0 if IGST/NONE) */
  readonly cgst: number;
  readonly sgst: number;
  /** Pre-computed: taxableValue × full-rate (IGST only, 0 if CGST_SGST/NONE) */
  readonly igst: number;
  readonly total: number;
}

export interface BuyerInfo {
  readonly name: string;
  readonly address: string;
  readonly gstin: string | null;
  readonly stateCode: string | null;
  readonly state: string | null;
  readonly mobile?: string | null;
}

export interface InvoiceRenderData {
  readonly invoiceNumber: string;
  readonly invoiceDate: string;   // DD-MM-YYYY display string
  readonly dueDate: string;       // DD-MM-YYYY display string
  readonly buyer: BuyerInfo;
  readonly taxType: InvoiceTaxType;
  readonly lineItems: InvoiceLineItem[];
  readonly totalTaxableValue: number;
  readonly mailboxDiscount: number;
  readonly vaDiscount: number;
  readonly placementDiscount: number;
  readonly totalDiscount: number;
  readonly totalCgst: number;
  readonly totalSgst: number;
  readonly totalIgst: number;
  readonly totalTaxAmount: number;
  readonly roundOff: number;
  readonly finalAmount: number;
  readonly currency: string;
  readonly amountInWords: string;
}

// ── Number formatting ─────────────────────────────────────────────────────────

function fmt(amount: number, currency: string): string {
  const symbol = currency === "INR" ? "₹" : currency === "USD" ? "$" : "€";
  return `${symbol} ${amount.toFixed(2)}`;
}

// ── Sub-components ────────────────────────────────────────────────────────────

function SellerBlock() {
  return (
    <View>
      <Text style={s.tagline}>Thank-you for doing business with us</Text>
      <Text style={s.companyName}>{COMPANY.name}</Text>
      <Text style={s.companyMeta}>{COMPANY.address}</Text>
      <Text style={s.companyMeta}>
        {COMPANY.phone}   {COMPANY.email}
      </Text>
      <View style={s.gstRow}>
        <Text>GSTIN : {COMPANY.gstin}</Text>
        <Text>State Code : {COMPANY.stateCode}</Text>
      </View>
    </View>
  );
}

function MetaGrid({ data }: { readonly data: InvoiceRenderData }) {
  return (
    <View style={s.metaGrid}>
      {(
        [
          ["Invoice Number", data.invoiceNumber],
          ["Invoice Date", data.invoiceDate],
          ["Due Date", data.dueDate],
          ["State", COMPANY.state],
          ["Reverse Charge", "NO"],
        ] as const
      ).map(([label, value]) => (
        <View key={label} style={s.metaCol}>
          <Text style={s.metaLabel}>{label}</Text>
          <Text style={s.metaValue}>{value}</Text>
        </View>
      ))}
    </View>
  );
}

function PartyBlock({ title, buyer }: { readonly title: string; readonly buyer: BuyerInfo }) {
  return (
    <View style={s.partyBox}>
      <Text style={s.partyHeader}>{title}</Text>
      <Text style={s.partyField}>
        <Text style={s.partyBold}>Name: </Text>
        {buyer.name}
      </Text>
      <Text style={s.partyField}>
        <Text style={s.partyBold}>Address: </Text>
        {buyer.address}
      </Text>
      {buyer.mobile && (
        <Text style={s.partyField}>
          <Text style={s.partyBold}>Mobile: </Text>
          {buyer.mobile}
        </Text>
      )}
      {buyer.gstin && (
        <Text style={s.partyField}>
          <Text style={s.partyBold}>GSTIN: </Text>
          {buyer.gstin}
        </Text>
      )}
      {buyer.stateCode && (
        <Text style={s.partyField}>
          <Text style={s.partyBold}>State Code: </Text>
          {buyer.stateCode}
        </Text>
      )}
      {buyer.state && (
        <Text style={s.partyField}>
          <Text style={s.partyBold}>State: </Text>
          {buyer.state}
        </Text>
      )}
    </View>
  );
}

function LineItemsTable({ data }: { readonly data: InvoiceRenderData }) {
  return (
    <View style={s.table}>
      {/* Header */}
      <View style={s.tableHead}>
        <Text style={[s.th, s.colSr]}>Sr.</Text>
        <Text style={[s.th, s.colName]}>Name of Product</Text>
        <Text style={[s.th, s.colHsn]}>HSN/SAC</Text>
        <Text style={[s.th, s.colQty]}>QTY</Text>
        <Text style={[s.th, s.colRate]}>Rate</Text>
        <Text style={[s.th, s.colTotal]}>Amount</Text>
      </View>

      {/* Rows */}
      {data.lineItems.map((item, i) => {
        const isLast = i === data.lineItems.length - 1;
        const rowStyle = isLast ? s.tableRowLast : s.tableRow;
        return (
          <View key={item.description} style={rowStyle}>
            <Text style={[s.tdCenter, s.colSr]}>{i + 1}</Text>
            <Text style={[s.td, s.colName]}>{item.description}</Text>
            <Text style={[s.tdCenter, s.colHsn]}>{item.hsnSac}</Text>
            <Text style={[s.tdCenter, s.colQty]}>{item.qty}</Text>
            <Text style={[s.tdRight, s.colRate]}>{fmt(item.rate, data.currency)}</Text>
            <Text style={[s.tdRight, s.colTotal]}>{fmt(item.grossAmount, data.currency)}</Text>
          </View>
        );
      })}

      {/* Totals row */}
      <View style={s.tableTotalsRow}>
        <Text style={[s.th, s.colSr]}></Text>
        <Text style={[s.th, { ...s.colName, textAlign: "right" }]}>Total</Text>
        <Text style={[s.th, s.colHsn]}></Text>
        <Text style={[s.th, s.colQty]}>{data.lineItems.reduce((a, i) => a + i.qty, 0)}</Text>
        <Text style={[s.th, s.colRate]}></Text>
        <Text style={[s.th, s.colTotal]}>{fmt(data.lineItems.reduce((a, i) => a + i.grossAmount, 0), data.currency)}</Text>
      </View>
    </View>
  );
}

// ── Root Document ─────────────────────────────────────────────────────────────

interface InvoicePdfProps {
  readonly data: InvoiceRenderData;
}

export function InvoicePdf({ data }: InvoicePdfProps) {
  const buyer: BuyerInfo = data.buyer;

  return (
    <Document>
      <Page size="A4" style={s.page} orientation="landscape">
        {/* Seller header */}
        <SellerBlock />

        {/* Title */}
        <Text style={s.titleBox}>TAX INVOICE</Text>
        <Text style={s.originalLabel}>Original For Recipient</Text>

        {/* Meta grid */}
        <MetaGrid data={data} />

        {/* Parties */}
        <View style={s.partiesRow}>
          <PartyBlock title="Details of Receiver | Billed to" buyer={buyer} />
          <View style={s.partyBoxLast}>
            <PartyBlock title="Details of Consignee | Shipped to" buyer={buyer} />
          </View>
        </View>

        {/* Line items */}
        <LineItemsTable data={data} />

        {/* Totals section */}
        <View style={s.totalsSection}>
          <View style={s.wordsBox}>
            <Text style={s.wordsLabel}>Total Invoice Amount in words</Text>
            <Text style={s.wordsText}>{data.amountInWords} /-</Text>
          </View>
          <View style={s.summaryTable}>
            {[
              ["Total Amount Before Tax", fmt(data.totalTaxableValue + data.totalDiscount, data.currency)],
              ...(data.mailboxDiscount > 0 ? [["Less: Mailbox Discount", `- ${fmt(data.mailboxDiscount, data.currency)}`]] : []),
              ...(data.vaDiscount > 0 ? [["Less: VA Discount", `- ${fmt(data.vaDiscount, data.currency)}`]] : []),
              ...(data.placementDiscount > 0 ? [["Less: Placement Discount", `- ${fmt(data.placementDiscount, data.currency)}`]] : []),
              ["Taxable Amount", fmt(data.totalTaxableValue, data.currency)],
              ...(data.taxType === "CGST_SGST"
                ? [
                    ["Add : CGST", fmt(data.totalCgst, data.currency)],
                    ["Add : SGST", fmt(data.totalSgst, data.currency)],
                  ]
                : data.taxType === "IGST"
                  ? [["Add : IGST", fmt(data.totalIgst, data.currency)]]
                  : []),
              ["Total Tax Amount", fmt(data.totalTaxAmount, data.currency)],
              ["Round Off Value", fmt(data.roundOff, data.currency)],
              ["Final Invoice Amount", fmt(data.finalAmount, data.currency)],
              ["Balance Due", fmt(data.finalAmount, data.currency)],
            ].map(([label, value], i, arr) => {
              const isLast = i === arr.length - 1;
              return (
                <View key={label} style={isLast ? s.summaryRowLast : s.summaryRow}>
                  <Text style={s.summaryLabel}>{label}</Text>
                  <Text style={s.summaryValue}>{value}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Bank details */}
        <View style={s.bankSection}>
          <View style={s.bankBox}>
            <Text style={s.bankHeader}>Bank and Payment Details</Text>
            {(
              [
                ["Account Name", BANK_DETAILS.accountName],
                ["Account No.", BANK_DETAILS.accountNumber],
                ["IFSC Code", BANK_DETAILS.ifscCode],
                ["Bank Name", BANK_DETAILS.bankName],
                ["Branch Name", BANK_DETAILS.branchName],
                ["SWIFT Code", BANK_DETAILS.swiftCode],
              ] as const
            ).map(([label, value]) => (
              <View key={label} style={s.bankRow}>
                <Text style={s.bankLabel}>{label}</Text>
                <Text style={s.bankValue}>{value}</Text>
              </View>
            ))}
          </View>
          <View style={s.bankBoxRight}>
            <Text style={[s.bankHeader, { marginBottom: 6 }]}>Terms And Conditions</Text>
            <Text style={{ fontSize: 7, color: "#444" }}>
              By proceeding with the payment, you agree to the above terms and conditions.
            </Text>
          </View>
        </View>

        {/* Footer */}
        <View style={s.footer}>
          <View style={s.footerLeft}>
            {/* intentionally empty left side */}
          </View>
          <View style={s.footerRight}>
            <Text style={s.signatureText}>
              Certified that the particular given above are true and correct{"\n"}
              For, {COMPANY.name}
            </Text>
            <Text style={s.authorised}>{COMPANY.authorisedSignatory}</Text>
            <Text style={{ fontSize: 7, color: "#888", marginTop: 2 }}>Authorised Signatory</Text>
            <Text style={{ fontSize: 7, color: "#888", marginTop: 4, fontStyle: "italic" }}>
              Generated electronically — no signature required
            </Text>
          </View>
        </View>

        <Text style={s.thanks}>Thankyou for your business</Text>
      </Page>
    </Document>
  );
}
