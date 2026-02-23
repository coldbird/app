"use client";

import type { HealthAnalyticsPoint } from "@/types/health.types";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

const ratesConfig = {
  inboxRate: { label: "Inbox Rate", color: "hsl(142, 71%, 45%)" },
  spamRate: { label: "Spam Rate", color: "hsl(0, 72%, 51%)" },
  replyRate: { label: "Reply Rate", color: "hsl(262, 83%, 58%)" },
} satisfies ChartConfig;

interface HealthRatesChartProps {
  readonly points: readonly HealthAnalyticsPoint[];
}

export function HealthRatesChart({ points }: HealthRatesChartProps) {
  if (points.length === 0) {
    return (
      <div className="flex items-center justify-center h-[300px] text-sm text-muted-foreground">
        No rate data available yet.
      </div>
    );
  }

  // Compute reply rate (replied / sent) and format as percentages
  const chartData = points.map((p) => ({
    date: p.date,
    inboxRate: Math.round(p.inboxRate * 100 * 100) / 100,
    spamRate: Math.round(p.spamRate * 100 * 100) / 100,
    replyRate: p.sent > 0 ? Math.round((p.replied / p.sent) * 100 * 100) / 100 : 0,
  }));

  return (
    <ChartContainer config={ratesConfig} className="h-[300px] w-full">
      <AreaChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id="fillInboxRate" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--color-inboxRate)" stopOpacity={0.3} />
            <stop offset="95%" stopColor="var(--color-inboxRate)" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="fillSpamRate" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--color-spamRate)" stopOpacity={0.3} />
            <stop offset="95%" stopColor="var(--color-spamRate)" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="fillReplyRate" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--color-replyRate)" stopOpacity={0.3} />
            <stop offset="95%" stopColor="var(--color-replyRate)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tickFormatter={(val: string) => {
            const d = new Date(val);
            return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
          }}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          width={40}
          tickFormatter={(v: number) => `${v}%`}
          domain={[0, 100]}
        />
        <ChartTooltip
          content={
            <ChartTooltipContent
              formatter={/* v8 ignore next */ (value) => `${value}%`}
            />
          }
        />
        <Area
          type="monotone"
          dataKey="inboxRate"
          stroke="var(--color-inboxRate)"
          fill="url(#fillInboxRate)"
          strokeWidth={2}
        />
        <Area
          type="monotone"
          dataKey="spamRate"
          stroke="var(--color-spamRate)"
          fill="url(#fillSpamRate)"
          strokeWidth={2}
        />
        <Area
          type="monotone"
          dataKey="replyRate"
          stroke="var(--color-replyRate)"
          fill="url(#fillReplyRate)"
          strokeWidth={2}
        />
      </AreaChart>
    </ChartContainer>
  );
}
