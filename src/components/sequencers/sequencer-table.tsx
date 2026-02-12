"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  IconDotsVertical,
  IconRefresh,
  IconTrash,
  IconWorld,
  IconUsers,
} from "@tabler/icons-react";
import { SEQUENCER_TYPE_CONFIG, SEQUENCER_STATUS_CONFIG } from "@/lib/ui-constants";
import type { SequencerRow } from "@/types";

interface SequencerTableProps {
  readonly sequencers: SequencerRow[];
  readonly onRevalidate: (id: string) => void;
  readonly onDelete: (sequencer: SequencerRow) => void;
  readonly isPending: boolean;
}

function maskApiKey(key: string): string {
  if (key.length <= 8) return "••••••••";
  return `••••${key.slice(-4)}`;
}

export function SequencerTable({
  sequencers,
  onRevalidate,
  onDelete,
}: SequencerTableProps) {
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30 hover:bg-muted/30">
            <TableHead className="min-w-[180px]">Name</TableHead>
            <TableHead className="w-32">Provider</TableHead>
            <TableHead className="w-28">Scope</TableHead>
            <TableHead className="w-28">Status</TableHead>
            <TableHead className="w-32">API Key</TableHead>
            <TableHead className="w-24 text-center">Mailboxes</TableHead>
            <TableHead className="w-14 text-right pr-4" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {sequencers.map((seq) => {
            const typeConfig = SEQUENCER_TYPE_CONFIG[seq.type];
            const statusConfig = SEQUENCER_STATUS_CONFIG[seq.status];
            return (
              <TableRow key={seq.id} className="group">
                <TableCell>
                  <span className="font-medium text-sm">{seq.name}</span>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={`gap-1 ${typeConfig?.bg ?? ""}`}>
                    <span>{typeConfig?.icon ?? "?"}</span>
                    {typeConfig?.label ?? seq.type}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    {seq.isGlobal ? (
                      <>
                        <IconWorld className="size-3.5 shrink-0" />
                        Global
                      </>
                    ) : (
                      <>
                        <IconUsers className="size-3.5 shrink-0" />
                        <span className="truncate">{seq.customer?.name ?? "—"}</span>
                      </>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={statusConfig?.bg ?? ""}>
                    {statusConfig?.label ?? seq.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <code className="text-xs text-muted-foreground">{maskApiKey(seq.id)}</code>
                </TableCell>
                <TableCell className="text-center">
                  <span className="text-sm font-medium">{seq._count.sequencerMailboxes}</span>
                </TableCell>
                <TableCell className="pr-4">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 opacity-0 group-hover:opacity-100 data-[state=open]:opacity-100 transition-opacity"
                      >
                        <IconDotsVertical className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuItem onClick={() => onRevalidate(seq.id)}>
                        <IconRefresh className="mr-2 size-4" />
                        Revalidate Key
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => onDelete(seq)}
                        className="text-red-600 focus:text-red-600"
                      >
                        <IconTrash className="mr-2 size-4" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
