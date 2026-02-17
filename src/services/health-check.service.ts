import type { ActionResult } from "@/types";
import type { HealthSettingsData, HealthCheckResult, ComputedMailboxHealth } from "@/types/health.types";
import type { WarmupAnalyticsEntry, ProviderAccountInfo } from "@/services/sequencer-providers/types";
import { getProvider } from "@/services/sequencer-providers";
import {
  findActiveMailboxesWithSequencerForUser,
  findActiveMailboxWithSequencer,
  findDistinctUserIdsWithActiveMailboxes,
} from "@/repositories/health-check.repository";
import { updateMailboxHealthFields } from "@/repositories/health.repository";
import { findAllHealthSettings, findHealthSettingsByUserId } from "@/repositories/health-settings.repository";
import { suspendMailbox } from "@/services/health-suspend.service";
import {
  HEALTH_CONSTANTS,
  resolveThresholds,
  computeMailboxHealth,
  recomputeDomainHealth,
} from "@/services/health-computation.service";
import {
  persistHealthResults,
  persistDailySummariesFromEntries,
  applyHealthUpdates,
} from "@/services/health-persistence.service";

// ─── Core Health Check ──────────────────────────────────────────────────

export async function runHealthCheck(): Promise<ActionResult<HealthCheckResult>> {
  try {
    const [userIds, allSettings] = await Promise.all([
      findDistinctUserIdsWithActiveMailboxes(),
      findAllHealthSettings(),
    ]);

    if (userIds.length === 0) {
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

    let totalChecked = 0;
    let totalDegraded = 0;
    let totalRecovered = 0;
    const allErrors: string[] = [];
    const allWarnings: string[] = [];

    // Process one user at a time to avoid loading all mailboxes into memory
    for (const userId of userIds) {
      const mailboxes = await findActiveMailboxesWithSequencerForUser(userId);
      if (mailboxes.length === 0) continue;

      const { allAnalytics, accountInfoMap, errors } = await fetchAnalyticsBySequencer(mailboxes);
      allErrors.push(...errors);

      const now = new Date();
      const healthResults: ComputedMailboxHealth[] = [];

      for (const mb of mailboxes) {
        const entries = allAnalytics.get(mb.emailAddress.toLowerCase()) ?? [];
        const thresholds = resolveThresholds(settingsMap, userId);

        if (entries.length === 0) {
          allWarnings.push(`${mb.emailAddress}: No analytics data returned from sequencer.`);
        } else {
          const cutoff = new Date();
          cutoff.setDate(cutoff.getDate() - HEALTH_CONSTANTS.ANALYTICS_LOOKBACK_DAYS);
          const recentSent = entries
            .filter((e) => new Date(e.date) >= cutoff)
            .reduce((sum, e) => sum + e.sent, 0);
          if (recentSent < HEALTH_CONSTANTS.MIN_SENT_FOR_EVALUATION) {
            allWarnings.push(`${mb.emailAddress}: Only ${recentSent} emails sent in last ${HEALTH_CONSTANTS.ANALYTICS_LOOKBACK_DAYS} days (min ${HEALTH_CONSTANTS.MIN_SENT_FOR_EVALUATION} required for evaluation).`);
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

      totalChecked += healthResults.length;
      totalDegraded += degradedCount;
      totalRecovered += recoveredCount;

      const domainIds = [...new Set(healthResults.map((r) => r.domainId))];
      const domainUserMap = new Map<string, string>();
      for (const r of healthResults) {
        domainUserMap.set(r.domainId, r.userId);
      }
      await recomputeDomainHealth(domainIds, settingsMap, domainUserMap);
    }

    return {
      success: true,
      data: {
        checked: totalChecked,
        degraded: totalDegraded,
        recovered: totalRecovered,
        errors: allErrors,
        warnings: allWarnings,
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
    const mb = await findActiveMailboxWithSequencer(mailboxId);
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
  mailboxes: Awaited<ReturnType<typeof findActiveMailboxesWithSequencerForUser>>,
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

    // Fetch account info with concurrency limit to avoid overwhelming the API
    const CONCURRENCY = 10;
    for (let j = 0; j < emails.length; j += CONCURRENCY) {
      const batch = emails.slice(j, j + CONCURRENCY);
      const accountPromises = batch.map(async (email) => {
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
  }

  return { allAnalytics, accountInfoMap, errors };
}
