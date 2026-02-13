import { prisma } from "@/lib/db";
import type { DnsStatus, NameserverStatus } from "@/prisma/enums";

/** Shared filter to exclude soft-deleted domains */
const notDeleted = { deletedAt: null } as const;

export async function findAllDomains(userId: string) {
  return prisma.domain.findMany({
    where: { ...notDeleted, customer: { userId } },
    include: {
      customer: { select: { id: true, name: true } },
      _count: { select: { mailboxes: { where: { deletedAt: null } } } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function findDomainsByCustomerId(customerId: string, userId: string) {
  return prisma.domain.findMany({
    where: { customerId, ...notDeleted, customer: { userId } },
    include: { _count: { select: { mailboxes: { where: { deletedAt: null } } } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function findDomainById(id: string, userId: string) {
  return prisma.domain.findFirst({
    where: { id, ...notDeleted, customer: { userId } },
    include: {
      customer: { select: { id: true, name: true } },
      mailboxes: {
        where: { deletedAt: null },
        include: {
          virtualProfile: { select: { id: true, firstName: true, lastName: true, photoUrl: true } },
          domain: { select: { id: true, name: true } },
          sequencerMailboxes: {
            include: {
              sequencer: { select: { id: true, name: true, type: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });
}

export async function findDomainByName(name: string) {
  return prisma.domain.findFirst({ where: { name, ...notDeleted } });
}

export async function createDomain(data: {
  name: string;
  customerId: string;
}) {
  return prisma.domain.create({ data });
}

export async function updateDomain(
  id: string,
  data: {
    dnsStatus?: DnsStatus;
    nameserverStatus?: NameserverStatus;
    assignedNameservers?: string[];
    spfConfigured?: boolean;
    dkimConfigured?: boolean;
    dmarcConfigured?: boolean;
    cloudflareZoneId?: string | null;
  },
) {
  return prisma.domain.update({ where: { id }, data });
}

export async function deleteDomain(id: string) {
  return prisma.domain.update({ where: { id }, data: { deletedAt: new Date() } });
}

export async function countDomains(userId: string) {
  return prisma.domain.count({ where: { ...notDeleted, customer: { userId } } });
}

export async function countDomainsByStatus(userId: string, dnsStatus: DnsStatus) {
  return prisma.domain.count({ where: { dnsStatus, ...notDeleted, customer: { userId } } });
}
