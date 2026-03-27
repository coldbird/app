import { prisma } from "@/lib/db";
import { Prisma } from "@/prisma/client";
import { randomUUID } from "node:crypto";
import type { AnalyticsGranularity, HealthAnalyticsPoint } from "@/types/health.types";

// ─── Upsert Daily Summaries ────────────────────────────────────────────

interface DailySummaryInput {
  readonly mailboxId: string;
  readonly date: Date;
  readonly sent: number;
  readonly landedInbox: number;
  readonly landedSpam: number;
  readonly replied: number;
  readonly inboxRate: number;
  readonly spamRate: number;
  readonly healthScore: number;
  readonly isDegraded: boolean;
  readonly warmupScore: number | null;
  readonly dailyLimit: number | null;
  readonly accountStatus: string | null;
}

export async function upsertDailySummaries(summaries: readonly DailySummaryInput[]) {
  if (summaries.length === 0) return;

  // Bulk upsert via raw SQL — handles thousands of rows efficiently
  const CHUNK_SIZE = 500;
  for (let i = 0; i < summaries.length; i += CHUNK_SIZE) {
    const chunk = summaries.slice(i, i + CHUNK_SIZE);

    const values = chunk.map(
      (s) => Prisma.sql`(
        ${randomUUID()}, ${s.mailboxId}, ${s.date},
        ${s.sent}, ${s.landedInbox}, ${s.landedSpam}, ${s.replied},
        ${s.inboxRate}, ${s.spamRate}, ${s.healthScore}, ${s.isDegraded},
        ${s.warmupScore}, ${s.dailyLimit}, ${s.accountStatus},
        NOW(), NOW()
      )`,
    );

    await prisma.$executeRaw`
      INSERT INTO "MailboxDailySummary" (
        "id", "mailboxId", "date",
        "sent", "landedInbox", "landedSpam", "replied",
        "inboxRate", "spamRate", "healthScore", "isDegraded",
        "warmupScore", "dailyLimit", "accountStatus",
        "createdAt", "updatedAt"
      )
      VALUES ${Prisma.join(values)}
      ON CONFLICT ("mailboxId", "date") DO UPDATE SET
        "sent" = EXCLUDED."sent",
        "landedInbox" = EXCLUDED."landedInbox",
        "landedSpam" = EXCLUDED."landedSpam",
        "replied" = EXCLUDED."replied",
        "inboxRate" = EXCLUDED."inboxRate",
        "spamRate" = EXCLUDED."spamRate",
        "healthScore" = EXCLUDED."healthScore",
        "isDegraded" = EXCLUDED."isDegraded",
        "warmupScore" = EXCLUDED."warmupScore",
        "dailyLimit" = EXCLUDED."dailyLimit",
        "accountStatus" = EXCLUDED."accountStatus",
        "updatedAt" = NOW()
    `;
  }
}

// ─── Aggregated Metrics (all user mailboxes, time-bucketed) ─────────────

interface AggregatedMetricsParams {
  readonly userId: string;
  readonly from: Date;
  readonly to: Date;
  readonly granularity: AnalyticsGranularity;
  readonly customerId?: string;
  readonly profileId?: string;
  readonly domainId?: string;
  readonly mailboxId?: string;
}

export async function getAggregatedMetrics({
  userId,
  from,
  to,
  granularity,
  customerId,
  profileId,
  domainId,
  mailboxId,
}: AggregatedMetricsParams): Promise<HealthAnalyticsPoint[]> {
  const truncFn = granularity === "day" ? "day" : granularity === "week" ? "week" : "month";

  // Build parameterized query — domainId and mailboxId are optional filters
  const params: unknown[] = [userId, from, to];
  let customerFilter = "";
  if (customerId) {
    params.push(customerId);
    customerFilter = `AND c."id" = $${params.length}`;
  }
  let profileFilter = "";
  if (profileId) {
    params.push(profileId);
    profileFilter = `AND m."virtualProfileId" = $${params.length}`;
  }
  let domainFilter = "";
  if (domainId) {
    params.push(domainId);
    domainFilter = `AND d."id" = $${params.length}`;
  }
  let mailboxFilter = "";
  if (mailboxId) {
    params.push(mailboxId);
    mailboxFilter = `AND m."id" = $${params.length}`;
  }

  const rows = await prisma.$queryRawUnsafe<
    Array<{
      bucket: Date;
      avg_inbox_rate: number;
      avg_spam_rate: number;
      avg_health_score: number;
      total_sent: bigint;
      total_inbox: bigint;
      total_spam: bigint;
      total_replied: bigint;
      mailbox_count: bigint;
      avg_warmup_score: number | null;
      avg_daily_limit: number | null;
    }>
  >(`
    SELECT
      date_trunc('${truncFn}', s."date") AS bucket,
      AVG(s."inboxRate")::float       AS avg_inbox_rate,
      AVG(s."spamRate")::float        AS avg_spam_rate,
      AVG(s."healthScore")::float     AS avg_health_score,
      SUM(s."sent")                   AS total_sent,
      SUM(s."landedInbox")            AS total_inbox,
      SUM(s."landedSpam")             AS total_spam,
      SUM(s."replied")                AS total_replied,
      COUNT(DISTINCT s."mailboxId")   AS mailbox_count,
      AVG(s."warmupScore")::float     AS avg_warmup_score,
      AVG(s."dailyLimit")::float      AS avg_daily_limit
    FROM "MailboxDailySummary" s
    JOIN "Mailbox" m       ON m."id" = s."mailboxId"
    JOIN "Domain" d        ON d."id" = m."domainId"
    JOIN "Customer" c      ON c."id" = d."customerId"
    WHERE c."userId"  = $1
      AND s."date"   >= $2
      AND s."date"   <= $3
      AND m."deletedAt" IS NULL
      ${customerFilter}
      ${profileFilter}
      ${domainFilter}
      ${mailboxFilter}
    GROUP BY bucket
    ORDER BY bucket ASC
  `, ...params);

  return rows.map((r) => ({
    /* v8 ignore next -- split("T") always returns at least one element */
    date: r.bucket.toISOString().split("T")[0] ?? "",
    sent: Number(r.total_sent),
    landedInbox: Number(r.total_inbox),
    landedSpam: Number(r.total_spam),
    replied: Number(r.total_replied),
    inboxRate: Math.round(r.avg_inbox_rate * 10000) / 10000,
    spamRate: Math.round(r.avg_spam_rate * 10000) / 10000,
    healthScore: Math.round(r.avg_health_score * 10000) / 10000,
    mailboxCount: Number(r.mailbox_count),
    warmupScore: r.avg_warmup_score !== null && r.avg_warmup_score !== undefined ? Math.round(r.avg_warmup_score * 100) / 100 : null,
    dailyLimit: r.avg_daily_limit !== null && r.avg_daily_limit !== undefined ? Math.round(r.avg_daily_limit) : null,
  }));
}

// ─── Backfill: Latest snapshot per (mailbox, day) ───────────────────────

interface SnapshotRow {
  readonly mailboxId: string;
  readonly day: Date;
  readonly healthScore: number;
  readonly inboxRate: number;
  readonly spamRate: number;
  readonly sent: number;
  readonly landedInbox: number;
  readonly landedSpam: number;
  readonly replied: number;
  readonly isDegraded: boolean;
  readonly warmupScore: number | null;
  readonly dailyLimit: number | null;
  readonly accountStatus: string | null;
}

export async function findSnapshotsForBackfill(
  userId?: string,
  targetDate?: Date,
): Promise<SnapshotRow[]> {
  const params: unknown[] = [];
  let userFilter = "";
  let dateFilter = "";

  if (userId) {
    params.push(userId);
    userFilter = `AND c."userId" = $${params.length}`;
  }

  if (targetDate) {
    params.push(targetDate);
    dateFilter = `AND DATE(s."checkedAt") = DATE($${params.length})`;
  }

  return prisma.$queryRawUnsafe<SnapshotRow[]>(`
    SELECT DISTINCT ON (s."mailboxId", DATE(s."checkedAt"))
      s."mailboxId",
      DATE(s."checkedAt") AS day,
      s."healthScore",
      s."inboxRate",
      s."spamRate",
      s."sent",
      s."landedInbox",
      s."landedSpam",
      s."replied",
      s."isDegraded",
      s."warmupScore",
      s."dailyLimit",
      s."accountStatus"
    FROM "MailboxHealthSnapshot" s
    JOIN "Mailbox" m    ON m."id" = s."mailboxId"
    JOIN "Domain" d     ON d."id" = m."domainId"
    JOIN "Customer" c   ON c."id" = d."customerId"
    WHERE m."deletedAt" IS NULL ${userFilter} ${dateFilter}
    ORDER BY s."mailboxId", DATE(s."checkedAt"), s."checkedAt" DESC
  `, ...params);
}
