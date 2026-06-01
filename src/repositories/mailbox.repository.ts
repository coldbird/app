import { prisma } from "@/lib/db";
import type { MailboxProvider, MailboxStatus } from "@/prisma/enums";
import type { Prisma } from "@/prisma/client";

/** Shared filter to exclude soft-deleted mailboxes */
const notDeleted = { deletedAt: null } as const;

/** Join filter to scope mailboxes to a user via domain → customer */
function userScope(userId: string) {
  return { domain: { customer: { userId } } } as const;
}

const USER_PAGE_SIZE = 20;

// ─── List filter types ──────────────────────────────────────────────────

interface MailboxListFilters {
  readonly userId: string;
  readonly statuses?: readonly string[];
  readonly providers?: readonly string[];
  readonly search?: string;
  readonly domainId?: string;
  readonly customerId?: string;
  readonly virtualProfileId?: string;
  readonly isAdmin?: boolean;
}

function buildMailboxListWhere(filters: MailboxListFilters): Prisma.MailboxWhereInput {
  const where: Prisma.MailboxWhereInput = {
    ...notDeleted,
    ...userScope(filters.userId),
    isSystem: false,
  };

  if (filters.statuses && filters.statuses.length > 0) {
    where.status = { in: filters.statuses as MailboxStatus[] };
  }

  if (filters.providers && filters.providers.length > 0) {
    where.provider = { in: filters.providers as MailboxProvider[] };
  }

  if (filters.domainId) {
    where.domainId = filters.domainId;
  }

  if (filters.customerId) {
    where.domain = { ...where.domain as object, customerId: filters.customerId };
  }

  if (filters.virtualProfileId) {
    where.virtualProfileId = filters.virtualProfileId;
  }

  if (filters.isAdmin !== undefined) {
    where.isAdmin = filters.isAdmin;
  }

  if (filters.search) {
    const term = filters.search;
    where.OR = [
      { emailAddress: { contains: term, mode: "insensitive" } },
      { domain: { name: { contains: term, mode: "insensitive" } } },
      { virtualProfile: { firstName: { contains: term, mode: "insensitive" } } },
      { virtualProfile: { lastName: { contains: term, mode: "insensitive" } } },
    ];
  }

  return where;
}

const MAILBOX_LIST_INCLUDE = {
  domain: { select: { id: true, name: true } },
  virtualProfile: { select: { id: true, firstName: true, lastName: true, photoUrl: true } },
  sequencerMailboxes: {
    include: {
      sequencer: { select: { id: true, name: true, type: true } },
    },
  },
} as const;

export async function findAllMailboxes(userId: string) {
  return prisma.mailbox.findMany({
    where: { ...notDeleted, ...userScope(userId) },
    include: MAILBOX_LIST_INCLUDE,
    orderBy: { createdAt: "desc" },
  });
}

export async function findMailboxOptions(
  userId: string,
  domainId?: string,
  customerId?: string,
  profileId?: string,
) {
  return prisma.mailbox.findMany({
    where: {
      ...notDeleted,
      ...userScope(userId),
      isSystem: false,
      status: "ACTIVE",
      ...(domainId ? { domainId } : {}),
      ...(customerId ? { domain: { ...userScope(userId).domain, customerId } } : {}),
      ...(profileId ? { virtualProfileId: profileId } : {}),
    },
    select: {
      id: true,
      emailAddress: true,
      domainId: true,
      createdAt: true,
      domain: { select: { name: true, customer: { select: { name: true } } } },
      virtualProfile: { select: { firstName: true, lastName: true, photoUrl: true } },
    },
    orderBy: { emailAddress: "asc" },
  });
}

export async function findMailboxesByDomainId(domainId: string, userId: string) {
  return prisma.mailbox.findMany({
    where: { domainId, ...notDeleted, ...userScope(userId) },
    include: MAILBOX_LIST_INCLUDE,
    orderBy: { createdAt: "desc" },
  });
}

export async function findMailboxesByProfileId(virtualProfileId: string, userId: string) {
  return prisma.mailbox.findMany({
    where: { virtualProfileId, ...notDeleted, ...userScope(userId) },
    include: MAILBOX_LIST_INCLUDE,
    orderBy: { createdAt: "desc" },
  });
}

export async function findMailboxById(id: string, userId: string) {
  return prisma.mailbox.findFirst({
    where: { id, ...notDeleted, ...userScope(userId) },
    include: {
      domain: {
        select: {
          id: true,
          name: true,
          customerId: true,
          customer: { select: { id: true, name: true } },
        },
      },
      virtualProfile: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          photoUrl: true,
          gender: true,
          age: true,
        },
      },
      sequencerMailboxes: {
        include: {
          sequencer: { select: { id: true, name: true, type: true } },
        },
      },
    },
  });
}

/** Global uniqueness check — checks ALL rows including soft-deleted (unique constraint is DB-wide) */
export async function findMailboxByEmail(emailAddress: string) {
  return prisma.mailbox.findFirst({ where: { emailAddress } });
}

/** Hard-delete any soft-deleted mailbox with this email so the address can be reused */
export async function purgeDeletedMailboxByEmail(emailAddress: string) {
  return prisma.mailbox.deleteMany({ where: { emailAddress, deletedAt: { not: null } } });
}

export async function createMailbox(data: {
  emailAddress: string;
  password: string;
  provider: MailboxProvider;
  domainId: string;
  virtualProfileId: string;
  isAdmin?: boolean;
  smtpHost?: string;
  smtpPort?: number;
  smtpUsername?: string;
  smtpPassword?: string;
}) {
  try{
    return await prisma.mailbox.create({ data });
  }catch(e){
    console.error(JSON.stringify(e))
    throw e
  }
}

export async function updateMailboxStatus(id: string, status: MailboxStatus) {
  return prisma.mailbox.update({ where: { id }, data: { status } });
}

export async function updateMailboxPassword(id: string, password: string) {
  return prisma.mailbox.update({ where: { id }, data: { password } });
}

export async function updateMailboxProvider(
  id: string,
  provider: MailboxProvider,
  serverConfig: {
    smtpHost: string;
    smtpPort: number;
    smtpUsername: string;
    smtpPassword: string | null;
    imapHost: string;
    imapPort: number;
    imapUsername: string;
  },
) {
  return prisma.mailbox.update({
    where: { id },
    data: { provider, ...serverConfig },
  });
}

export async function deleteMailbox(id: string) {
  return prisma.mailbox.update({ where: { id }, data: { deletedAt: new Date() } });
}

export async function bulkUpdateMailboxStatus(ids: string[], status: MailboxStatus) {
  return prisma.mailbox.updateMany({
    where: { id: { in: ids } },
    data: { status },
  });
}

// ─── Warmup Override Persistence ────────────────────────────────────────

import type { WarmupOverrideFields } from "@/types/warmup.types";

/** Persist per-mailbox warmup overrides. Null values = inherit from strategy. */
export async function updateMailboxWarmupOverrides(
  id: string,
  overrides: WarmupOverrideFields,
): Promise<void> {
  const hasOverrides = Object.values(overrides).some((v) => v !== null && v !== undefined);
  await prisma.mailbox.update({
    where: { id },
    data: { ...overrides, warmupHasOverrides: hasOverrides },
  });
}

/** Clear all per-mailbox warmup overrides — revert to strategy values. */
export async function clearMailboxWarmupOverrides(id: string): Promise<void> {
  await prisma.mailbox.update({
    where: { id },
    data: {
      warmupDailyLimit: null,
      warmupIncrementPerDay: null,
      warmupDisableSlowRamp: null,
      warmupWeekdaysOnly: null,
      warmupReadEmulation: null,
      warmupCustomTrackingDomain: null,
      warmupOpenRate: null,
      warmupReplyRate: null,
      warmupSpamProtection: null,
      warmupMarkImportant: null,
      warmupHasOverrides: false,
    },
  });
}

/** Fetch only the warmup override fields for a mailbox. */
export async function findMailboxWarmupOverrides(id: string) {
  return prisma.mailbox.findUnique({
    where: { id },
    select: {
      warmupDailyLimit: true,
      warmupIncrementPerDay: true,
      warmupDisableSlowRamp: true,
      warmupWeekdaysOnly: true,
      warmupReadEmulation: true,
      warmupCustomTrackingDomain: true,
      warmupOpenRate: true,
      warmupReplyRate: true,
      warmupSpamProtection: true,
      warmupMarkImportant: true,
      warmupHasOverrides: true,
    },
  });
}

export async function countMailboxes(userId: string) {
  return prisma.mailbox.count({ where: { ...notDeleted, ...userScope(userId) } });
}

export async function countMailboxesByStatus(userId: string, status: MailboxStatus) {
  return prisma.mailbox.count({ where: { status, ...notDeleted, ...userScope(userId) } });
}

export async function countMailboxesByProvider(userId: string, provider: MailboxProvider) {
  return prisma.mailbox.count({ where: { provider, ...notDeleted, ...userScope(userId) } });
}

// ─── Paginated listing with server-side filters ─────────────────────────

/**
 * Paginated mailbox listing with multi-select status, provider, search, and domain filters.
 */
export async function findMailboxesPaginated(
  filters: MailboxListFilters & { page?: number },
) {
  const page = Math.max(1, filters.page ?? 1);
  const where = buildMailboxListWhere(filters);

  const [items, total] = await Promise.all([
    prisma.mailbox.findMany({
      where,
      include: MAILBOX_LIST_INCLUDE,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * USER_PAGE_SIZE,
      take: USER_PAGE_SIZE,
    }),
    prisma.mailbox.count({ where }),
  ]);

  return { items, total, page, pageSize: USER_PAGE_SIZE };
}

/**
 * Count mailboxes grouped by status for filter pills.
 * Excludes statuses from the where clause so counts remain accurate across status selections.
 */
export async function countMailboxesByStatusGroup(
  filters: Omit<MailboxListFilters, "statuses">,
): Promise<Record<string, number>> {
  const where = buildMailboxListWhere({ ...filters, statuses: undefined } as MailboxListFilters);
  const groups = await prisma.mailbox.groupBy({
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

/**
 * All user-owned domains for the domain filter combobox.
 */
export async function findDomainsForMailboxFilter(userId: string) {
  return prisma.domain.findMany({
    where: { ...notDeleted, customer: { userId } },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}

/**
 * Returns the provider of the oldest active mailbox on a domain, or null if none exist.
 * Used by addMailbox service to enforce single-provider-per-domain rule.
 *
 * Not user-scoped: callers must verify domain ownership before calling this
 * (addMailbox does so via findDomainById(domainId, userId)).
 */
export async function findFirstMailboxProviderByDomain(domainId: string) {
  return prisma.mailbox.findFirst({
    where: { domainId, deletedAt: null },
    select: { provider: true },
    orderBy: { createdAt: "asc" },
  });
}

// ─── Export ─────────────────────────────────────────────────────────────

import type { MailboxForExport } from "@/lib/csv-export/field-catalog";

const MAILBOX_EXPORT_INCLUDE = {
  domain: { select: { name: true, customer: { select: { name: true } } } },
  virtualProfile: { select: { firstName: true, lastName: true, photoUrl: true } },
  warmupStrategy: {
    select: {
      dailyWarmupLimit: true,
      incrementPerDay: true,
      disableSlowRamp: true,
      weekdaysOnly: true,
      readEmulation: true,
      openRate: true,
      replyRate: true,
      spamProtection: true,
      markImportant: true,
    },
  },
} as const;

const EXPORT_CAP = 10_000;

export class ExportCapExceededError extends Error {
  readonly count: number;
  constructor(count: number) {
    super(`Export limit exceeded: ${count} mailboxes (max ${EXPORT_CAP}).`);
    this.name = "ExportCapExceededError";
    this.count = count;
  }
}

export interface ExportFilters extends MailboxListFilters {
  readonly selectedIds?: readonly string[];
  readonly includeSystem?: boolean;
}

export async function findMailboxesForExport(
  filters: ExportFilters,
): Promise<MailboxForExport[]> {
  let where: Prisma.MailboxWhereInput;

  if (filters.selectedIds && filters.selectedIds.length > 0) {
    // Selection mode: ignore other filters, only scope by user + ids
    where = {
      ...notDeleted,
      ...userScope(filters.userId),
      id: { in: filters.selectedIds as string[] },
    };
  } else {
    where = buildMailboxListWhere(filters);
  }

  // Exclude system mailboxes by default
  if (!filters.includeSystem) {
    where.isSystem = false;
  }

  // Count first to enforce cap
  const count = await prisma.mailbox.count({ where });
  if (count > EXPORT_CAP) {
    throw new ExportCapExceededError(count);
  }

  return prisma.mailbox.findMany({
    where,
    include: MAILBOX_EXPORT_INCLUDE,
    orderBy: { emailAddress: "asc" },
  }) as Promise<MailboxForExport[]>;
}
