import type { HealthSettingsData, ComputedMailboxHealth } from "@/types/health.types";
import type { WarmupAnalyticsEntry, ProviderAccountInfo } from "@/services/sequencer-providers/types";
import { getDomainMailboxCounts } from "@/repositories/health-check.repository";
import { bulkUpdateDomainHealthFields } from "@/repositories/health.repository";

// ─── Constants (defaults when no user settings exist) ───────────────────

export const HEALTH_CONSTANTS = {
  INBOX_RATE_THRESHOLD: 0.90,
  DOMAIN_DEGRADED_RATIO: 0.75,
  CHECK_INTERVAL_HOURS: 6,
  ANALYTICS_LOOKBACK_DAYS: 7,
  MIN_SENT_FOR_EVALUATION: 10,
} as const;

// ─── Types ──────────────────────────────────────────────────────────────

interface UserThresholds {
  readonly inboxRateThreshold: number;
  readonly domainDegradationRatio: number;
  readonly autoSuspend: boolean;
}

// ─── Helpers ────────────────────────────────────────────────────────────

function mapAccountStatus(status: number): string {
  if (status === 1) return "active";
  if (status === -1) return "disabled";
  if (status === -2) return "banned";
  return "unknown";
}

export function resolveThresholds(
  settingsMap: Map<string, HealthSettingsData>,
  userId: string,
): UserThresholds {
  const settings = settingsMap.get(userId);
  return {
    inboxRateThreshold: settings?.inboxRateThreshold ?? HEALTH_CONSTANTS.INBOX_RATE_THRESHOLD,
    domainDegradationRatio: settings?.domainDegradationRatio ?? HEALTH_CONSTANTS.DOMAIN_DEGRADED_RATIO,
    autoSuspend: settings?.autoSuspend ?? false,
  };
}

// ─── Mailbox Health Computation ─────────────────────────────────────────

/**
 * Compute health metrics for a single mailbox from analytics entries.
 * When no data or insufficient send volume exists, the mailbox is treated as healthy.
 */
export function computeMailboxHealth(
  mailboxId: string,
  email: string,
  domainId: string,
  userId: string,
  wasDegraded: boolean,
  existingDegradedAt: Date | null,
  entries: WarmupAnalyticsEntry[],
  thresholds: ReturnType<typeof resolveThresholds>,
  now: Date,
  accountInfo: ProviderAccountInfo | null,
): ComputedMailboxHealth {
  const cutoff = new Date(now.getTime());
  cutoff.setDate(cutoff.getDate() - HEALTH_CONSTANTS.ANALYTICS_LOOKBACK_DAYS);

  const recentEntries = entries.filter((e) => new Date(e.date) >= cutoff);
  const totalSent = recentEntries.reduce((sum, e) => sum + e.sent, 0);
  const totalInbox = recentEntries.reduce((sum, e) => sum + e.landed_inbox, 0);
  const totalSpam = recentEntries.reduce((sum, e) => sum + e.landed_spam, 0);
  const totalReplied = recentEntries.reduce((sum, e) => sum + e.replied, 0);

  // Not enough data to evaluate — treat as healthy (cannot prove degradation)
  if (totalSent < HEALTH_CONSTANTS.MIN_SENT_FOR_EVALUATION) {
    return {
      mailboxId, email, domainId, userId,
      totalSent, totalInbox, totalSpam, totalReplied,
      inboxRate: 1, spamRate: 0, healthScore: 1,
      isDegraded: false, wasDegraded,
      degradedAt: null,
      warmupScore: accountInfo?.warmup_score ?? null,
      dailyLimit: accountInfo?.daily_limit ?? null,
      accountStatus: accountInfo ? mapAccountStatus(accountInfo.status) : null,
    };
  }

  const totalDelivered = totalInbox + totalSpam;
  const inboxRate = totalDelivered > 0 ? totalInbox / totalDelivered : 1;
  const spamRate = totalDelivered > 0 ? totalSpam / totalDelivered : 0;
  const healthScore = Math.round(inboxRate * 10000) / 10000;
  const isDegraded = inboxRate < thresholds.inboxRateThreshold;

  return {
    mailboxId,
    email,
    domainId,
    userId,
    totalSent,
    totalInbox,
    totalSpam,
    totalReplied,
    inboxRate,
    spamRate,
    healthScore,
    isDegraded,
    wasDegraded,
    degradedAt: isDegraded ? (wasDegraded ? existingDegradedAt : now) : null,
    warmupScore: accountInfo?.warmup_score ?? null,
    dailyLimit: accountInfo?.daily_limit ?? null,
    accountStatus: accountInfo ? mapAccountStatus(accountInfo.status) : null,
  };
}

// ─── Domain Health Recomputation ────────────────────────────────────────

export async function recomputeDomainHealth(
  domainIds: string[],
  settingsMap?: Map<string, HealthSettingsData>,
  domainUserMap?: Map<string, string>,
): Promise<void> {
  if (domainIds.length === 0) return;

  const counts = await getDomainMailboxCounts(domainIds);
  const domainAgg = new Map<string, { total: number; degraded: number }>();

  for (const domainId of domainIds) {
    domainAgg.set(domainId, { total: 0, degraded: 0 });
  }

  for (const c of counts) {
    const agg = domainAgg.get(c.domainId);
    if (!agg) continue;
    agg.total += c.count;
    if (c.isDegraded) agg.degraded += c.count;
  }

  const domainUpdates: Array<{
    domainId: string;
    isDegraded: boolean;
    degradedMailboxCount: number;
    totalActiveMailboxCount: number;
  }> = [];

  for (const [domainId, agg] of domainAgg) {
    let degradationRatio: number = HEALTH_CONSTANTS.DOMAIN_DEGRADED_RATIO;
    if (settingsMap && domainUserMap) {
      const userId = domainUserMap.get(domainId);
      if (userId) {
        const thresholds = resolveThresholds(settingsMap, userId);
        degradationRatio = thresholds.domainDegradationRatio;
      }
    }

    const ratio = agg.total > 0 ? agg.degraded / agg.total : 0;
    domainUpdates.push({
      domainId,
      isDegraded: ratio > degradationRatio,
      degradedMailboxCount: agg.degraded,
      totalActiveMailboxCount: agg.total,
    });
  }

  await bulkUpdateDomainHealthFields(domainUpdates);
}
