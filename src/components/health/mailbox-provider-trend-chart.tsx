"use client";

import type { MailboxProviderTrend } from "@/types/health.types";
import { LineChart, Line, XAxis, YAxis, CartesianGrid } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { IconTrendingUp } from "@tabler/icons-react";

const PROVIDER_COLORS: Record<string, string> = {
  GSUITE: "hsl(220, 70%, 55%)",
  MICROSOFT365: "hsl(174, 60%, 45%)",
  SMTP: "hsl(220, 9%, 55%)",
};

const PROVIDER_LABELS: Record<string, string> = {
  GSUITE: "GSuite",
  MICROSOFT365: "Microsoft 365",
  SMTP: "SMTP",
};

interface MailboxProviderTrendChartProps {
  readonly data: readonly MailboxProviderTrend[];
}

export function MailboxProviderTrendChart({ data }: MailboxProviderTrendChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <IconTrendingUp className="size-8 text-muted-foreground/50 mb-2" />
        <p className="text-sm font-medium">No provider trend data</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          Health data will appear once mailboxes are sending
        </p>
      </div>
    );
  }

  // Pivot data: from flat rows to { date, GSUITE, MICROSOFT365, SMTP }
  const providers = [...new Set(data.map((d) => d.provider))];
  const dateMap = new Map<string, Record<string, string | number>>();

  for (const row of data) {
    const entry = dateMap.get(row.date) ?? { date: row.date };
    entry[row.provider] = Math.round(row.avgInboxRate * 10000) / 100;
    dateMap.set(row.date, entry);
  }

  const chartData = [...dateMap.values()].sort((a, b) =>
    String(a.date).localeCompare(String(b.date)),
  );

  const chartConfig = Object.fromEntries(
    providers.map((p) => [p, { label: PROVIDER_LABELS[p] ?? p, color: PROVIDER_COLORS[p] ?? "hsl(220, 9%, 55%)" }]),
  ) satisfies ChartConfig;

  return (
    <ChartContainer config={chartConfig} className="h-[300px] w-full">
      <LineChart data={chartData} margin={{ top: 4, right: 12, bottom: 4, left: 4 }}>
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
          width={44}
          unit="%"
          domain={[0, 100]}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        {providers.map((provider) => (
          <Line
            key={provider}
            type="monotone"
            dataKey={provider}
            stroke={`var(--color-${provider})`}
            strokeWidth={2}
            dot={false}
            connectNulls
          />
        ))}
      </LineChart>
    </ChartContainer>
  );
}
