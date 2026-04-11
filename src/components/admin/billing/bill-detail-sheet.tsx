"use client";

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
import { IconDownload } from "@tabler/icons-react";
import type { MonthlyBillDetail, BillLineItem } from "@/types/billing.types";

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

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full max-w-3xl overflow-y-auto sm:max-w-3xl">
        <SheetHeader>
          <SheetTitle>Bill Detail</SheetTitle>
          <SheetDescription>
            {formatDateRange(bill.periodStart, bill.periodEnd)} · {bill.periodDays} days ·{" "}
            {bill.currency}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-4 flex justify-end">
          <Button size="sm" variant="outline" onClick={() => exportToCsv(bill)}>
            <IconDownload size={14} className="mr-1.5" />
            Export CSV
          </Button>
        </div>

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

          {/* Totals */}
          <div className="flex flex-col gap-1 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Mailbox subtotal</span>
              <span className="font-mono">
                {formatCurrency(bill.mailboxSubtotal, bill.currency)}
              </span>
            </div>
            {bill.vaEnabled && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  VA ({bill.vaCount} × {bill.vaRateType.toLowerCase()})
                </span>
                <span className="font-mono">
                  {formatCurrency(bill.vaSubtotal, bill.currency)}
                </span>
              </div>
            )}
            {bill.placementEnabled && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Placement testing</span>
                <span className="font-mono">
                  {formatCurrency(bill.placementSubtotal, bill.currency)}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t pt-1 font-medium">
              <span>Subtotal</span>
              <span className="font-mono">{formatCurrency(bill.subtotal, bill.currency)}</span>
            </div>
            {bill.applyGst && (
              <div className="flex justify-between text-muted-foreground">
                <span>GST (18%)</span>
                <span className="font-mono">
                  {formatCurrency(bill.gstAmount, bill.currency)}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t pt-1 text-base font-semibold">
              <span>Total</span>
              <span className="font-mono">{formatCurrency(bill.total, bill.currency)}</span>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
