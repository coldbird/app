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
import { customerSuspendMailboxAction } from "@/actions/health.actions";
import { formatRelativeDate } from "@/lib/format";
import { IconMail, IconPlayerPause, IconLoader2 } from "@tabler/icons-react";

interface HealthMailboxTableProps {
  readonly mailboxes: readonly HealthMailboxItem[];
}

export function HealthMailboxTable({ mailboxes }: HealthMailboxTableProps) {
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
              <TableHead>Degraded Since</TableHead>
              <TableHead>Last Checked</TableHead>
              <TableHead className="text-right">Action</TableHead>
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
                  {mb.degradedAt ? formatRelativeDate(mb.degradedAt) : "—"}
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {mb.lastHealthCheck ? formatRelativeDate(mb.lastHealthCheck) : "—"}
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
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
