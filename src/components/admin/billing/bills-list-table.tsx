"use client";

import { useState } from "react";
import { IconEye } from "@tabler/icons-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import type { MonthlyBillSummary, MonthlyBillDetail } from "@/types/billing.types";
import { BillDetailSheet } from "@/components/admin/billing/bill-detail-sheet";
import { getBillDetailAction } from "@/actions/billing.actions";

// ── Formatting helpers ────────────────────────────────────────────────────────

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

// ── Component ─────────────────────────────────────────────────────────────────

interface BillsListTableProps {
  readonly bills: MonthlyBillSummary[];
}

export function BillsListTable({ bills }: BillsListTableProps) {
  const [open, setOpen] = useState(false);
  const [selectedBill, setSelectedBill] = useState<MonthlyBillDetail | null>(null);
  const [loading, setLoading] = useState(false);

  async function onView(billId: string) {
    setLoading(true);
    try {
      const result = await getBillDetailAction(billId);
      if (result.success && result.data) {
        setSelectedBill(result.data);
        setOpen(true);
      }
    } finally {
      setLoading(false);
    }
  }

  if (bills.length === 0) {
    return (
      <div className="flex items-center justify-center rounded-lg border border-dashed py-12 text-sm text-muted-foreground">
        No bills generated yet. Bills are created automatically on each user&apos;s billing cycle
        day.
      </div>
    );
  }

  return (
    <>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Period</TableHead>
              <TableHead className="text-center">Days</TableHead>
              <TableHead className="text-center">Mailboxes</TableHead>
              <TableHead className="text-right">Mailbox Sub.</TableHead>
              <TableHead className="text-right">VA Sub.</TableHead>
              <TableHead className="text-right">GST</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Generated</TableHead>
              <TableHead>Invoice #</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {bills.map((bill) => (
              <TableRow key={bill.id}>
                <TableCell className="text-sm">
                  {formatDateRange(bill.periodStart, bill.periodEnd)}
                </TableCell>
                <TableCell className="text-center font-mono text-sm">
                  {bill.periodDays}
                </TableCell>
                <TableCell className="text-center font-mono text-sm">
                  {bill.mailboxCount}
                </TableCell>
                <TableCell className="text-right font-mono text-sm">
                  {formatCurrency(bill.mailboxSubtotal, bill.currency)}
                </TableCell>
                <TableCell className="text-right font-mono text-sm">
                  {bill.vaSubtotal > 0 ? formatCurrency(bill.vaSubtotal, bill.currency) : "—"}
                </TableCell>
                <TableCell className="text-right font-mono text-sm">
                  {bill.gstAmount > 0 ? formatCurrency(bill.gstAmount, bill.currency) : "—"}
                </TableCell>
                <TableCell className="text-right font-mono font-semibold">
                  {formatCurrency(bill.total, bill.currency)}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {new Date(bill.generatedAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                    timeZone: "UTC",
                  })}
                </TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">
                  {bill.invoiceNumber ?? "—"}
                </TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={loading}
                    onClick={() => onView(bill.id)}
                  >
                    <IconEye className="size-4" />
                    <span className="sr-only">View bill</span>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {selectedBill && (
        <BillDetailSheet bill={selectedBill} open={open} onOpenChange={setOpen} />
      )}
    </>
  );
}
