"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import {
  IconChevronRight,
  IconCircleCheck,
  IconClock,
} from "@tabler/icons-react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { StatusBadge, ProviderBadge } from "@/components/shared";
import { WARMUP_STATUS_CONFIG } from "@/lib/ui-constants";
import { getInitials } from "@/lib/utils";
import type { AdminMailboxRow } from "./admin-types";

interface AdminMailboxTableProps {
  readonly mailboxes: AdminMailboxRow[];
  readonly onSelect: (id: string) => void;
  readonly onToggleAdmin?: (id: string, isAdmin: boolean) => void;
}

export function AdminMailboxTable({ mailboxes, onSelect, onToggleAdmin }: AdminMailboxTableProps) {
  return (
    <Card className="overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30 hover:bg-muted/30">
            <TableHead className="w-[260px]">Profile</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Domain</TableHead>
            <TableHead>Provider</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-center">Admin</TableHead>
            <TableHead className="text-center">Confirmed</TableHead>
            <TableHead>Sequencer</TableHead>
            <TableHead className="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {mailboxes.map((mb) => {
            const fullName = `${mb.virtualProfile.firstName} ${mb.virtualProfile.lastName}`;
            const warmup = mb.sequencerMailboxes[0];
            return (
              <TableRow
                key={mb.id}
                className="group cursor-pointer transition-colors hover:bg-muted/50"
                onClick={() => onSelect(mb.id)}
              >
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="size-9 ring-2 ring-background shadow-sm">
                      {/* v8 ignore next */}
                      <AvatarImage src={mb.virtualProfile.photoUrl ?? undefined} />
                      <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                        {getInitials(fullName)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-medium">{fullName}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <span className="text-sm font-mono text-muted-foreground">
                    {mb.emailAddress}
                  </span>
                </TableCell>
                <TableCell>
                  <span className="text-sm text-muted-foreground">
                    {mb.domain.name}
                  </span>
                </TableCell>
                <TableCell>
                  <ProviderBadge provider={mb.provider} />
                </TableCell>
                <TableCell>
                  <StatusBadge status={mb.status} />
                </TableCell>
                <TableCell className="text-center">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="inline-flex items-center justify-center">
                        <Checkbox
                          checked={mb.isAdmin}
                          onCheckedChange={(checked) => {
                            onToggleAdmin?.(mb.id, !!checked);
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className="size-5"
                        />
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      {mb.isAdmin ? "Admin account" : "Mark as admin"} on {mb.provider === "GSUITE" ? "Google Workspace" : mb.provider === "MICROSOFT365" ? "Microsoft 365" : mb.provider}
                    </TooltipContent>
                  </Tooltip>
                </TableCell>
                <TableCell className="text-center">
                  {mb.adminConfirmed ? (
                    <div className="inline-flex size-7 items-center justify-center rounded-full bg-emerald-500/10">
                      <IconCircleCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
                    </div>
                  ) : (
                    <div className="inline-flex size-7 items-center justify-center rounded-full bg-amber-500/10">
                      <IconClock className="size-4 text-amber-600 dark:text-amber-400" />
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  {warmup ? (
                    warmup.healthStatus === "UNHEALTHY" ? (
                      <Badge
                        variant="outline"
                        className="text-xs font-medium bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20"
                      >
                        ⚠ {warmup.sequencer.name}
                      </Badge>
                    ) : warmup.healthStatus === "CHECKING" ? (
                      <Badge
                        variant="outline"
                        className="text-xs font-medium bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
                      >
                        🔍 {warmup.sequencer.name}
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className={`text-xs font-medium ${/* v8 ignore next */ WARMUP_STATUS_CONFIG[warmup.warmupStatus]?.bg ?? ""}`}
                      >
                        {warmup.sequencer.name}
                      </Badge>
                    )
                  ) : (
                    <span className="text-xs text-muted-foreground/60">—</span>
                  )}
                </TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 opacity-0 transition-opacity group-hover:opacity-100"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelect(mb.id);
                    }}
                  >
                    <IconChevronRight className="size-4" />
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Card>
  );
}
