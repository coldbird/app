import { prisma } from "@/lib/db";
import { ACTIVE_MAILBOX_STATUSES } from "@/lib/constants";
import type { SparklinePoint, HeatmapCell } from "@/types/health.types";
import type { Prisma } from "@/prisma/client";
import type { SequencerType } from "@/prisma/enums";

const HEALTH_PAGE_SIZE = 25;

// ─── Sparklines: last 7 days of inbox rate per mailbox ──────────────────

interface SparklineRow {
  readonly mailboxId: string;
  readonly date: Date;
  readonly inboxRate: number;
}

export async function getSparklineData(
  mailboxIds: readonly string[],
): Promise<Map<string, SparklinePoint[]>> {
  if (mailboxIds.length === 0) return new Map();

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const rows = await prisma.$queryRawUnsafe<SparklineRow[]>(`
    SELECT s."mailboxId", s."date", s."inboxRate"
    FROM "MailboxDailySummary" s
    WHERE s."mailboxId" = ANY($1::text[])
      AND s."date" >= $2
    ORDER BY s."mailboxId", s."date" ASC
  `, [...mailboxIds], sevenDaysAgo);

  const map = new Map<string, SparklinePoint[]>();
  for (const r of rows) {
    /* v8 ignore next -- fallback only hit on first access per mailboxId */
    const points = map.get(r.mailboxId) ?? [];
    points.push({
      /* v8 ignore next -- split("T") always returns at least one element */
      date: r.date.toISOString().split("T")[0] ?? "",
      inboxRate: Math.round(r.inboxRate * 10000) / 10000,
    });
    map.set(r.mailboxId, points);
  }
  return map;
}

// ─── Heatmap: mailbox × day grid ────────────────────────────────────────

export async function getHeatmapData(
  userId: string,
  days: number = 14,
): Promise<HeatmapCell[]> {
  const from = new Date();
  from.setDate(from.getDate() - days);

  const rows = await prisma.$queryRaw<
    Array<{
      mailboxId: string;
      emailAddress: string;
      date: Date;
      inboxRate: number;
    }>
  >`
    SELECT
      s."mailboxId",
      m."emailAddress",
      s."date",
      s."inboxRate"
    FROM "MailboxDailySummary" s
    JOIN "Mailbox" m    ON m."id" = s."mailboxId"
    JOIN "Domain" d     ON d."id" = m."domainId"
    JOIN "Customer" c   ON c."id" = d."customerId"
    WHERE c."userId" = ${userId}
      AND s."date" >= ${from}
      AND m."deletedAt" IS NULL
    ORDER BY m."emailAddress", s."date" ASC
  `;

  return rows.map((r) => ({
    mailboxId: r.mailboxId,
    emailAddress: r.emailAddress,
    /* v8 ignore next -- split("T") always returns at least one element */
    date: r.date.toISOString().split("T")[0] ?? "",
    inboxRate: Math.round(r.inboxRate * 10000) / 10000,
  }));
}

// ─── All Mailboxes: active mailboxes with health data ───────────────────

export async function findAllMailboxesWithHealth(userId: string) {
  return prisma.mailbox.findMany({
    where: {
      deletedAt: null,
      status: { in: [...ACTIVE_MAILBOX_STATUSES] },
      domain: { customer: { userId }, deletedAt: null },
    },
    select: {
      id: true,
      emailAddress: true,
      healthScore: true,
      isDegraded: true,
      lastHealthCheck: true,
      domain: { select: { name: true } },
      sequencerMailboxes: {
        select: {
          warmupStartedAt: true,
          sequencer: { select: { type: true } },
        },
        where: { sequencer: { status: "ACTIVE" } },
        take: 1,
      },
      healthSnapshots: {
        select: { accountStatus: true },
        orderBy: { checkedAt: "desc" },
        take: 1,
      },
    },
    orderBy: [{ isDegraded: "desc" }, { emailAddress: "asc" }],
  });
}

// ─── Paginated mailboxes with filters ───────────────────────────────────

interface PaginatedHealthFilters {
  readonly userId: string;
  readonly search?: string;
  readonly customerId?: string;
  readonly profileId?: string;
  readonly domainId?: string;
  readonly provider?: string;
  readonly status?: "all" | "degraded" | "healthy";
  readonly warmupDaysMin?: number;
  readonly warmupDaysMax?: number;
  readonly page?: number;
}

function buildHealthWhere(filters: PaginatedHealthFilters): Prisma.MailboxWhereInput {
  const where: Prisma.MailboxWhereInput = {
    deletedAt: null,
    status: { in: [...ACTIVE_MAILBOX_STATUSES] },
    domain: { customer: { userId: filters.userId }, deletedAt: null },
  };

  if (filters.customerId) {
    where.domain = {
      ...(where.domain as object),
      customerId: filters.customerId,
    };
  }

  if (filters.profileId) {
    where.virtualProfileId = filters.profileId;
  }

  if (filters.search) {
    where.OR = [
      { emailAddress: { contains: filters.search, mode: "insensitive" } },
      { domain: { name: { contains: filters.search, mode: "insensitive" } } },
    ];
  }

  if (filters.domainId) {
    where.domainId = filters.domainId;
  }

  if (filters.provider) {
    where.sequencerMailboxes = {
      some: { sequencer: { type: filters.provider as SequencerType, status: "ACTIVE" } },
    };
  }

  if (filters.status === "degraded") {
    where.isDegraded = true;
  } else if (filters.status === "healthy") {
    where.isDegraded = false;
  }

  if (filters.warmupDaysMin !== undefined || filters.warmupDaysMax !== undefined) {
    const now = new Date();
    const smWhere: Prisma.SequencerMailboxWhereInput = { sequencer: { status: "ACTIVE" }, warmupStartedAt: { not: null } };
    if (filters.warmupDaysMax !== undefined) {
      smWhere.warmupStartedAt = { ...smWhere.warmupStartedAt as object, gte: new Date(now.getTime() - filters.warmupDaysMax * 86_400_000) };
    }
    if (filters.warmupDaysMin !== undefined) {
      smWhere.warmupStartedAt = { ...smWhere.warmupStartedAt as object, lte: new Date(now.getTime() - filters.warmupDaysMin * 86_400_000) };
    }
    where.sequencerMailboxes = { ...where.sequencerMailboxes as object, some: { ...smWhere } };
  }

  return where;
}

const HEALTH_LIST_SELECT = {
  id: true,
  emailAddress: true,
  healthScore: true,
  isDegraded: true,
  lastHealthCheck: true,
  domain: { select: { name: true } },
  sequencerMailboxes: {
    select: {
      warmupStartedAt: true,
      sequencer: { select: { type: true } },
    },
    where: { sequencer: { status: "ACTIVE" } },
    take: 1,
  },
  healthSnapshots: {
    select: { accountStatus: true },
    orderBy: { checkedAt: "desc" as const },
    take: 1,
  },
} as const;

export async function findMailboxesHealthPaginated(filters: PaginatedHealthFilters) {
  const page = Math.max(1, filters.page ?? 1);
  const where = buildHealthWhere(filters);

  const [items, total] = await Promise.all([
    prisma.mailbox.findMany({
      where,
      select: HEALTH_LIST_SELECT,
      orderBy: [{ isDegraded: "desc" }, { emailAddress: "asc" }],
      skip: (page - 1) * HEALTH_PAGE_SIZE,
      take: HEALTH_PAGE_SIZE,
    }),
    prisma.mailbox.count({ where }),
  ]);

  return { items, total, page, pageSize: HEALTH_PAGE_SIZE };
}

export { HEALTH_PAGE_SIZE };
