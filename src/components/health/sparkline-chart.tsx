"use client";

import type { SparklinePoint } from "@/types/health.types";
import { Line, LineChart, ResponsiveContainer } from "recharts";

interface SparklineChartProps {
  readonly points: readonly SparklinePoint[];
}

export function SparklineChart({ points }: SparklineChartProps) {
  if (points.length < 2) {
    return <span className="text-muted-foreground text-xs">—</span>;
  }

  const data = points.map((p) => ({
    date: p.date,
    rate: Math.round(p.inboxRate * 100),
  }));

  // Color based on trend: green if last > first, red otherwise
  /* v8 ignore next 2 -- data always has >= 2 elements after length check */
  const first = data[0]?.rate ?? 0;
  const last = data[data.length - 1]?.rate ?? 0;
  const strokeColor = last >= first ? "hsl(142, 71%, 45%)" : "hsl(0, 72%, 51%)";

  return (
    <div className="w-20 h-6">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <Line
            type="monotone"
            dataKey="rate"
            stroke={strokeColor}
            strokeWidth={1.5}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
