import type { HealthSettingsData } from "@/types/health.types";
import type {
  AnalyticsGranularity,
  HealthAnalyticsData,
  HealthAnalyticsTrends,
  HealthTrend,
} from "@/types/health.types";
import {
  getHealthSummary,
  findDegradedMailboxes,
  findDegradedDomains,
  findHealthSnapshots,
} from "@/repositories/health.repository";
import {
  findHealthSettingsByUserId,
  upsertHealthSettings,
} from "@/repositories/health-settings.repository";
import {
  getAggregatedMetrics,
  upsertDailySummaries,
  findSnapshotsForBackfill,
} from "@/repositories/health-analytics.repository";
import { findDomainOptions } from "@/repositories/domain.repository";
import { findMailboxOptions } from "@/repositories/mailbox.repository";
import { HEALTH_CONSTANTS } from "@/services/health-check.service";

// ─── Dashboard ──────────────────────────────────────────────────────────

export async function getHealthDashboard(userId?: string) {
  const [summary, rawMailboxes, degradedDomains] = await Promise.all([
    getHealthSummary(userId),
    findDegradedMailboxes(userId),
    findDegradedDomains(userId),
  ]);

  const degradedMailboxes = rawMailboxes.map((m) => ({
    id: m.id,
    emailAddress: m.emailAddress,
    healthScore: m.healthScore,
    isDegraded: m.isDegraded,
    lastHealthCheck: m.lastHealthCheck,
    degradedAt: m.degradedAt,
    warmupStartedAt: m.sequencerMailboxes[0]?.warmupStartedAt ?? null,
    accountStatus: m.healthSnapshots[0]?.accountStatus ?? null,
    domain: m.domain,
    virtualProfile: m.virtualProfile,
  }));

  return { summary, degradedMailboxes, degradedDomains };
}

// ─── History ────────────────────────────────────────────────────────────

export async function getDomainOptionsForUser(userId: string) {
  return findDomainOptions(userId);
}

export async function getMailboxOptionsForUser(userId: string, domainId?: string) {
  return findMailboxOptions(userId, domainId);
}

export async function getMailboxHealthHistory(
  mailboxId: string,
  filters?: { from?: Date; to?: Date },
) {
  return findHealthSnapshots(mailboxId, filters);
}

// ─── Settings ───────────────────────────────────────────────────────────

export async function getHealthSettings(userId: string): Promise<HealthSettingsData> {
  const settings = await findHealthSettingsByUserId(userId);
  return settings ?? {
    autoSuspend: false,
    inboxRateThreshold: HEALTH_CONSTANTS.INBOX_RATE_THRESHOLD,
    domainDegradationRatio: HEALTH_CONSTANTS.DOMAIN_DEGRADED_RATIO,
  };
}

export async function updateHealthSettings(
  userId: string,
  data: HealthSettingsData,
): Promise<void> {
  await upsertHealthSettings(userId, data);
}

// ─── Analytics ──────────────────────────────────────────────────────────

interface AnalyticsParams {
  readonly from?: string;
  readonly to?: string;
  readonly granularity?: AnalyticsGranularity;
  readonly domainId?: string;
  readonly mailboxId?: string;
}

export async function getHealthAnalytics(
  userId: string,
  params?: AnalyticsParams,
): Promise<HealthAnalyticsData> {
  const granularity = params?.granularity ?? "day";
  const to = params?.to ? new Date(params.to) : new Date();
  const from = params?.from
    ? new Date(params.from)
    : new Date(to.getTime() - 30 * 24 * 60 * 60 * 1000); // default 30 days
  const domainId = params?.domainId;
  const mailboxId = params?.mailboxId;

  const rangMs = to.getTime() - from.getTime();
  const prevTo = new Date(from.getTime() - 1); // day before current range
  const prevFrom = new Date(prevTo.getTime() - rangMs);

  const [points, prevPoints] = await Promise.all([
    getAggregatedMetrics({ userId, from, to, granularity, domainId, mailboxId }),
    getAggregatedMetrics({ userId, from: prevFrom, to: prevTo, granularity, domainId, mailboxId }),
  ]);

  const trends = computeTrends(points, prevPoints);

  return {
    points,
    trends,
    granularity,
    from: from.toISOString().split("T")[0]!,
    to: to.toISOString().split("T")[0]!,
    ...(domainId ? { domainId } : {}),
    ...(mailboxId ? { mailboxId } : {}),
  };
}

// ─── Trend Computation ──────────────────────────────────────────────────

function buildTrend(current: number, previous: number): HealthTrend | null {
  if (previous === 0 && current === 0) return null;
  const delta = previous > 0 ? ((current - previous) / previous) * 100 : 0;
  const direction = Math.abs(delta) < 1 ? "flat" as const : delta > 0 ? "up" as const : "down" as const;
  return { current, previous, delta: Math.round(delta * 10) / 10, direction };
}

function computeTrends(
  current: readonly { sent: number; landedInbox: number; landedSpam: number; replied: number; inboxRate: number; spamRate: number; warmupScore: number | null }[],
  previous: readonly { sent: number; landedInbox: number; landedSpam: number; replied: number; inboxRate: number; spamRate: number; warmupScore: number | null }[],
): HealthAnalyticsTrends | null {
  if (current.length === 0 && previous.length === 0) return null;

  const avg = (arr: readonly number[]) => arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
  const sum = (arr: readonly number[]) => arr.reduce((a, b) => a + b, 0);

  const curSent = sum(current.map((p) => p.sent));
  const prevSent = sum(previous.map((p) => p.sent));
  const curReplied = sum(current.map((p) => p.replied));
  const prevReplied = sum(previous.map((p) => p.replied));

  const curReplyRate = curSent > 0 ? curReplied / curSent : 0;
  const prevReplyRate = prevSent > 0 ? prevReplied / prevSent : 0;

  const curWarmup = current.filter((p) => p.warmupScore != null).map((p) => p.warmupScore!);
  const prevWarmup = previous.filter((p) => p.warmupScore != null).map((p) => p.warmupScore!);

  return {
    inboxRate: buildTrend(avg(current.map((p) => p.inboxRate)), avg(previous.map((p) => p.inboxRate))),
    spamRate: buildTrend(avg(current.map((p) => p.spamRate)), avg(previous.map((p) => p.spamRate))),
    replyRate: buildTrend(curReplyRate, prevReplyRate),
    sentVolume: buildTrend(curSent, prevSent),
    warmupScore: curWarmup.length > 0 || prevWarmup.length > 0
      ? buildTrend(avg(curWarmup), avg(prevWarmup))
      : null,
  };
}

// ─── Daily Summary Population ───────────────────────────────────────────

export async function populateDailySummaries(targetDate?: Date): Promise<number> {
  const snapshots = await findSnapshotsForBackfill();

  if (snapshots.length === 0) return 0;

  // If targetDate given, filter to only that date; otherwise process all
  const filtered = targetDate
    ? snapshots.filter(
        (s) => s.day.toISOString().split("T")[0] === targetDate.toISOString().split("T")[0],
      )
    : snapshots;

  if (filtered.length === 0) return 0;

  // Process in batches of 50 to avoid oversized transactions
  const BATCH_SIZE = 50;
  for (let i = 0; i < filtered.length; i += BATCH_SIZE) {
    const batch = filtered.slice(i, i + BATCH_SIZE);
    await upsertDailySummaries(
      batch.map((s) => ({
        mailboxId: s.mailboxId,
        date: s.day,
        sent: s.sent,
        landedInbox: s.landedInbox,
        landedSpam: s.landedSpam,
        replied: s.replied,
        inboxRate: s.inboxRate,
        spamRate: s.spamRate,
        healthScore: s.healthScore,
        isDegraded: s.isDegraded,
        warmupScore: s.warmupScore,
        dailyLimit: s.dailyLimit,
        accountStatus: s.accountStatus,
      })),
    );
  }

  return filtered.length;
}
