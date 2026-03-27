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
  findMailboxForManualSpamTest,
  findRunningSpamTestsOlderThan,
  countTodaySpamTestsForMailbox,
  createSpamTest,
  updateSpamTest,
  saveSpamTestResults,
  findSpamTestsByMailbox,
  findSpamTestDashboardData,
  findMailboxesForSpamTestExport,
} from "@/repositories/spam-test.repository";
import {
  fetchSpamResultsForMailbox,
  parsePlacementFromApi,
} from "@/services/spam-test-api.service";
import type { ActionResult, SpamTestConfigRow, SpamTestRow, SpamTestDashboardItem, SpamTestDaySummary, SpamTestAttachment, SeedEmailMxRecord, ManualSpamTestStartResult, ManualSpamTestPollResult } from "@/types";
import type { SaveSpamTestConfigInput } from "@/lib/validators/spam-test";
import type { Prisma } from "@/prisma/client";
import { lookupDomainsMx } from "@/lib/mx-lookup";
import { upsertSeedEmailMx, findSeedEmailMxByEmails } from "@/repositories/seed-email-mx.repository";
import { saveMailboxOAuthTokens } from "@/repositories/admin.repository";
import { refreshM365AccessToken } from "@/lib/m365-oauth";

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
  readonly oauthAccessToken?: string | null;
}

async function sendSpamTestEmail(
  mailbox: SpamMailbox,
  seedEmails: readonly string[],
  subjectLine: string,
  bodyHtml: string,
  attachments: readonly SpamTestAttachment[] = [],
): Promise<{ success: boolean; error?: string }> {
  const smtpHost = mailbox.smtpHost ?? PROVIDER_MAIL_CONFIG[mailbox.provider]?.smtpHost;
  const smtpPort = mailbox.smtpPort ?? PROVIDER_MAIL_CONFIG[mailbox.provider]?.smtpPort;
  if (!smtpHost || !smtpPort) {
    return { success: false, error: "SMTP not configured for this mailbox." };
  }

  const authUser = (mailbox.smtpUsername ?? mailbox.emailAddress).toLowerCase();
  let transportAuth:
    | { type: "OAuth2"; user: string; accessToken: string }
    | { user: string; pass: string };
  if (mailbox.oauthAccessToken) {
    transportAuth = { type: "OAuth2", user: authUser, accessToken: mailbox.oauthAccessToken };
  } else {
    // For GSUITE, always use App Password (via getMailPassword) — Gmail rejects regular passwords.
    // smtpPassword is only used for custom SMTP providers where getMailPassword returns null.
    const password =
      getMailPassword(mailbox.provider, mailbox.password, mailbox.appPassword) ??
      mailbox.smtpPassword;
    if (!password) return { success: false, error: "Mailbox password missing." };
    transportAuth = { user: authUser, pass: password };
  }

  const transporter = createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: false,
    auth: transportAuth,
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
        attachments: attachments.map((a) => ({
          filename: a.name,
          path: a.url,
          contentType: a.mimeType,
        })),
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
  attachments: readonly SpamTestAttachment[] = [],
): Promise<void> {
  const test = await createSpamTest({ configId, mailboxId });

  await updateSpamTest(test.id, { status: "RUNNING", runAt: new Date() });

  const sendResult = await sendSpamTestEmail(mailbox, seedEmails, subjectLine, bodyHtml, attachments);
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

  const apiData = await fetchSpamResultsForMailbox(mailbox.emailAddress);

  const resultRows = (apiData?.results ?? [])
    .filter((r) => r.placement !== "not_found")
    .map((r) => ({
      emailAddress: r.seedMailbox,
      fromName: mailbox.emailAddress,
      fromAddress: mailbox.emailAddress,
      subjectLine: subjectLine,
      labels: r.rawFolder ?? r.placement,
      placement: parsePlacementFromApi(r.placement),
      esp: null,
      utcDate: r.latestEmailDate ? new Date(r.latestEmailDate) : new Date(),
      color: null,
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

// ─── Batch concurrency helper ───────────────────────────────────────────────

async function runInBatches<T>(
  items: readonly T[],
  fn: (item: T) => Promise<void>,
  concurrency: number,
): Promise<void> {
  for (let i = 0; i < items.length; i += concurrency) {
    const chunk = items.slice(i, i + concurrency);
    await Promise.allSettled(chunk.map(fn));
  }
}

// ─── Dispatch phase: send emails for all eligible mailboxes ─────────────────

type EnabledConfig = Awaited<ReturnType<typeof findEnabledSpamTestConfigs>>[number];
type ActiveMailbox = Awaited<ReturnType<typeof findActiveMailboxesForSpamTest>>[number];

async function dispatchSingleMailboxTest(
  config: EnabledConfig,
  mailboxData: ActiveMailbox,
): Promise<void> {
  const mailbox: SpamMailbox = {
    ...mailboxData,
    fromName: mailboxData.virtualProfile
      ? `${mailboxData.virtualProfile.firstName} ${mailboxData.virtualProfile.lastName}`.trim()
      : config.fromName,
  };

  const test = await createSpamTest({ configId: config.id, mailboxId: mailboxData.id });
  await updateSpamTest(test.id, { status: "RUNNING", runAt: new Date() });

  const sendResult = await sendSpamTestEmail(
    mailbox,
    config.seedEmails,
    config.subjectLine,
    config.bodyHtml,
    (config.attachments as unknown as SpamTestAttachment[]) ?? [],
  );

  if (!sendResult.success) {
    await updateSpamTest(test.id, {
      status: "FAILED",
      error: sendResult.error ?? "Send failed.",
      completedAt: new Date(),
    });
  }
}

const DISPATCH_CONCURRENCY = parseInt(process.env.SPAM_TEST_DISPATCH_CONCURRENCY ?? "20", 10);

export async function dispatchScheduledSpamTests(): Promise<{ dispatched: number; skipped: number }> {
  const configs = await findEnabledSpamTestConfigs();
  let dispatched = 0;
  let skipped = 0;

  for (const config of configs) {
    const mailboxes = await findActiveMailboxesForSpamTest(config.userId);

    // Check daily limit per mailbox and build eligible list
    const eligible: ActiveMailbox[] = [];
    for (const mailboxData of mailboxes) {
      const todayCount = await countTodaySpamTestsForMailbox(mailboxData.id);
      if (todayCount >= config.testsPerDay) {
        skipped++;
      } else {
        eligible.push(mailboxData);
      }
    }

    // Dispatch eligible mailboxes in parallel batches
    await runInBatches(
      eligible,
      (mailboxData) => dispatchSingleMailboxTest(config, mailboxData),
      DISPATCH_CONCURRENCY,
    );
    dispatched += eligible.length;
  }

  return { dispatched, skipped };
}

// ─── Collect phase: fetch results for RUNNING tests ──────────────────────────

async function collectSingleTestResult(
  test: Awaited<ReturnType<typeof findRunningSpamTestsOlderThan>>[number],
): Promise<boolean> {
  const apiData = await fetchSpamResultsForMailbox(test.mailbox.emailAddress);

  if (!apiData) {
    await updateSpamTest(test.id, {
      status: "FAILED",
      error: "API returned no data during collect phase.",
      completedAt: new Date(),
    });
    return false;
  }

  const resultRows = apiData.results
    .filter((r) => r.placement !== "not_found")
    .map((r) => ({
      emailAddress: r.seedMailbox,
      fromName: apiData.sender,
      fromAddress: apiData.sender,
      subjectLine: "Scheduled Spam Test",
      labels: r.rawFolder ?? r.placement,
      placement: parsePlacementFromApi(r.placement),
      esp: null,
      utcDate: r.latestEmailDate ? new Date(r.latestEmailDate) : new Date(),
      color: null,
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

  return true;
}

const COLLECT_CONCURRENCY = parseInt(process.env.SPAM_TEST_COLLECT_CONCURRENCY ?? "20", 10);

export async function collectScheduledSpamTestResults(): Promise<{ collected: number; failed: number }> {
  const cutoff = new Date(Date.now() - RESULT_WAIT_MS);
  const runningTests = await findRunningSpamTestsOlderThan(cutoff);
  let collected = 0;
  let failed = 0;

  await runInBatches(
    runningTests,
    async (test) => {
      try {
        const ok = await collectSingleTestResult(test);
        if (ok) collected++;
        else failed++;
      } catch (err) {
        failed++;
        await updateSpamTest(test.id, {
          status: "FAILED",
          error: err instanceof Error ? err.message : "Collect phase error.",
          completedAt: new Date(),
        }).catch(() => undefined);
      }
    },
    COLLECT_CONCURRENCY,
  );

  return { collected, failed };
}

// ─── Cron: run all scheduled tests (deprecated — use dispatch + collect) ─────

/** @deprecated Use dispatchScheduledSpamTests() + collectScheduledSpamTestResults() for scalable execution. */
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
        fromName: mailboxData.virtualProfile
          ? `${mailboxData.virtualProfile.firstName} ${mailboxData.virtualProfile.lastName}`.trim()
          : config.fromName,
      };

      await runSpamTestForMailbox(
        config.id,
        mailboxData.id,
        mailbox,
        config.seedEmails,
        config.subjectLine,
        config.bodyHtml,
        (config.attachments as unknown as SpamTestAttachment[]) ?? [],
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

// ─── Manual Spam Test ────────────────────────────────────────────────────────

/**
 * Fire phase: send spam test email for one mailbox and create a RUNNING test record.
 * Returns testId + runAt so the client can poll for results.
 */
export async function startManualSpamTest(
  userId: string,
  mailboxId: string,
): Promise<ActionResult<ManualSpamTestStartResult>> {
  try {
    const config = await findSpamTestConfigByUserId(userId);
    if (!config || config.seedEmails.length === 0) {
      return {
        success: false,
        error: "No spam test configuration found. Please configure seed emails first.",
      };
    }

    const mailboxData = await findMailboxForManualSpamTest(mailboxId, userId);
    if (!mailboxData) {
      return { success: false, error: "Mailbox not found or not accessible." };
    }

    // Auto-refresh M365 OAuth token if expired
    let oauthAccessToken: string | null = mailboxData.oauthAccessToken ?? null;
    if (mailboxData.provider === "MICROSOFT365" && mailboxData.oauthRefreshToken) {
      const bufferMs = 60_000;
      const tokenExpired =
        !mailboxData.oauthTokenExpiresAt ||
        mailboxData.oauthTokenExpiresAt.getTime() - bufferMs <= Date.now();

      if (tokenExpired) {
        try {
          const newTokens = await refreshM365AccessToken(mailboxData.oauthRefreshToken);
          await saveMailboxOAuthTokens(mailboxId, newTokens);
          oauthAccessToken = newTokens.accessToken;
        } catch {
          oauthAccessToken = null;
        }
      }
    }

    const mailbox: SpamMailbox = {
      ...mailboxData,
      fromName: mailboxData.virtualProfile
        ? `${mailboxData.virtualProfile.firstName} ${mailboxData.virtualProfile.lastName}`.trim()
        : config.fromName,
      oauthAccessToken,
    };

    const test = await createSpamTest({ configId: config.id, mailboxId: mailboxData.id });
    const runAt = new Date();
    await updateSpamTest(test.id, { status: "RUNNING", runAt });

    const sendResult = await sendSpamTestEmail(
      mailbox,
      config.seedEmails,
      config.subjectLine,
      config.bodyHtml,
      (config.attachments as unknown as SpamTestAttachment[]) ?? [],
    );

    if (!sendResult.success) {
      await updateSpamTest(test.id, {
        status: "FAILED",
        error: sendResult.error ?? "Send failed.",
        completedAt: new Date(),
      });
      return { success: false, error: sendResult.error ?? "Failed to send spam test email." };
    }

    return {
      success: true,
      data: {
        testId: test.id,
        mailboxEmail: mailboxData.emailAddress,
        seedCount: config.seedEmails.length,
      },
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to start spam test.",
    };
  }
}

/**
 * Poll phase: check if the spam test API has results for this mailbox.
 * Polling continues until all seed mailboxes report a non-"not_found" placement.
 */
export async function pollManualSpamTestResults(
  testId: string,
  mailboxEmail: string,
  seedCount: number,
  finalPoll = false,
): Promise<ActionResult<ManualSpamTestPollResult>> {
  try {
    const apiData = await fetchSpamResultsForMailbox(mailboxEmail);

    // API not yet reachable — keep polling (unless final poll)
    if (!apiData) {
      if (finalPoll) {
        await updateSpamTest(testId, {
          status: "FAILED",
          error: "Timed out — API returned no data.",
          completedAt: new Date(),
        });
        return {
          success: true,
          data: { status: "COMPLETED", received: 0, total: seedCount, inboxRate: 0 },
        };
      }
      return {
        success: true,
        data: { status: "RUNNING", received: 0, total: seedCount },
      };
    }

    const total = Math.max(apiData.results.length, seedCount);
    const delivered = apiData.results.filter((r) => r.placement !== "not_found");
    const allResolved = delivered.length >= apiData.results.length;

    // Still waiting for some seeds and not the final poll — keep polling
    if (!allResolved && !finalPoll) {
      return {
        success: true,
        data: { status: "RUNNING", received: delivered.length, total },
      };
    }

    // All resolved OR final poll — save whatever we have and complete
    const resultRows = apiData.results.map((r) => ({
      emailAddress: r.seedMailbox,
      fromName: apiData.sender,
      fromAddress: apiData.sender,
      subjectLine: "Manual Spam Test",
      labels: r.rawFolder ?? r.placement,
      placement: parsePlacementFromApi(r.placement),
      esp: null,
      utcDate: r.latestEmailDate ? new Date(r.latestEmailDate) : new Date(),
      color: null,
    }));

    await saveSpamTestResults(testId, resultRows);

    const inboxCount = resultRows.filter((r) => r.placement === "INBOX").length;
    const spamCount = resultRows.filter((r) => r.placement === "SPAM").length;
    const promotionsCount = resultRows.filter((r) => r.placement === "PROMOTIONS").length;
    const socialCount = resultRows.filter((r) => r.placement === "SOCIAL").length;
    const updatesCount = resultRows.filter((r) => r.placement === "UPDATES").length;
    const otherCount = resultRows.filter((r) => r.placement === "OTHER").length;
    const totalCount = resultRows.length;
    const inboxRate = totalCount > 0 ? inboxCount / totalCount : 0;

    await updateSpamTest(testId, {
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

    return {
      success: true,
      data: { status: "COMPLETED", received: totalCount, total: seedCount, inboxRate },
    };
  } catch (err) {
    try {
      await updateSpamTest(testId, {
        status: "FAILED",
        error: err instanceof Error ? err.message : "Poll failed.",
        completedAt: new Date(),
      });
    } catch {
      // ignore secondary errors
    }
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to poll spam test results.",
    };
  }
}

// ─── CSV Export ──────────────────────────────────────────────────────────────

function escapeCsvField(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export async function generateSpamTestExportCsv(
  userId: string,
): Promise<ActionResult<string>> {
  const mailboxes = await findMailboxesForSpamTestExport(userId);

  const headers = [
    "Email",
    "Mailbox Status",
    "Domain",
    "Domain Age (Days)",
    "Health Score",
    "Avg Spam Test %",
    "Last Spam Test %",
    "2nd Last Spam Test %",
    "3rd Last Spam Test %",
    "4th Last Spam Test %",
    "Last Spam Test Date",
    "Inbox Rate (Warmup %)",
    "Spam Rate (Warmup %)",
    "Reply Rate (Warmup %)",
    "Customer Name",
    "Profile Name",
    "Provider",
    "Sequencer Name",
    "Warmup Status",
    "Total Warmup Emails",
    "To Spam",
    "Creation Date",
  ];

  const today = new Date();

  const computed = mailboxes.map((mb) => {
    const customerName = mb.domain?.customer?.name ?? "";
    const domainName = mb.domain?.name ?? "";
    const domainAgeDays = mb.domain?.createdAt
      ? Math.floor((today.getTime() - new Date(mb.domain.createdAt).getTime()) / 86_400_000)
      : "";
    const profileName = mb.virtualProfile
      ? `${mb.virtualProfile.firstName ?? ""} ${mb.virtualProfile.lastName ?? ""}`.trim()
      : "";
    const provider = mb.provider ?? "";
    const mailboxStatus = mb.status ?? "";
    const email = mb.emailAddress;
    const createdAt = mb.createdAt.toISOString().split("T")[0];

    const sequencerNames = mb.sequencerMailboxes
      .map((sm) => sm.sequencer.name)
      .filter(Boolean)
      .join(", ");

    const warmupStatuses = [...new Set(
      mb.sequencerMailboxes.map((sm) => sm.warmupStatus).filter(Boolean),
    )].join(", ");

    const totalSent = mb.dailySummaries.reduce((sum, d) => sum + d.sent, 0);
    const totalSpam = mb.dailySummaries.reduce((sum, d) => sum + d.landedSpam, 0);
    const totalReplied = mb.dailySummaries.reduce((sum, d) => sum + d.replied, 0);

    const latestInboxRate = mb.dailySummaries.length > 0
      ? ((mb.dailySummaries[0].inboxRate ?? 0) * 100).toFixed(1)
      : "";

    const latestSpamRate = mb.dailySummaries.length > 0
      ? ((mb.dailySummaries[0].spamRate ?? 0) * 100).toFixed(1)
      : "";

    const healthScore = mb.dailySummaries.length > 0
      ? ((mb.dailySummaries[0].healthScore ?? 0) * 100).toFixed(1)
      : "";

    const replyRate = totalSent > 0
      ? ((totalReplied / totalSent) * 100).toFixed(1)
      : "";

    const completedTests = mb.spamTests;
    const avgSpamTestNum = completedTests.length > 0
      ? (completedTests.reduce((sum, t) => sum + (t.inboxRate ?? 0), 0) / completedTests.length) * 100
      : null;
    const avgSpamTest = avgSpamTestNum !== null ? avgSpamTestNum.toFixed(1) : "";

    const testScores = [0, 1, 2, 3].map((i) =>
      completedTests[i] != null ? ((completedTests[i].inboxRate ?? 0) * 100).toFixed(1) : "",
    );

    const lastTestDate = completedTests[0]?.scheduledAt
      ? completedTests[0].scheduledAt.toISOString().split("T")[0]
      : "";

    return {
      avgSpamTestNum,
      cols: [
        email,
        mailboxStatus,
        domainName,
        String(domainAgeDays),
        healthScore,
        avgSpamTest,
        ...testScores,
        lastTestDate,
        latestInboxRate,
        latestSpamRate,
        replyRate,
        customerName,
        profileName,
        provider,
        sequencerNames,
        warmupStatuses,
        String(totalSent),
        String(totalSpam),
        createdAt,
      ].map(escapeCsvField),
    };
  });

  // Sort worst health first (lowest avg spam test %, nulls last)
  computed.sort((a, b) => {
    const aVal = a.avgSpamTestNum ?? Infinity;
    const bVal = b.avgSpamTestNum ?? Infinity;
    return aVal - bVal;
  });

  const csv = [headers.join(","), ...computed.map((r) => r.cols.join(","))].join("\n");

  return { success: true, data: csv };
}
