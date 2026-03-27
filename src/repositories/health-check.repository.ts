import { prisma } from "@/lib/db";
import { ACTIVE_MAILBOX_STATUSES } from "@/lib/constants";

// ─── Distinct User IDs with active mailboxes ────────────────────────────

export async function findDistinctUserIdsWithActiveMailboxes(): Promise<string[]> {
  const results = await prisma.$queryRaw<Array<{ userId: string }>>`
    SELECT DISTINCT c."userId"
    FROM "Mailbox" m
    JOIN "Domain" d ON m."domainId" = d."id"
    JOIN "Customer" c ON d."customerId" = c."id"
    JOIN "SequencerMailbox" sm ON sm."mailboxId" = m."id"
    JOIN "Sequencer" s ON sm."sequencerId" = s."id"
    WHERE m."deletedAt" IS NULL
      AND m."status" IN ('ACTIVE', 'WARMING')
      AND s."status" = 'ACTIVE'
  `;
  return results.map((r) => r.userId);
}

// ─── Active Mailboxes with Sequencer (for health checks) ────────────────
// Used by the health-check runner and suspend services.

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

// ─── Single Active Mailbox with Sequencer (for single-check) ────────────
export async function findActiveMailboxWithSequencer(mailboxId: string) {
  return prisma.mailbox.findFirst({
    where: {
      id: mailboxId,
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

// ─── Domain Mailbox Counts ──────────────────────────────────────────────

export async function getDomainMailboxCounts(domainIds: string[]) {
  if (domainIds.length === 0) return [];

  const results = await prisma.mailbox.groupBy({
    by: ["domainId", "isDegraded"],
    where: {
      domainId: { in: domainIds },
      deletedAt: null,
      status: { in: [...ACTIVE_MAILBOX_STATUSES] },
    },
    _count: { id: true },
  });

  return results.map((r) => ({
    domainId: r.domainId,
    isDegraded: r.isDegraded,
    count: r._count.id,
  }));
}

// ─── Mailboxes for Degradation Re-evaluation ────────────────────────────

export async function findMailboxesForReeval(mailboxIds: string[]) {
  if (mailboxIds.length === 0) return [];
  return prisma.mailbox.findMany({
    where: {
      id: { in: mailboxIds },
      deletedAt: null,
      status: { in: [...ACTIVE_MAILBOX_STATUSES] },
    },
    select: {
      id: true,
      domainId: true,
      healthScore: true,
      isDegraded: true,
      degradedAt: true,
      degradationReason: true,
      domain: {
        select: { customer: { select: { userId: true } } },
      },
    },
  });
}
