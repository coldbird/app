import type { ActionResult } from "@/types";
import {
  findAllWarmupStrategies,
  findWarmupStrategyById,
  findDefaultWarmupStrategy,
  findDefaultStrategyForCustomer,
  createWarmupStrategy,
  updateWarmupStrategy,
  deleteWarmupStrategy,
  unsetGlobalDefault,
  unsetCustomerDefault,
  findActiveLinksForStrategy,
} from "@/repositories/warmup-strategy.repository";
import { findMailboxById } from "@/repositories/mailbox.repository";
import type { WarmupConfig } from "@/services/sequencer-providers/types";
import { guardCtdConfig, extractEmailDomain } from "@/services/sequencer-providers/ctd-guard";
import { mergeWarmupConfig } from "@/services/warmup-overrides.service";

/** Shape of a providerIds JSON entry on the Tag model */
interface TagProviderEntry {
  readonly sequencerId: string;
  readonly providerName: string;
  readonly providerTagId: string;
}

/**
 * Resolves provider-specific tag IDs for a given sequencer.
 * Falls back to tag labels when no provider mapping exists.
 */
export function resolveProviderTagIds(
  tags: readonly { label: string; providerIds?: unknown }[],
  sequencerId: string,
): string[] {
  return tags.map((tag) => {
    const entries = (tag.providerIds ?? []) as TagProviderEntry[];
    const match = entries.find((e) => e.sequencerId === sequencerId);
    return match?.providerTagId ?? tag.label;
  });
}

/** Maps a WarmupStrategy record (or equivalent data) to the provider WarmupConfig interface */
export function toWarmupConfig(strategy: {
  dailyWarmupLimit: number;
  incrementPerDay: number;
  disableSlowRamp: boolean;
  weekdaysOnly: boolean;
  readEmulation: boolean;
  warmCustomTrackingDomain: boolean;
  openRate: number;
  replyRate: number;
  spamProtection: number;
  markImportant: number;
  providerTagIds?: readonly string[];
}): WarmupConfig {
  return {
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
    warmupTags: strategy.providerTagIds?.length ? [...strategy.providerTagIds] : undefined,
  };
}

export async function listWarmupStrategies(userId: string): Promise<
  ActionResult<Awaited<ReturnType<typeof findAllWarmupStrategies>>>
> {
  const strategies = await findAllWarmupStrategies(userId);
  return { success: true, data: strategies };
}

export async function addWarmupStrategy(
  userId: string,
  data: {
    name: string;
    isDefault?: boolean;
    customerId?: string;
    dailyWarmupLimit?: number;
    incrementPerDay?: number;
    disableSlowRamp?: boolean;
    weekdaysOnly?: boolean;
    readEmulation?: boolean;
    warmCustomTrackingDomain?: boolean;
    openRate?: number;
    replyRate?: number;
    spamProtection?: number;
    markImportant?: number;
    tagIds?: string[];
  },
): Promise<ActionResult> {
  // If setting as default, unset existing defaults at the same scope
  if (data.isDefault) {
    if (data.customerId) {
      await unsetCustomerDefault(data.customerId, userId);
    } else {
      await unsetGlobalDefault(userId);
    }
  }

  await createWarmupStrategy({ ...data, userId });
  return { success: true };
}

export async function editWarmupStrategy(
  id: string,
  userId: string,
  data: {
    name?: string;
    isDefault?: boolean;
    customerId?: string | null;
    dailyWarmupLimit?: number;
    incrementPerDay?: number;
    disableSlowRamp?: boolean;
    weekdaysOnly?: boolean;
    readEmulation?: boolean;
    warmCustomTrackingDomain?: boolean;
    openRate?: number;
    replyRate?: number;
    spamProtection?: number;
    markImportant?: number;
    tagIds?: string[];
  },
): Promise<ActionResult> {
  const existing = await findWarmupStrategyById(id, userId);
  if (!existing) return { success: false, error: "Warmup strategy not found." };

  if (data.isDefault) {
    const scope = data.customerId ?? existing.customerId;
    if (scope) {
      await unsetCustomerDefault(scope, userId);
    } else {
      await unsetGlobalDefault(userId);
    }
  }

  await updateWarmupStrategy(id, data);
  return { success: true };
}

export async function removeWarmupStrategy(id: string, userId: string): Promise<ActionResult> {
  const existing = await findWarmupStrategyById(id, userId);
  if (!existing) return { success: false, error: "Warmup strategy not found." };

  await deleteWarmupStrategy(id);
  return { success: true };
}

/**
 * Resolves the warmup strategy for a mailbox.
 * Priority: mailbox override → customer default → global default
 */
export async function resolveWarmupStrategy(mailboxId: string, userId: string) {
  const mailbox = await findMailboxById(mailboxId, userId);
  if (!mailbox) return null;

  // 1. Per-mailbox override
  if (mailbox.warmupStrategyId) {
    return findWarmupStrategyById(mailbox.warmupStrategyId, userId);
  }

  // 2. Customer-level default (find via the mailbox's domain → customer)
  const customerId = mailbox.domain
    ? (await import("@/repositories/domain.repository").then(
        (m) => m.findDomainById(mailbox.domainId, userId),
      ))?.customerId
    : null;

  if (customerId) {
    const customerStrategy = await findDefaultStrategyForCustomer(customerId, userId);
    if (customerStrategy) return customerStrategy;
  }

  // 3. Global default
  return findDefaultWarmupStrategy(userId);
}

/**
 * Returns the list of active mailbox links for a strategy so the UI can iterate them.
 */
export async function getStrategyMailboxLinks(
  strategyId: string,
  userId: string,
): Promise<ActionResult<Array<{
  linkId: string;
  emailAddress: string;
  sequencerType: string;
}>>> {
  const strategy = await findWarmupStrategyById(strategyId, userId);
  if (!strategy) return { success: false, error: "Warmup strategy not found." };

  const links = await findActiveLinksForStrategy(
    strategyId, strategy.isDefault, strategy.customerId, userId,
  );
  if (links.length === 0) {
    return { success: false, error: "No active mailboxes are using this strategy." };
  }

  return {
    success: true,
    data: links.map((link) => ({
      linkId: link.id,
      emailAddress: link.mailbox.emailAddress,
      sequencerType: link.sequencer.type,
    })),
  };
}

/**
 * Push the current warmup strategy config to a single sequencer-mailbox link.
 */
export async function pushStrategyToSingleLink(
  strategyId: string,
  linkId: string,
  userId: string,
): Promise<ActionResult> {
  const strategy = await findWarmupStrategyById(strategyId, userId);
  if (!strategy) return { success: false, error: "Warmup strategy not found." };

  const links = await findActiveLinksForStrategy(
    strategyId, strategy.isDefault, strategy.customerId, userId,
  );
  const link = links.find((l) => l.id === linkId);
  if (!link) return { success: false, error: "Mailbox link not found or not active." };

  const { getProvider } = await import("@/services/sequencer-providers");

  // Merge per-mailbox overrides on top of strategy
  const merged = mergeWarmupConfig(strategy, link.mailbox);
  const providerTagIds = resolveProviderTagIds(strategy.tags, link.sequencer.id);
  const warmupConfig = toWarmupConfig({ ...merged, providerTagIds });

  const provider = getProvider(link.sequencer.type);
  const providerAccountId = link.providerAccountId ?? link.mailbox.emailAddress;
  const emailDomain = extractEmailDomain(link.mailbox.emailAddress);
  const ctdGuard = await guardCtdConfig(warmupConfig, provider, emailDomain);
  const result = await provider.updateWarmupSettings(link.sequencer.apiKey, providerAccountId, ctdGuard.data ?? warmupConfig);
  return {
    ...result,
    message: [ctdGuard.message, result.message].filter(Boolean).join(" → ") || undefined,
  };
}

/**
 * Push the current warmup strategy config to all active mailboxes using it.
 */
export async function pushStrategyToAllMailboxes(
  strategyId: string,
  userId: string,
): Promise<ActionResult<{ updated: number; failed: number }>> {
  const strategy = await findWarmupStrategyById(strategyId, userId);
  if (!strategy) return { success: false, error: "Warmup strategy not found." };

  const links = await findActiveLinksForStrategy(
    strategyId, strategy.isDefault, strategy.customerId, userId,
  );
  if (links.length === 0) {
    return { success: false, error: "No active mailboxes are using this strategy." };
  }

  const { getProvider } = await import("@/services/sequencer-providers");

  let updated = 0;
  let failed = 0;

  for (const link of links) {
    // Merge per-mailbox overrides on top of strategy
    const merged = mergeWarmupConfig(strategy, link.mailbox);
    const providerTagIds = resolveProviderTagIds(strategy.tags, link.sequencer.id);
    const warmupConfig = toWarmupConfig({ ...merged, providerTagIds });
    const provider = getProvider(link.sequencer.type);
    const providerAccountId = link.providerAccountId ?? link.mailbox.emailAddress;
    const emailDomain = extractEmailDomain(link.mailbox.emailAddress);
    const ctdGuard = await guardCtdConfig(warmupConfig, provider, emailDomain);
    const result = await provider.updateWarmupSettings(link.sequencer.apiKey, providerAccountId, ctdGuard.data ?? warmupConfig);
    if (result.success) {
      updated++;
    } else {
      failed++;
      console.warn(`[pushStrategy] Failed to update ${link.mailbox.emailAddress}: ${result.error}`);
    }
  }

  return { success: true, data: { updated, failed } };
}
