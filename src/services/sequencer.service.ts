import type { ActionResult } from "@/types";
import { LINK_METHOD } from "@/types";
import {
  findSequencerById,
  findGlobalSequencers,
  findActiveSequencersForCustomer,
  createSequencer,
  updateSequencer,
  deleteSequencer,
  findSequencerMailbox,
  createSequencerMailbox,
  deleteSequencerMailboxByPair,
  updateSequencerMailboxStatus,
  findSequencerMailboxesBySequencer,
} from "@/repositories/sequencer.repository";
import { findMailboxById } from "@/repositories/mailbox.repository";
import { getProvider } from "@/services/sequencer-providers";
import { resolveWarmupStrategy } from "@/services/warmup-strategy.service";

// ─── Sequencer CRUD ─────────────────────────────────────────────────────────

export async function addSequencer(data: {
  name: string;
  type: string;
  apiKey: string;
  isGlobal: boolean;
  customerId?: string;
  defaultDomain?: string;
}): Promise<ActionResult> {
  const provider = getProvider(data.type);
  const validation = await provider.validateApiKey(data.apiKey);
  if (!validation.success) {
    return { success: false, error: validation.error ?? "API key validation failed." };
  }

  await createSequencer({
    ...data,
    status: "ACTIVE",
    lastValidatedAt: new Date(),
  });
  return { success: true };
}

export async function editSequencer(
  id: string,
  data: {
    name?: string;
    apiKey?: string;
    isGlobal?: boolean;
    customerId?: string | null;
    defaultDomain?: string | null;
  },
): Promise<ActionResult> {
  const existing = await findSequencerById(id);
  if (!existing) return { success: false, error: "Sequencer not found." };

  // Re-validate API key if it changed
  if (data.apiKey && data.apiKey !== existing.apiKey) {
    const provider = getProvider(existing.type);
    const validation = await provider.validateApiKey(data.apiKey);
    if (!validation.success) {
      return { success: false, error: validation.error ?? "API key validation failed." };
    }
    await updateSequencer(id, { ...data, status: "ACTIVE", lastValidatedAt: new Date() });
  } else {
    await updateSequencer(id, data);
  }
  return { success: true };
}

export async function removeSequencer(id: string): Promise<ActionResult> {
  const existing = await findSequencerById(id);
  if (!existing) return { success: false, error: "Sequencer not found." };

  // Remove all linked mailboxes from provider
  const links = await findSequencerMailboxesBySequencer(id);
  const provider = getProvider(existing.type);
  for (const link of links) {
    if (link.providerAccountId) {
      await provider.removeMailbox(existing.apiKey, link.providerAccountId);
    }
  }

  await deleteSequencer(id);
  return { success: true };
}

export async function revalidateSequencer(id: string): Promise<ActionResult> {
  const existing = await findSequencerById(id);
  if (!existing) return { success: false, error: "Sequencer not found." };

  const provider = getProvider(existing.type);
  const result = await provider.validateApiKey(existing.apiKey);
  const status = result.success ? "ACTIVE" : "INVALID";
  await updateSequencer(id, { status, lastValidatedAt: new Date() });
  return { success: true, data: { status } as unknown as void };
}

// ─── Connect / Disconnect ───────────────────────────────────────────────────

export async function connectMailboxToSequencer(
  mailboxId: string,
  sequencerId: string,
  method: string,
): Promise<ActionResult> {
  const mailbox = await findMailboxById(mailboxId);
  if (!mailbox) return { success: false, error: "Mailbox not found." };

  const sequencer = await findSequencerById(sequencerId);
  if (!sequencer) return { success: false, error: "Sequencer not found." };
  if (sequencer.status !== "ACTIVE") {
    return { success: false, error: "Sequencer is not active." };
  }

  const existing = await findSequencerMailbox(sequencerId, mailboxId);
  if (existing) return { success: false, error: "Mailbox is already connected to this sequencer." };

  const provider = getProvider(sequencer.type);
  const addResult = await provider.addMailbox(
    sequencer.apiKey,
    mailbox.emailAddress,
    mailbox.virtualProfile.firstName,
    mailbox.virtualProfile.lastName,
  );
  if (!addResult.success) {
    return { success: false, error: addResult.error ?? "Failed to add mailbox to provider." };
  }

  const link = await createSequencerMailbox({
    sequencerId,
    mailboxId,
    linkMethod: method,
    providerAccountId: addResult.data?.providerAccountId,
    warmupStatus: "PENDING",
  });

  // Auto-start warmup
  await startWarmupForLink(link.id, sequencer, mailbox);
  return { success: true };
}

export async function disconnectMailboxFromSequencer(
  mailboxId: string,
  sequencerId: string,
): Promise<ActionResult> {
  const sequencer = await findSequencerById(sequencerId);
  if (!sequencer) return { success: false, error: "Sequencer not found." };

  const link = await findSequencerMailbox(sequencerId, mailboxId);
  if (!link) return { success: false, error: "Mailbox is not connected to this sequencer." };

  if (link.providerAccountId) {
    const provider = getProvider(sequencer.type);
    await provider.removeMailbox(sequencer.apiKey, link.providerAccountId);
  }

  await deleteSequencerMailboxByPair(sequencerId, mailboxId);
  return { success: true };
}

// ─── Auto-connect (called after mailbox creation) ───────────────────────────

export async function autoConnectMailbox(
  mailboxId: string,
  customerId: string,
): Promise<void> {
  const globalSequencers = await findGlobalSequencers();
  const customerSequencers = await findActiveSequencersForCustomer(customerId);

  for (const seq of globalSequencers) {
    await connectMailboxToSequencer(mailboxId, seq.id, LINK_METHOD.AUTO_GLOBAL);
  }
  for (const seq of customerSequencers) {
    await connectMailboxToSequencer(mailboxId, seq.id, LINK_METHOD.AUTO_CUSTOMER);
  }
}

// ─── Warmup Helpers ─────────────────────────────────────────────────────────

async function startWarmupForLink(
  linkId: string,
  sequencer: { type: string; apiKey: string },
  mailbox: { id: string; virtualProfile: { firstName: string; lastName: string } },
): Promise<void> {
  const strategy = await resolveWarmupStrategy(mailbox.id);
  if (!strategy) {
    console.warn(`[warmup] No warmup strategy found for mailbox ${mailbox.id}`);
    return;
  }

  const link = await findSequencerMailbox(sequencer.type, mailbox.id);
  if (!link?.providerAccountId) return;

  const provider = getProvider(sequencer.type);
  const result = await provider.startWarmup(sequencer.apiKey, link.providerAccountId, {
    initialDays: strategy.initialDays,
    initialDailyLimit: strategy.initialDailyLimit,
    initialIncreasePerDay: strategy.initialIncreasePerDay,
    postInitialDailyLimit: strategy.postInitialDailyLimit,
    postInitialIncreasePerDay: strategy.postInitialIncreasePerDay,
    weekdaysOnly: strategy.weekdaysOnly,
    readEmulation: strategy.readEmulation,
    warmCustomTrackingDomain: strategy.warmCustomTrackingDomain,
    openRate: strategy.openRate,
    spamProtection: strategy.spamProtection,
    markImportant: strategy.markImportant,
  });

  if (result.success) {
    await updateSequencerMailboxStatus(linkId, "WARMING", new Date());
  } else {
    await updateSequencerMailboxStatus(linkId, "FAILED");
    console.warn(`[warmup] Failed to start warmup: ${result.error}`);
  }
}
