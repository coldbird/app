"use client";

import type { HealthAnalyticsPoint, HealthAnalyticsTrends, HealthTrend } from "@/types/health.types";
import {
  IconMail,
  IconInbox,
  IconAlertTriangle,
  IconPercentage,
  IconMessageReply,
  IconTrendingUp,
  IconTrendingDown,
  IconMinus,
} from "@tabler/icons-react";

interface HealthAnalyticsMetricsProps {
  readonly points: readonly HealthAnalyticsPoint[];
  readonly trends: HealthAnalyticsTrends | null;
}

export function HealthAnalyticsMetrics({ points, trends }: HealthAnalyticsMetricsProps) {
  if (points.length === 0) return null;

  const totals = points.reduce(
    (acc, p) => ({
      sent: acc.sent + p.sent,
      inbox: acc.inbox + p.landedInbox,
      spam: acc.spam + p.landedSpam,
      replied: acc.replied + p.replied,
    }),
    { sent: 0, inbox: 0, spam: 0, replied: 0 },
  );

  const avgInboxRate = points.reduce((s, p) => s + p.inboxRate, 0) / points.length;
  const replyRate = totals.sent > 0 ? totals.replied / totals.sent : 0;

  const metrics = [
    { label: "Warmup Emails", value: totals.sent.toLocaleString(), icon: IconMail, color: "text-blue-600", trend: trends?.sentVolume ?? null, invertColor: false },
    { label: "To Inbox", value: totals.inbox.toLocaleString(), icon: IconInbox, color: "text-emerald-600", trend: trends?.inboxRate ?? null, invertColor: false },
    { label: "To Spam", value: totals.spam.toLocaleString(), icon: IconAlertTriangle, color: "text-red-600", trend: trends?.spamRate ?? null, invertColor: true },
    { label: "Inbox Rate", value: `${(avgInboxRate * 100).toFixed(1)}%`, icon: IconPercentage, color: "text-purple-600", trend: trends?.inboxRate ?? null, invertColor: false },
    { label: "Reply Rate", value: `${(replyRate * 100).toFixed(1)}%`, icon: IconMessageReply, color: "text-amber-600", trend: trends?.replyRate ?? null, invertColor: false },
  ] as const;

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {metrics.map((m) => (
        <div key={m.label} className="rounded-lg border bg-card p-3 space-y-1">
          <div className="flex items-center gap-1.5">
            <m.icon className={`size-3.5 ${m.color}`} />
            <span className="text-xs text-muted-foreground">{m.label}</span>
          </div>
          <div className="flex items-end gap-2">
            <p className="text-lg font-semibold">{m.value}</p>
            <TrendIndicator trend={m.trend} invertColor={m.invertColor} />
          </div>
        </div>
      ))}
    </div>
  );
}

function TrendIndicator({
  trend,
  invertColor,
}: {
  readonly trend: HealthTrend | null;
  readonly invertColor: boolean;
}) {
  if (!trend || trend.direction === "flat") {
    if (trend?.direction === "flat") {
      return <IconMinus className="size-3 text-muted-foreground" />;
    }
    return null;
  }

  const isUp = trend.direction === "up";
  // For spam, up is bad (red) and down is good (green)
  const isPositive = invertColor ? !isUp : isUp;
  const colorClass = isPositive ? "text-emerald-600" : "text-red-600";
  const Icon = isUp ? IconTrendingUp : IconTrendingDown;

  return (
    <span className={`flex items-center gap-0.5 text-xs font-medium ${colorClass}`}>
      <Icon className="size-3" />
      {Math.abs(trend.delta)}%
    </span>
  );
}
