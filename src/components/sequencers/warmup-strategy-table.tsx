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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  IconDotsVertical,
  IconTrash,
  IconWorld,
  IconUsers,
} from "@tabler/icons-react";
import type { WarmupStrategyRow } from "@/types";

interface WarmupStrategyTableProps {
  readonly strategies: WarmupStrategyRow[];
  readonly onDelete: (strategy: WarmupStrategyRow) => void;
}

export function WarmupStrategyTable({ strategies, onDelete }: WarmupStrategyTableProps) {
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30 hover:bg-muted/30">
            <TableHead className="min-w-[180px]">Name</TableHead>
            <TableHead className="w-28">Scope</TableHead>
            <TableHead className="w-36">Initial Phase</TableHead>
            <TableHead className="w-36">Post Phase</TableHead>
            <TableHead className="w-48">Advanced</TableHead>
            <TableHead className="w-14 text-right pr-4" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {strategies.map((s) => (
            <TableRow key={s.id} className="group">
              <TableCell>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm">{s.name}</span>
                  {s.isDefault && (
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                      Default
                    </Badge>
                  )}
                </div>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  {!s.customerId ? (
                    <>
                      <IconWorld className="size-3.5 shrink-0" />
                      Global
                    </>
                  ) : (
                    <>
                      <IconUsers className="size-3.5 shrink-0" />
                      <span className="truncate">{s.customer?.name ?? "—"}</span>
                    </>
                  )}
                </div>
              </TableCell>
              <TableCell>
                <div className="text-xs text-muted-foreground space-y-0.5">
                  <div>{s.initialDays}d / {s.initialDailyLimit}/day</div>
                  <div>Increase: {s.initialIncreasePerDay ? "On" : "Off"}</div>
                </div>
              </TableCell>
              <TableCell>
                <div className="text-xs text-muted-foreground space-y-0.5">
                  <div>{s.postInitialDailyLimit}/day</div>
                  <div>Increase: {s.postInitialIncreasePerDay ? "On" : "Off"}</div>
                </div>
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-1">
                  <Badge variant="outline" className="text-[10px]">
                    Open {s.openRate}%
                  </Badge>
                  <Badge variant="outline" className="text-[10px]">
                    Spam {s.spamProtection}%
                  </Badge>
                  <Badge variant="outline" className="text-[10px]">
                    Important {s.markImportant}%
                  </Badge>
                </div>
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
                    <DropdownMenuItem
                      onClick={() => onDelete(s)}
                      className="text-red-600 focus:text-red-600"
                    >
                      <IconTrash className="mr-2 size-4" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
