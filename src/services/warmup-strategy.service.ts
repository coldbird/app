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
} from "@/repositories/warmup-strategy.repository";
import { findMailboxById } from "@/repositories/mailbox.repository";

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
    initialDays?: number;
    initialDailyLimit?: number;
    initialIncreasePerDay?: boolean;
    postInitialDailyLimit?: number;
    postInitialIncreasePerDay?: boolean;
    weekdaysOnly?: boolean;
    readEmulation?: boolean;
    warmCustomTrackingDomain?: boolean;
    openRate?: number;
    spamProtection?: number;
    markImportant?: number;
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
    initialDays?: number;
    initialDailyLimit?: number;
    initialIncreasePerDay?: boolean;
    postInitialDailyLimit?: number;
    postInitialIncreasePerDay?: boolean;
    weekdaysOnly?: boolean;
    readEmulation?: boolean;
    warmCustomTrackingDomain?: boolean;
    openRate?: number;
    spamProtection?: number;
    markImportant?: number;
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
