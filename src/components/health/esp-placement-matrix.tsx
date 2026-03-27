"use client";

import type { EspPlacementCell } from "@/types/health.types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { IconGrid3x3 } from "@tabler/icons-react";

const PROVIDER_LABELS: Record<string, string> = {
  GSUITE: "GSuite",
  MICROSOFT365: "Microsoft 365",
  SMTP: "SMTP",
};

function formatProvider(provider: string): string {
  return PROVIDER_LABELS[provider] ?? provider;
}

function rateColor(rate: number): string {
  if (rate >= 0.8) return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300";
  if (rate >= 0.6) return "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300";
  return "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300";
}

interface EspPlacementMatrixProps {
  readonly data: readonly EspPlacementCell[];
}

export function EspPlacementMatrix({ data }: EspPlacementMatrixProps) {
  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <IconGrid3x3 className="size-8 text-muted-foreground/50 mb-2" />
        <p className="text-sm font-medium">No spam test data yet</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          Run spam tests to see inbox placement by ESP
        </p>
      </div>
    );
  }

  // Build unique rows (sending providers) and columns (receiving ESPs)
  const sendingProviders = [...new Set(data.map((d) => d.sendingProvider))];
  const receivingEsps = [...new Set(data.map((d) => d.receivingEsp))];

  // Create lookup map
  const cellMap = new Map<string, EspPlacementCell>();
  for (const cell of data) {
    cellMap.set(`${cell.sendingProvider}|${cell.receivingEsp}`, cell);
  }

  return (
    <TooltipProvider>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[120px]">Sending ESP</TableHead>
            {receivingEsps.map((esp) => (
              <TableHead key={esp} className="text-center text-xs">
                {esp}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {sendingProviders.map((provider) => (
            <TableRow key={provider}>
              <TableCell className="font-medium text-sm">
                {formatProvider(provider)}
              </TableCell>
              {receivingEsps.map((esp) => {
                const cell = cellMap.get(`${provider}|${esp}`);
                if (!cell) {
                  return (
                    <TableCell key={esp} className="text-center text-xs text-muted-foreground">
                      —
                    </TableCell>
                  );
                }
                return (
                  <TableCell key={esp} className="text-center p-1">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className={`inline-block rounded px-2 py-1 text-xs font-semibold ${rateColor(cell.inboxRate)}`}>
                          {(cell.inboxRate * 100).toFixed(0)}%
                        </span>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="text-xs">
                        <div className="space-y-0.5">
                          <div>Inbox: {(cell.inboxRate * 100).toFixed(1)}%</div>
                          <div>Spam: {(cell.spamRate * 100).toFixed(1)}%</div>
                          <div>Promos: {(cell.promotionsRate * 100).toFixed(1)}%</div>
                          <div className="text-muted-foreground">{cell.testCount} results</div>
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TooltipProvider>
  );
}
