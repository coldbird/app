import { prisma } from "@/lib/db";
import { Prisma } from "@/prisma/client";
import { ACTIVE_MAILBOX_STATUSES, MONITORED_MAILBOX_STATUSES } from "@/lib/constants";

// ─── Snapshot Operations ────────────────────────────────────────────────

export async function createHealthSnapshot(data: Prisma.MailboxHealthSnapshotCreateInput) {
  return prisma.mailboxHealthSnapshot.create({ data });
}

export async function createManyHealthSnapshots(
  data: Prisma.MailboxHealthSnapshotCreateManyInput[],
) {
  if (data.length === 0) return { count: 0 };

  // Chunk to stay within Prisma's ~32K parameter limit
  // MailboxHealthSnapshot has ~14 columns → safe at 2000 rows per batch
  const CHUNK_SIZE = 2000;
  let total = 0;
  for (let i = 0; i < data.length; i += CHUNK_SIZE) {
    const chunk = data.slice(i, i + CHUNK_SIZE);
    const result = await prisma.mailboxHealthSnapshot.createMany({ data: chunk });
    total += result.count;
  }
  return { count: total };
}

// ─── Mailbox Health Updates ─────────────────────────────────────────────

interface MailboxHealthUpdate {
  readonly healthScore: number;
  readonly isDegraded: boolean;
  readonly lastHealthCheck: Date;
  readonly degradedAt?: Date | null;
  readonly degradationReason?: string | null;
}

export async function updateMailboxHealthFields(mailboxId: string, fields: MailboxHealthUpdate) {
  return prisma.mailbox.update({
    where: { id: mailboxId },
    data: {
      healthScore: fields.healthScore,
      isDegraded: fields.isDegraded,
      lastHealthCheck: fields.lastHealthCheck,
      degradedAt: fields.degradedAt,
      degradationReason: fields.degradationReason ?? null,
    },
  });
}

/** Bulk update mailbox health fields via raw SQL — avoids N individual UPDATEs */
export async function bulkUpdateMailboxHealthFields(
  updates: ReadonlyArray<{ mailboxId: string } & MailboxHealthUpdate>,
) {
  if (updates.length === 0) return;

  const CHUNK_SIZE = 500;
  for (let i = 0; i < updates.length; i += CHUNK_SIZE) {
    const chunk = updates.slice(i, i + CHUNK_SIZE);
    const values = chunk.map(
      (u) => Prisma.sql`(${u.mailboxId}, ${u.healthScore}::double precision, ${u.isDegraded}::boolean, ${u.lastHealthCheck}::timestamptz, ${u.degradedAt ?? null}::timestamptz, ${u.degradationReason ?? null}::text)`,
    );

    await prisma.$executeRaw`
      UPDATE "Mailbox" AS m SET
        "healthScore" = v."healthScore",
        "isDegraded" = v."isDegraded",
        "lastHealthCheck" = v."lastHealthCheck",
        "degradedAt" = v."degradedAt",
        "degradationReason" = v."degradationReason"
      FROM (VALUES ${Prisma.join(values)})
        AS v("id", "healthScore", "isDegraded", "lastHealthCheck", "degradedAt", "degradationReason")
      WHERE m."id" = v."id"
    `;
  }
}

// ─── Domain Health Updates ──────────────────────────────────────────────

interface DomainHealthUpdate {
  readonly isDegraded: boolean;
  readonly degradedMailboxCount: number;
  readonly totalActiveMailboxCount: number;
}

/** Bulk update domain health fields via raw SQL — avoids N individual UPDATEs */
export async function bulkUpdateDomainHealthFields(
  updates: ReadonlyArray<{ domainId: string } & DomainHealthUpdate>,
) {
  if (updates.length === 0) return;

  const values = updates.map(
    (u) => Prisma.sql`(${u.domainId}, ${u.isDegraded}::boolean, ${u.degradedMailboxCount}::int, ${u.totalActiveMailboxCount}::int)`,
  );

  await prisma.$executeRaw`
    UPDATE "Domain" AS d SET
      "isDegraded" = v."isDegraded",
      "degradedMailboxCount" = v."degradedMailboxCount",
      "totalActiveMailboxCount" = v."totalActiveMailboxCount"
    FROM (VALUES ${Prisma.join(values)})
      AS v("id", "isDegraded", "degradedMailboxCount", "totalActiveMailboxCount")
    WHERE d."id" = v."id"
  `;
}

// ─── Snapshot Retention ─────────────────────────────────────────────────

/** Delete snapshots older than the given date — call periodically for retention */
export async function deleteSnapshotsOlderThan(cutoffDate: Date): Promise<number> {
  const result = await prisma.mailboxHealthSnapshot.deleteMany({
    where: { checkedAt: { lt: cutoffDate } },
  });
  return result.count;
}

// ─── Queries ────────────────────────────────────────────────────────────

const HEALTH_MAILBOX_INCLUDE = {
  domain: { select: { id: true, name: true } },
  virtualProfile: { select: { id: true, firstName: true, lastName: true } },
  sequencerMailboxes: {
    select: { warmupStartedAt: true },
    where: { sequencer: { status: "ACTIVE" as const } },
    take: 1,
  },
  healthSnapshots: {
    select: { accountStatus: true },
    orderBy: { checkedAt: "desc" as const },
    take: 1,
  },
} as const;

export async function findDegradedMailboxes(userId?: string) {
  return prisma.mailbox.findMany({
    where: {
      isDegraded: true,
      deletedAt: null,
      ...(userId ? { domain: { customer: { userId } } } : {}),
    },
    include: HEALTH_MAILBOX_INCLUDE,
    orderBy: { degradedAt: "asc" },
  });
}

export async function findDegradedDomains(userId?: string) {
  return prisma.domain.findMany({
    where: {
      isDegraded: true,
      deletedAt: null,
      ...(userId ? { customer: { userId } } : {}),
    },
    select: {
      id: true,
      name: true,
      isDegraded: true,
      degradedMailboxCount: true,
      totalActiveMailboxCount: true,
      customer: { select: { id: true, name: true } },
    },
    orderBy: { name: "asc" },
  });
}

interface SnapshotFilters {
  readonly from?: Date;
  readonly to?: Date;
}

export async function findHealthSnapshots(mailboxId: string, filters?: SnapshotFilters) {
  return prisma.mailboxHealthSnapshot.findMany({
    where: {
      mailboxId,
      ...(filters?.from || filters?.to
        ? {
            checkedAt: {
              ...(filters.from ? { gte: filters.from } : {}),
              ...(filters.to ? { lte: filters.to } : {}),
            },
          }
        : {}),
    },
    orderBy: { checkedAt: "desc" },
    take: 50,
  });
}

export async function findLatestSnapshots(mailboxIds: string[]) {
  if (mailboxIds.length === 0) return [];

  // Use a raw query to get latest snapshot per mailbox efficiently
  return prisma.$queryRaw<
    Array<{
      id: string;
      mailboxId: string;
      healthScore: number;
      inboxRate: number;
      spamRate: number;
      sent: number;
      landedInbox: number;
      landedSpam: number;
      replied: number;
      isDegraded: boolean;
      checkedAt: Date;
    }>
  >`
    SELECT DISTINCT ON ("mailboxId") *
    FROM "MailboxHealthSnapshot"
    WHERE "mailboxId" = ANY(${mailboxIds})
    ORDER BY "mailboxId", "checkedAt" DESC
  `;
}

// ─── Dashboard Aggregates ───────────────────────────────────────────────

interface HealthSummary {
  readonly totalActive: number;
  readonly totalDegraded: number;
  readonly totalHealthy: number;
  readonly degradedDomains: number;
}

export async function getHealthSummary(userId?: string): Promise<HealthSummary> {
  const userFilter = userId ? { domain: { customer: { userId } } } : {};
  const baseFilter = { deletedAt: null, ...userFilter };

  const [totalActive, totalDegraded, totalHealthy, degradedDomains] = await Promise.all([
    prisma.mailbox.count({
      where: {
        ...baseFilter,
        status: { in: [...ACTIVE_MAILBOX_STATUSES] },
      },
    }),
    prisma.mailbox.count({
      where: {
        ...baseFilter,
        isDegraded: true,
        status: { in: [...ACTIVE_MAILBOX_STATUSES] },
      },
    }),
    prisma.mailbox.count({
      where: {
        ...baseFilter,
        isDegraded: false,
        status: { in: [...MONITORED_MAILBOX_STATUSES] },
      },
    }),
    prisma.domain.count({
      where: {
        isDegraded: true,
        deletedAt: null,
        ...(userId ? { customer: { userId } } : {}),
      },
    }),
  ]);

  return {
    totalActive,
    totalDegraded,
    totalHealthy,
    degradedDomains,
  };
}
