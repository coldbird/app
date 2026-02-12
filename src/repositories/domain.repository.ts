import { prisma } from "@/lib/db";

export async function findAllDomains() {
  return prisma.domain.findMany({
    include: {
      customer: { select: { id: true, name: true } },
      _count: { select: { mailboxes: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function findDomainsByCustomerId(customerId: string) {
  return prisma.domain.findMany({
    where: { customerId },
    include: { _count: { select: { mailboxes: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function findDomainById(id: string) {
  return prisma.domain.findUnique({
    where: { id },
    include: {
      customer: { select: { id: true, name: true } },
      mailboxes: {
        include: {
          virtualProfile: { select: { id: true, firstName: true, lastName: true } },
          domain: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });
}

export async function findDomainByName(name: string) {
  return prisma.domain.findUnique({ where: { name } });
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
    dnsStatus?: string;
    spfConfigured?: boolean;
    dkimConfigured?: boolean;
    dmarcConfigured?: boolean;
    cloudflareZoneId?: string;
  },
) {
  return prisma.domain.update({ where: { id }, data });
}

export async function deleteDomain(id: string) {
  return prisma.domain.delete({ where: { id } });
}

export async function countDomains() {
  return prisma.domain.count();
}

export async function countDomainsByStatus(dnsStatus: string) {
  return prisma.domain.count({ where: { dnsStatus } });
}
