import { prisma } from "@/lib/db";

export async function findAllWarmupStrategies(userId: string) {
  return prisma.warmupStrategy.findMany({
    where: { userId },
    include: {
      customer: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function findWarmupStrategyById(id: string, userId: string) {
  return prisma.warmupStrategy.findFirst({
    where: { id, userId },
    include: {
      customer: { select: { id: true, name: true } },
    },
  });
}

export async function findDefaultWarmupStrategy(userId: string) {
  return prisma.warmupStrategy.findFirst({
    where: { userId, isDefault: true, customerId: null },
  });
}

export async function findWarmupStrategiesByCustomerId(customerId: string, userId: string) {
  return prisma.warmupStrategy.findMany({
    where: { customerId, userId },
    orderBy: { createdAt: "desc" },
  });
}

export async function findDefaultStrategyForCustomer(customerId: string, userId: string) {
  return prisma.warmupStrategy.findFirst({
    where: { customerId, userId, isDefault: true },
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
}) {
  return prisma.warmupStrategy.create({ data });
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
  },
) {
  return prisma.warmupStrategy.update({ where: { id }, data });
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
 * Finds all sequencer-mailbox links for mailboxes directly assigned to a warmup strategy
 * that have an active warmup status (WARMING, WARMED, or PAUSED) and are not soft-deleted.
 */
export async function findActiveLinksForStrategy(strategyId: string) {
  return prisma.sequencerMailbox.findMany({
    where: {
      mailbox: {
        warmupStrategyId: strategyId,
        deletedAt: null,
      },
      warmupStatus: { in: ["WARMING", "WARMED", "PAUSED"] },
    },
    select: {
      id: true,
      providerAccountId: true,
      mailbox: { select: { id: true, emailAddress: true } },
      sequencer: { select: { id: true, type: true, apiKey: true } },
    },
  });
}
