import { prisma } from "@/lib/db";

// ─── Provider Comparison Data Access ────────────────────────────────────
// Aggregates health metrics grouped by sequencer provider type.

interface ProviderRow {
  readonly provider: string;
  readonly mailbox_count: bigint;
  readonly avg_inbox_rate: number;
  readonly avg_spam_rate: number;
  readonly avg_health_score: number;
  readonly total_sent: bigint;
  readonly total_replied: bigint;
  readonly avg_warmup_score: number | null;
  readonly degraded_count: bigint;
}

export async function getProviderMetrics(userId: string): Promise<ProviderRow[]> {
  return prisma.$queryRaw<ProviderRow[]>`
    SELECT
      COALESCE(sq."type"::text, 'Unassigned') AS provider,
      COUNT(DISTINCT m."id")                  AS mailbox_count,
      AVG(ds."inboxRate")::float              AS avg_inbox_rate,
      AVG(ds."spamRate")::float               AS avg_spam_rate,
      AVG(ds."healthScore")::float            AS avg_health_score,
      COALESCE(SUM(ds."sent"), 0)             AS total_sent,
      COALESCE(SUM(ds."replied"), 0)          AS total_replied,
      AVG(ds."warmupScore")::float            AS avg_warmup_score,
      COUNT(DISTINCT CASE WHEN m."isDegraded" THEN m."id" END) AS degraded_count
    FROM "Mailbox" m
    JOIN "Domain" d            ON d."id" = m."domainId"
    JOIN "Customer" c          ON c."id" = d."customerId"
    LEFT JOIN "SequencerMailbox" sm ON sm."mailboxId" = m."id"
    LEFT JOIN "Sequencer" sq        ON sq."id" = sm."sequencerId"
                                    AND sq."status" = 'ACTIVE'
    LEFT JOIN "MailboxDailySummary" ds ON ds."mailboxId" = m."id"
      AND ds."date" >= CURRENT_DATE - INTERVAL '30 days'
    WHERE c."userId" = ${userId}
      AND m."deletedAt" IS NULL
      AND m."status" IN ('ACTIVE', 'WARMING', 'CREATED')
    GROUP BY COALESCE(sq."type"::text, 'Unassigned')
    ORDER BY mailbox_count DESC
  `;
}
