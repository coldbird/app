export { SpamTestStatus, SpamPlacement } from "@/prisma/enums";

// ─── Attachment ──────────────────────────────────────────────────────────────

export interface SpamTestAttachment {
  readonly name: string;
  readonly url: string;
  readonly key: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
}

// ─── Config ──────────────────────────────────────────────────────────────────

export interface SpamTestConfigRow {
  readonly id: string;
  readonly userId: string;
  readonly fromName: string;
  readonly subjectLine: string;
  readonly bodyHtml: string;
  readonly attachments: readonly SpamTestAttachment[];
  readonly seedEmails: readonly string[];
  readonly testsPerDay: number;
  readonly enabled: boolean;
  readonly updatedAt: string;
}

// ─── Test Results ────────────────────────────────────────────────────────────

export interface SpamTestResultRow {
  readonly id: string;
  readonly emailAddress: string;
  readonly fromName: string;
  readonly fromAddress: string;
  readonly subjectLine: string;
  readonly labels: string;
  readonly placement: string;
  readonly esp: string | null;
  readonly utcDate: string;   // ISO string
  readonly color: string | null;
}

export interface SpamTestRow {
  readonly id: string;
  readonly mailboxId: string;
  readonly mailboxEmail: string;
  readonly status: string;
  readonly scheduledAt: string;  // ISO string
  readonly runAt: string | null;
  readonly completedAt: string | null;
  readonly inboxCount: number;
  readonly spamCount: number;
  readonly promotionsCount: number;
  readonly socialCount: number;
  readonly updatesCount: number;
  readonly otherCount: number;
  readonly totalCount: number;
  readonly inboxRate: number;
  readonly error: string | null;
  readonly results: readonly SpamTestResultRow[];
}

// ─── Dashboard ───────────────────────────────────────────────────────────────

export interface SpamTestDaySummary {
  readonly date: string;          // ISO date string "YYYY-MM-DD"
  readonly inboxCount: number;
  readonly spamCount: number;
  readonly promotionsCount: number;
  readonly otherCount: number;
  readonly totalCount: number;
  readonly inboxRate: number;
  readonly testId: string | null;
  readonly testCount: number;
}

export interface SpamTestDashboardItem {
  readonly mailboxId: string;
  readonly mailboxEmail: string;
  readonly lastTestAt: string | null;    // ISO string
  readonly avgInboxRate: number;         // over days window
  readonly daySummaries: readonly SpamTestDaySummary[];
}

// ─── Seed Email MX Lookup ────────────────────────────────────────────────────

export interface SeedEmailMxRecord {
  readonly id: string;
  readonly email: string;
  readonly domain: string;
  readonly mxHost: string | null;
  readonly provider: string;
  readonly checkedAt: string;   // ISO string (serialized from Date)
}

// ─── External API Response Shape ─────────────────────────────────────────────

export interface SpamTestApiSeedResult {
  readonly seedMailbox: string;
  readonly placement: string;  // "inbox" | "spam" | "not_found" | ...
  readonly rawFolder: string | null;
  readonly latestEmailDate: string | null; // ISO string or null
  readonly error: string | null;
}

export interface SpamTestApiResult {
  readonly sender: string;
  readonly results: readonly SpamTestApiSeedResult[];
  readonly checkedAt: string; // ISO string
}

// ─── Manual Spam Test (Fire + Poll) ──────────────────────────────────────────

export interface ManualSpamTestStartResult {
  readonly testId: string;
  readonly mailboxEmail: string;
  readonly seedCount: number;
}

export type ManualSpamTestStatus = "RUNNING" | "COMPLETED" | "FAILED";

export interface ManualSpamTestPollResult {
  readonly status: ManualSpamTestStatus;
  readonly received: number;
  readonly total: number;
  readonly inboxRate?: number;
  readonly error?: string;
}
