// ─── Warmup Override Types ──────────────────────────────────────────────────
// Shared types for per-mailbox warmup overrides, used across services and repos.

/** The 10 warmup config fields from a strategy, without metadata (id, name, etc.) */
export interface WarmupStrategyConfig {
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
}

/** Per-mailbox warmup override fields (nullable = inherit from strategy) */
export interface MailboxWarmupOverrides {
  readonly warmupDailyLimit: number | null;
  readonly warmupIncrementPerDay: number | null;
  readonly warmupDisableSlowRamp: boolean | null;
  readonly warmupWeekdaysOnly: boolean | null;
  readonly warmupReadEmulation: boolean | null;
  readonly warmupCustomTrackingDomain: boolean | null;
  readonly warmupOpenRate: number | null;
  readonly warmupReplyRate: number | null;
  readonly warmupSpamProtection: number | null;
  readonly warmupMarkImportant: number | null;
  readonly warmupHasOverrides: boolean;
}

/** Override fields for DB persistence (without warmupHasOverrides — computed automatically) */
export interface WarmupOverrideFields {
  readonly warmupDailyLimit: number | null;
  readonly warmupIncrementPerDay: number | null;
  readonly warmupDisableSlowRamp: boolean | null;
  readonly warmupWeekdaysOnly: boolean | null;
  readonly warmupReadEmulation: boolean | null;
  readonly warmupCustomTrackingDomain: boolean | null;
  readonly warmupOpenRate: number | null;
  readonly warmupReplyRate: number | null;
  readonly warmupSpamProtection: number | null;
  readonly warmupMarkImportant: number | null;
}
