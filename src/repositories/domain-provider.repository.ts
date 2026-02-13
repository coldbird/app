import { prisma } from "@/lib/db";
import type { DomainProviderStatus, DomainProviderType } from "@/prisma/enums";

// ─── Domain Provider CRUD ───────────────────────────────────────────────────

export async function findAllDomainProviders(userId: string) {
  return prisma.domainProvider.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

export async function findDomainProviderById(id: string, userId: string) {
  return prisma.domainProvider.findFirst({
    where: { id, userId },
  });
}

export async function findActiveDomainProviders(userId: string) {
  return prisma.domainProvider.findMany({
    where: { userId, status: "ACTIVE" as const },
    orderBy: { createdAt: "desc" },
  });
}

export async function createDomainProvider(data: {
  userId: string;
  name: string;
  type: DomainProviderType;
  apiKey: string;
  apiSecret: string;
  status?: DomainProviderStatus;
  lastValidatedAt?: Date;
}) {
  return prisma.domainProvider.create({ data });
}

export async function updateDomainProvider(
  id: string,
  data: {
    name?: string;
    apiKey?: string;
    apiSecret?: string;
    status?: DomainProviderStatus;
    lastValidatedAt?: Date;
  },
) {
  return prisma.domainProvider.update({ where: { id }, data });
}

export async function deleteDomainProvider(id: string) {
  return prisma.domainProvider.delete({ where: { id } });
}
