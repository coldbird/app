import { prisma } from "@/lib/db";

export async function upsertDnsEditToken(
  userId: string,
  domainId: string,
  code: string,
  expiresAt: Date,
) {
  return prisma.dnsEditToken.upsert({
    where: { userId_domainId: { userId, domainId } },
    create: { userId, domainId, code, expiresAt },
    update: { code, expiresAt, verifiedAt: null },
  });
}

export async function findActiveDnsEditSession(userId: string, domainId: string) {
  return prisma.dnsEditToken.findFirst({
    where: {
      userId,
      domainId,
      verifiedAt: { not: null },
      expiresAt: { gt: new Date() },
    },
    select: { id: true, expiresAt: true, verifiedAt: true },
  });
}

export async function findPendingDnsEditToken(
  userId: string,
  domainId: string,
  code: string,
) {
  return prisma.dnsEditToken.findFirst({
    where: {
      userId,
      domainId,
      code,
      verifiedAt: null,
      expiresAt: { gt: new Date() },
    },
    select: { id: true },
  });
}

export async function markDnsEditTokenVerified(id: string) {
  return prisma.dnsEditToken.update({
    where: { id },
    data: { verifiedAt: new Date() },
    select: { id: true, expiresAt: true },
  });
}

export async function deleteDnsEditTokensForDomain(domainId: string) {
  return prisma.dnsEditToken.deleteMany({ where: { domainId } });
}
