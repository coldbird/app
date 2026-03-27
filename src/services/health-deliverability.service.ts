import type { EspDeliverabilityData, EspDeliverabilityFilters } from "@/types/health.types";
import {
  getEspPlacementMatrix,
  getReceivingEspBreakdown,
  getMailboxProviderTrends,
} from "@/repositories/health-deliverability.repository";

// ─── ESP Deliverability Service ─────────────────────────────────────────
// Orchestrates all deliverability queries and maps DB rows to typed output.

export async function getEspDeliverabilityData(
  userId: string,
  filters: EspDeliverabilityFilters = {},
): Promise<EspDeliverabilityData> {
  const [matrixRows, breakdownRows, trendRows] = await Promise.all([
    getEspPlacementMatrix(userId, filters),
    getReceivingEspBreakdown(userId, filters),
    getMailboxProviderTrends(userId, filters),
  ]);

  const placementMatrix = matrixRows.map((r) => {
    const total = Number(r.total_count);
    const inbox = Number(r.inbox_count);
    const spam = Number(r.spam_count);
    const promo = Number(r.promo_count);
    return {
      sendingProvider: r.sending_provider,
      receivingEsp: r.receiving_esp,
      inboxRate: total > 0 ? Math.round((inbox / total) * 10000) / 10000 : 0,
      spamRate: total > 0 ? Math.round((spam / total) * 10000) / 10000 : 0,
      promotionsRate: total > 0 ? Math.round((promo / total) * 10000) / 10000 : 0,
      testCount: total,
    };
  });

  const receivingBreakdown = breakdownRows.map((r) => {
    const total = Number(r.total_count);
    const inbox = Number(r.inbox_count);
    return {
      esp: r.esp,
      inboxCount: inbox,
      spamCount: Number(r.spam_count),
      promotionsCount: Number(r.promo_count),
      otherCount: Number(r.other_count),
      totalCount: total,
      inboxRate: total > 0 ? Math.round((inbox / total) * 10000) / 10000 : 0,
    };
  });

  const providerTrends = trendRows.map((r) => ({
    /* v8 ignore next -- split("T") always produces at least one element */
    date: r.date.toISOString().split("T")[0] ?? "",
    provider: r.provider,
    avgInboxRate: r.avg_inbox_rate ? Math.round(r.avg_inbox_rate * 10000) / 10000 : 0,
    avgSpamRate: r.avg_spam_rate ? Math.round(r.avg_spam_rate * 10000) / 10000 : 0,
    mailboxCount: Number(r.mailbox_count),
  }));

  return { placementMatrix, receivingBreakdown, providerTrends };
}
