import { prisma } from "@/lib/db";
import type { Prisma } from "@/prisma/client";
import type { CustomerStatus } from "@/prisma/enums";

const USER_PAGE_SIZE = 20;

// ── Filters ─────────────────────────────────────────────────────

interface CustomerListFilters {
  readonly userId: string;
  readonly statuses?: readonly string[];
  readonly search?: string;
}

function buildCustomerListWhere(filters: CustomerListFilters): Prisma.CustomerWhereInput {
  const where: Prisma.CustomerWhereInput = { userId: filters.userId };

  if (filters.statuses && filters.statuses.length > 0) {
    where.status = { in: filters.statuses as CustomerStatus[] };
  }

  if (filters.search) {
    const term = filters.search;
    where.OR = [
      { name: { contains: term, mode: "insensitive" } },
      { primaryDomain: { contains: term, mode: "insensitive" } },
      { email: { contains: term, mode: "insensitive" } },
    ];
  }

  return where;
}

const CUSTOMER_LIST_INCLUDE = {
  _count: {
    select: {
      domains: { where: { deletedAt: null } },
      virtualProfiles: true,
    },
  },
  domains: {
    where: { deletedAt: null },
    select: {
      _count: { select: { mailboxes: { where: { deletedAt: null } } } },
    },
  },
} as const;

// ── Queries ─────────────────────────────────────────────────────

export async function findCustomerOptions(userId: string) {
  return prisma.customer.findMany({
    where: { userId },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}

export async function findAllCustomers(userId: string) {
  return prisma.customer.findMany({
    where: { userId },
    include: CUSTOMER_LIST_INCLUDE,
    orderBy: { createdAt: "desc" },
  });
}

/**
 * Paginated customer listing with status + search filters.
 */
export async function findCustomersPaginated(
  filters: CustomerListFilters & { page?: number },
) {
  const page = Math.max(1, filters.page ?? 1);
  const where = buildCustomerListWhere(filters);

  const [items, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      include: CUSTOMER_LIST_INCLUDE,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * USER_PAGE_SIZE,
      take: USER_PAGE_SIZE,
    }),
    prisma.customer.count({ where }),
  ]);

  return { items, total, page, pageSize: USER_PAGE_SIZE };
}

/**
 * Count customers grouped by status for filter pills.
 * Excludes status filter so counts stay accurate across status selections.
 */
export async function countCustomersByStatusGroup(
  filters: Omit<CustomerListFilters, "statuses">,
): Promise<Record<string, number>> {
  const where = buildCustomerListWhere({ ...filters, statuses: undefined } as CustomerListFilters);
  const groups = await prisma.customer.groupBy({
    by: ["status"],
    where,
    _count: { status: true },
  });
  const counts: Record<string, number> = {};
  for (const g of groups) {
    counts[g.status] = g._count.status;
  }
  return counts;
}

export async function findCustomerById(id: string, userId: string) {
  return prisma.customer.findFirst({
    where: { id, userId },
    include: {
      domains: {
        where: { deletedAt: null },
        include: {
          _count: { select: { mailboxes: { where: { deletedAt: null } } } },
          mailboxes: {
            where: { deletedAt: null },
            include: {
              virtualProfile: { select: { id: true, firstName: true, lastName: true, photoUrl: true } },
              sequencerMailboxes: { include: { sequencer: { select: { id: true, name: true, type: true } } } },
            },
            orderBy: { createdAt: "desc" },
          },
        },
        orderBy: { createdAt: "desc" },
      },
      virtualProfiles: {
        include: { _count: { select: { mailboxes: { where: { deletedAt: null } } } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });
}

export async function createCustomer(data: {
  userId: string;
  name: string;
  email?: string;
  phone?: string;
  notes?: string;
  primaryDomain?: string;
}) {
  return prisma.customer.create({ data });
}

export async function updateCustomer(
  id: string,
  userId: string,
  data: {
    name?: string;
    email?: string;
    phone?: string;
    notes?: string;
    primaryDomain?: string;
    status?: CustomerStatus;
  },
) {
  return prisma.customer.updateMany({ where: { id, userId }, data });
}

export async function deleteCustomer(id: string, userId: string) {
  return prisma.customer.deleteMany({ where: { id, userId } });
}

export async function findCustomerByPrimaryDomain(primaryDomain: string, excludeId?: string) {
  return prisma.customer.findFirst({
    where: {
      primaryDomain,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true },
  });
}

export async function countCustomers(userId: string) {
  return prisma.customer.count({ where: { userId } });
}

export async function countCustomersByStatus(userId: string, status: CustomerStatus) {
  return prisma.customer.count({ where: { userId, status } });
}
