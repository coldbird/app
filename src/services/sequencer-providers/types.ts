import type { ActionResult } from "@/types";

/** Configuration pushed to a sequencer for warmup */
export interface WarmupConfig {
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
  readonly warmupTags?: readonly string[];
}

/** Standardized result from adding a mailbox to a provider */
export interface AddMailboxResult {
  readonly providerAccountId: string;
  /** True when the account already existed on the provider (was not newly created) */
  readonly alreadyExisted?: boolean;
  /** Warmup status of the existing account (0 = off, 1 = enabled) — only set when alreadyExisted */
  readonly warmupStatus?: number;
  /** True when the account exists but on a different workspace — we cannot manage warmup for it */
  readonly inaccessible?: boolean;
}

/** Standardized warmup status from a provider */
export interface ProviderWarmupStatus {
  readonly status: "WARMING" | "WARMED" | "PAUSED" | "FAILED";
}

/** Warmup analytics data for a single day */
export interface WarmupAnalyticsEntry {
  readonly email: string;
  readonly date: string;
  readonly sent: number;
  readonly landed_inbox: number;
  readonly landed_spam: number;
  readonly replied: number;
  readonly health_score: number;
}

/** Account info returned from the provider */
export interface ProviderAccountInfo {
  readonly email: string;
  readonly status: number;
  readonly warmup_status: number;
  readonly warmup_score: number | null;
  readonly daily_limit: number | null;
  readonly enable_slow_ramp?: boolean;
  readonly warmup_tag?: string;
  readonly warmup?: {
    readonly limit?: number;
    readonly reply_rate?: number;
    readonly increment?: string;
    readonly advanced?: {
      readonly open_rate?: number;
      readonly spam_protection_rate?: number;
      readonly mark_important_rate?: number;
      readonly warm_custom_tracking_domain?: boolean;
      readonly weekday_only?: boolean;
      readonly read_emulation?: boolean;
    };
  };
}

/** Webhook info returned from the provider */
export interface ProviderWebhook {
  readonly id: string;
  readonly target_hook_url: string;
  readonly event_type: string | null;
  readonly name: string | null;
  readonly status: number | null;
}

/**
 * Interface that each sequencer provider must implement.
 * Dependency Inversion: services depend on this abstraction, not concrete providers.
 */
export interface SequencerProvider {
  /** Subdomain prefix for custom tracking domains (e.g. "coldbird-instantly") */
  readonly trackingSubdomain: string;

  /** CNAME target for the provider's tracking domain (e.g. "prox.itrackly.com") */
  readonly trackingCnameTarget: string;

  /** Validate that the API key is valid and has correct permissions */
  validateApiKey(apiKey: string): Promise<ActionResult>;

  /** Add a mailbox/email account to the provider */
  addMailbox(apiKey: string, email: string, firstName: string, lastName: string, smtpConfig?: {
    smtpHost: string; smtpPort: number; smtpUsername: string; smtpPassword: string;
    imapHost: string; imapPort: number; imapUsername: string; imapPassword: string;
    providerCode: number;
  }): Promise<ActionResult<AddMailboxResult>>;

  /** Remove a mailbox/email account from the provider */
  removeMailbox(apiKey: string, providerAccountId: string): Promise<ActionResult>;

  /** Get account details from the provider */
  getAccount(apiKey: string, email: string): Promise<ActionResult<ProviderAccountInfo>>;

  /** Update a mailbox/email account on the provider */
  updateAccount(apiKey: string, email: string, data: Record<string, unknown>): Promise<ActionResult>;

  /** Start/enable warmup for a mailbox on the provider */
  startWarmup(apiKey: string, providerAccountId: string, config: WarmupConfig): Promise<ActionResult>;

  /** Update warmup settings without toggling warmup on/off */
  updateWarmupSettings(apiKey: string, providerAccountId: string, config: WarmupConfig): Promise<ActionResult>;

  /** Pause/disable warmup for a mailbox on the provider */
  pauseWarmup(apiKey: string, providerAccountId: string): Promise<ActionResult>;

  /** Check warmup status for a mailbox on the provider */
  getWarmupStatus(apiKey: string, providerAccountId: string): Promise<ActionResult<ProviderWarmupStatus>>;

  /** Fetch warmup analytics for email accounts */
  getWarmupAnalytics(apiKey: string, emails: string[]): Promise<ActionResult<WarmupAnalyticsEntry[]>>;

  // ── Webhook Management ──

  /** Register a webhook URL for a specific event type */
  registerWebhook(apiKey: string, webhookUrl: string, eventType: string, name: string): Promise<ActionResult<ProviderWebhook>>;

  /** List all registered webhooks */
  listWebhooks(apiKey: string): Promise<ActionResult<ProviderWebhook[]>>;

  /** Delete a webhook by its provider ID */
  deleteWebhook(apiKey: string, webhookId: string): Promise<ActionResult>;
}
