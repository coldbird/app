"use client";

import type { HealthDomainItem } from "@/types/health.types";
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
import { Badge } from "@/components/ui/badge";
import { useServerAction } from "@/hooks/use-server-action";
import { suspendDomainAction } from "@/actions/health.actions";
import { IconWorld, IconPlayerPause, IconLoader2 } from "@tabler/icons-react";

interface AdminDomainHealthTableProps {
  readonly domains: readonly HealthDomainItem[];
}

export function AdminDomainHealthTable({ domains }: AdminDomainHealthTableProps) {
  const suspendAction = useServerAction({ successMessage: "Domain mailboxes suspended." });

  if (domains.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <IconWorld className="size-4" />
          Flagged Domains
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Domain</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Degraded / Active</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {domains.map((domain) => {
              const ratio = domain.totalActiveMailboxCount > 0
                ? domain.degradedMailboxCount / domain.totalActiveMailboxCount
                : 0;
              const ratioDisplay = `${Math.round(ratio * 100)}%`;

              return (
                <TableRow key={domain.id}>
                  <TableCell className="font-medium">{domain.name}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {domain.customer?.name ?? "—"}
                  </TableCell>
                  <TableCell>
                    {domain.degradedMailboxCount} / {domain.totalActiveMailboxCount}
                    <span className="ml-2 text-xs text-muted-foreground">({ratioDisplay})</span>
                  </TableCell>
                  <TableCell>
                    {domain.isDegraded ? (
                      <Badge className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
                        Flagged
                      </Badge>
                    ) : (
                      <Badge variant="outline">OK</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {domain.isDegraded && (
                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={suspendAction.isPending}
                        onClick={() =>
                          suspendAction.execute(() =>
                            suspendDomainAction({ domainId: domain.id }),
                          )
                        }
                      >
                        {suspendAction.isPending ? (
                          <IconLoader2 className="size-3.5 animate-spin" />
                        ) : (
                          <IconPlayerPause className="size-3.5 mr-1" />
                        )}
                        Suspend All
                      </Button>
                    )}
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
