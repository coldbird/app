"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface HealthScoreBadgeProps {
  readonly score: number | null;
  readonly showPercentage?: boolean;
  readonly size?: "sm" | "default";
}

export function HealthScoreBadge({ score, showPercentage = true, size = "default" }: HealthScoreBadgeProps) {
  if (score === null || score === undefined) {
    return (
      <Badge variant="outline" className={cn(size === "sm" && "text-xs px-1.5 py-0")}>
        No data
      </Badge>
    );
  }

  const percentage = Math.round(score * 100);
  const label = showPercentage ? `${percentage}%` : getLabel(percentage);

  if (percentage >= 90) {
    return (
      <Badge
        className={cn(
          "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
          size === "sm" && "text-xs px-1.5 py-0",
        )}
      >
        {label}
      </Badge>
    );
  }

  if (percentage >= 85) {
    return (
      <Badge
        className={cn(
          "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
          size === "sm" && "text-xs px-1.5 py-0",
        )}
      >
        {label}
      </Badge>
    );
  }

  return (
    <Badge
      className={cn(
        "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
        size === "sm" && "text-xs px-1.5 py-0",
      )}
    >
      {label}
    </Badge>
  );
}

function getLabel(percentage: number): string {
  if (percentage >= 90) return "Healthy";
  if (percentage >= 85) return "Warning";
  return "Degraded";
}
