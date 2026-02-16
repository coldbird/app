"use client";

import type { AllMailboxHealthItem } from "@/types/health.types";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HealthScoreBadge } from "@/components/health/health-score-badge";
import { SparklineChart } from "@/components/health/sparkline-chart";
import { formatRelativeDate, getWarmupAge } from "@/lib/format";
import { IconMailbox, IconFlame } from "@tabler/icons-react";

interface AllMailboxesCardProps {
  readonly mailboxes: readonly AllMailboxHealthItem[];
}

export function AllMailboxesCard({ mailboxes }: AllMailboxesCardProps) {
  if (mailboxes.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <IconMailbox className="size-4" />
          All Mailboxes
          <Badge variant="secondary" className="text-xs">{mailboxes.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Domain</TableHead>
              <TableHead>Provider</TableHead>
              <TableHead>Health</TableHead>
              <TableHead>7d Trend</TableHead>
              <TableHead>Warmup</TableHead>
              <TableHead>Last Check</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {mailboxes.map((mb) => {
              const warmup = getWarmupAge(mb.warmupStartedAt);

              return (
                <TableRow key={mb.id} className={mb.isDegraded ? "bg-red-50/50 dark:bg-red-950/10" : ""}>
                  <TableCell className="font-medium">
                    {mb.emailAddress}
                    {mb.isDegraded && (
                      <Badge variant="destructive" className="ml-2 text-xs">
                        Degraded
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{mb.domainName}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {mb.provider ?? "—"}
                  </TableCell>
                  <TableCell>
                    <HealthScoreBadge score={mb.healthScore} />
                  </TableCell>
                  <TableCell>
                    <SparklineChart points={mb.sparkline} />
                  </TableCell>
                  <TableCell>
                    {warmup ? (
                      <Badge variant={warmup.isWarming ? "secondary" : "outline"} className="text-xs gap-1">
                        {warmup.isWarming && <IconFlame className="size-3 text-orange-500" />}
                        {warmup.label}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground text-sm">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {mb.lastHealthCheck ? formatRelativeDate(mb.lastHealthCheck) : "—"}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
