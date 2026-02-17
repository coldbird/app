import type { ActionResult } from "@/types";
import type { HealthSettingsData } from "@/types/health.types";
import { getProvider } from "@/services/sequencer-providers";
import type { WarmupAnalyticsEntry, ProviderAccountInfo } from "@/services/sequencer-providers/types";
import {
  findActiveMailboxesWithSequencer,
  findActiveMailboxesWithSequencerForUser,
  getDomainMailboxCounts,
} from "@/repositories/health-check.repository";
import {
  createManyHealthSnapshots,
  updateMailboxHealthFields,
  updateDomainHealthFields,
} from "@/repositories/health.repository";
import { upsertDailySummaries } from "@/repositories/health-analytics.repository";
import { findAllHealthSettings } from "@/repositories/health-settings.repository";
import { findHealthSettingsByUserId } from "@/repositories/health-settings.repository";
import { suspendMailbox } from "@/services/health-suspend.service";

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

interface HealthCheckResult {
  readonly checked: number;
  readonly degraded: number;
  readonly recovered: number;
  readonly errors: string[];
  readonly warnings: string[];
}

interface ComputedMailboxHealth {
  readonly mailboxId: string;
  readonly email: string;
  readonly domainId: string;
  readonly userId: string;
  readonly totalSent: number;
  readonly totalInbox: number;
  readonly totalSpam: number;
  readonly totalReplied: number;
  readonly inboxRate: number;
  readonly spamRate: number;
  readonly healthScore: number;
  readonly isDegraded: boolean;
  readonly wasDegraded: boolean;
  readonly degradedAt: Date | null;
  readonly warmupScore: number | null;
  readonly dailyLimit: number | null;
  readonly accountStatus: string | null;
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

/**
 * Compute health metrics for a single mailbox from analytics entries.
 * When no data or insufficient send volume exists, the mailbox is treated as healthy.
 */
function computeMailboxHealth(
  mailboxId: string,
  email: string,
  domainId: string,
  userId: string,
  wasDegraded: boolean,
  existingDegradedAt: Date | null,
  entries: WarmupAnalyticsEntry[],
  thresholds: UserThresholds,
  now: Date,
  accountInfo: ProviderAccountInfo | null,
): ComputedMailboxHealth {
  const cutoff = new Date();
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
    await updateDomainHealthFields(domainId, {
      isDegraded: ratio > degradationRatio,
      degradedMailboxCount: agg.degraded,
      totalActiveMailboxCount: agg.total,
    });
  }
}

// ─── Core Health Check ──────────────────────────────────────────────────

export async function runHealthCheck(): Promise<ActionResult<HealthCheckResult>> {
  try {
    const [mailboxes, allSettings] = await Promise.all([
      findActiveMailboxesWithSequencer(),
      findAllHealthSettings(),
    ]);

    if (mailboxes.length === 0) {
      return {
        success: true,
        data: { checked: 0, degraded: 0, recovered: 0, errors: [], warnings: [] },
      };
    }

    const settingsMap = new Map<string, HealthSettingsData>();
    for (const s of allSettings) {
      settingsMap.set(s.userId, {
        autoSuspend: s.autoSuspend,
        inboxRateThreshold: s.inboxRateThreshold,
        domainDegradationRatio: s.domainDegradationRatio,
      });
    }

    const { allAnalytics, accountInfoMap, errors } = await fetchAnalyticsBySequencer(mailboxes);

    const now = new Date();
    const healthResults: ComputedMailboxHealth[] = [];
    const warnings: string[] = [];

    for (const mb of mailboxes) {
      const entries = allAnalytics.get(mb.emailAddress.toLowerCase()) ?? [];
      const userId = mb.domain.customer.userId;
      const thresholds = resolveThresholds(settingsMap, userId);

      if (entries.length === 0) {
        warnings.push(`${mb.emailAddress}: No analytics data returned from sequencer.`);
      } else {
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - HEALTH_CONSTANTS.ANALYTICS_LOOKBACK_DAYS);
        const recentSent = entries
          .filter((e) => new Date(e.date) >= cutoff)
          .reduce((sum, e) => sum + e.sent, 0);
        if (recentSent < HEALTH_CONSTANTS.MIN_SENT_FOR_EVALUATION) {
          warnings.push(`${mb.emailAddress}: Only ${recentSent} emails sent in last ${HEALTH_CONSTANTS.ANALYTICS_LOOKBACK_DAYS} days (min ${HEALTH_CONSTANTS.MIN_SENT_FOR_EVALUATION} required for evaluation).`);
        }
      }

      const result = computeMailboxHealth(
        mb.id, mb.emailAddress, mb.domainId, userId,
        mb.isDegraded, mb.degradedAt, entries, thresholds, now,
        accountInfoMap.get(mb.emailAddress.toLowerCase()) ?? null,
      );

      healthResults.push(result);
    }

    await persistHealthResults(healthResults, now);
    await persistDailySummariesFromEntries(allAnalytics, mailboxes, healthResults);
    const { degradedCount, recoveredCount } = await applyHealthUpdates(healthResults, settingsMap, now);

    const domainIds = [...new Set(healthResults.map((r) => r.domainId))];
    const domainUserMap = new Map<string, string>();
    for (const r of healthResults) {
      domainUserMap.set(r.domainId, r.userId);
    }
    await recomputeDomainHealth(domainIds, settingsMap, domainUserMap);

    return {
      success: true,
      data: {
        checked: healthResults.length,
        degraded: degradedCount,
        recovered: recoveredCount,
        errors,
        warnings,
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error during health check.";
    return { success: false, error: message };
  }
}

// ─── Single Mailbox Check ───────────────────────────────────────────────

export async function runSingleMailboxCheck(
  mailboxId: string,
): Promise<ActionResult> {
  try {
    const allMailboxes = await findActiveMailboxesWithSequencer();
    const mb = allMailboxes.find((m) => m.id === mailboxId);
    if (!mb) {
      return { success: false, error: "Mailbox not found or has no active sequencer." };
    }

    const seq = mb.sequencerMailboxes[0]?.sequencer;
    if (!seq) {
      return { success: false, error: "No active sequencer connection." };
    }

    const userId = mb.domain.customer.userId;
    const userSettings = await findHealthSettingsByUserId(userId);
    const settingsMap = new Map(userSettings ? [[userId, userSettings as HealthSettingsData]] : []);
    const thresholds = resolveThresholds(settingsMap, userId);

    const provider = getProvider(seq.type);
    const [result, acctResult] = await Promise.all([
      provider.getWarmupAnalytics(seq.apiKey, [mb.emailAddress]),
      provider.getAccount(seq.apiKey, mb.emailAddress),
    ]);
    if (!result.success || !result.data) {
      return { success: false, error: result.error ?? "Failed to fetch analytics." };
    }

    const accountInfo = acctResult.success && acctResult.data ? acctResult.data : null;

    const now = new Date();
    const computed = computeMailboxHealth(
      mb.id, mb.emailAddress, mb.domainId, userId,
      mb.isDegraded, mb.degradedAt, result.data, thresholds, now,
      accountInfo,
    );

    if (!computed) {
      return { success: false, error: "Insufficient data (less than 10 emails sent)." };
    }

    await persistHealthResults([computed], now);
    await persistDailySummariesFromEntries(
      new Map([[mb.emailAddress.toLowerCase(), result.data]]),
      [mb],
      [computed],
    );
    await updateMailboxHealthFields(mb.id, {
      healthScore: computed.healthScore,
      isDegraded: computed.isDegraded,
      lastHealthCheck: now,
      degradedAt: computed.degradedAt,
    });

    if (computed.isDegraded && !mb.isDegraded && thresholds.autoSuspend) {
      await suspendMailbox(mb.id);
    }

    const domainUserMap = new Map([[mb.domainId, userId]]);
    await recomputeDomainHealth([mb.domainId], settingsMap, domainUserMap);

    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Health check failed.";
    return { success: false, error: message };
  }
}

// ─── Private Helpers ────────────────────────────────────────────────────

async function fetchAnalyticsBySequencer(
  mailboxes: Awaited<ReturnType<typeof findActiveMailboxesWithSequencer>>,
): Promise<{
  allAnalytics: Map<string, WarmupAnalyticsEntry[]>;
  accountInfoMap: Map<string, ProviderAccountInfo>;
  errors: string[];
}> {
  const sequencerGroups = new Map<
    string,
    { apiKey: string; type: string; mailboxes: typeof mailboxes }
  >();

  for (const mb of mailboxes) {
    const seq = mb.sequencerMailboxes[0]?.sequencer;
    if (!seq) continue;
    const key = `${seq.type}:${seq.apiKey}`;
    const existing = sequencerGroups.get(key);
    if (existing) {
      existing.mailboxes.push(mb);
    } else {
      sequencerGroups.set(key, { apiKey: seq.apiKey, type: seq.type, mailboxes: [mb] });
    }
  }

  const allAnalytics = new Map<string, WarmupAnalyticsEntry[]>();
  const accountInfoMap = new Map<string, ProviderAccountInfo>();
  const errors: string[] = [];

  for (const [, group] of sequencerGroups) {
    const provider = getProvider(group.type);
    const emails = group.mailboxes.map((m) => m.emailAddress);
    const result = await provider.getWarmupAnalytics(group.apiKey, emails);

    if (!result.success || !result.data) {
      errors.push(`Failed to fetch analytics for ${group.type}: ${result.error}`);
      continue;
    }

    for (const entry of result.data) {
      const emailKey = entry.email.toLowerCase();
      const existing = allAnalytics.get(emailKey) ?? [];
      existing.push(entry);
      allAnalytics.set(emailKey, existing);
    }

    // Fetch account info for each mailbox in parallel (for warmup score, daily limit, status)
    const accountPromises = emails.map(async (email) => {
      try {
        const acct = await provider.getAccount(group.apiKey, email);
        if (acct.success && acct.data) {
          accountInfoMap.set(email.toLowerCase(), acct.data);
        }
      } catch {
        // Non-critical — continue without account info
      }
    });
    await Promise.all(accountPromises);
  }

  return { allAnalytics, accountInfoMap, errors };
}

async function persistHealthResults(
  results: readonly ComputedMailboxHealth[],
  checkedAt: Date,
): Promise<void> {
  if (results.length === 0) return;
  await createManyHealthSnapshots(
    results.map((r) => ({
      mailboxId: r.mailboxId,
      healthScore: r.healthScore,
      inboxRate: r.inboxRate,
      spamRate: r.spamRate,
      sent: r.totalSent,
      landedInbox: r.totalInbox,
      landedSpam: r.totalSpam,
      replied: r.totalReplied,
      isDegraded: r.isDegraded,
      warmupScore: r.warmupScore,
      dailyLimit: r.dailyLimit,
      accountStatus: r.accountStatus,
      checkedAt,
    })),
  );
}

/**
 * Persist per-day daily summaries directly from raw analytics entries.
 * Instantly returns per-day per-email data — we write each day as its own
 * MailboxDailySummary row so the analytics dashboard has daily granularity.
 * Uses idempotent upsert, safe to call multiple times for the same data.
 */
async function persistDailySummariesFromEntries(
  allAnalytics: Map<string, WarmupAnalyticsEntry[]>,
  mailboxes: ReadonlyArray<{ id: string; emailAddress: string }>,
  healthResults: readonly ComputedMailboxHealth[],
): Promise<void> {
  // Build email → mailboxId lookup
  const emailToMailboxId = new Map<string, string>();
  for (const mb of mailboxes) {
    emailToMailboxId.set(mb.emailAddress.toLowerCase(), mb.id);
  }

  // Build mailboxId → computed health for account-level metadata
  const mailboxHealthMap = new Map<string, ComputedMailboxHealth>();
  for (const r of healthResults) {
    mailboxHealthMap.set(r.mailboxId, r);
  }

  const summaries: Array<{
    mailboxId: string;
    date: Date;
    sent: number;
    landedInbox: number;
    landedSpam: number;
    replied: number;
    inboxRate: number;
    spamRate: number;
    healthScore: number;
    isDegraded: boolean;
    warmupScore: number | null;
    dailyLimit: number | null;
    accountStatus: string | null;
  }> = [];

  for (const [emailKey, entries] of allAnalytics) {
    const mailboxId = emailToMailboxId.get(emailKey);
    if (!mailboxId) continue;

    const computed = mailboxHealthMap.get(mailboxId);

    // Group entries by date (in case of duplicates)
    const byDate = new Map<string, { sent: number; inbox: number; spam: number; replied: number }>();
    for (const entry of entries) {
      const existing = byDate.get(entry.date);
      if (existing) {
        existing.sent += entry.sent;
        existing.inbox += entry.landed_inbox;
        existing.spam += entry.landed_spam;
        existing.replied += entry.replied;
      } else {
        byDate.set(entry.date, {
          sent: entry.sent,
          inbox: entry.landed_inbox,
          spam: entry.landed_spam,
          replied: entry.replied,
        });
      }
    }

    for (const [dateStr, day] of byDate) {
      const delivered = day.inbox + day.spam;
      const inboxRate = delivered > 0 ? day.inbox / delivered : 1;
      const spamRate = delivered > 0 ? day.spam / delivered : 0;
      const healthScore = Math.round(inboxRate * 10000) / 10000;

      // Parse date string to a Date at midnight UTC
      const dateParts = dateStr.split("-");
      const date = new Date(Date.UTC(
        parseInt(dateParts[0]!, 10),
        parseInt(dateParts[1]!, 10) - 1,
        parseInt(dateParts[2]!, 10),
      ));

      summaries.push({
        mailboxId,
        date,
        sent: day.sent,
        landedInbox: day.inbox,
        landedSpam: day.spam,
        replied: day.replied,
        inboxRate,
        spamRate,
        healthScore,
        isDegraded: inboxRate < HEALTH_CONSTANTS.INBOX_RATE_THRESHOLD,
        warmupScore: computed?.warmupScore ?? null,
        dailyLimit: computed?.dailyLimit ?? null,
        accountStatus: computed?.accountStatus ?? null,
      });
    }
  }

  if (summaries.length === 0) return;

  // Batch upsert in groups of 50
  const BATCH_SIZE = 50;
  for (let i = 0; i < summaries.length; i += BATCH_SIZE) {
    await upsertDailySummaries(summaries.slice(i, i + BATCH_SIZE));
  }
}

async function applyHealthUpdates(
  results: readonly ComputedMailboxHealth[],
  settingsMap: Map<string, HealthSettingsData>,
  now: Date,
): Promise<{ degradedCount: number; recoveredCount: number }> {
  let degradedCount = 0;
  let recoveredCount = 0;

  for (const r of results) {
    await updateMailboxHealthFields(r.mailboxId, {
      healthScore: r.healthScore,
      isDegraded: r.isDegraded,
      lastHealthCheck: now,
      degradedAt: r.degradedAt,
    });

    if (r.isDegraded && !r.wasDegraded) {
      degradedCount++;
      const thresholds = resolveThresholds(settingsMap, r.userId);
      if (thresholds.autoSuspend) {
        await suspendMailbox(r.mailboxId);
      }
    }
    if (!r.isDegraded && r.wasDegraded) recoveredCount++;
  }

  return { degradedCount, recoveredCount };
}

// ─── User-Scoped Streaming Health Check ─────────────────────────────────

export interface HealthCheckProgress {
  readonly phase: "loading" | "fetching" | "processing" | "updating" | "done" | "error";
  readonly current: number;
  readonly total: number;
  readonly message: string;
  readonly result?: HealthCheckResult;
}

/**
 * Run a user-scoped health check that streams progress events.
 * Processes one sequencer group at a time and reports progress.
 */
export async function runUserHealthCheckWithProgress(
  userId: string,
  onProgress: (progress: HealthCheckProgress) => void,
): Promise<void> {
  try {
    onProgress({ phase: "loading", current: 0, total: 0, message: "Loading mailboxes…" });

    const [mailboxes, userSettings] = await Promise.all([
      findActiveMailboxesWithSequencerForUser(userId),
      findHealthSettingsByUserId(userId),
    ]);

    if (mailboxes.length === 0) {
      onProgress({
        phase: "done",
        current: 0,
        total: 0,
        message: "No active mailboxes with sequencers found.",
        result: { checked: 0, degraded: 0, recovered: 0, errors: [], warnings: [] },
      });
      return;
    }

    const settingsMap = new Map<string, HealthSettingsData>(
      userSettings ? [[userId, userSettings as HealthSettingsData]] : [],
    );
    const thresholds = resolveThresholds(settingsMap, userId);

    // Group by sequencer
    const sequencerGroups = new Map<
      string,
      { apiKey: string; type: string; mailboxes: typeof mailboxes }
    >();

    for (const mb of mailboxes) {
      const seq = mb.sequencerMailboxes[0]?.sequencer;
      if (!seq) continue;
      const key = `${seq.type}:${seq.apiKey}`;
      const existing = sequencerGroups.get(key);
      if (existing) {
        existing.mailboxes.push(mb);
      } else {
        sequencerGroups.set(key, { apiKey: seq.apiKey, type: seq.type, mailboxes: [mb] });
      }
    }

    const groupsArray = [...sequencerGroups.values()];
    const FETCH_BATCH_SIZE = 10;
    const allAnalytics = new Map<string, WarmupAnalyticsEntry[]>();
    const accountInfoMap = new Map<string, ProviderAccountInfo>();
    const errors: string[] = [];

    // Build batches of 10 emails across all sequencer groups
    const batches: { group: (typeof groupsArray)[0]; emails: string[] }[] = [];
    for (const group of groupsArray) {
      const emails = group.mailboxes.map((m) => m.emailAddress);
      for (let j = 0; j < emails.length; j += FETCH_BATCH_SIZE) {
        batches.push({ group, emails: emails.slice(j, j + FETCH_BATCH_SIZE) });
      }
    }

    const totalMailboxesToFetch = groupsArray.reduce((s, g) => s + g.mailboxes.length, 0);
    let fetchedSoFar = 0;

    // Fetch analytics per batch with granular progress
    for (let i = 0; i < batches.length; i++) {
      const { group, emails } = batches[i]!;
      fetchedSoFar += emails.length;

      onProgress({
        phase: "fetching",
        current: fetchedSoFar,
        total: totalMailboxesToFetch,
        message: `Fetching from ${group.type.toLowerCase()}: mailboxes ${fetchedSoFar}/${totalMailboxesToFetch}`,
      });

      const provider = getProvider(group.type);
      const result = await provider.getWarmupAnalytics(group.apiKey, emails);

      if (!result.success || !result.data) {
        errors.push(`Failed to fetch analytics for ${group.type} (batch ${i + 1}): ${result.error}`);
        continue;
      }

      for (const entry of result.data) {
        const emailKey = entry.email.toLowerCase();
        const existing = allAnalytics.get(emailKey) ?? [];
        existing.push(entry);
        allAnalytics.set(emailKey, existing);
      }

      // Fetch account info in parallel for this batch
      const acctPromises = emails.map(async (email) => {
        try {
          const acct = await provider.getAccount(group.apiKey, email);
          if (acct.success && acct.data) {
            accountInfoMap.set(email.toLowerCase(), acct.data);
          }
        } catch {
          // Non-critical
        }
      });
      await Promise.all(acctPromises);
    }

    // Compute health for each mailbox
    onProgress({
      phase: "processing",
      current: 0,
      total: mailboxes.length,
      message: "Computing health scores…",
    });

    const now = new Date();
    const healthResults: ComputedMailboxHealth[] = [];
    const warnings: string[] = [];

    for (let i = 0; i < mailboxes.length; i++) {
      const mb = mailboxes[i]!;
      const entries = allAnalytics.get(mb.emailAddress.toLowerCase()) ?? [];

      if (entries.length === 0) {
        warnings.push(`${mb.emailAddress}: No analytics data returned from sequencer.`);
      } else {
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - HEALTH_CONSTANTS.ANALYTICS_LOOKBACK_DAYS);
        const recentSent = entries
          .filter((e) => new Date(e.date) >= cutoff)
          .reduce((sum, e) => sum + e.sent, 0);
        if (recentSent < HEALTH_CONSTANTS.MIN_SENT_FOR_EVALUATION) {
          warnings.push(`${mb.emailAddress}: Only ${recentSent} emails sent in last ${HEALTH_CONSTANTS.ANALYTICS_LOOKBACK_DAYS} days (min ${HEALTH_CONSTANTS.MIN_SENT_FOR_EVALUATION} required for evaluation).`);
        }
      }

      const computed = computeMailboxHealth(
        mb.id, mb.emailAddress, mb.domainId, userId,
        mb.isDegraded, mb.degradedAt, entries, thresholds, now,
        accountInfoMap.get(mb.emailAddress.toLowerCase()) ?? null,
      );

      healthResults.push(computed);

      if ((i + 1) % 10 === 0 || i === mailboxes.length - 1) {
        onProgress({
          phase: "processing",
          current: i + 1,
          total: mailboxes.length,
          message: `Processed ${i + 1} of ${mailboxes.length} mailboxes…`,
        });
      }
    }

    // Persist and apply
    onProgress({
      phase: "updating",
      current: 0,
      total: healthResults.length,
      message: "Saving health data…",
    });

    await persistHealthResults(healthResults, now);
    await persistDailySummariesFromEntries(allAnalytics, mailboxes, healthResults);
    const { degradedCount, recoveredCount } = await applyHealthUpdates(healthResults, settingsMap, now);

    const domainIds = [...new Set(healthResults.map((r) => r.domainId))];
    const domainUserMap = new Map(domainIds.map((id) => [id, userId]));
    await recomputeDomainHealth(domainIds, settingsMap, domainUserMap);

    onProgress({
      phase: "done",
      current: healthResults.length,
      total: healthResults.length,
      message: "Health check complete.",
      result: {
        checked: healthResults.length,
        degraded: degradedCount,
        recovered: recoveredCount,
        errors,
        warnings,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Health check failed.";
    onProgress({ phase: "error", current: 0, total: 0, message });
  }
}
