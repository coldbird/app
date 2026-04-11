"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { IconDownload, IconLoader2, IconFileInvoice, IconRefresh } from "@tabler/icons-react";
import type { MonthlyBillDetail, BillLineItem } from "@/types/billing.types";
import { applyBillDiscountsAction, generateInvoiceAction, getInvoiceDownloadUrlAction } from "@/actions/billing.actions";
import { GST_RATE } from "@/lib/constants";

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
}

function formatDateRange(start: string, end: string): string {
  const fmt = (iso: string) =>
    new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
  return `${fmt(start)} – ${fmt(end)}`;
}

function formatCreatedDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function exportToCsv(bill: MonthlyBillDetail): void {
  const headers = [
    "Customer",
    "Customer Primary Domain",
    "Mailbox",
    "Provider",
    "Domain",
    "Created Date",
    `Billed/mo (${bill.currency})`,
    ...(bill.placementEnabled ? [`Placement (${bill.currency})`] : []),
  ];

  const rows = bill.lineItems.map((item) => [
    item.customerName,
    item.customerPrimaryDomain ?? "",
    item.emailAddress,
    item.provider,
    item.domainName,
    formatCreatedDate(item.mailboxCreatedAt),
    item.billedAmount.toFixed(2),
    ...(bill.placementEnabled ? [item.placementAmount.toFixed(2)] : []),
  ]);

  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const csv = [headers, ...rows].map((row) => row.map(escape).join(",")).join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const label = new Date(bill.periodStart).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  a.href = url;
  a.download = `bill-${label.replace(" ", "-").toLowerCase()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ── Line items grouped by customer ───────────────────────────────────────────

type CustomerGroup = {
  customerId: string;
  customerName: string;
  items: BillLineItem[];
};

function groupByCustomer(lineItems: BillLineItem[]): CustomerGroup[] {
  const map = new Map<string, CustomerGroup>();
  for (const item of lineItems) {
    const existing = map.get(item.customerId);
    if (existing) {
      existing.items.push(item);
    } else {
      map.set(item.customerId, {
        customerId: item.customerId,
        customerName: item.customerName,
        items: [item],
      });
    }
  }
  return Array.from(map.values());
}

// ── Component ─────────────────────────────────────────────────────────────────

interface BillDetailSheetProps {
  readonly bill: MonthlyBillDetail;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

export function BillDetailSheet({ bill, open, onOpenChange }: BillDetailSheetProps) {
  const groups = groupByCustomer(bill.lineItems);
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [saveError, setSaveError] = useState<string | null>(null);
  const [invoiceError, setInvoiceError] = useState<string | null>(null);
  const [isGenerating, startGenerating] = useTransition();
  const [isDownloading, startDownloading] = useTransition();

  const [mailboxDiscount, setMailboxDiscount] = useState(bill.mailboxDiscount);
  const [vaDiscount, setVaDiscount] = useState(bill.vaDiscount);
  const [placementDiscount, setPlacementDiscount] = useState(bill.placementDiscount);
  const [discountNote, setDiscountNote] = useState(bill.discountNote ?? "");

  // Live-compute effective totals from current discount inputs
  const effectiveMailbox = Math.max(0, bill.mailboxSubtotal - mailboxDiscount);
  const effectiveVa = Math.max(0, bill.vaSubtotal - vaDiscount);
  const effectivePlacement = Math.max(0, bill.placementSubtotal - placementDiscount);
  const effectiveSubtotal = Math.round((effectiveMailbox + effectiveVa + effectivePlacement) * 100) / 100;
  const effectiveGst = bill.applyGst ? Math.round(effectiveSubtotal * GST_RATE * 100) / 100 : 0;
  const effectiveTotal = Math.round((effectiveSubtotal + effectiveGst) * 100) / 100;

  function handleSaveDiscounts() {
    setSaveError(null);
    startTransition(async () => {
      const result = await applyBillDiscountsAction(
        bill.id,
        mailboxDiscount,
        vaDiscount,
        placementDiscount,
        discountNote || undefined,
      );
      if (!result.success) {
        setSaveError(result.error ?? "Failed to save discounts.");
      } else {
        router.refresh();
      }
    });
  }

  function handleGenerateInvoice() {
    setInvoiceError(null);
    startGenerating(async () => {
      const result = await generateInvoiceAction(bill.id);
      if (!result.success) {
        setInvoiceError(result.error ?? "Failed to generate invoice.");
      } else {
        router.refresh();
      }
    });
  }

  function handleDownloadInvoice() {
    setInvoiceError(null);
    startDownloading(async () => {
      const result = await getInvoiceDownloadUrlAction(bill.id);
      if (!result.success) {
        setInvoiceError(result.error ?? "Failed to get download URL.");
      } else if (result.data) {
        const a = document.createElement("a");
        a.href = result.data;
        a.target = "_blank";
        a.download = `${bill.invoiceNumber ?? "invoice"}.pdf`;
        a.click();
      }
    });
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full max-w-3xl overflow-y-auto sm:max-w-3xl">
        <SheetHeader>
          <SheetTitle>Bill Detail</SheetTitle>
          <SheetDescription>
            {formatDateRange(bill.periodStart, bill.periodEnd)} · {bill.periodDays} days ·{" "}
            {bill.currency}
            {bill.invoiceNumber && (
              <span className="ml-2 text-xs text-muted-foreground">· Invoice #{bill.invoiceNumber}</span>
            )}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-4 flex items-center justify-end gap-2">
          {bill.invoicePath && (
            <Button size="sm" variant="outline" onClick={handleDownloadInvoice} disabled={isDownloading}>
              {isDownloading ? (
                <IconLoader2 size={14} className="mr-1.5 animate-spin" />
              ) : (
                <IconDownload size={14} className="mr-1.5" />
              )}
              Download Invoice
            </Button>
          )}
          <Button
            size="sm"
            variant={bill.invoiceNumber ? "outline" : "default"}
            onClick={handleGenerateInvoice}
            disabled={isGenerating}
          >
            {isGenerating ? (
              <IconLoader2 size={14} className="mr-1.5 animate-spin" />
            ) : bill.invoiceNumber ? (
              <IconRefresh size={14} className="mr-1.5" />
            ) : (
              <IconFileInvoice size={14} className="mr-1.5" />
            )}
            {bill.invoiceNumber ? "Regenerate Invoice" : "Generate Invoice"}
          </Button>
          <Button size="sm" variant="outline" onClick={() => exportToCsv(bill)}>
            <IconDownload size={14} className="mr-1.5" />
            Export CSV
          </Button>
        </div>
        {invoiceError && (
          <p className="mt-1 text-right text-xs text-destructive">{invoiceError}</p>
        )}

        <div className="mt-6 flex flex-col gap-6">
          {/* Mailbox line items grouped by customer */}
          {groups.map((group) => (
            <div key={group.customerId}>
              <h3 className="mb-2 text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                {group.customerName}
              </h3>
              <div className="rounded-md border text-sm">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mailbox</TableHead>
                      <TableHead>Provider</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="text-right">Billed/mo</TableHead>
                      {bill.placementEnabled && (
                        <TableHead className="text-right">Placement</TableHead>
                      )}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {group.items.map((item) => (
                      <TableRow key={item.mailboxId}>
                        <TableCell className="font-mono text-xs">{item.emailAddress}</TableCell>
                        <TableCell className="text-xs">{item.provider}</TableCell>
                        <TableCell className="text-xs">{formatCreatedDate(item.mailboxCreatedAt)}</TableCell>
                        <TableCell className="text-right font-mono">
                          {formatCurrency(item.billedAmount, bill.currency)}
                        </TableCell>
                        {bill.placementEnabled && (
                          <TableCell className="text-right font-mono">
                            {formatCurrency(item.placementAmount, bill.currency)}
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          ))}

          <Separator />

          {/* Totals with discount inputs */}
          <div className="flex flex-col gap-2 text-sm">
            {/* Mailbox row */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground shrink-0">Mailbox subtotal</span>
              <div className="flex items-center gap-2 ml-auto">
                <span className="text-muted-foreground text-xs">Discount</span>
                <Input
                  type="number"
                  min={0}
                  max={bill.mailboxSubtotal}
                  step="0.01"
                  value={mailboxDiscount}
                  onChange={(e) => setMailboxDiscount(Number(e.target.value))}
                  className="w-24 h-7 text-xs text-right"
                />
              </div>
              <span className="font-mono w-24 text-right">
                {formatCurrency(effectiveMailbox, bill.currency)}
              </span>
            </div>

            {/* VA row */}
            {bill.vaEnabled && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground shrink-0">
                  VA ({bill.vaCount} × {bill.vaRateType.toLowerCase()})
                </span>
                <div className="flex items-center gap-2 ml-auto">
                  <span className="text-muted-foreground text-xs">Discount</span>
                  <Input
                    type="number"
                    min={0}
                    max={bill.vaSubtotal}
                    step="0.01"
                    value={vaDiscount}
                    onChange={(e) => setVaDiscount(Number(e.target.value))}
                    className="w-24 h-7 text-xs text-right"
                  />
                </div>
                <span className="font-mono w-24 text-right">
                  {formatCurrency(effectiveVa, bill.currency)}
                </span>
              </div>
            )}

            {/* Placement row */}
            {bill.placementEnabled && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground shrink-0">Placement testing</span>
                <div className="flex items-center gap-2 ml-auto">
                  <span className="text-muted-foreground text-xs">Discount</span>
                  <Input
                    type="number"
                    min={0}
                    max={bill.placementSubtotal}
                    step="0.01"
                    value={placementDiscount}
                    onChange={(e) => setPlacementDiscount(Number(e.target.value))}
                    className="w-24 h-7 text-xs text-right"
                  />
                </div>
                <span className="font-mono w-24 text-right">
                  {formatCurrency(effectivePlacement, bill.currency)}
                </span>
              </div>
            )}

            {/* Discount note */}
            <div className="mt-1">
              <Textarea
                placeholder="Discount note (optional)"
                value={discountNote}
                onChange={(e) => setDiscountNote(e.target.value)}
                className="text-xs resize-none"
                rows={2}
              />
            </div>

            {/* Save button + error */}
            <div className="flex items-center justify-between">
              {saveError && (
                <span className="text-xs text-destructive">{saveError}</span>
              )}
              <Button
                size="sm"
                className="ml-auto"
                onClick={handleSaveDiscounts}
                disabled={isPending}
              >
                {isPending && <IconLoader2 size={14} className="mr-1.5 animate-spin" />}
                Save Discounts
              </Button>
            </div>

            <Separator />

            <div className="flex justify-between border-t pt-1 font-medium">
              <span>Subtotal</span>
              <span className="font-mono">{formatCurrency(effectiveSubtotal, bill.currency)}</span>
            </div>
            {bill.applyGst && (
              <div className="flex justify-between text-muted-foreground">
                <span>GST ({GST_RATE * 100}%)</span>
                <span className="font-mono">
                  {formatCurrency(effectiveGst, bill.currency)}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t pt-1 text-base font-semibold">
              <span>Total</span>
              <span className="font-mono">{formatCurrency(effectiveTotal, bill.currency)}</span>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
