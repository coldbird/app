import { prisma } from "@/lib/db";
import type { DnsStatus, NameserverStatus } from "@/prisma/enums";
import type { Prisma } from "@/prisma/client";

/** Shared filter to exclude soft-deleted domains */
const notDeleted = { deletedAt: null } as const;

const USER_PAGE_SIZE = 20;

// ─── List filter types ──────────────────────────────────────────────────

interface DomainListFilters {
  readonly userId: string;
  readonly nsStatuses?: readonly string[];
  readonly dnsStatuses?: readonly string[];
  readonly search?: string;
  readonly customerId?: string;
  readonly spfConfigured?: boolean;
  readonly dkimConfigured?: boolean;
  readonly dmarcConfigured?: boolean;
}

function buildDomainListWhere(filters: DomainListFilters): Prisma.DomainWhereInput {
  const where: Prisma.DomainWhereInput = {
    ...notDeleted,
    customer: { userId: filters.userId },
  };

  if (filters.nsStatuses && filters.nsStatuses.length > 0) {
    where.nameserverStatus = { in: filters.nsStatuses as NameserverStatus[] };
  }

  if (filters.dnsStatuses && filters.dnsStatuses.length > 0) {
    where.dnsStatus = { in: filters.dnsStatuses as DnsStatus[] };
  }

  if (filters.customerId) {
    where.customerId = filters.customerId;
  }

  if (filters.spfConfigured !== undefined) {
    where.spfConfigured = filters.spfConfigured;
  }

  if (filters.dkimConfigured !== undefined) {
    where.dkimConfigured = filters.dkimConfigured;
  }

  if (filters.dmarcConfigured !== undefined) {
    where.dmarcConfigured = filters.dmarcConfigured;
  }

  if (filters.search) {
    const term = filters.search;
    where.OR = [
      { name: { contains: term, mode: "insensitive" } },
      { customer: { name: { contains: term, mode: "insensitive" }, userId: filters.userId } },
    ];
  }

  return where;
}

const DOMAIN_LIST_INCLUDE = {
  customer: { select: { id: true, name: true } },
  _count: { select: { mailboxes: { where: { deletedAt: null } } } },
} as const;

export async function findDomainOptions(userId: string, customerId?: string) {
  return prisma.domain.findMany({
    where: {
      ...notDeleted,
      customer: { userId },
      ...(customerId ? { customerId } : {}),
    },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}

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

export async function findDomainsWithFirstMailboxProvider(userId: string) {
  const rows = await prisma.domain.findMany({
    where: { ...notDeleted, customer: { userId } },
    select: {
      id: true,
      name: true,
      customerId: true,
      mailboxes: {
        take: 1,
        where: { deletedAt: null },
        select: { provider: true },
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: { name: "asc" },
  });
  return rows.map((d) => ({
    id: d.id,
    name: d.name,
    customerId: d.customerId,
    mailboxProvider: d.mailboxes[0]?.provider ?? null,
  }));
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

// ─── Paginated listing with server-side filters ─────────────────────────

/**
 * Paginated domain listing with multi-select NS status, DNS status, search, and customer filters.
 */
export async function findDomainsPaginated(
  filters: DomainListFilters & { page?: number },
) {
  const page = Math.max(1, filters.page ?? 1);
  const where = buildDomainListWhere(filters);

  const [items, total] = await Promise.all([
    prisma.domain.findMany({
      where,
      include: DOMAIN_LIST_INCLUDE,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * USER_PAGE_SIZE,
      take: USER_PAGE_SIZE,
    }),
    prisma.domain.count({ where }),
  ]);

  return { items, total, page, pageSize: USER_PAGE_SIZE };
}

/**
 * Count domains grouped by NS status for filter pills.
 * Excludes nsStatuses from the where clause so counts remain accurate across status selections.
 */
export async function countDomainsByNsStatusGroup(
  filters: Omit<DomainListFilters, "nsStatuses">,
): Promise<Record<string, number>> {
  const where = buildDomainListWhere({ ...filters, nsStatuses: undefined } as DomainListFilters);
  const groups = await prisma.domain.groupBy({
    by: ["nameserverStatus"],
    where,
    _count: { nameserverStatus: true },
  });
  const counts: Record<string, number> = {};
  for (const g of groups) {
    counts[g.nameserverStatus] = g._count.nameserverStatus;
  }
  return counts;
}

/**
 * Count domains grouped by DNS status for filter pills.
 * Excludes dnsStatuses from the where clause so counts remain accurate across status selections.
 */
export async function countDomainsByDnsStatusGroup(
  filters: Omit<DomainListFilters, "dnsStatuses">,
): Promise<Record<string, number>> {
  const where = buildDomainListWhere({ ...filters, dnsStatuses: undefined } as DomainListFilters);
  const groups = await prisma.domain.groupBy({
    by: ["dnsStatus"],
    where,
    _count: { dnsStatus: true },
  });
  const counts: Record<string, number> = {};
  for (const g of groups) {
    counts[g.dnsStatus] = g._count.dnsStatus;
  }
  return counts;
}

/**
 * Find all non-deleted domains for a user (for bulk verification).
 * No NS status filter — the verification service handles NS checks at runtime.
 */
export async function findVerifiableDomains(
  userId: string,
): Promise<{ id: string; name: string }[]> {
  return prisma.domain.findMany({
    where: { ...notDeleted, customer: { userId } },
    select: { id: true, name: true },
    orderBy: { createdAt: "desc" },
  });
}

/**
 * Find all non-deleted domains with NS_ASSIGNED status that have
 * assigned nameservers — candidates for bulk resume onboarding.
 */
export async function findResumableDomains(
  userId: string,
): Promise<{ id: string; name: string; assignedNameservers: string[] }[]> {
  return prisma.domain.findMany({
    where: {
      ...notDeleted,
      customer: { userId },
      nameserverStatus: "NS_ASSIGNED",
      assignedNameservers: { isEmpty: false },
    },
    select: { id: true, name: true, assignedNameservers: true },
    orderBy: { createdAt: "desc" },
  });
}

/** Return all active domain names owned by a user (for warmup classifier). */
export async function findUserDomainNames(userId: string): Promise<string[]> {
  const domains = await prisma.domain.findMany({
    where: { ...notDeleted, customer: { userId } },
    select: { name: true },
  });
  return domains.map((d) => d.name);
}

/** Return the Cloudflare zone ID for a domain (admin use, no user scope). */
export async function findDomainCloudflareZoneById(
  id: string
): Promise<string | null> {
  const domain = await prisma.domain.findUnique({
    where: { id },
    select: { cloudflareZoneId: true },
  });
  return domain?.cloudflareZoneId ?? null;
}
