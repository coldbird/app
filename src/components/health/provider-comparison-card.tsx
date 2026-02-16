"use client";

import type { ProviderMetrics } from "@/types/health.types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { IconScale } from "@tabler/icons-react";

const PROVIDER_LABELS: Record<string, string> = {
  INSTANTLY: "Instantly",
  SMARTLEAD: "Smartlead",
  PLUSVIBE: "PlusVibe",
  EMAIL_BISON: "Email Bison",
};

interface ProviderComparisonCardProps {
  readonly data: readonly ProviderMetrics[];
}

export function ProviderComparisonCard({ data }: ProviderComparisonCardProps) {
  if (data.length === 0) return null;

  // Find the best performer for highlighting
  const bestInboxRate = Math.max(...data.map((d) => d.avgInboxRate));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <IconScale className="size-4" />
          Provider Comparison
          <span className="text-xs font-normal text-muted-foreground">(last 30 days)</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Provider</TableHead>
              <TableHead className="text-center">Mailboxes</TableHead>
              <TableHead className="text-center">Inbox Rate</TableHead>
              <TableHead className="text-center">Spam Rate</TableHead>
              <TableHead className="text-center">Reply Rate</TableHead>
              <TableHead className="text-center">Volume</TableHead>
              <TableHead className="text-center">Degraded</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((p) => (
              <TableRow key={p.provider}>
                <TableCell className="font-medium">
                  {PROVIDER_LABELS[p.provider] ?? p.provider}
                </TableCell>
                <TableCell className="text-center">{p.mailboxCount}</TableCell>
                <TableCell className="text-center">
                  <span className={p.avgInboxRate === bestInboxRate && data.length > 1 ? "text-emerald-600 font-semibold" : ""}>
                    {(p.avgInboxRate * 100).toFixed(1)}%
                  </span>
                </TableCell>
                <TableCell className="text-center">
                  <span className={p.avgSpamRate > 0.1 ? "text-red-600" : ""}>
                    {(p.avgSpamRate * 100).toFixed(1)}%
                  </span>
                </TableCell>
                <TableCell className="text-center">
                  {(p.replyRate * 100).toFixed(1)}%
                </TableCell>
                <TableCell className="text-center text-muted-foreground">
                  {p.totalSent.toLocaleString()}
                </TableCell>
                <TableCell className="text-center">
                  {p.degradedCount > 0 ? (
                    <Badge variant="destructive" className="text-xs">
                      {p.degradedCount}
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-xs">0</Badge>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
