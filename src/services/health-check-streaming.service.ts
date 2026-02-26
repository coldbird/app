import type {
  HealthSettingsData,
  ComputedMailboxHealth,
  HealthCheckProgress,
} from "@/types/health.types";
import type { WarmupAnalyticsEntry, ProviderAccountInfo } from "@/services/sequencer-providers/types";
import { getProvider } from "@/services/sequencer-providers";
import {
  findActiveMailboxesWithSequencerForUser,
} from "@/repositories/health-check.repository";
import { findHealthSettingsByUserId } from "@/repositories/health-settings.repository";
import {
  resolveThresholds,
  computeMailboxHealth,
  HEALTH_CONSTANTS,
  recomputeDomainHealth,
} from "@/services/health-computation.service";
import {
  persistHealthResults,
  persistDailySummariesFromEntries,
  applyHealthUpdates,
} from "@/services/health-persistence.service";

// ─── User-Scoped Streaming Health Check ─────────────────────────────────

/**
 * Run a user-scoped health check that streams progress events.
 * Processes one sequencer group at a time and reports progress.
 *
 * NOTE: The inline fetch logic here duplicates `fetchAnalyticsBySequencer`
 * from health-check.service.ts to support granular progress reporting.
 * TODO: Refactor to accept an `onProgress` callback in a shared fetch helper.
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
      const batch = batches[i];
      /* v8 ignore next -- batch is guaranteed by loop bounds */
      if (!batch) continue;
      const { group, emails } = batch;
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
      const mb = mailboxes[i];
      /* v8 ignore next -- mb is guaranteed by loop bounds */
      if (!mb) continue;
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
