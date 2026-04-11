"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { UserBillingRow } from "@/types/billing.types";

function formatAmount(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
}

function getBillingDay(isoDate: string): string {
  const d = new Date(isoDate);
  const day = d.getUTCDate();
  const suffix =
    day === 1 || day === 21 || day === 31
      ? "st"
      : day === 2 || day === 22
        ? "nd"
        : day === 3 || day === 23
          ? "rd"
          : "th";
  return `${day}${suffix} of every month`;
}

interface BillingUsersTableProps {
  readonly users: UserBillingRow[];
}

export function BillingUsersTable({ users }: BillingUsersTableProps) {
  if (users.length === 0) {
    return (
      <div className="flex items-center justify-center rounded-lg border border-dashed py-12 text-sm text-muted-foreground">
        No users found.
      </div>
    );
  }

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>User</TableHead>
            <TableHead>Company</TableHead>
            <TableHead>Country / GST</TableHead>
            <TableHead className="text-center">Mailboxes (G / O / S)</TableHead>
            <TableHead>Billing Cycle</TableHead>
            <TableHead className="text-right">Est. Monthly</TableHead>
            <TableHead>Status</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((row) => (
            <TableRow key={row.userId}>
              <TableCell>
                <div className="font-medium">{row.userName ?? "—"}</div>
                <div className="text-xs text-muted-foreground">{row.userEmail}</div>
              </TableCell>
              <TableCell>
                {row.hasProfile && row.profile ? row.profile.companyName : "—"}
              </TableCell>
              <TableCell>
                {row.hasProfile && row.profile ? (
                  <div>
                    <div>{row.profile.country}</div>
                    {row.profile.applyGst && (
                      <div className="text-xs text-muted-foreground">
                        GST 18%{row.profile.gstNumber ? ` · ${row.profile.gstNumber}` : ""}
                      </div>
                    )}
                  </div>
                ) : (
                  "—"
                )}
              </TableCell>
              <TableCell className="text-center font-mono text-sm">
                {row.counts.gsuite} / {row.counts.outlook} / {row.counts.smtp}
              </TableCell>
              <TableCell className="text-sm">
                {row.hasProfile && row.profile
                  ? getBillingDay(row.profile.billingStartDate)
                  : "—"}
              </TableCell>
              <TableCell className="text-right font-mono">
                {row.bill ? formatAmount(row.bill.total, row.profile?.currency) : "—"}
              </TableCell>
              <TableCell>
                {row.hasProfile ? (
                  <Badge variant="default" className="bg-emerald-600 hover:bg-emerald-700">
                    Profile Set
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-amber-600 border-amber-400">
                    No Profile
                  </Badge>
                )}
              </TableCell>
              <TableCell>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/admin/billing/${row.userId}/profile`}>
                      {row.hasProfile ? "Edit Profile" : "Create Profile"}
                    </Link>
                  </Button>
                  {row.hasProfile && (
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/admin/billing/${row.userId}/bills`}>Bills</Link>
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
