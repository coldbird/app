import { prisma } from "@/lib/db";

// ─── Provider Comparison Data Access ────────────────────────────────────
// Aggregates health metrics grouped by sequencer provider type.

export interface ProviderComparisonFilters {
  readonly customerId?: string;
  readonly profileId?: string;
  readonly domainId?: string;
  readonly mailboxId?: string;
}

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

export async function getProviderMetrics(
  userId: string,
  filters: ProviderComparisonFilters = {},
): Promise<ProviderRow[]> {
  const params: unknown[] = [userId];

  let customerFilter = "";
  if (filters.customerId) {
    params.push(filters.customerId);
    customerFilter = `AND c."id" = $${params.length}`;
  }
  let profileFilter = "";
  if (filters.profileId) {
    params.push(filters.profileId);
    profileFilter = `AND m."virtualProfileId" = $${params.length}`;
  }
  let domainFilter = "";
  if (filters.domainId) {
    params.push(filters.domainId);
    domainFilter = `AND d."id" = $${params.length}`;
  }
  let mailboxFilter = "";
  if (filters.mailboxId) {
    params.push(filters.mailboxId);
    mailboxFilter = `AND m."id" = $${params.length}`;
  }

  return prisma.$queryRawUnsafe<ProviderRow[]>(`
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
    WHERE c."userId" = $1
      AND m."deletedAt" IS NULL
      AND m."status" IN ('ACTIVE', 'WARMING', 'CREATED')
      ${customerFilter}
      ${profileFilter}
      ${domainFilter}
      ${mailboxFilter}
    GROUP BY COALESCE(sq."type"::text, 'Unassigned')
    ORDER BY mailbox_count DESC
  `, ...params);
}
