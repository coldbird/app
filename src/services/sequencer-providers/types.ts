import type { ActionResult } from "@/types";

/** Configuration pushed to a sequencer for warmup */
export interface WarmupConfig {
  readonly initialDays: number;
  readonly initialDailyLimit: number;
  readonly initialIncreasePerDay: boolean;
  readonly postInitialDailyLimit: number;
  readonly postInitialIncreasePerDay: boolean;
  readonly weekdaysOnly: boolean;
  readonly readEmulation: boolean;
  readonly warmCustomTrackingDomain: boolean;
  readonly openRate: number;
  readonly spamProtection: number;
  readonly markImportant: number;
}

/** Standardized result from adding a mailbox to a provider */
export interface AddMailboxResult {
  readonly providerAccountId: string;
}

/** Standardized warmup status from a provider */
export interface ProviderWarmupStatus {
  readonly status: "WARMING" | "WARMED" | "PAUSED" | "FAILED";
}

/**
 * Interface that each sequencer provider must implement.
 * Dependency Inversion: services depend on this abstraction, not concrete providers.
 */
export interface SequencerProvider {
  /** Validate that the API key is valid and has correct permissions */
  validateApiKey(apiKey: string): Promise<ActionResult>;

  /** Add a mailbox/email account to the provider */
  addMailbox(apiKey: string, email: string, firstName: string, lastName: string): Promise<ActionResult<AddMailboxResult>>;

  /** Remove a mailbox/email account from the provider */
  removeMailbox(apiKey: string, providerAccountId: string): Promise<ActionResult>;

  /** Start warmup for a mailbox on the provider */
  startWarmup(apiKey: string, providerAccountId: string, config: WarmupConfig): Promise<ActionResult>;

  /** Pause warmup for a mailbox on the provider */
  pauseWarmup(apiKey: string, providerAccountId: string): Promise<ActionResult>;

  /** Check warmup status for a mailbox on the provider */
  getWarmupStatus(apiKey: string, providerAccountId: string): Promise<ActionResult<ProviderWarmupStatus>>;
}
