"use server";

import { LINK_METHOD, type ActionResult } from "@/types";
import type { ProviderAccountInfo, WarmupAnalyticsEntry } from "@/services/sequencer-providers/types";
import {
  createSequencerSchema,
  updateSequencerSchema,
  connectMailboxSchema,
  disconnectMailboxSchema,
} from "@/lib/validators/sequencer";
import {
  addSequencer,
  editSequencer,
  removeSequencer,
  revalidateSequencer,
  connectMailboxToSequencer,
  disconnectMailboxFromSequencer,
  getMailboxProviderAccount,
  enableMailboxWarmup,
  disableMailboxWarmup,
  getMailboxWarmupAnalytics,
  updateMailboxWarmupConfig,
  retryMailboxOnProvider,
} from "@/services/sequencer.service";
import { withAuth, withAuthValidation } from "@/actions/helpers";

export async function createSequencerAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    name: formData.get("name"),
    type: formData.get("type"),
    apiKey: formData.get("apiKey"),
    isGlobal: formData.get("isGlobal") === "true",
    customerId: formData.get("customerId") || undefined,
    defaultDomain: formData.get("defaultDomain") || undefined,
  };

  return withAuthValidation(createSequencerSchema, raw, (data, userId) =>
    addSequencer(userId, data),
  );
}

export async function updateSequencerAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    id: formData.get("id"),
    name: formData.get("name") || undefined,
    apiKey: formData.get("apiKey") || undefined,
    isGlobal: formData.has("isGlobal") ? formData.get("isGlobal") === "true" : undefined,
    customerId: formData.get("customerId") || undefined,
    defaultDomain: formData.get("defaultDomain") || undefined,
  };

  return withAuthValidation(updateSequencerSchema, raw, (data, userId) =>
    editSequencer(data.id, userId, {
      name: data.name,
      apiKey: data.apiKey,
      isGlobal: data.isGlobal,
      customerId: data.customerId,
      defaultDomain: data.defaultDomain,
    }),
  );
}

export async function deleteSequencerAction(id: string): Promise<ActionResult> {
  return withAuth((userId) => removeSequencer(id, userId));
}

export async function revalidateSequencerAction(id: string): Promise<ActionResult> {
  return withAuth((userId) => revalidateSequencer(id, userId));
}

export async function connectMailboxToSequencerAction(
  mailboxId: string,
  sequencerId: string,
): Promise<ActionResult> {
  return withAuthValidation(
    connectMailboxSchema,
    { mailboxId, sequencerId },
    (data, userId) => connectMailboxToSequencer(data.mailboxId, data.sequencerId, LINK_METHOD.MANUAL, userId),
  );
}

export async function disconnectMailboxFromSequencerAction(
  mailboxId: string,
  sequencerId: string,
): Promise<ActionResult> {
  return withAuthValidation(
    disconnectMailboxSchema,
    { mailboxId, sequencerId },
    (data, userId) => disconnectMailboxFromSequencer(data.mailboxId, data.sequencerId, userId),
  );
}

// ─── Instantly / Provider Account Actions ───────────────────────────────────

export async function getMailboxProviderAccountAction(
  mailboxId: string,
): Promise<ActionResult<ProviderAccountInfo>> {
  return withAuth((userId) => getMailboxProviderAccount(mailboxId, userId));
}

export async function enableMailboxWarmupAction(
  mailboxId: string,
): Promise<ActionResult> {
  return withAuth((userId) => enableMailboxWarmup(mailboxId, userId));
}

export async function disableMailboxWarmupAction(
  mailboxId: string,
): Promise<ActionResult> {
  return withAuth((userId) => disableMailboxWarmup(mailboxId, userId));
}

export async function getMailboxWarmupAnalyticsAction(
  mailboxId: string,
): Promise<ActionResult<WarmupAnalyticsEntry[]>> {
  return withAuth((userId) => getMailboxWarmupAnalytics(mailboxId, userId));
}

export async function updateMailboxWarmupConfigAction(
  mailboxId: string,
  data: {
    dailyWarmupLimit: number;
    incrementPerDay: number;
    disableSlowRamp: boolean;
    openRate: number;
    replyRate: number;
    spamProtection: number;
    markImportant: number;
    weekdaysOnly: boolean;
    readEmulation: boolean;
    warmCustomTrackingDomain: boolean;
    tagIds?: string[];
  },
): Promise<ActionResult> {
  return withAuth((userId) => updateMailboxWarmupConfig(mailboxId, userId, data));
}

/**
 * Clear all per-mailbox warmup overrides — revert to strategy defaults.
 * Does NOT push to the provider; use enableMailboxWarmupAction or applyStrategyToSingleMailboxAction after.
 */
export async function clearMailboxWarmupOverridesAction(
  mailboxId: string,
): Promise<ActionResult> {
  return withAuth(async () => {
    const { clearWarmupOverrides } = await import("@/services/warmup-overrides.service");
    await clearWarmupOverrides(mailboxId);
    return { success: true };
  });
}

/**
 * Get per-mailbox warmup override fields.
 */
export async function getMailboxWarmupOverridesAction(
  mailboxId: string,
): Promise<ActionResult<{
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
}>> {
  return withAuth(async () => {
    const { getWarmupOverrides } = await import("@/services/warmup-overrides.service");
    const overrides = await getWarmupOverrides(mailboxId);
    if (!overrides) return { success: false, error: "Mailbox not found." };
    return { success: true, data: overrides };
  });
}

// ─── Health / Retry Actions ─────────────────────────────────────────────────

export async function retryMailboxOnProviderAction(
  mailboxId: string,
): Promise<ActionResult> {
  return withAuth((userId) => retryMailboxOnProvider(mailboxId, userId));
}
