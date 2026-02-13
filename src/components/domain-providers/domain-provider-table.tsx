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
} from "@tabler/icons-react";
import {
  DOMAIN_PROVIDER_TYPE_CONFIG,
  DOMAIN_PROVIDER_STATUS_CONFIG,
} from "@/lib/ui-constants";
import type { DomainProviderRow } from "@/types";

interface DomainProviderTableProps {
  readonly providers: DomainProviderRow[];
  readonly onRevalidate: (id: string) => void;
  readonly onDelete: (provider: DomainProviderRow) => void;
}

function maskKey(key: string): string {
  if (key.length <= 8) return "••••••••";
  return `${key.slice(0, 4)}••••${key.slice(-4)}`;
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "Never";
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function DomainProviderTable({
  providers,
  onRevalidate,
  onDelete,
}: DomainProviderTableProps) {
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30 hover:bg-muted/30">
            <TableHead className="min-w-[180px]">Name</TableHead>
            <TableHead className="w-32">Provider</TableHead>
            <TableHead className="w-28">Status</TableHead>
            <TableHead className="w-40">API Key</TableHead>
            <TableHead className="w-36">Last Validated</TableHead>
            <TableHead className="w-14 text-right pr-4" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {providers.map((dp) => {
            const typeConfig = DOMAIN_PROVIDER_TYPE_CONFIG[dp.type];
            const statusConfig = DOMAIN_PROVIDER_STATUS_CONFIG[dp.status];
            return (
              <TableRow key={dp.id} className="group">
                <TableCell>
                  <span className="font-medium text-sm">{dp.name}</span>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={`gap-1 ${typeConfig?.bg ?? ""}`}>
                    <span>{typeConfig?.icon ?? "?"}</span>
                    {typeConfig?.label ?? dp.type}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={statusConfig?.bg ?? ""}>
                    {statusConfig?.label ?? dp.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <code className="text-xs text-muted-foreground">{maskKey(dp.apiKey)}</code>
                </TableCell>
                <TableCell>
                  <span className="text-sm text-muted-foreground">
                    {formatDate(dp.lastValidatedAt)}
                  </span>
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
                      <DropdownMenuItem onClick={() => onRevalidate(dp.id)}>
                        <IconRefresh className="mr-2 size-4" />
                        Revalidate
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => onDelete(dp)}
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
