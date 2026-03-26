"use client";

import { cn } from "@/lib/utils";
import type { SpamTestDaySummary } from "@/types";

interface SpamTestDaySummaryProps {
  readonly summary: SpamTestDaySummary;
  readonly selected?: boolean;
  readonly onClick?: () => void;
}

export function SpamTestDaySummaryCard({ summary, selected, onClick }: SpamTestDaySummaryProps) {
  const hasData = summary.totalCount > 0;
  const inboxPct = hasData ? Math.round(summary.inboxRate * 100) : null;

  const bgColor = !hasData
    ? "bg-muted/40 border-border"
    : inboxPct !== null && inboxPct >= 80
      ? "bg-green-50 border-green-200"
      : inboxPct !== null && inboxPct >= 50
        ? "bg-yellow-50 border-yellow-200"
        : "bg-red-50 border-red-200";

  return (
    <button
      className={cn(
        "flex flex-col items-center gap-1 rounded-lg border px-3 py-2 text-left transition-shadow hover:shadow-sm",
        bgColor,
        selected && "ring-2 ring-primary ring-offset-1",
        !hasData && "cursor-default",
        hasData && "cursor-pointer",
      )}
      onClick={hasData ? onClick : undefined}
      disabled={!hasData}
    >
      <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
        {new Date(summary.date).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
      </span>
      {hasData ? (
        <>
          <span className={cn("text-lg font-bold", inboxPct !== null && inboxPct >= 80 ? "text-green-700" : inboxPct !== null && inboxPct >= 50 ? "text-yellow-700" : "text-red-700")}>
            {inboxPct}%
          </span>
          <span className="text-[10px] text-muted-foreground">
            {summary.inboxCount}/{summary.totalCount} inbox
          </span>
          {summary.spamCount > 0 && (
            <span className="text-[10px] text-red-600">{summary.spamCount} spam</span>
          )}
        </>
      ) : (
        <span className="text-xs text-muted-foreground">No test</span>
      )}
    </button>
  );
}
