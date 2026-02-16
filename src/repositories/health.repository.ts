import { prisma } from "@/lib/db";
import type { Prisma } from "@/prisma/client";

// ─── Snapshot Operations ────────────────────────────────────────────────

export async function createHealthSnapshot(data: Prisma.MailboxHealthSnapshotCreateInput) {
  return prisma.mailboxHealthSnapshot.create({ data });
}

export async function createManyHealthSnapshots(
  data: Prisma.MailboxHealthSnapshotCreateManyInput[],
) {
  return prisma.mailboxHealthSnapshot.createMany({ data });
}

// ─── Mailbox Health Updates ─────────────────────────────────────────────

interface MailboxHealthUpdate {
  readonly healthScore: number;
  readonly isDegraded: boolean;
  readonly lastHealthCheck: Date;
  readonly degradedAt?: Date | null;
}

export async function updateMailboxHealthFields(mailboxId: string, fields: MailboxHealthUpdate) {
  return prisma.mailbox.update({
    where: { id: mailboxId },
    data: {
      healthScore: fields.healthScore,
      isDegraded: fields.isDegraded,
      lastHealthCheck: fields.lastHealthCheck,
      degradedAt: fields.degradedAt,
    },
  });
}

// ─── Domain Health Updates ──────────────────────────────────────────────

interface DomainHealthUpdate {
  readonly isDegraded: boolean;
  readonly degradedMailboxCount: number;
  readonly totalActiveMailboxCount: number;
}

export async function updateDomainHealthFields(domainId: string, fields: DomainHealthUpdate) {
  return prisma.domain.update({
    where: { id: domainId },
    data: {
      isDegraded: fields.isDegraded,
      degradedMailboxCount: fields.degradedMailboxCount,
      totalActiveMailboxCount: fields.totalActiveMailboxCount,
    },
  });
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

  const [totalActive, totalDegraded, degradedDomains] = await Promise.all([
    prisma.mailbox.count({
      where: {
        ...baseFilter,
        status: { in: ["ACTIVE", "WARMING", "CREATED"] },
      },
    }),
    prisma.mailbox.count({
      where: { ...baseFilter, isDegraded: true },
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
    totalHealthy: totalActive - totalDegraded,
    degradedDomains,
  };
}

// ─── Active Mailboxes with Sequencer (for health checks) ────────────────

export async function findActiveMailboxesWithSequencer() {
  return prisma.mailbox.findMany({
    where: {
      deletedAt: null,
      status: { in: ["ACTIVE", "WARMING"] },
      sequencerMailboxes: {
        some: {
          sequencer: { status: "ACTIVE" },
        },
      },
    },
    select: {
      id: true,
      emailAddress: true,
      domainId: true,
      isDegraded: true,
      degradedAt: true,
      domain: {
        select: { customer: { select: { userId: true } } },
      },
      sequencerMailboxes: {
        include: {
          sequencer: { select: { id: true, type: true, apiKey: true } },
        },
        where: { sequencer: { status: "ACTIVE" } },
        take: 1,
      },
    },
  });
}

export async function findActiveMailboxesWithSequencerForUser(userId: string) {
  return prisma.mailbox.findMany({
    where: {
      deletedAt: null,
      status: { in: ["ACTIVE", "WARMING"] },
      domain: { customer: { userId } },
      sequencerMailboxes: {
        some: {
          sequencer: { status: "ACTIVE" },
        },
      },
    },
    select: {
      id: true,
      emailAddress: true,
      domainId: true,
      isDegraded: true,
      degradedAt: true,
      domain: {
        select: { customer: { select: { userId: true } } },
      },
      sequencerMailboxes: {
        include: {
          sequencer: { select: { id: true, type: true, apiKey: true } },
        },
        where: { sequencer: { status: "ACTIVE" } },
        take: 1,
      },
    },
  });
}

// ─── Domain Mailbox Counts ──────────────────────────────────────────────

export async function getDomainMailboxCounts(domainIds: string[]) {
  if (domainIds.length === 0) return [];

  const results = await prisma.mailbox.groupBy({
    by: ["domainId", "isDegraded"],
    where: {
      domainId: { in: domainIds },
      deletedAt: null,
      status: { in: ["ACTIVE", "WARMING"] },
    },
    _count: { id: true },
  });

  return results.map((r) => ({
    domainId: r.domainId,
    isDegraded: r.isDegraded,
    count: r._count.id,
  }));
}
