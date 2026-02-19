import type {
  WarmupStrategyConfig,
  MailboxWarmupOverrides,
  WarmupOverrideFields,
} from "@/types/warmup.types";
import { findMailboxWarmupOverrides, updateMailboxWarmupOverrides } from "@/repositories/mailbox.repository";
import { resolveWarmupStrategy } from "@/services/warmup-strategy.service";

// ─── Config Mapping ─────────────────────────────────────────────────────────

/**
 * Map incoming warmup data fields to a WarmupStrategyConfig shape.
 * Used to normalize both strategy records and incoming form data.
 */
export function toIncomingConfig(data: {
  readonly dailyWarmupLimit: number;
  readonly incrementPerDay: number;
  readonly disableSlowRamp: boolean;
  readonly weekdaysOnly: boolean;
  readonly readEmulation: boolean;
  readonly warmCustomTrackingDomain: boolean;
  readonly openRate: number;
  readonly replyRate: number;
  readonly spamProtection: number;
  readonly markImportant: number;
}): WarmupStrategyConfig {
  return {
    dailyWarmupLimit: data.dailyWarmupLimit,
    incrementPerDay: data.incrementPerDay,
    disableSlowRamp: data.disableSlowRamp,
    weekdaysOnly: data.weekdaysOnly,
    readEmulation: data.readEmulation,
    warmCustomTrackingDomain: data.warmCustomTrackingDomain,
    openRate: data.openRate,
    replyRate: data.replyRate,
    spamProtection: data.spamProtection,
    markImportant: data.markImportant,
  };
}

// ─── Merging ────────────────────────────────────────────────────────────────

/**
 * Merge per-mailbox overrides on top of a resolved strategy.
 * For each field: use the mailbox value if non-null, otherwise fall back to strategy.
 */
export function mergeWarmupConfig(
  strategy: WarmupStrategyConfig,
  overrides: MailboxWarmupOverrides,
): WarmupStrategyConfig {
  if (!overrides.warmupHasOverrides) return strategy;

  return {
    dailyWarmupLimit: overrides.warmupDailyLimit ?? strategy.dailyWarmupLimit,
    incrementPerDay: overrides.warmupIncrementPerDay ?? strategy.incrementPerDay,
    disableSlowRamp: overrides.warmupDisableSlowRamp ?? strategy.disableSlowRamp,
    weekdaysOnly: overrides.warmupWeekdaysOnly ?? strategy.weekdaysOnly,
    readEmulation: overrides.warmupReadEmulation ?? strategy.readEmulation,
    warmCustomTrackingDomain: overrides.warmupCustomTrackingDomain ?? strategy.warmCustomTrackingDomain,
    openRate: overrides.warmupOpenRate ?? strategy.openRate,
    replyRate: overrides.warmupReplyRate ?? strategy.replyRate,
    spamProtection: overrides.warmupSpamProtection ?? strategy.spamProtection,
    markImportant: overrides.warmupMarkImportant ?? strategy.markImportant,
  };
}

// ─── Diffing ────────────────────────────────────────────────────────────────

/**
 * Compute which fields differ from the strategy (store only actual overrides).
 * Returns null for fields that match the strategy, and the value for fields that differ.
 */
export function computeWarmupOverrides(
  strategy: WarmupStrategyConfig,
  incoming: WarmupStrategyConfig,
): WarmupOverrideFields {
  return {
    warmupDailyLimit: incoming.dailyWarmupLimit !== strategy.dailyWarmupLimit ? incoming.dailyWarmupLimit : null,
    warmupIncrementPerDay: incoming.incrementPerDay !== strategy.incrementPerDay ? incoming.incrementPerDay : null,
    warmupDisableSlowRamp: incoming.disableSlowRamp !== strategy.disableSlowRamp ? incoming.disableSlowRamp : null,
    warmupWeekdaysOnly: incoming.weekdaysOnly !== strategy.weekdaysOnly ? incoming.weekdaysOnly : null,
    warmupReadEmulation: incoming.readEmulation !== strategy.readEmulation ? incoming.readEmulation : null,
    warmupCustomTrackingDomain: incoming.warmCustomTrackingDomain !== strategy.warmCustomTrackingDomain ? incoming.warmCustomTrackingDomain : null,
    warmupOpenRate: incoming.openRate !== strategy.openRate ? incoming.openRate : null,
    warmupReplyRate: incoming.replyRate !== strategy.replyRate ? incoming.replyRate : null,
    warmupSpamProtection: incoming.spamProtection !== strategy.spamProtection ? incoming.spamProtection : null,
    warmupMarkImportant: incoming.markImportant !== strategy.markImportant ? incoming.markImportant : null,
  };
}

// ─── Config Resolution ──────────────────────────────────────────────────────

/**
 * Resolve the merged warmup config for a mailbox.
 * Combines the strategy (via 3-tier cascade) with per-mailbox overrides.
 * Returns null if no strategy is found.
 */
export async function resolveWarmupConfig(
  mailboxId: string,
  userId: string,
): Promise<WarmupStrategyConfig | null> {
  const strategy = await resolveWarmupStrategy(mailboxId, userId);
  if (!strategy) return null;

  const overrides = await findMailboxWarmupOverrides(mailboxId);
  if (!overrides || !overrides.warmupHasOverrides) return strategy;

  return mergeWarmupConfig(strategy, overrides);
}

// ─── Persistence ────────────────────────────────────────────────────────────

/**
 * Persist per-mailbox warmup overrides by diffing incoming vs strategy.
 * Only fields that differ from the resolved strategy are stored as overrides.
 */
export async function persistWarmupOverrides(
  mailboxId: string,
  userId: string,
  incoming: WarmupStrategyConfig,
): Promise<void> {
  const strategy = await resolveWarmupStrategy(mailboxId, userId);
  if (!strategy) return;

  const overrides = computeWarmupOverrides(strategy, incoming);
  await updateMailboxWarmupOverrides(mailboxId, overrides);
}

/**
 * Get per-mailbox warmup override fields.
 */
export async function getWarmupOverrides(
  mailboxId: string,
): Promise<MailboxWarmupOverrides | null> {
  return findMailboxWarmupOverrides(mailboxId);
}

/**
 * Clear all per-mailbox warmup overrides — revert to strategy values.
 */
export async function clearWarmupOverrides(
  mailboxId: string,
): Promise<void> {
  const { clearMailboxWarmupOverrides } = await import("@/repositories/mailbox.repository");
  await clearMailboxWarmupOverrides(mailboxId);
}
