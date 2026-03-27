import type { ComputedMailboxHealth, HealthSettingsData } from "@/types/health.types";
import type { WarmupAnalyticsEntry } from "@/services/sequencer-providers/types";
import {
  createManyHealthSnapshots,
  bulkUpdateMailboxHealthFields,
} from "@/repositories/health.repository";
import { upsertDailySummaries } from "@/repositories/health-analytics.repository";
import { suspendMailbox } from "@/services/health-suspend.service";
import { resolveThresholds, HEALTH_CONSTANTS } from "@/services/health-computation.service";

// ─── Persist Health Snapshots ───────────────────────────────────────────

export async function persistHealthResults(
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
      degradationReason: r.degradationReason,
      warmupScore: r.warmupScore,
      dailyLimit: r.dailyLimit,
      accountStatus: r.accountStatus,
      checkedAt,
    })),
  );
}

// ─── Persist Daily Summaries From Raw Analytics ─────────────────────────

/**
 * Persist per-day daily summaries directly from raw analytics entries.
 * Instantly returns per-day per-email data — we write each day as its own
 * MailboxDailySummary row so the analytics dashboard has daily granularity.
 * Uses idempotent upsert, safe to call multiple times for the same data.
 */
export async function persistDailySummariesFromEntries(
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
        /* v8 ignore next 3 -- split("-") always returns 3 parts for YYYY-MM-DD */
        parseInt(dateParts[0] ?? "0", 10),
        parseInt(dateParts[1] ?? "0", 10) - 1,
        parseInt(dateParts[2] ?? "0", 10),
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

  await upsertDailySummaries(summaries);
}

// ─── Apply Health Updates (bulk update + auto-suspend) ──────────────────

export async function applyHealthUpdates(
  results: readonly ComputedMailboxHealth[],
  settingsMap: Map<string, HealthSettingsData>,
  now: Date,
): Promise<{ degradedCount: number; recoveredCount: number }> {
  let degradedCount = 0;
  let recoveredCount = 0;

  // Bulk update all mailbox health fields in one SQL statement
  const bulkUpdates = results.map((r) => ({
    mailboxId: r.mailboxId,
    healthScore: r.healthScore,
    isDegraded: r.isDegraded,
    lastHealthCheck: now,
    degradedAt: r.degradedAt,
    degradationReason: r.degradationReason,
  }));
  await bulkUpdateMailboxHealthFields(bulkUpdates);

  // Handle side-effects (auto-suspend, counters) — these are rare and need individual processing
  for (const r of results) {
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
