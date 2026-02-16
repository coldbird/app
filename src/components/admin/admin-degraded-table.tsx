"use client";

import type { HealthMailboxItem } from "@/types/health.types";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HealthScoreBadge } from "@/components/health/health-score-badge";
import { useServerAction } from "@/hooks/use-server-action";
import {
  suspendMailboxAction,
  recoverMailboxAction,
  runManualHealthCheckAction,
} from "@/actions/health.actions";
import { formatShortDateTime } from "@/lib/format";
import {
  IconPlayerPause,
  IconPlayerPlay,
  IconRefresh,
  IconMailOff,
  IconLoader2,
} from "@tabler/icons-react";

interface AdminDegradedTableProps {
  readonly mailboxes: readonly HealthMailboxItem[];
}

export function AdminDegradedTable({ mailboxes }: AdminDegradedTableProps) {
  const suspendAction = useServerAction({ successMessage: "Mailbox suspended." });
  const recoverAction = useServerAction({ successMessage: "Mailbox recovered." });
  const checkAction = useServerAction({ successMessage: "Health check completed." });

  if (mailboxes.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <IconMailOff className="size-4" />
            Degraded Mailboxes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            No degraded mailboxes — all mailboxes are healthy.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <IconMailOff className="size-4" />
          Degraded Mailboxes ({mailboxes.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Domain</TableHead>
              <TableHead>Score</TableHead>
              <TableHead>Degraded Since</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {mailboxes.map((mb) => (
              <TableRow key={mb.id}>
                <TableCell className="font-medium">{mb.emailAddress}</TableCell>
                <TableCell className="text-muted-foreground">{mb.domain.name}</TableCell>
                <TableCell>
                  <HealthScoreBadge score={mb.healthScore} />
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {mb.degradedAt ? formatShortDateTime(mb.degradedAt) : "—"}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={checkAction.isPending}
                      onClick={() =>
                        checkAction.execute(() =>
                          runManualHealthCheckAction({ mailboxId: mb.id }),
                        )
                      }
                    >
                      {checkAction.isPending ? (
                        <IconLoader2 className="size-3.5 animate-spin" />
                      ) : (
                        <IconRefresh className="size-3.5" />
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={suspendAction.isPending}
                      onClick={() =>
                        suspendAction.execute(() =>
                          suspendMailboxAction({ mailboxId: mb.id }),
                        )
                      }
                    >
                      <IconPlayerPause className="size-3.5" />
                      <span className="sr-only">Suspend</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={recoverAction.isPending}
                      onClick={() =>
                        recoverAction.execute(() =>
                          recoverMailboxAction({ mailboxId: mb.id }),
                        )
                      }
                    >
                      <IconPlayerPlay className="size-3.5" />
                      <span className="sr-only">Recover</span>
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
