import { prisma } from "@/lib/db";
import type { SparklinePoint, HeatmapCell } from "@/types/health.types";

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
    const points = map.get(r.mailboxId) ?? [];
    points.push({
      date: r.date.toISOString().split("T")[0]!,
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
    date: r.date.toISOString().split("T")[0]!,
    inboxRate: Math.round(r.inboxRate * 10000) / 10000,
  }));
}

// ─── All Mailboxes: active mailboxes with health data ───────────────────

export async function findAllMailboxesWithHealth(userId: string) {
  return prisma.mailbox.findMany({
    where: {
      deletedAt: null,
      status: { in: ["ACTIVE", "WARMING"] },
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
