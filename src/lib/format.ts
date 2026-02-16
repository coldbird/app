// ─── Date Formatting Utilities ──────────────────────────────────────────

/**
 * Format a date string as a relative time (e.g. "5m ago", "2h ago", "3d ago").
 * Falls back to locale date for anything older than 7 days.
 */
export function formatRelativeDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHrs = Math.floor(diffMin / 60);
  const diffDays = Math.floor(diffHrs / 24);

  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHrs < 24) return `${diffHrs}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

/**
 * Format a date string as a short localized date+time.
 * e.g. "Jan 15, 02:30 PM"
 */
export function formatShortDateTime(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ─── Warmup Age ─────────────────────────────────────────────────────────

/**
 * Compute warmup age label from a warmup start date.
 * Returns null if no warmup date is provided.
 */
export function getWarmupAge(
  warmupStartedAt: string | null,
): { label: string; isWarming: boolean } | null {
  if (!warmupStartedAt) return null;
  const days = Math.floor((Date.now() - new Date(warmupStartedAt).getTime()) / 86_400_000);
  if (days < 14) return { label: `${days}d warmup`, isWarming: true };
  return { label: `${days}d warmup`, isWarming: false };
}
