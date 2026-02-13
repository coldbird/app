"use server";

import type { ActionResult } from "@/types";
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
import { LINK_METHOD } from "@/types";
import { withValidation } from "@/actions/helpers";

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

  return withValidation(createSequencerSchema, raw, (data) => addSequencer(data));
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

  return withValidation(updateSequencerSchema, raw, (data) =>
    editSequencer(data.id, {
      name: data.name,
      apiKey: data.apiKey,
      isGlobal: data.isGlobal,
      customerId: data.customerId,
      defaultDomain: data.defaultDomain,
    }),
  );
}

export async function deleteSequencerAction(id: string): Promise<ActionResult> {
  return removeSequencer(id);
}

export async function revalidateSequencerAction(id: string): Promise<ActionResult> {
  return revalidateSequencer(id);
}

export async function connectMailboxToSequencerAction(
  mailboxId: string,
  sequencerId: string,
): Promise<ActionResult> {
  return withValidation(
    connectMailboxSchema,
    { mailboxId, sequencerId },
    (data) => connectMailboxToSequencer(data.mailboxId, data.sequencerId, LINK_METHOD.MANUAL),
  );
}

export async function disconnectMailboxFromSequencerAction(
  mailboxId: string,
  sequencerId: string,
): Promise<ActionResult> {
  return withValidation(
    disconnectMailboxSchema,
    { mailboxId, sequencerId },
    (data) => disconnectMailboxFromSequencer(data.mailboxId, data.sequencerId),
  );
}

// ─── Instantly / Provider Account Actions ───────────────────────────────────

export async function getMailboxProviderAccountAction(
  mailboxId: string,
): Promise<ActionResult<ProviderAccountInfo>> {
  return getMailboxProviderAccount(mailboxId);
}

export async function enableMailboxWarmupAction(
  mailboxId: string,
): Promise<ActionResult> {
  return enableMailboxWarmup(mailboxId);
}

export async function disableMailboxWarmupAction(
  mailboxId: string,
): Promise<ActionResult> {
  return disableMailboxWarmup(mailboxId);
}

export async function getMailboxWarmupAnalyticsAction(
  mailboxId: string,
): Promise<ActionResult<WarmupAnalyticsEntry[]>> {
  return getMailboxWarmupAnalytics(mailboxId);
}

export async function updateMailboxWarmupConfigAction(
  mailboxId: string,
  warmupData: Record<string, unknown>,
): Promise<ActionResult> {
  return updateMailboxWarmupConfig(mailboxId, warmupData);
}

// ─── Health / Retry Actions ─────────────────────────────────────────────────

export async function retryMailboxOnProviderAction(
  mailboxId: string,
): Promise<ActionResult> {
  return retryMailboxOnProvider(mailboxId);
}
