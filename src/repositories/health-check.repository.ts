import { prisma } from "@/lib/db";
import { ACTIVE_MAILBOX_STATUSES } from "@/lib/constants";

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
