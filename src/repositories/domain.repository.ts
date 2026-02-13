import { prisma } from "@/lib/db";
import type { DnsStatus, NameserverStatus } from "@/prisma/enums";

/** Shared filter to exclude soft-deleted domains */
const notDeleted = { deletedAt: null } as const;

export async function findAllDomains() {
  return prisma.domain.findMany({
    where: notDeleted,
    include: {
      customer: { select: { id: true, name: true } },
      _count: { select: { mailboxes: { where: { deletedAt: null } } } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function findDomainsByCustomerId(customerId: string) {
  return prisma.domain.findMany({
    where: { customerId, ...notDeleted },
    include: { _count: { select: { mailboxes: { where: { deletedAt: null } } } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function findDomainById(id: string) {
  return prisma.domain.findFirst({
    where: { id, ...notDeleted },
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

export async function countDomains() {
  return prisma.domain.count({ where: notDeleted });
}

export async function countDomainsByStatus(dnsStatus: DnsStatus) {
  return prisma.domain.count({ where: { dnsStatus, ...notDeleted } });
}
