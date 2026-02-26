"use client";

import type { HealthAnalyticsPoint } from "@/types/health.types";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { IconChartAreaLine } from "@tabler/icons-react";

const chartConfig = {
  sent: { label: "Warmup Emails", color: "hsl(220, 70%, 55%)" },
  landedInbox: { label: "To Inbox", color: "hsl(142, 71%, 45%)" },
  landedSpam: { label: "To Spam", color: "hsl(0, 72%, 51%)" },
  replied: { label: "Replies", color: "hsl(38, 92%, 50%)" },
} satisfies ChartConfig;

const EXAMPLE_POINTS: HealthAnalyticsPoint[] = [
  [85,72,7,11],[92,80,5,14],[110,95,8,18],[105,90,6,16],[98,84,7,13],
  [115,99,9,19],[120,104,8,21],[108,93,7,17],[95,82,6,12],[102,88,5,15],
  [118,102,8,20],[125,108,9,22],[112,96,7,18],[100,86,6,14],
].map(([sent, inbox, spam, replied], i) => ({
  date: `2026-02-${String(i + 1).padStart(2, "0")}`,
  /* v8 ignore start -- destructured values always defined from literal data */
  sent: sent ?? 0,
  landedInbox: inbox ?? 0,
  landedSpam: spam ?? 0,
  replied: replied ?? 0,
  /* v8 ignore stop */
  inboxRate: 0.87,
  spamRate: 0.07,
  healthScore: 0.88,
  mailboxCount: 10,
  warmupScore: null,
  dailyLimit: null,
}));

interface HealthAnalyticsChartProps {
  readonly points: readonly HealthAnalyticsPoint[];
}

export function HealthAnalyticsChart({ points }: HealthAnalyticsChartProps) {
  const isEmpty = points.length === 0;
  const chartData = isEmpty ? EXAMPLE_POINTS : [...points];

  return (
    <div className="relative">
      {isEmpty && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center rounded-lg">
          <IconChartAreaLine className="size-8 text-muted-foreground/60 mb-2" />
          <p className="text-sm font-medium">No analytics data yet</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Run a health check to start collecting data
          </p>
        </div>
      )}
      <div className={isEmpty ? "select-none pointer-events-none" : ""}>
        <ChartContainer config={chartConfig} className="h-[300px] w-full">
          <AreaChart data={chartData} margin={{ top: 4, right: 12, bottom: 4, left: 4 }}>
            <defs>
              {Object.keys(chartConfig).map((key) => (
                <linearGradient key={key} id={`fill-${key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={`var(--color-${key})`} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={`var(--color-${key})`} stopOpacity={0} />
                </linearGradient>
              ))}
              {isEmpty && (
                <filter id="blur-areas">
                  <feGaussianBlur stdDeviation="3" />
                </filter>
              )}
            </defs>
            <CartesianGrid vertical={false} className={isEmpty ? "opacity-40" : ""} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={(val: string) => {
                const d = new Date(val);
                return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
              }}
              label={{ value: "Date", position: "insideBottomRight", offset: -4, className: "fill-muted-foreground text-xs" }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              width={44}
              label={{ value: "Emails", angle: -90, position: "insideLeft", offset: 8, className: "fill-muted-foreground text-xs" }}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            {Object.keys(chartConfig).map((key) => (
              <Area
                key={key}
                type="monotone"
                dataKey={key}
                stroke={`var(--color-${key})`}
                fill={`url(#fill-${key})`}
                strokeWidth={2}
                style={isEmpty ? { filter: "url(#blur-areas)", opacity: 0.4 } : undefined}
              />
            ))}
          </AreaChart>
        </ChartContainer>
      </div>
    </div>
  );
}
