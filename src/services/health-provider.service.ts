import type { ProviderMetrics } from "@/types/health.types";
import  { type ProviderComparisonFilters, getProviderMetrics } from "@/repositories/health-provider.repository";

// ─── Provider Comparison Service ────────────────────────────────────────
// Compares health metrics across sequencer providers for a user.

export async function getProviderComparison(
  userId: string,
  filters: ProviderComparisonFilters = {},
): Promise<readonly ProviderMetrics[]> {
  const rows = await getProviderMetrics(userId, filters);

  return rows.map((r) => {
    const totalSent = Number(r.total_sent);
    const totalReplied = Number(r.total_replied);
    return {
      provider: r.provider,
      mailboxCount: Number(r.mailbox_count),
      avgInboxRate: r.avg_inbox_rate ? Math.round(r.avg_inbox_rate * 10000) / 10000 : 0,
      avgSpamRate: r.avg_spam_rate ? Math.round(r.avg_spam_rate * 10000) / 10000 : 0,
      avgHealthScore: r.avg_health_score ? Math.round(r.avg_health_score * 10000) / 10000 : 0,
      totalSent,
      totalReplied,
      replyRate: totalSent > 0 ? Math.round((totalReplied / totalSent) * 10000) / 10000 : 0,
      avgWarmupScore: r.avg_warmup_score !== null && r.avg_warmup_score !== undefined ? Math.round(r.avg_warmup_score * 100) / 100 : null,
      degradedCount: Number(r.degraded_count),
    };
  });
}
