import { prisma } from "@/lib/db";

// ─── Diagnosis Data Access ──────────────────────────────────────────────
// Fetches degraded mailboxes with latest snapshot data for diagnosis.

export async function findDegradedMailboxesForDiagnosis(userId: string) {
  const mailboxes = await prisma.mailbox.findMany({
    where: {
      isDegraded: true,
      deletedAt: null,
      domain: { customer: { userId } },
    },
    select: {
      id: true,
      emailAddress: true,
      healthScore: true,
      degradedAt: true,
      domain: { select: { name: true } },
      sequencerMailboxes: {
        select: { warmupStartedAt: true },
        where: { sequencer: { status: "ACTIVE" } },
        take: 1,
      },
      healthSnapshots: {
        select: {
          inboxRate: true,
          spamRate: true,
          sent: true,
          warmupScore: true,
          dailyLimit: true,
          accountStatus: true,
        },
        orderBy: { checkedAt: "desc" },
        take: 1,
      },
    },
    orderBy: { degradedAt: "asc" },
  });

  return mailboxes.map((mb) => ({
    id: mb.id,
    emailAddress: mb.emailAddress,
    healthScore: mb.healthScore,
    degradedAt: mb.degradedAt,
    domain: mb.domain,
    warmupStartedAt: mb.sequencerMailboxes[0]?.warmupStartedAt ?? null,
    latestSnapshot: mb.healthSnapshots[0] ?? null,
  }));
}
