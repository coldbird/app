import { prisma } from "@/lib/db";

export async function findAllWarmupStrategies() {
  return prisma.warmupStrategy.findMany({
    include: {
      customer: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function findWarmupStrategyById(id: string) {
  return prisma.warmupStrategy.findUnique({
    where: { id },
    include: {
      customer: { select: { id: true, name: true } },
    },
  });
}

export async function findDefaultWarmupStrategy() {
  return prisma.warmupStrategy.findFirst({
    where: { isDefault: true, customerId: null },
  });
}

export async function findWarmupStrategiesByCustomerId(customerId: string) {
  return prisma.warmupStrategy.findMany({
    where: { customerId },
    orderBy: { createdAt: "desc" },
  });
}

export async function findDefaultStrategyForCustomer(customerId: string) {
  return prisma.warmupStrategy.findFirst({
    where: { customerId, isDefault: true },
  });
}

export async function createWarmupStrategy(data: {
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
}) {
  return prisma.warmupStrategy.create({ data });
}

export async function updateWarmupStrategy(
  id: string,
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
) {
  return prisma.warmupStrategy.update({ where: { id }, data });
}

export async function deleteWarmupStrategy(id: string) {
  return prisma.warmupStrategy.delete({ where: { id } });
}

export async function unsetGlobalDefault() {
  return prisma.warmupStrategy.updateMany({
    where: { isDefault: true, customerId: null },
    data: { isDefault: false },
  });
}

export async function unsetCustomerDefault(customerId: string) {
  return prisma.warmupStrategy.updateMany({
    where: { isDefault: true, customerId },
    data: { isDefault: false },
  });
}
