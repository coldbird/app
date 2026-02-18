import type { ActionResult } from "@/types";
import { LINK_METHOD } from "@/types";
import type { HealthStatus, LinkMethod, SequencerType } from "@/prisma/enums";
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
  findSequencerMailboxesByMailbox,
  updateSequencerMailboxHealth,
} from "@/repositories/sequencer.repository";
import { findMailboxById } from "@/repositories/mailbox.repository";
import { getProvider } from "@/services/sequencer-providers";
import { resolveWarmupStrategy } from "@/services/warmup-strategy.service";
import { PROVIDER_MAIL_CONFIG, getMailPassword } from "@/lib/mail-server-config";
import { WEBHOOK_BASE_URL, WEBHOOK_ROUTES } from "@/lib/constants";
import type { ProviderAccountInfo, WarmupAnalyticsEntry } from "@/services/sequencer-providers/types";
import { guardCtdConfig, enforceCtdConfig, extractEmailDomain } from "@/services/sequencer-providers/ctd-guard";

// ─── Sequencer CRUD ─────────────────────────────────────────────────────────

export async function addSequencer(
  userId: string,
  data: {
    name: string;
    type: SequencerType;
    apiKey: string;
    isGlobal: boolean;
    customerId?: string;
    defaultDomain?: string;
  },
): Promise<ActionResult> {
  const provider = getProvider(data.type);
  const validation = await provider.validateApiKey(data.apiKey);
  if (!validation.success) {
    return { success: false, error: validation.error ?? "API key validation failed." };
  }

  const sequencer = await createSequencer({
    ...data,
    userId,
    status: "ACTIVE" as const,
    lastValidatedAt: new Date(),
  });

  // Register webhook for health monitoring (account_error events)
  try {
    const webhookUrl = `${WEBHOOK_BASE_URL}${WEBHOOK_ROUTES.INSTANTLY}`;
    const webhookResult = await provider.registerWebhook(
      data.apiKey,
      webhookUrl,
      "account_error",
      `ColdBirds Monitor – ${data.name}`,
    );
    if (webhookResult.success && webhookResult.data?.id) {
      await updateSequencer(sequencer.id, { webhookId: webhookResult.data.id });
      console.log(`[sequencer] Webhook registered for ${data.name}: ${webhookResult.data.id}`);
    } else {
      console.warn(`[sequencer] Failed to register webhook for ${data.name}: ${webhookResult.error}`);
    }
  } catch (err) {
    // Non-fatal — sequencer still works, just no auto health monitoring
    console.warn("[sequencer] Webhook registration failed (non-fatal):", err);
  }

  return { success: true };
}

export async function editSequencer(
  id: string,
  userId: string,
  data: {
    name?: string;
    apiKey?: string;
    isGlobal?: boolean;
    customerId?: string | null;
    defaultDomain?: string | null;
  },
): Promise<ActionResult> {
  const existing = await findSequencerById(id, userId);
  if (!existing) return { success: false, error: "Sequencer not found." };

  // Re-validate API key if it changed
  if (data.apiKey && data.apiKey !== existing.apiKey) {
    const provider = getProvider(existing.type);
    const validation = await provider.validateApiKey(data.apiKey);
    if (!validation.success) {
      return { success: false, error: validation.error ?? "API key validation failed." };
    }
    await updateSequencer(id, { ...data, status: "ACTIVE" as const, lastValidatedAt: new Date() });
  } else {
    await updateSequencer(id, data);
  }
  return { success: true };
}

export async function removeSequencer(id: string, userId: string): Promise<ActionResult> {
  const existing = await findSequencerById(id, userId);
  if (!existing) return { success: false, error: "Sequencer not found." };

  const provider = getProvider(existing.type);

  // Remove all linked mailboxes from provider
  const links = await findSequencerMailboxesBySequencer(id);
  for (const link of links) {
    if (link.providerAccountId) {
      await provider.removeMailbox(existing.apiKey, link.providerAccountId);
    }
  }

  // Cleanup the webhook on the provider
  if (existing.webhookId) {
    try {
      await provider.deleteWebhook(existing.apiKey, existing.webhookId);
      console.log(`[sequencer] Webhook ${existing.webhookId} deleted for ${existing.name}`);
    } catch (err) {
      console.warn("[sequencer] Webhook cleanup failed (non-fatal):", err);
    }
  }

  await deleteSequencer(id);
  return { success: true };
}

export async function revalidateSequencer(id: string, userId: string): Promise<ActionResult> {
  const existing = await findSequencerById(id, userId);
  if (!existing) return { success: false, error: "Sequencer not found." };

  const provider = getProvider(existing.type);
  const result = await provider.validateApiKey(existing.apiKey);
  const status = result.success ? ("ACTIVE" as const) : ("INVALID" as const);
  await updateSequencer(id, { status, lastValidatedAt: new Date() });
  return { success: true, data: { status } as unknown as void };
}

// ─── Connect / Disconnect ───────────────────────────────────────────────────

export async function connectMailboxToSequencer(
  mailboxId: string,
  sequencerId: string,
  method: LinkMethod,
  userId: string,
): Promise<ActionResult> {
  const mailbox = await findMailboxById(mailboxId, userId);
  if (!mailbox) return { success: false, error: "Mailbox not found." };

  const sequencer = await findSequencerById(sequencerId, userId);
  if (!sequencer) return { success: false, error: "Sequencer not found." };
  if (sequencer.status !== "ACTIVE") {
    return { success: false, error: "Sequencer is not active." };
  }

  const existing = await findSequencerMailbox(sequencerId, mailboxId);
  if (existing) return { success: false, error: "Mailbox is already connected to this sequencer." };

  const provider = getProvider(sequencer.type);

  // Build SMTP/IMAP config for the provider
  const providerConfig = PROVIDER_MAIL_CONFIG[mailbox.provider];
  const mailPassword = getMailPassword(mailbox.provider, mailbox.password, mailbox.appPassword);
  const providerCodeMap: Record<string, number> = { GSUITE: 2, MICROSOFT365: 3 };

  const smtpConfig = providerConfig
    ? {
        smtpHost: mailbox.smtpHost ?? providerConfig.smtpHost,
        smtpPort: mailbox.smtpPort ?? providerConfig.smtpPort,
        smtpUsername: mailbox.smtpUsername ?? mailbox.emailAddress,
        smtpPassword: mailbox.smtpPassword ?? mailPassword ?? "",
        imapHost: mailbox.imapHost ?? providerConfig.imapHost,
        imapPort: mailbox.imapPort ?? providerConfig.imapPort,
        imapUsername: mailbox.imapUsername ?? mailbox.emailAddress,
        imapPassword: mailbox.imapPassword ?? mailPassword ?? "",
        providerCode: providerCodeMap[mailbox.provider] ?? 1,
      }
    : undefined;

  const addResult = await provider.addMailbox(
    sequencer.apiKey,
    mailbox.emailAddress,
    mailbox.virtualProfile.firstName,
    mailbox.virtualProfile.lastName,
    smtpConfig,
  );
  if (!addResult.success) {
    return { success: false, error: addResult.error ?? "Failed to add mailbox to provider." };
  }

  const accountAlreadyExisted = addResult.data?.alreadyExisted === true;
  const accountInaccessible = addResult.data?.inaccessible === true;
  const existingWarmupOn = accountAlreadyExisted && (addResult.data?.warmupStatus ?? 0) >= 1;

  // Determine initial warmup status:
  // - Inaccessible (different workspace): mark WARMING — we can't manage it but it may be warming there
  // - Already existed with warmup on: mark WARMING
  // - Otherwise: PENDING (will be started below)
  const skipWarmupStart = existingWarmupOn || accountInaccessible;
  const initialWarmupStatus = skipWarmupStart ? ("WARMING" as const) : ("PENDING" as const);

  const link = await createSequencerMailbox({
    sequencerId,
    mailboxId,
    linkMethod: method,
    providerAccountId: addResult.data?.providerAccountId,
    warmupStatus: initialWarmupStatus,
    ...(skipWarmupStart ? { warmupStartedAt: new Date() } : {}),
  });

  if (skipWarmupStart) {
    // Account already on the provider with warmup running, or on a different workspace
    // — we cannot or do not need to start warmup
    return { success: true };
  }

  // Auto-start warmup in the background (non-blocking).
  // Instantly needs time to provision the account, so the retry logic inside
  // startWarmupForLink handles the delay. We don't await here so the connect
  // action returns immediately to the user.
  void startWarmupForLink(link.id, sequencer, mailbox, addResult.data?.providerAccountId, userId);
  return { success: true };
}

export async function disconnectMailboxFromSequencer(
  mailboxId: string,
  sequencerId: string,
  userId: string,
): Promise<ActionResult> {
  const sequencer = await findSequencerById(sequencerId, userId);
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
  userId: string,
): Promise<void> {
  const globalSequencers = await findGlobalSequencers(userId);
  const customerSequencers = await findActiveSequencersForCustomer(customerId, userId);

  for (const seq of globalSequencers) {
    await connectMailboxToSequencer(mailboxId, seq.id, LINK_METHOD.AUTO_GLOBAL, userId);
  }
  for (const seq of customerSequencers) {
    await connectMailboxToSequencer(mailboxId, seq.id, LINK_METHOD.AUTO_CUSTOMER, userId);
  }
}

// ─── Warmup Helpers ─────────────────────────────────────────────────────────

/** Wait for the given number of milliseconds */
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Maximum number of retry attempts for warmup enable.
 * Instantly needs time to fully provision the account before warmup can be enabled.
 */
const WARMUP_MAX_RETRIES = 3;
const WARMUP_RETRY_DELAYS = [5_000, 10_000, 20_000]; // 5s, 10s, 20s

async function startWarmupForLink(
  linkId: string,
  sequencer: { type: SequencerType; apiKey: string },
  mailbox: { id: string; virtualProfile: { firstName: string; lastName: string } },
  providerAccountId: string | undefined,
  userId: string,
): Promise<void> {
  if (!providerAccountId) return;

  const strategy = await resolveWarmupStrategy(mailbox.id, userId);
  if (!strategy) {
    console.warn(`[warmup] No warmup strategy found for mailbox ${mailbox.id}`);
    return;
  }

  const provider = getProvider(sequencer.type);
  const warmupConfig = {
    dailyWarmupLimit: strategy.dailyWarmupLimit,
    incrementPerDay: strategy.incrementPerDay,
    disableSlowRamp: strategy.disableSlowRamp,
    weekdaysOnly: strategy.weekdaysOnly,
    readEmulation: strategy.readEmulation,
    warmCustomTrackingDomain: strategy.warmCustomTrackingDomain,
    openRate: strategy.openRate,
    replyRate: strategy.replyRate,
    spamProtection: strategy.spamProtection,
    markImportant: strategy.markImportant,
  };

  const emailDomain = extractEmailDomain(providerAccountId);
  const ctdGuard = await guardCtdConfig(warmupConfig, provider, emailDomain);

  // Instantly needs time to provision the account before warmup can be enabled.
  // Retry with increasing delays to handle the race condition.
  for (let attempt = 0; attempt <= WARMUP_MAX_RETRIES; attempt++) {
    const waitMs = WARMUP_RETRY_DELAYS[attempt] ?? WARMUP_RETRY_DELAYS[0];
    console.log(`[warmup] Waiting ${waitMs}ms before enabling warmup for ${providerAccountId} (attempt ${attempt + 1}/${WARMUP_MAX_RETRIES + 1})`);
    await delay(waitMs);

    const result = await provider.startWarmup(sequencer.apiKey, providerAccountId, ctdGuard.data ?? warmupConfig);

    if (result.success) {
      await updateSequencerMailboxStatus(linkId, "WARMING" as const, new Date());
      console.log(`[warmup] Warmup enabled for ${providerAccountId} on attempt ${attempt + 1}`);
      return;
    }

    console.warn(`[warmup] Attempt ${attempt + 1} failed for ${providerAccountId}: ${result.error}`);
  }

  // All retries exhausted
  await updateSequencerMailboxStatus(linkId, "FAILED" as const);
  console.error(`[warmup] All ${WARMUP_MAX_RETRIES + 1} attempts to enable warmup failed for ${providerAccountId}`);
}

// ─── Instantly Account / Warmup Operations ──────────────────────────────────

/**
 * Get provider account info for a connected mailbox.
 * Finds the first active sequencer link and queries the provider.
 */
export async function getMailboxProviderAccount(
  mailboxId: string,
  _userId: string,
): Promise<ActionResult<ProviderAccountInfo>> {
  const links = await findSequencerMailboxesByMailbox(mailboxId);
  if (links.length === 0) {
    return { success: false, error: "Mailbox is not connected to any sequencer." };
  }

  const link = links[0];
  const provider = getProvider(link.sequencer.type);
  const email = link.providerAccountId ?? link.mailboxId;
  return provider.getAccount(link.sequencer.apiKey, email);
}

/**
 * Enable warmup for a connected mailbox using its warmup strategy.
 */
export async function enableMailboxWarmup(
  mailboxId: string,
  userId: string,
): Promise<ActionResult> {
  const links = await findSequencerMailboxesByMailbox(mailboxId);
  if (links.length === 0) {
    return { success: false, error: "Mailbox is not connected to any sequencer." };
  }

  const link = links[0];
  const sequencer = await findSequencerById(link.sequencer.id, userId);
  if (!sequencer) return { success: false, error: "Sequencer not found." };

  const mailbox = await findMailboxById(mailboxId, userId);
  if (!mailbox) return { success: false, error: "Mailbox not found." };

  const strategy = await resolveWarmupStrategy(mailboxId, userId);
  if (!strategy) {
    return { success: false, error: "No warmup strategy found for this mailbox." };
  }

  const provider = getProvider(sequencer.type);
  const providerAccountId = link.providerAccountId ?? mailbox.emailAddress;

  const warmupConfig = {
    dailyWarmupLimit: strategy.dailyWarmupLimit,
    incrementPerDay: strategy.incrementPerDay,
    disableSlowRamp: strategy.disableSlowRamp,
    weekdaysOnly: strategy.weekdaysOnly,
    readEmulation: strategy.readEmulation,
    warmCustomTrackingDomain: strategy.warmCustomTrackingDomain,
    openRate: strategy.openRate,
    replyRate: strategy.replyRate,
    spamProtection: strategy.spamProtection,
    markImportant: strategy.markImportant,
  };

  const emailDomain = extractEmailDomain(mailbox.emailAddress);
  const ctdGuard = await guardCtdConfig(warmupConfig, provider, emailDomain);

  const result = await provider.startWarmup(sequencer.apiKey, providerAccountId, ctdGuard.data ?? warmupConfig);

  if (result.success) {
    await updateSequencerMailboxStatus(link.id, "WARMING" as const, new Date());
  }
  return result;
}

/**
 * Disable/pause warmup for a connected mailbox.
 */
export async function disableMailboxWarmup(
  mailboxId: string,
  userId: string,
): Promise<ActionResult> {
  const links = await findSequencerMailboxesByMailbox(mailboxId);
  if (links.length === 0) {
    return { success: false, error: "Mailbox is not connected to any sequencer." };
  }

  const link = links[0];
  const sequencer = await findSequencerById(link.sequencer.id, userId);
  if (!sequencer) return { success: false, error: "Sequencer not found." };

  const provider = getProvider(sequencer.type);
  const providerAccountId = link.providerAccountId ?? "";

  const result = await provider.pauseWarmup(sequencer.apiKey, providerAccountId);
  if (result.success) {
    await updateSequencerMailboxStatus(link.id, "PAUSED" as const);
  }
  return result;
}

/**
 * Fetch warmup analytics for a connected mailbox.
 */
export async function getMailboxWarmupAnalytics(
  mailboxId: string,
  userId: string,
): Promise<ActionResult<WarmupAnalyticsEntry[]>> {
  const links = await findSequencerMailboxesByMailbox(mailboxId);
  if (links.length === 0) {
    return { success: false, error: "Mailbox is not connected to any sequencer." };
  }

  const link = links[0];
  const sequencer = await findSequencerById(link.sequencer.id, userId);
  if (!sequencer) return { success: false, error: "Sequencer not found." };

  const provider = getProvider(sequencer.type);
  const email = link.providerAccountId ?? "";

  return provider.getWarmupAnalytics(sequencer.apiKey, [email]);
}

/**
 * Update warmup config on the provider for a connected mailbox.
 */
export async function updateMailboxWarmupConfig(
  mailboxId: string,
  userId: string,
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
  },
): Promise<ActionResult> {
  const links = await findSequencerMailboxesByMailbox(mailboxId);
  if (links.length === 0) {
    return { success: false, error: "Mailbox is not connected to any sequencer." };
  }

  const link = links[0];
  const sequencer = await findSequencerById(link.sequencer.id, userId);
  if (!sequencer) return { success: false, error: "Sequencer not found." };

  const provider = getProvider(sequencer.type);
  const providerAccountId = link.providerAccountId ?? "";

  const warmupConfig = {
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

  const emailDomain = extractEmailDomain(providerAccountId);
  const ctdResult = await enforceCtdConfig(warmupConfig, provider, emailDomain);
  if (!ctdResult.success) return { success: false, error: ctdResult.error };

  return provider.startWarmup(sequencer.apiKey, providerAccountId, ctdResult.data ?? warmupConfig);
}

// ─── Health / Retry Operations ──────────────────────────────────────────────

/**
 * Retry a mailbox connection on the provider.
 * Re-adds the mailbox to Instantly and resets health status.
 * Called by admin when a mailbox shows UNHEALTHY.
 */
export async function retryMailboxOnProvider(
  mailboxId: string,
  userId: string,
): Promise<ActionResult> {
  const links = await findSequencerMailboxesByMailbox(mailboxId);
  if (links.length === 0) {
    return { success: false, error: "Mailbox is not connected to any sequencer." };
  }

  const link = links[0];
  const sequencer = await findSequencerById(link.sequencer.id, userId);
  if (!sequencer) return { success: false, error: "Sequencer not found." };

  const mailbox = await findMailboxById(mailboxId, userId);
  if (!mailbox) return { success: false, error: "Mailbox not found." };

  const provider = getProvider(sequencer.type);

  // Mark as CHECKING while we retry
  await updateSequencerMailboxHealth(link.id, "CHECKING" as const, null);

  // First remove old account from provider (ignore errors)
  if (link.providerAccountId) {
    try {
      await provider.removeMailbox(sequencer.apiKey, link.providerAccountId);
    } catch {
      // Ignore — may already be removed
    }
  }

  // Re-add mailbox to the provider
  const providerConfig = PROVIDER_MAIL_CONFIG[mailbox.provider];
  const mailPassword = getMailPassword(mailbox.provider, mailbox.password, mailbox.appPassword);
  const providerCodeMap: Record<string, number> = { GSUITE: 2, MICROSOFT365: 3 };

  const smtpConfig = providerConfig
    ? {
        smtpHost: mailbox.smtpHost ?? providerConfig.smtpHost,
        smtpPort: mailbox.smtpPort ?? providerConfig.smtpPort,
        smtpUsername: mailbox.smtpUsername ?? mailbox.emailAddress,
        smtpPassword: mailbox.smtpPassword ?? mailPassword ?? "",
        imapHost: mailbox.imapHost ?? providerConfig.imapHost,
        imapPort: mailbox.imapPort ?? providerConfig.imapPort,
        imapUsername: mailbox.imapUsername ?? mailbox.emailAddress,
        imapPassword: mailbox.imapPassword ?? mailPassword ?? "",
        providerCode: providerCodeMap[mailbox.provider] ?? 1,
      }
    : undefined;

  const addResult = await provider.addMailbox(
    sequencer.apiKey,
    mailbox.emailAddress,
    mailbox.virtualProfile?.firstName ?? "",
    mailbox.virtualProfile?.lastName ?? "",
    smtpConfig,
  );

  if (!addResult.success) {
    await updateSequencerMailboxHealth(
      link.id,
      "UNHEALTHY" as const,
      `Retry failed: ${addResult.error ?? "Unknown error"}`,
    );
    return { success: false, error: addResult.error ?? "Failed to re-add mailbox to provider." };
  }

  // Reset to healthy
  await updateSequencerMailboxHealth(link.id, "HEALTHY" as const, null);
  return { success: true };
}

/**
 * Mark a mailbox health status manually (admin action).
 */
export async function setMailboxHealthStatus(
  mailboxId: string,
  healthStatus: HealthStatus,
  reason?: string,
): Promise<ActionResult> {
  const links = await findSequencerMailboxesByMailbox(mailboxId);
  if (links.length === 0) {
    return { success: false, error: "Mailbox is not connected to any sequencer." };
  }

  await updateSequencerMailboxHealth(links[0].id, healthStatus, reason);
  return { success: true };
}
