"use client";

import type { ReceivingEspBreakdown as BreakdownItem } from "@/types/health.types";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { IconMailQuestion } from "@tabler/icons-react";

const chartConfig = {
  inboxCount: { label: "Inbox", color: "hsl(142, 71%, 45%)" },
  spamCount: { label: "Spam", color: "hsl(0, 72%, 51%)" },
  promotionsCount: { label: "Promotions", color: "hsl(38, 92%, 50%)" },
  otherCount: { label: "Other", color: "hsl(220, 9%, 46%)" },
} satisfies ChartConfig;

interface ReceivingEspBreakdownChartProps {
  readonly data: readonly BreakdownItem[];
}

export function ReceivingEspBreakdownChart({ data }: ReceivingEspBreakdownChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <IconMailQuestion className="size-8 text-muted-foreground/50 mb-2" />
        <p className="text-sm font-medium">No receiving ESP data</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          Run spam tests to see how each provider treats your emails
        </p>
      </div>
    );
  }

  const chartData = data.map((d) => ({
    esp: d.esp,
    inboxCount: d.inboxCount,
    spamCount: d.spamCount,
    promotionsCount: d.promotionsCount,
    otherCount: d.otherCount,
  }));

  return (
    <ChartContainer config={chartConfig} className="h-[300px] w-full">
      <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 12, bottom: 4, left: 4 }}>
        <CartesianGrid horizontal={false} />
        <XAxis type="number" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis
          type="category"
          dataKey="esp"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          width={120}
          className="text-xs"
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="inboxCount" stackId="placement" fill="var(--color-inboxCount)" radius={[0, 0, 0, 0]} />
        <Bar dataKey="spamCount" stackId="placement" fill="var(--color-spamCount)" />
        <Bar dataKey="promotionsCount" stackId="placement" fill="var(--color-promotionsCount)" />
        <Bar dataKey="otherCount" stackId="placement" fill="var(--color-otherCount)" radius={[0, 4, 4, 0]} />
      </BarChart>
    </ChartContainer>
  );
}
