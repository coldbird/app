"use client";

import type { HealthMailboxItem, SparklinePoint } from "@/types/health.types";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { HealthScoreBadge } from "@/components/health/health-score-badge";
import { SparklineChart } from "@/components/health/sparkline-chart";
import { useServerAction } from "@/hooks/use-server-action";
import { customerSuspendMailboxAction } from "@/actions/health.actions";
import { formatRelativeDate, getWarmupAge } from "@/lib/format";
import { IconMail, IconPlayerPause, IconLoader2, IconFlame, IconCircleFilled } from "@tabler/icons-react";

const STATUS_CONFIG: Record<string, { color: string; label: string }> = {
  active: { color: "text-emerald-500", label: "Active" },
  disabled: { color: "text-amber-500", label: "Disabled" },
  banned: { color: "text-red-500", label: "Banned" },
};

interface HealthMailboxTableProps {
  readonly mailboxes: readonly HealthMailboxItem[];
  readonly sparklines?: Record<string, readonly SparklinePoint[]>;
}

export function HealthMailboxTable({ mailboxes, sparklines = {} }: HealthMailboxTableProps) {
  const suspendAction = useServerAction({ successMessage: "Mailbox suspended." });

  if (mailboxes.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <IconMail className="size-4" />
          Degraded Mailboxes
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Domain</TableHead>
              <TableHead>Health Score</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>7d Trend</TableHead>
              <TableHead>Warmup</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Degraded Since</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {mailboxes.map((mb) => {
              const warmup = getWarmupAge(mb.warmupStartedAt);
              const status = mb.accountStatus ? STATUS_CONFIG[mb.accountStatus] : null;

              return (
                <TableRow key={mb.id}>
                  <TableCell className="font-medium">{mb.emailAddress}</TableCell>
                  <TableCell className="text-muted-foreground">{mb.domain.name}</TableCell>
                  <TableCell>
                    <HealthScoreBadge score={mb.healthScore} />
                  </TableCell>
                  <TableCell>
                    {mb.degradationReason ? (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Badge
                              variant={mb.degradationReason.startsWith("Spam test") ? "destructive" : "secondary"}
                              className="text-xs cursor-help"
                            >
                              {mb.degradationReason.startsWith("Spam test") ? "Spam Test" : "Warmup"}
                            </Badge>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="text-xs">{mb.degradationReason}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    ) : (
                      <span className="text-muted-foreground text-sm">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <SparklineChart points={sparklines[mb.id] ?? []} />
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
                  <TableCell>
                    {status ? (
                      <span className="flex items-center gap-1.5 text-sm">
                        <IconCircleFilled className={`size-2.5 ${status.color}`} />
                        {status.label}
                      </span>
                    ) : (
                      <span className="text-muted-foreground text-sm">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {mb.degradedAt ? formatRelativeDate(mb.degradedAt) : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={suspendAction.isPending}
                      onClick={() =>
                        suspendAction.execute(() =>
                          customerSuspendMailboxAction({ mailboxId: mb.id }),
                        )
                      }
                    >
                      {suspendAction.isPending ? (
                        <IconLoader2 className="size-3.5 mr-1 animate-spin" />
                      ) : (
                        <IconPlayerPause className="size-3.5 mr-1" />
                      )}
                      Suspend
                    </Button>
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
