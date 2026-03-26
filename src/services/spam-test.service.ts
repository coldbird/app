/**
 * Spam test business logic.
 * Orchestrates: schedule lookup → SMTP send → API fetch → result persist.
 */

import { createTransport } from "nodemailer";
import { PROVIDER_MAIL_CONFIG, getMailPassword } from "@/lib/mail-server-config";
import {
  findSpamTestConfigByUserId,
  upsertSpamTestConfig,
  findEnabledSpamTestConfigs,
  findActiveMailboxesForSpamTest,
  countTodaySpamTestsForMailbox,
  createSpamTest,
  updateSpamTest,
  saveSpamTestResults,
  findSpamTestsByMailbox,
  findSpamTestDashboardData,
} from "@/repositories/spam-test.repository";
import {
  fetchSpamResultsForMailbox,
  parseLabelsToPlacement,
  parseDotNetDate,
} from "@/services/spam-test-api.service";
import type { ActionResult, SpamTestConfigRow, SpamTestRow, SpamTestDashboardItem, SpamTestDaySummary, SpamTestAttachment, SeedEmailMxRecord } from "@/types";
import type { SaveSpamTestConfigInput } from "@/lib/validators/spam-test";
import type { Prisma } from "@/prisma/client";
import { lookupDomainsMx } from "@/lib/mx-lookup";
import { upsertSeedEmailMx, findSeedEmailMxByEmails } from "@/repositories/seed-email-mx.repository";

// ─── Config Management ───────────────────────────────────────────────────────

export async function saveSpamTestConfig(
  userId: string,
  data: SaveSpamTestConfigInput,
): Promise<ActionResult<SpamTestConfigRow>> {
  try {
    const config = await upsertSpamTestConfig(userId, {
      fromName: data.fromName,
      subjectLine: data.subjectLine,
      bodyHtml: data.bodyHtml,
      attachments: data.attachments as unknown as Prisma.InputJsonValue,
      seedEmails: data.seedEmails,
      testsPerDay: data.testsPerDay,
      enabled: data.enabled,
    });

    return {
      success: true,
      data: {
        id: config.id,
        userId: config.userId,
        fromName: config.fromName,
        subjectLine: config.subjectLine,
        bodyHtml: config.bodyHtml,
        attachments: (config.attachments as unknown as SpamTestAttachment[]) ?? [],
        seedEmails: config.seedEmails,
        testsPerDay: config.testsPerDay,
        enabled: config.enabled,
        updatedAt: config.updatedAt.toISOString(),
      },
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save spam test config.",
    };
  }
}

export async function getSpamTestConfig(userId: string): Promise<ActionResult<SpamTestConfigRow | null>> {
  try {
    const config = await findSpamTestConfigByUserId(userId);
    if (!config) return { success: true, data: null };

    return {
      success: true,
      data: {
        id: config.id,
        userId: config.userId,
        fromName: config.fromName,
        subjectLine: config.subjectLine,
        bodyHtml: config.bodyHtml,
        attachments: (config.attachments as unknown as SpamTestAttachment[]) ?? [],
        seedEmails: config.seedEmails,
        testsPerDay: config.testsPerDay,
        enabled: config.enabled,
        updatedAt: config.updatedAt.toISOString(),
      },
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to load spam test config.",
    };
  }
}

// ─── Seed Email MX Lookup ────────────────────────────────────────────────────

export async function lookupSeedEmailProviders(
  userId: string,
): Promise<ActionResult<SeedEmailMxRecord[]>> {
  try {
    const config = await findSpamTestConfigByUserId(userId);
    if (!config || config.seedEmails.length === 0) {
      return { success: true, data: [] };
    }

    // Deduplicate domains and look them up in parallel chunks
    const domains = config.seedEmails.map((e) => e.split("@")[1]).filter(Boolean);
    const domainResults = await lookupDomainsMx(domains);

    // Upsert each email's MX result
    await Promise.all(
      config.seedEmails.map((email) => {
        const domain = email.split("@")[1] ?? "";
        const result = domainResults.get(domain) ?? { mxHost: null, provider: "UNKNOWN" };
        return upsertSeedEmailMx(email, domain, result.mxHost, result.provider);
      }),
    );

    // Return fresh records
    const rows = await findSeedEmailMxByEmails(config.seedEmails);
    const data: SeedEmailMxRecord[] = rows.map((r) => ({
      id: r.id,
      email: r.email,
      domain: r.domain,
      mxHost: r.mxHost,
      provider: r.provider,
      checkedAt: r.checkedAt.toISOString(),
    }));

    return { success: true, data };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to lookup MX providers.",
    };
  }
}

// ─── SMTP send helper ────────────────────────────────────────────────────────

interface SpamMailbox {
  readonly emailAddress: string;
  readonly fromName: string;
  readonly provider: string;
  readonly password: string | null;
  readonly appPassword: string | null;
  readonly smtpHost: string | null;
  readonly smtpPort: number | null;
  readonly smtpUsername: string | null;
  readonly smtpPassword: string | null;
}

async function sendSpamTestEmail(
  mailbox: SpamMailbox,
  seedEmails: readonly string[],
  subjectLine: string,
  bodyHtml: string,
): Promise<{ success: boolean; error?: string }> {
  const smtpHost = mailbox.smtpHost ?? PROVIDER_MAIL_CONFIG[mailbox.provider]?.smtpHost;
  const smtpPort = mailbox.smtpPort ?? PROVIDER_MAIL_CONFIG[mailbox.provider]?.smtpPort;
  if (!smtpHost || !smtpPort) {
    return { success: false, error: "SMTP not configured for this mailbox." };
  }

  const password =
    mailbox.smtpPassword ??
    getMailPassword(mailbox.provider, mailbox.password, mailbox.appPassword);
  if (!password) return { success: false, error: "Mailbox password missing." };

  const authUser = mailbox.smtpUsername ?? mailbox.emailAddress;
  const transporter = createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: false,
    auth: { user: authUser, pass: password },
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 15_000,
  });

  try {
    for (const to of seedEmails) {
      await transporter.sendMail({
        from: `"${mailbox.fromName}" <${mailbox.emailAddress}>`,
        to,
        subject: subjectLine,
        html: bodyHtml,
      });
    }
    transporter.close();
    return { success: true };
  } catch (err) {
    transporter.close();
    return {
      success: false,
      error: err instanceof Error ? err.message : "SMTP send failed.",
    };
  }
}

// ─── Run single spam test ────────────────────────────────────────────────────

const RESULT_WAIT_MS = parseInt(process.env.SPAM_TEST_RESULT_DELAY_MS ?? "120000", 10);

export async function runSpamTestForMailbox(
  configId: string,
  mailboxId: string,
  mailbox: SpamMailbox,
  seedEmails: readonly string[],
  subjectLine: string,
  bodyHtml: string,
): Promise<void> {
  const test = await createSpamTest({ configId, mailboxId });

  await updateSpamTest(test.id, { status: "RUNNING", runAt: new Date() });

  const sendResult = await sendSpamTestEmail(mailbox, seedEmails, subjectLine, bodyHtml);
  if (!sendResult.success) {
    await updateSpamTest(test.id, {
      status: "FAILED",
      error: sendResult.error ?? "Send failed.",
      completedAt: new Date(),
    });
    return;
  }

  // Wait for emails to land before fetching results
  await new Promise((resolve) => setTimeout(resolve, RESULT_WAIT_MS));

  const apiResults = await fetchSpamResultsForMailbox(mailbox.emailAddress);

  const resultRows = apiResults.map((r) => ({
    emailAddress: r.EmailAddress,
    fromName: r.FromName,
    fromAddress: r.FromAddress,
    subjectLine: r.SubjectLine,
    labels: r.Labels,
    placement: parseLabelsToPlacement(r.Labels),
    esp: r.ESP || null,
    utcDate: parseDotNetDate(r.UtcDate),
    color: r.Color || null,
  }));

  await saveSpamTestResults(test.id, resultRows);

  const inboxCount = resultRows.filter((r) => r.placement === "INBOX").length;
  const spamCount = resultRows.filter((r) => r.placement === "SPAM").length;
  const promotionsCount = resultRows.filter((r) => r.placement === "PROMOTIONS").length;
  const socialCount = resultRows.filter((r) => r.placement === "SOCIAL").length;
  const updatesCount = resultRows.filter((r) => r.placement === "UPDATES").length;
  const otherCount = resultRows.filter((r) => r.placement === "OTHER").length;
  const totalCount = resultRows.length;
  const inboxRate = totalCount > 0 ? inboxCount / totalCount : 0;

  await updateSpamTest(test.id, {
    status: "COMPLETED",
    completedAt: new Date(),
    inboxCount,
    spamCount,
    promotionsCount,
    socialCount,
    updatesCount,
    otherCount,
    totalCount,
    inboxRate,
  });
}

// ─── Cron: run all scheduled tests ──────────────────────────────────────────

export async function runScheduledSpamTests(): Promise<{ ran: number; skipped: number }> {
  const configs = await findEnabledSpamTestConfigs();
  let ran = 0;
  let skipped = 0;

  for (const config of configs) {
    const mailboxes = await findActiveMailboxesForSpamTest(config.userId);
    for (const mailboxData of mailboxes) {
      const todayCount = await countTodaySpamTestsForMailbox(mailboxData.id);
      if (todayCount >= config.testsPerDay) {
        skipped++;
        continue;
      }

      const mailbox: SpamMailbox = {
        ...mailboxData,
        fromName: config.fromName,
      };

      await runSpamTestForMailbox(
        config.id,
        mailboxData.id,
        mailbox,
        config.seedEmails,
        config.subjectLine,
        config.bodyHtml,
      );
      ran++;
    }
  }

  return { ran, skipped };
}

// ─── Dashboard data ──────────────────────────────────────────────────────────

export async function getSpamDashboard(
  userId: string,
  days: number,
): Promise<ActionResult<SpamTestDashboardItem[]>> {
  try {
    const tests = await findSpamTestDashboardData(userId, days);

    // Group by mailbox
    const byMailbox = new Map<string, typeof tests>();
    for (const t of tests) {
      const group = byMailbox.get(t.mailboxId) ?? [];
      group.push(t);
      byMailbox.set(t.mailboxId, group);
    }

    const items: SpamTestDashboardItem[] = [];
    for (const [mailboxId, mailboxTests] of byMailbox) {
      const emailAddress = mailboxTests[0].mailbox.emailAddress;

      // Build day summaries (last `days` days)
      const daySummaries: SpamTestDaySummary[] = [];
      for (let d = days - 1; d >= 0; d--) {
        const day = new Date();
        day.setDate(day.getDate() - d);
        const dateStr = day.toISOString().slice(0, 10);

        const dayTest = mailboxTests.find(
          (t) => t.scheduledAt.toISOString().slice(0, 10) === dateStr && t.status === "COMPLETED",
        );

        daySummaries.push({
          date: dateStr,
          inboxCount: dayTest?.inboxCount ?? 0,
          spamCount: dayTest?.spamCount ?? 0,
          promotionsCount: dayTest?.promotionsCount ?? 0,
          otherCount: (dayTest?.otherCount ?? 0) + (dayTest?.socialCount ?? 0) + (dayTest?.updatesCount ?? 0),
          totalCount: dayTest?.totalCount ?? 0,
          inboxRate: dayTest?.inboxRate ?? 0,
          testId: dayTest?.id ?? null,
        });
      }

      const completedTests = mailboxTests.filter((t) => t.status === "COMPLETED");
      const avgInboxRate =
        completedTests.length > 0
          ? completedTests.reduce((sum, t) => sum + t.inboxRate, 0) / completedTests.length
          : 0;

      const lastTestAt =
        mailboxTests[0]?.completedAt?.toISOString() ?? mailboxTests[0]?.scheduledAt?.toISOString() ?? null;

      items.push({
        mailboxId,
        mailboxEmail: emailAddress,
        lastTestAt,
        avgInboxRate,
        daySummaries,
      });
    }

    return { success: true, data: items };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to load spam test dashboard.",
    };
  }
}

// ─── Mailbox detail ──────────────────────────────────────────────────────────

export async function getMailboxSpamDetail(
  mailboxId: string,
  days: number,
): Promise<ActionResult<SpamTestRow[]>> {
  try {
    const tests = await findSpamTestsByMailbox(mailboxId, days);

    const rows: SpamTestRow[] = tests.map((t) => ({
      id: t.id,
      mailboxId: t.mailboxId,
      mailboxEmail: t.mailbox.emailAddress,
      status: t.status,
      scheduledAt: t.scheduledAt.toISOString(),
      runAt: t.runAt?.toISOString() ?? null,
      completedAt: t.completedAt?.toISOString() ?? null,
      inboxCount: t.inboxCount,
      spamCount: t.spamCount,
      promotionsCount: t.promotionsCount,
      socialCount: t.socialCount,
      updatesCount: t.updatesCount,
      otherCount: t.otherCount,
      totalCount: t.totalCount,
      inboxRate: t.inboxRate,
      error: t.error ?? null,
      results: t.results.map((r) => ({
        id: r.id,
        emailAddress: r.emailAddress,
        fromName: r.fromName,
        fromAddress: r.fromAddress,
        subjectLine: r.subjectLine,
        labels: r.labels,
        placement: r.placement,
        esp: r.esp ?? null,
        utcDate: r.utcDate.toISOString(),
        color: r.color ?? null,
      })),
    }));

    return { success: true, data: rows };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to load mailbox spam detail.",
    };
  }
}
