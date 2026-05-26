import type { HealthSettingsData, ComputedMailboxHealth, SpamTestInboxData } from "@/types/health.types";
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
  MIN_SPAM_TESTS_FOR_EVALUATION: 2,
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
 * Compute health metrics for a single mailbox from warmup + spam test data.
 * Spam test results take PRIORITY when sufficient tests exist (≥ MIN_SPAM_TESTS_FOR_EVALUATION).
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
  spamTestData?: SpamTestInboxData | null,
): ComputedMailboxHealth {
  const cutoff = new Date(now.getTime());
  cutoff.setDate(cutoff.getDate() - HEALTH_CONSTANTS.ANALYTICS_LOOKBACK_DAYS);

  const recentEntries = entries.filter((e) => new Date(e.date) >= cutoff);
  const totalSent = recentEntries.reduce((sum, e) => sum + e.sent, 0);
  const totalInbox = recentEntries.reduce((sum, e) => sum + e.landed_inbox, 0);
  const totalSpam = recentEntries.reduce((sum, e) => sum + e.landed_spam, 0);
  const totalReplied = recentEntries.reduce((sum, e) => sum + e.replied, 0);

  const hasWarmupData = totalSent >= HEALTH_CONSTANTS.MIN_SENT_FOR_EVALUATION;
  const hasSpamData = !!(spamTestData && spamTestData.testCount >= HEALTH_CONSTANTS.MIN_SPAM_TESTS_FOR_EVALUATION);

  // Not enough data from either source — treat as healthy
  if (!hasWarmupData && !hasSpamData) {
    return {
      mailboxId, email, domainId, userId,
      totalSent, totalInbox, totalSpam, totalReplied,
      inboxRate: 1, spamRate: 0, healthScore: 1,
      isDegraded: false, wasDegraded,
      degradedAt: null,
      degradationReason: null,
      warmupScore: accountInfo?.warmup_score ?? null,
      dailyLimit: accountInfo?.daily_limit ?? null,
      accountStatus: accountInfo ? mapAccountStatus(accountInfo.status) : null,
    };
  }

  // Compute warmup-based rates
  const totalDelivered = totalInbox + totalSpam;
  const warmupInboxRate = hasWarmupData
    ? (totalDelivered > 0 ? totalInbox / totalDelivered : 1)
    : null;
  const spamRate = hasWarmupData
    ? (totalDelivered > 0 ? totalSpam / totalDelivered : 0)
    : 0;

  // Determine degradation — spam test takes priority
  let isDegraded: boolean;
  let degradationReason: string | null = null;
  const threshold = thresholds.inboxRateThreshold;
  const pct = (v: number) => `${Math.round(v * 100)}%`;

  if (hasSpamData && spamTestData) {
    isDegraded = spamTestData.inboxRate < threshold;
    if (isDegraded) {
      degradationReason = `Spam test inbox rate ${pct(spamTestData.inboxRate)} (below ${pct(threshold)} threshold)`;
    }
  } else {
    const rate = warmupInboxRate ?? 0;
    isDegraded = rate < threshold;
    if (isDegraded) {
      degradationReason = `Warmup inbox rate ${pct(rate)} (below ${pct(threshold)} threshold)`;
    }
  }

  // Health score = worst signal from available data
  const effectiveInboxRate = (hasSpamData && spamTestData)
    ? (warmupInboxRate !== null ? Math.min(warmupInboxRate, spamTestData.inboxRate) : spamTestData.inboxRate)
    : (warmupInboxRate ?? 0);
  const healthScore = Math.round(effectiveInboxRate * 10000) / 10000;

  return {
    mailboxId,
    email,
    domainId,
    userId,
    totalSent,
    totalInbox,
    totalSpam,
    totalReplied,
    inboxRate: effectiveInboxRate,
    spamRate,
    healthScore,
    isDegraded,
    wasDegraded,
    degradedAt: isDegraded ? (wasDegraded ? existingDegradedAt : now) : null,
    degradationReason,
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
