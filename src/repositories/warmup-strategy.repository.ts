import { prisma } from "@/lib/db";

export async function findAllWarmupStrategies(userId: string) {
  return prisma.warmupStrategy.findMany({
    where: { userId },
    include: {
      customer: { select: { id: true, name: true } },
      tags: { select: { id: true, label: true, providerIds: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function findWarmupStrategyById(id: string, userId: string) {
  return prisma.warmupStrategy.findFirst({
    where: { id, userId },
    include: {
      customer: { select: { id: true, name: true } },
      tags: { select: { id: true, label: true, providerIds: true } },
    },
  });
}

export async function findDefaultWarmupStrategy(userId: string) {
  return prisma.warmupStrategy.findFirst({
    where: { userId, isDefault: true, customerId: null },
    include: {
      tags: { select: { id: true, label: true, providerIds: true } },
    },
  });
}

export async function findWarmupStrategiesByCustomerId(customerId: string, userId: string) {
  return prisma.warmupStrategy.findMany({
    where: { customerId, userId },
    include: {
      tags: { select: { id: true, label: true, providerIds: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function findDefaultStrategyForCustomer(customerId: string, userId: string) {
  return prisma.warmupStrategy.findFirst({
    where: { customerId, userId, isDefault: true },
    include: {
      tags: { select: { id: true, label: true, providerIds: true } },
    },
  });
}

export async function createWarmupStrategy(data: {
  userId: string;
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
}) {
  const { tagIds, ...rest } = data;
  return prisma.warmupStrategy.create({
    data: {
      ...rest,
      ...(tagIds?.length ? { tags: { connect: tagIds.map((id) => ({ id })) } } : {}),
    },
  });
}

export async function updateWarmupStrategy(
  id: string,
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
) {
  const { tagIds, ...rest } = data;
  return prisma.warmupStrategy.update({
    where: { id },
    data: {
      ...rest,
      ...(tagIds !== undefined ? { tags: { set: tagIds.map((id) => ({ id })) } } : {}),
    },
  });
}

export async function deleteWarmupStrategy(id: string) {
  return prisma.warmupStrategy.delete({ where: { id } });
}

export async function unsetGlobalDefault(userId: string) {
  return prisma.warmupStrategy.updateMany({
    where: { userId, isDefault: true, customerId: null },
    data: { isDefault: false },
  });
}

export async function unsetCustomerDefault(customerId: string, userId: string) {
  return prisma.warmupStrategy.updateMany({
    where: { userId, isDefault: true, customerId },
    data: { isDefault: false },
  });
}

/**
 * Finds all sequencer-mailbox links that resolve to a warmup strategy
 * using the 3-tier cascade: explicit assignment → customer default → global default.
 * Only returns links with active warmup status (WARMING, WARMED, or PAUSED)
 * on non-soft-deleted mailboxes.
 */
export async function findActiveLinksForStrategy(
  strategyId: string,
  isDefault: boolean,
  customerId: string | null,
  userId: string,
) {
  const baseWhere = {
    warmupStatus: { in: ["WARMING", "WARMED", "PAUSED"] as const },
    mailbox: { deletedAt: null },
  };

  // Branch A: mailboxes explicitly assigned to this strategy
  const explicitCondition = {
    ...baseWhere,
    mailbox: { ...baseWhere.mailbox, warmupStrategyId: strategyId },
  };

  const orConditions: Array<Record<string, unknown>> = [explicitCondition];

  if (isDefault && customerId) {
    // Branch B: customer-level default — mailboxes with no explicit strategy
    // whose domain belongs to this customer
    orConditions.push({
      ...baseWhere,
      mailbox: {
        ...baseWhere.mailbox,
        warmupStrategyId: null,
        domain: { customerId },
      },
    });
  } else if (isDefault && !customerId) {
    // Branch C: global default — mailboxes with no explicit strategy
    // whose customer does NOT have a customer-level default
    const customerIdsWithDefaults = await prisma.warmupStrategy.findMany({
      where: { userId, isDefault: true, customerId: { not: null } },
      select: { customerId: true },
    });
    const excludedCustomerIds = customerIdsWithDefaults
      .map((s) => s.customerId)
      .filter((id): id is string => id !== null);

    orConditions.push({
      ...baseWhere,
      mailbox: {
        ...baseWhere.mailbox,
        warmupStrategyId: null,
        domain: {
          ...(excludedCustomerIds.length > 0
            ? { customerId: { notIn: excludedCustomerIds } }
            : {}),
        },
      },
    });
  }

  return prisma.sequencerMailbox.findMany({
    where: { OR: orConditions },
    select: {
      id: true,
      providerAccountId: true,
      mailbox: {
        select: {
          id: true,
          emailAddress: true,
          warmupDailyLimit: true,
          warmupIncrementPerDay: true,
          warmupDisableSlowRamp: true,
          warmupWeekdaysOnly: true,
          warmupReadEmulation: true,
          warmupCustomTrackingDomain: true,
          warmupOpenRate: true,
          warmupReplyRate: true,
          warmupSpamProtection: true,
          warmupMarkImportant: true,
          warmupHasOverrides: true,
        },
      },
      sequencer: { select: { id: true, type: true, apiKey: true } },
    },
  });
}
