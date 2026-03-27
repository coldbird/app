import { prisma } from "@/lib/db";
import type { Gender } from "@/prisma/enums";
import type { Prisma } from "@/prisma/client";

const USER_PAGE_SIZE = 20;

// ─── List filter types ──────────────────────────────────────────────────

interface ProfileListFilters {
  readonly userId: string;
  readonly genders?: readonly string[];
  readonly search?: string;
  readonly customerId?: string;
  readonly minAge?: number;
  readonly maxAge?: number;
}

function buildProfileListWhere(filters: ProfileListFilters): Prisma.VirtualProfileWhereInput {
  const where: Prisma.VirtualProfileWhereInput = {
    customer: { userId: filters.userId },
  };

  if (filters.genders && filters.genders.length > 0) {
    where.gender = { in: filters.genders as Gender[] };
  }

  if (filters.customerId) {
    where.customerId = filters.customerId;
  }

  if (filters.minAge !== undefined || filters.maxAge !== undefined) {
    where.age = {};
    if (filters.minAge !== undefined) {
      where.age.gte = filters.minAge;
    }
    if (filters.maxAge !== undefined) {
      where.age.lte = filters.maxAge;
    }
  }

  if (filters.search) {
    const term = filters.search;
    where.OR = [
      { firstName: { contains: term, mode: "insensitive" } },
      { lastName: { contains: term, mode: "insensitive" } },
      { customer: { name: { contains: term, mode: "insensitive" }, userId: filters.userId } },
    ];
  }

  return where;
}

const PROFILE_LIST_INCLUDE = {
  customer: { select: { id: true, name: true } },
  _count: { select: { mailboxes: { where: { deletedAt: null } } } },
} as const;

export async function findProfileOptions(userId: string, customerId?: string) {
  return prisma.virtualProfile.findMany({
    where: {
      customer: { userId },
      ...(customerId ? { customerId } : {}),
    },
    select: { id: true, firstName: true, lastName: true, customerId: true },
    orderBy: { firstName: "asc" },
  });
}

export async function findAllVirtualProfiles(userId: string) {
  return prisma.virtualProfile.findMany({
    where: { customer: { userId } },
    include: {
      customer: { select: { id: true, name: true } },
      _count: { select: { mailboxes: { where: { deletedAt: null } } } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function findVirtualProfilesByCustomerId(customerId: string, userId: string) {
  return prisma.virtualProfile.findMany({
    where: { customerId, customer: { userId } },
    include: { _count: { select: { mailboxes: { where: { deletedAt: null } } } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function findVirtualProfileById(id: string, userId: string) {
  return prisma.virtualProfile.findFirst({
    where: { id, customer: { userId } },
    include: {
      customer: { select: { id: true, name: true } },
      _count: { select: { mailboxes: { where: { deletedAt: null } } } },
    },
  });
}

export async function createVirtualProfile(data: {
  firstName: string;
  lastName: string;
  photoUrl?: string;
  gender?: Gender | null;
  age?: number;
  customerId: string;
}) {
  return prisma.virtualProfile.create({ data });
}

export async function updateVirtualProfile(
  id: string,
  data: {
    firstName?: string;
    lastName?: string;
    photoUrl?: string;
    gender?: Gender | null;
    age?: number;
  },
) {
  return prisma.virtualProfile.update({ where: { id }, data });
}

export async function deleteVirtualProfile(id: string) {
  return prisma.virtualProfile.delete({ where: { id } });
}

export async function countVirtualProfiles(userId: string) {
  return prisma.virtualProfile.count({ where: { customer: { userId } } });
}

// ─── Paginated listing with server-side filters ─────────────────────────

/**
 * Paginated profile listing with multi-select gender, search, and customer filters.
 */
export async function findProfilesPaginated(
  filters: ProfileListFilters & { page?: number },
) {
  const page = Math.max(1, filters.page ?? 1);
  const where = buildProfileListWhere(filters);

  const [items, total] = await Promise.all([
    prisma.virtualProfile.findMany({
      where,
      include: PROFILE_LIST_INCLUDE,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * USER_PAGE_SIZE,
      take: USER_PAGE_SIZE,
    }),
    prisma.virtualProfile.count({ where }),
  ]);

  return { items, total, page, pageSize: USER_PAGE_SIZE };
}

/**
 * Count profiles grouped by gender for filter pills.
 * Excludes genders from the where clause so counts remain accurate across gender selections.
 */
export async function countProfilesByGenderGroup(
  filters: Omit<ProfileListFilters, "genders">,
): Promise<Record<string, number>> {
  const where = buildProfileListWhere({ ...filters, genders: undefined } as ProfileListFilters);
  const groups = await prisma.virtualProfile.groupBy({
    by: ["gender"],
    where,
    _count: { gender: true },
  });
  const counts: Record<string, number> = {};
  for (const g of groups) {
    if (g.gender) {
      counts[g.gender] = g._count.gender;
    }
  }
  return counts;
}
