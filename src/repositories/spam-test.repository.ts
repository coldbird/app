import { prisma } from "@/lib/db";
import type { SpamPlacement, SpamTestStatus } from "@/prisma/enums";
import type { Prisma } from "@/prisma/client";

// ─── Config ──────────────────────────────────────────────────────────────────

interface UpsertConfigData {
  readonly fromName: string;
  readonly subjectLine: string;
  readonly bodyHtml: string;
  readonly attachments: Prisma.InputJsonValue;
  readonly seedEmails: readonly string[];
  readonly testsPerDay: number;
  readonly enabled: boolean;
}

export async function upsertSpamTestConfig(userId: string, data: UpsertConfigData) {
  return prisma.spamTestConfig.upsert({
    where: { userId },
    create: {
      userId,
      fromName: data.fromName,
      subjectLine: data.subjectLine,
      bodyHtml: data.bodyHtml,
      attachments: data.attachments,
      seedEmails: [...data.seedEmails],
      testsPerDay: data.testsPerDay,
      enabled: data.enabled,
    },
    update: {
      fromName: data.fromName,
      subjectLine: data.subjectLine,
      bodyHtml: data.bodyHtml,
      attachments: data.attachments,
      seedEmails: [...data.seedEmails],
      testsPerDay: data.testsPerDay,
      enabled: data.enabled,
    },
  });
}

export async function findSpamTestConfigByUserId(userId: string) {
  return prisma.spamTestConfig.findUnique({ where: { userId } });
}

// ─── Cron: find all enabled configs ─────────────────────────────────────────

export async function findEnabledSpamTestConfigs() {
  return prisma.spamTestConfig.findMany({
    where: { enabled: true, testsPerDay: { gt: 0 } },
    select: {
      id: true,
      userId: true,
      fromName: true,
      subjectLine: true,
      bodyHtml: true,
      attachments: true,
      seedEmails: true,
      testsPerDay: true,
    },
  });
}

// ─── Cron: find active mailboxes for a user (via domain → customer) ──────────

export async function findActiveMailboxesForSpamTest(userId: string) {
  return prisma.mailbox.findMany({
    where: {
      deletedAt: null,
      isSystem: false,
      status: { not: "DISABLED" },
      domain: { customer: { userId } },
    },
    select: {
      id: true,
      emailAddress: true,
      password: true,
      smtpHost: true,
      smtpPort: true,
      smtpUsername: true,
      smtpPassword: true,
      appPassword: true,
      provider: true,
      virtualProfile: {
        select: { firstName: true, lastName: true },
      },
    },
  });
}

// ─── Manual spam test: single mailbox with OAuth fields ─────────────────────

export async function findMailboxForManualSpamTest(mailboxId: string, userId: string) {
  return prisma.mailbox.findFirst({
    where: {
      id: mailboxId,
      deletedAt: null,
      status: { not: "DISABLED" },
      domain: { customer: { userId } },
    },
    select: {
      id: true,
      emailAddress: true,
      password: true,
      appPassword: true,
      provider: true,
      smtpHost: true,
      smtpPort: true,
      smtpUsername: true,
      smtpPassword: true,
      oauthAccessToken: true,
      oauthRefreshToken: true,
      oauthTokenExpiresAt: true,
      virtualProfile: {
        select: { firstName: true, lastName: true },
      },
    },
  });
}

// ─── Count today's tests for a mailbox ───────────────────────────────────────

export async function countTodaySpamTestsForMailbox(mailboxId: string): Promise<number> {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  return prisma.spamTest.count({
    where: {
      mailboxId,
      scheduledAt: { gte: start },
    },
  });
}

// ─── SpamTest CRUD ───────────────────────────────────────────────────────────

export async function createSpamTest(data: {
  readonly configId: string;
  readonly mailboxId: string;
}) {
  return prisma.spamTest.create({
    data: {
      configId: data.configId,
      mailboxId: data.mailboxId,
      status: "PENDING" as SpamTestStatus,
      scheduledAt: new Date(),
    },
  });
}

export async function updateSpamTest(
  id: string,
  data: Partial<{
    status: SpamTestStatus;
    runAt: Date | null;
    completedAt: Date | null;
    error: string | null;
    inboxCount: number;
    spamCount: number;
    promotionsCount: number;
    socialCount: number;
    updatesCount: number;
    otherCount: number;
    totalCount: number;
    inboxRate: number;
  }>,
) {
  return prisma.spamTest.update({ where: { id }, data });
}

// ─── Results ─────────────────────────────────────────────────────────────────

interface CreateResultData {
  readonly emailAddress: string;
  readonly fromName: string;
  readonly fromAddress: string;
  readonly subjectLine: string;
  readonly labels: string;
  readonly placement: SpamPlacement;
  readonly esp: string | null;
  readonly utcDate: Date;
  readonly color: string | null;
}

export async function saveSpamTestResults(
  spamTestId: string,
  results: readonly CreateResultData[],
): Promise<void> {
  if (results.length === 0) return;

  await prisma.spamTestResult.createMany({
    data: results.map((r) => ({ ...r, spamTestId })),
  });
}

// ─── Queries for UI ──────────────────────────────────────────────────────────

export async function findSpamTestsByMailbox(mailboxId: string, days: number) {
  const since = new Date();
  since.setDate(since.getDate() - days);

  return prisma.spamTest.findMany({
    where: { mailboxId, scheduledAt: { gte: since } },
    include: {
      results: { orderBy: { utcDate: "asc" } },
      mailbox: { select: { id: true, emailAddress: true } },
    },
    orderBy: { scheduledAt: "desc" },
  });
}

export async function findResultsBySpamTest(spamTestId: string) {
  return prisma.spamTestResult.findMany({
    where: { spamTestId },
    orderBy: { utcDate: "asc" },
  });
}

// ─── Cron: find RUNNING tests older than a cutoff (for collect phase) ────────

export async function findRunningSpamTestsOlderThan(cutoffDate: Date) {
  return prisma.spamTest.findMany({
    where: {
      runAt: { lte: cutoffDate },
    },
    select: {
      id: true,
      configId: true,
      mailboxId: true,
      runAt: true,
      mailbox: { select: { emailAddress: true } },
    },
  });
}

// ─── Untested mailboxes for today ────────────────────────────────────────────

export async function findUntestedMailboxesForToday(userId: string) {
  const todayStart = new Date();
  todayStart.setUTCHours(0, 0, 0, 0);

  return prisma.mailbox.findMany({
    where: {
      deletedAt: null,
      isSystem: false,
      status: "ACTIVE",
      domain: { customer: { userId }, deletedAt: null },
      spamTests: {
        none: { scheduledAt: { gte: todayStart }, status: "COMPLETED" },
      },
    },
    select: {
      id: true,
      emailAddress: true,
    },
    orderBy: { emailAddress: "asc" },
  });
}

// ─── Dashboard aggregates ────────────────────────────────────────────────────

export async function findSpamTestDashboardData(userId: string, days: number) {
  const since = new Date();
  since.setDate(since.getDate() - days);

  // Get configId for this user
  const config = await prisma.spamTestConfig.findUnique({
    where: { userId },
    select: { id: true },
  });
  if (!config) return [];

  return prisma.spamTest.findMany({
    where: { configId: config.id, scheduledAt: { gte: since } },
    include: {
      mailbox: { select: { id: true, emailAddress: true } },
    },
    orderBy: { scheduledAt: "desc" },
  });
}

// ─── CSV Export ──────────────────────────────────────────────────────────────

export async function findMailboxesForSpamTestExport(userId: string) {
  return prisma.mailbox.findMany({
    where: {
      deletedAt: null,
      status: "ACTIVE",
      domain: { customer: { userId }, deletedAt: null },
    },
    select: {
      id: true,
      emailAddress: true,
      provider: true,
      status: true,
      createdAt: true,
      domain: {
        select: {
          name: true,
          createdAt: true,
          customer: { select: { name: true } },
        },
      },
      virtualProfile: {
        select: { firstName: true, lastName: true },
      },
      sequencerMailboxes: {
        select: {
          warmupStatus: true,
          sequencer: { select: { name: true } },
        },
      },
      dailySummaries: {
        select: { sent: true, landedSpam: true, landedInbox: true, replied: true, inboxRate: true, spamRate: true, healthScore: true },
        orderBy: { date: "desc" },
      },
      spamTests: {
        where: { status: "COMPLETED" },
        select: { inboxRate: true, scheduledAt: true },
        orderBy: { scheduledAt: "desc" },
        take: 4,
      },
    },
    orderBy: { emailAddress: "asc" },
  });
}
