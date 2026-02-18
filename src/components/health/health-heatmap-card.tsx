"use client";

import { useMemo } from "react";
import type { HeatmapCell } from "@/types/health.types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { IconLayoutGrid } from "@tabler/icons-react";

function getHeatColor(inboxRate: number): string {
  if (inboxRate >= 0.95) return "bg-emerald-500";
  if (inboxRate >= 0.90) return "bg-emerald-400";
  if (inboxRate >= 0.80) return "bg-amber-400";
  if (inboxRate >= 0.60) return "bg-orange-400";
  return "bg-red-500";
}

interface HealthHeatmapCardProps {
  readonly cells: readonly HeatmapCell[];
}

export function HealthHeatmapCard({ cells }: HealthHeatmapCardProps) {
  const { mailboxes, dates } = useMemo(() => {
    const dateSet = new Set<string>();
    const mbMap = new Map<string, { email: string; data: Map<string, number> }>();

    for (const c of cells) {
      dateSet.add(c.date);
      let entry = mbMap.get(c.mailboxId);
      if (!entry) {
        entry = { email: c.emailAddress, data: new Map() };
        mbMap.set(c.mailboxId, entry);
      }
      entry.data.set(c.date, c.inboxRate);
    }

    return {
      mailboxes: Array.from(mbMap.entries()).map(([id, v]) => ({ id, ...v })),
      dates: Array.from(dateSet).sort(),
    };
  }, [cells]);

  if (mailboxes.length === 0 || dates.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <IconLayoutGrid className="size-4" />
          Inbox Placement Heatmap
          <span className="text-xs font-normal text-muted-foreground">(last 14 days)</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <TooltipProvider delayDuration={100}>
          <table className="text-xs">
            <thead>
              <tr>
                <th className="text-left pr-3 py-1 font-medium text-muted-foreground min-w-[160px]">
                  Mailbox
                </th>
                {dates.map((d) => (
                  <th key={d} className="px-0.5 py-1 font-normal text-muted-foreground">
                    {d.slice(5)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {mailboxes.map((mb) => (
                <tr key={mb.id}>
                  <td className="pr-3 py-0.5 font-medium truncate max-w-[160px]">
                    {mb.email}
                  </td>
                  {dates.map((d) => {
                    const rate = mb.data.get(d);
                    return (
                      <td key={d} className="px-0.5 py-0.5">
                        {rate !== null && rate !== undefined ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div
                                className={`size-4 rounded-sm ${getHeatColor(rate)} cursor-default`}
                              />
                            </TooltipTrigger>
                            <TooltipContent side="top" className="text-xs">
                              {mb.email} — {d}<br />
                              Inbox: {Math.round(rate * 100)}%
                            </TooltipContent>
                          </Tooltip>
                        ) : (
                          <div className="size-4 rounded-sm bg-muted" />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </TooltipProvider>
        <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground">
          <span>Legend:</span>
          <span className="flex items-center gap-1"><div className="size-3 rounded-sm bg-emerald-500" /> 95%+</span>
          <span className="flex items-center gap-1"><div className="size-3 rounded-sm bg-emerald-400" /> 90–95%</span>
          <span className="flex items-center gap-1"><div className="size-3 rounded-sm bg-amber-400" /> 80–90%</span>
          <span className="flex items-center gap-1"><div className="size-3 rounded-sm bg-orange-400" /> 60–80%</span>
          <span className="flex items-center gap-1"><div className="size-3 rounded-sm bg-red-500" /> &lt;60%</span>
        </div>
      </CardContent>
    </Card>
  );
}
