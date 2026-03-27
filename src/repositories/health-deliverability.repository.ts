import { prisma } from "@/lib/db";
import { Prisma } from "@/prisma/client";

// ─── ESP Deliverability Data Access ─────────────────────────────────────
// Aggregates spam test results to show sending ESP × receiving ESP placement.

export interface DeliverabilityFilters {
  readonly customerId?: string;
  readonly profileId?: string;
  readonly domainId?: string;
  readonly mailboxId?: string;
}

function buildFilterClauses(filters: DeliverabilityFilters, params: unknown[]) {
  let customerFilter = "";
  let profileFilter = "";
  let domainFilter = "";
  let mailboxFilter = "";
  if (filters.customerId) {
    params.push(filters.customerId);
    customerFilter = `AND c."id" = $${params.length}`;
  }
  if (filters.profileId) {
    params.push(filters.profileId);
    profileFilter = `AND m."virtualProfileId" = $${params.length}`;
  }
  if (filters.domainId) {
    params.push(filters.domainId);
    domainFilter = `AND d."id" = $${params.length}`;
  }
  if (filters.mailboxId) {
    params.push(filters.mailboxId);
    mailboxFilter = `AND m."id" = $${params.length}`;
  }
  return { customerFilter, profileFilter, domainFilter, mailboxFilter };
}

// ─── Placement Matrix ───────────────────────────────────────────────────

interface PlacementMatrixRow {
  readonly sending_provider: string;
  readonly receiving_esp: string;
  readonly inbox_count: bigint;
  readonly spam_count: bigint;
  readonly promo_count: bigint;
  readonly total_count: bigint;
}

export async function getEspPlacementMatrix(
  userId: string,
  filters: DeliverabilityFilters = {},
): Promise<PlacementMatrixRow[]> {
  const params: unknown[] = [userId];
  const { customerFilter, profileFilter, domainFilter, mailboxFilter } =
    buildFilterClauses(filters, params);

  return prisma.$queryRawUnsafe<PlacementMatrixRow[]>(`
    SELECT
      m."provider"::text                       AS sending_provider,
      COALESCE(sr."esp", 'Unknown')            AS receiving_esp,
      COUNT(*) FILTER (WHERE sr."placement" = 'INBOX')      AS inbox_count,
      COUNT(*) FILTER (WHERE sr."placement" = 'SPAM')       AS spam_count,
      COUNT(*) FILTER (WHERE sr."placement" IN ('PROMOTIONS', 'SOCIAL', 'UPDATES')) AS promo_count,
      COUNT(*)                                 AS total_count
    FROM "SpamTestResult" sr
    JOIN "SpamTest" st      ON st."id" = sr."spamTestId"
    JOIN "SpamTestConfig" sc ON sc."id" = st."configId"
    JOIN "Mailbox" m        ON m."id" = st."mailboxId"
    JOIN "Domain" d         ON d."id" = m."domainId"
    JOIN "Customer" c       ON c."id" = d."customerId"
    WHERE sc."userId" = $1
      AND st."status" = 'COMPLETED'
      AND st."completedAt" >= CURRENT_DATE - INTERVAL '30 days'
      ${customerFilter}
      ${profileFilter}
      ${domainFilter}
      ${mailboxFilter}
    GROUP BY m."provider"::text, COALESCE(sr."esp", 'Unknown')
    ORDER BY total_count DESC
  `, ...params);
}

// ─── Receiving ESP Breakdown ────────────────────────────────────────────

interface ReceivingEspRow {
  readonly esp: string;
  readonly inbox_count: bigint;
  readonly spam_count: bigint;
  readonly promo_count: bigint;
  readonly other_count: bigint;
  readonly total_count: bigint;
}

export async function getReceivingEspBreakdown(
  userId: string,
  filters: DeliverabilityFilters = {},
): Promise<ReceivingEspRow[]> {
  const params: unknown[] = [userId];
  const { customerFilter, profileFilter, domainFilter, mailboxFilter } =
    buildFilterClauses(filters, params);

  return prisma.$queryRawUnsafe<ReceivingEspRow[]>(`
    SELECT
      COALESCE(sr."esp", 'Unknown')            AS esp,
      COUNT(*) FILTER (WHERE sr."placement" = 'INBOX')      AS inbox_count,
      COUNT(*) FILTER (WHERE sr."placement" = 'SPAM')       AS spam_count,
      COUNT(*) FILTER (WHERE sr."placement" IN ('PROMOTIONS', 'SOCIAL', 'UPDATES')) AS promo_count,
      COUNT(*) FILTER (WHERE sr."placement" IN ('OTHER'))    AS other_count,
      COUNT(*)                                 AS total_count
    FROM "SpamTestResult" sr
    JOIN "SpamTest" st      ON st."id" = sr."spamTestId"
    JOIN "SpamTestConfig" sc ON sc."id" = st."configId"
    JOIN "Mailbox" m        ON m."id" = st."mailboxId"
    JOIN "Domain" d         ON d."id" = m."domainId"
    JOIN "Customer" c       ON c."id" = d."customerId"
    WHERE sc."userId" = $1
      AND st."status" = 'COMPLETED'
      AND st."completedAt" >= CURRENT_DATE - INTERVAL '30 days'
      ${customerFilter}
      ${profileFilter}
      ${domainFilter}
      ${mailboxFilter}
    GROUP BY COALESCE(sr."esp", 'Unknown')
    ORDER BY total_count DESC
  `, ...params);
}

// ─── Mailbox Provider Trends ────────────────────────────────────────────

interface ProviderTrendRow {
  readonly date: Date;
  readonly provider: string;
  readonly avg_inbox_rate: number;
  readonly avg_spam_rate: number;
  readonly mailbox_count: bigint;
}

export async function getMailboxProviderTrends(
  userId: string,
  filters: DeliverabilityFilters = {},
  days: number = 30,
): Promise<ProviderTrendRow[]> {
  const params: unknown[] = [userId, days];
  const { customerFilter, profileFilter, domainFilter, mailboxFilter } =
    buildFilterClauses(filters, params);

  return prisma.$queryRawUnsafe<ProviderTrendRow[]>(`
    SELECT
      ds."date",
      m."provider"::text                     AS provider,
      AVG(ds."inboxRate")::float             AS avg_inbox_rate,
      AVG(ds."spamRate")::float              AS avg_spam_rate,
      COUNT(DISTINCT m."id")                 AS mailbox_count
    FROM "MailboxDailySummary" ds
    JOIN "Mailbox" m    ON m."id" = ds."mailboxId"
    JOIN "Domain" d     ON d."id" = m."domainId"
    JOIN "Customer" c   ON c."id" = d."customerId"
    WHERE c."userId" = $1
      AND m."deletedAt" IS NULL
      AND m."status" IN ('ACTIVE', 'WARMING', 'CREATED')
      AND ds."date" >= CURRENT_DATE - $2::int
      ${customerFilter}
      ${profileFilter}
      ${domainFilter}
      ${mailboxFilter}
    GROUP BY ds."date", m."provider"::text
    ORDER BY ds."date" ASC, m."provider"::text ASC
  `, ...params);
}

// ─── Spam Test Inbox Rates (for degradation) ────────────────────────────

interface SpamTestInboxRateRow {
  readonly mailbox_id: string;
  readonly inbox_count: bigint;
  readonly total_count: bigint;
}

/**
 * Aggregate spam test placement results per mailbox over the last N days.
 * Returns inbox count and total count for each mailbox — caller computes the rate.
 */
export async function getSpamTestInboxRates(
  mailboxIds: readonly string[],
  days: number = 30,
): Promise<Map<string, { inboxRate: number; testCount: number; inboxCount: number; totalCount: number }>> {
  if (mailboxIds.length === 0) return new Map();

  const rows = await prisma.$queryRaw<SpamTestInboxRateRow[]>`
    SELECT
      st."mailboxId"                                          AS mailbox_id,
      COUNT(*) FILTER (WHERE sr."placement" = 'INBOX')        AS inbox_count,
      COUNT(*)                                                AS total_count
    FROM "SpamTestResult" sr
    JOIN "SpamTest" st ON st."id" = sr."spamTestId"
    WHERE st."mailboxId" IN (${Prisma.join(mailboxIds)})
      AND st."status" = 'COMPLETED'
      AND st."completedAt" >= CURRENT_DATE - ${days}::int
    GROUP BY st."mailboxId"
  `;

  const result = new Map<string, { inboxRate: number; testCount: number; inboxCount: number; totalCount: number }>();
  for (const row of rows) {
    const inbox = Number(row.inbox_count);
    const total = Number(row.total_count);
    result.set(row.mailbox_id, {
      inboxRate: total > 0 ? inbox / total : 1,
      testCount: total,
      inboxCount: inbox,
      totalCount: total,
    });
  }
  return result;
}
