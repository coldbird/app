"use server";

import { withAuth, withAuthValidation } from "@/actions/helpers";
import {
  saveSpamTestConfig,
  getSpamTestConfig,
  getSpamDashboard,
  getMailboxSpamDetail,
  lookupSeedEmailProviders,
  startManualSpamTest,
  pollManualSpamTestResults,
  generateSpamTestExportCsv,
} from "@/services/spam-test.service";
import { findUntestedMailboxesForToday } from "@/repositories/spam-test.repository";
import { saveSpamTestConfigSchema } from "@/lib/validators/spam-test";
import type { ActionResult, SpamTestConfigRow, SpamTestRow, SpamTestDashboardItem, SeedEmailMxRecord, ManualSpamTestStartResult, ManualSpamTestPollResult } from "@/types";
import { revalidatePath } from "next/cache";

// ─── Config ──────────────────────────────────────────────────────────────────

export async function saveSpamTestConfigAction(
  _prev: ActionResult<SpamTestConfigRow | null>,
  formData: FormData,
): Promise<ActionResult<SpamTestConfigRow | null>> {
  const raw = {
    fromName: formData.get("fromName"),
    subjectLine: formData.get("subjectLine"),
    bodyHtml: formData.get("bodyHtml"),
    attachments: JSON.parse((formData.get("attachments") as string) || "[]"),
    seedEmails: JSON.parse((formData.get("seedEmails") as string) || "[]"),
    testsPerDay: formData.get("testsPerDay"),
    enabled: formData.get("enabled"),
  };

  return withAuthValidation(saveSpamTestConfigSchema, raw, async (data, userId) => {
    const result = await saveSpamTestConfig(userId, data);
    if (result.success) revalidatePath("/dashboard/spam-test/config");
    return result;
  });
}

// ─── Read Actions ─────────────────────────────────────────────────────────────

export async function getSpamTestConfigAction(): Promise<ActionResult<SpamTestConfigRow | null>> {
  return withAuth((userId) => getSpamTestConfig(userId));
}

export async function getSpamDashboardAction(
  days = 4,
): Promise<ActionResult<SpamTestDashboardItem[]>> {
  return withAuth((userId) => getSpamDashboard(userId, days));
}

export async function getMailboxSpamDetailAction(
  mailboxId: string,
  days = 4,
): Promise<ActionResult<SpamTestRow[]>> {
  return withAuth(() => getMailboxSpamDetail(mailboxId, days));
}

// ─── MX Lookup ───────────────────────────────────────────────────────────────

export async function lookupSeedEmailProvidersAction(): Promise<ActionResult<SeedEmailMxRecord[]>> {
  return withAuth((userId) => lookupSeedEmailProviders(userId));
}

// ─── Manual Spam Test ────────────────────────────────────────────────────────

export async function startManualSpamTestAction(
  mailboxId: string,
): Promise<ActionResult<ManualSpamTestStartResult>> {
  return withAuth((userId) => startManualSpamTest(userId, mailboxId));
}

export async function pollSpamTestResultsAction(
  testId: string,
  mailboxEmail: string,
  seedCount: number,
  finalPoll = false,
): Promise<ActionResult<ManualSpamTestPollResult>> {
  return withAuth(() => pollManualSpamTestResults(testId, mailboxEmail, seedCount, finalPoll));
}

// ─── Untested Mailboxes ──────────────────────────────────────────────────────

export async function getUntestedMailboxesAction(): Promise<
  ActionResult<{ id: string; emailAddress: string }[]>
> {
  return withAuth(async (userId) => {
    const data = await findUntestedMailboxesForToday(userId);
    return { success: true, data };
  });
}

// ─── Export ──────────────────────────────────────────────────────────────────

export async function exportSpamTestReportAction(): Promise<ActionResult<string>> {
  return withAuth((userId) => generateSpamTestExportCsv(userId));
}
