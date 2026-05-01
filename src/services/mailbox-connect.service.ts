import { SQSClient, SendMessageBatchCommand, SendMessageCommand } from "@aws-sdk/client-sqs";
import * as Sentry from "@sentry/nextjs";
import {
  findMailboxesForConnectionCheck,
  findMailboxForConnectionCheckById,
  findOAuthMailboxesForConnectionCheck,
  findOAuthMailboxForConnectionCheckById,
  updateMailboxConnectionResult,
  type OAuthMailboxRow,
} from "@/repositories/mailbox-connect.repository";
import { saveMailboxOAuthTokens } from "@/repositories/admin.repository";
import type {
  MailboxConnectCheckMessage,
  OAuthConnectCheckMessage,
} from "@/types/mailbox-connect.types";

// SQS hard limit — SendMessageBatch accepts at most 10 entries per call.
const SQS_BATCH_SIZE = 10;

// Refresh tokens that expire within this window (treat as "expired now").
const TOKEN_REFRESH_SKEW_MS = 5 * 60 * 1000; // 5 minutes

// Concurrency cap for parallel token refresh calls (Microsoft API throttling).
const REFRESH_CONCURRENCY = 10;

// ─── OAuth helpers ───────────────────────────────────────────────────────────

function tokenIsValid(row: OAuthMailboxRow): boolean {
  if (!row.oauthAccessToken) return false;
  if (!row.oauthTokenExpiresAt) return false;
  return row.oauthTokenExpiresAt.getTime() - Date.now() > TOKEN_REFRESH_SKEW_MS;
}

/**
 * Refresh + persist a Microsoft 365 access token. On failure, mark the mailbox
 * DISCONNECTED with a descriptive error and return null so the caller skips
 * enqueueing.
 */
async function ensureFreshAccessToken(
  row: OAuthMailboxRow,
): Promise<string | null> {
  if (tokenIsValid(row)) return row.oauthAccessToken;

  try {
    const { refreshM365AccessToken } = await import("@/lib/m365-oauth");
    const tokens = await refreshM365AccessToken(row.oauthRefreshToken);
    await saveMailboxOAuthTokens(row.id, {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresAt: tokens.expiresAt,
    });
    return tokens.accessToken;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    await updateMailboxConnectionResult(
      row.id,
      false,
      `OAuth token refresh failed: ${msg}`,
    );
    return null;
  }
}

/**
 * Build OAuth check messages for the given rows, refreshing tokens with bounded
 * concurrency. Rows whose refresh fails are silently skipped (the failure is
 * already recorded by ensureFreshAccessToken).
 */
async function buildOAuthMessages(
  rows: OAuthMailboxRow[],
): Promise<OAuthConnectCheckMessage[]> {
  const messages: OAuthConnectCheckMessage[] = [];

  for (let i = 0; i < rows.length; i += REFRESH_CONCURRENCY) {
    const chunk = rows.slice(i, i + REFRESH_CONCURRENCY);
    const tokens = await Promise.all(
      chunk.map((row) => ensureFreshAccessToken(row)),
    );
    chunk.forEach((row, idx) => {
      const accessToken = tokens[idx];
      if (!accessToken) return;
      messages.push({
        kind: "oauth",
        mailboxId: row.id,
        smtpHost: row.smtpHost,
        smtpPort: row.smtpPort,
        imapHost: row.imapHost,
        imapPort: row.imapPort,
        username: row.emailAddress,
        accessToken,
      });
    });
  }

  return messages;
}

// ─── Dispatch ────────────────────────────────────────────────────────────────

/**
 * Fetch all eligible mailboxes (plain auth + Microsoft 365 OAuth) and enqueue
 * them via SQS in batches of 10. Returns the number of messages successfully
 * dispatched plus the count of partial-batch failures (which are reported to
 * Sentry so silent drops are caught).
 *
 * Batching reduces API call count by 10× (1k mailboxes → 100 calls instead of
 * 1k) which avoids throttling and lowers cost. The SQS client is created
 * inside the function so Jest mocks applied at test setup time are picked up.
 */
export async function dispatchConnectionChecks(
  queueUrl: string,
): Promise<{ dispatched: number; failed: number }> {
  const sqsClient = new SQSClient({});

  const [plain, oauthRows] = await Promise.all([
    findMailboxesForConnectionCheck(),
    findOAuthMailboxesForConnectionCheck(),
  ]);
  const oauth = await buildOAuthMessages(oauthRows);

  const messages: MailboxConnectCheckMessage[] = [...plain, ...oauth];

  const batches: MailboxConnectCheckMessage[][] = [];
  for (let i = 0; i < messages.length; i += SQS_BATCH_SIZE) {
    batches.push(messages.slice(i, i + SQS_BATCH_SIZE));
  }

  const responses = await Promise.all(
    batches.map(async (batch) => {
      const response = await sqsClient.send(
        new SendMessageBatchCommand({
          QueueUrl: queueUrl,
          Entries: batch.map((msg, idx) => ({
            // SQS batch entry Id must be unique within the request and ≤ 80 chars.
            Id: `${idx}-${msg.mailboxId}`.slice(0, 80),
            MessageBody: JSON.stringify(msg satisfies MailboxConnectCheckMessage),
          })),
        }),
      );
      return { batch, response };
    }),
  );

  let dispatched = 0;
  let failed = 0;

  for (const { batch, response } of responses) {
    const failedEntries = response.Failed ?? [];
    failed += failedEntries.length;
    dispatched += batch.length - failedEntries.length;

    if (failedEntries.length > 0) {
      // Partial batch failure — the batch RPC succeeded but SQS rejected
      // individual entries (typically throttling or malformed body). Without
      // this, those mailboxes would be silently dropped until the next cron tick.
      Sentry.captureMessage(
        `SQS partial batch failure: ${failedEntries.length}/${batch.length} entries failed`,
        {
          level: "warning",
          tags: { component: "mailbox-connect.dispatch" },
          extra: { failed: failedEntries },
        },
      );
    }
  }

  return { dispatched, failed };
}

/**
 * Enqueue a connection check for a single mailbox (admin-triggered re-check).
 * Tries plain SMTP/IMAP credentials first; falls back to Microsoft 365 OAuth
 * if the mailbox is OAuth-only. Returns { dispatched: false, reason } when no
 * eligible credentials are available.
 */
export async function dispatchSingleConnectionCheck(
  queueUrl: string,
  mailboxId: string,
): Promise<{ dispatched: boolean; reason?: string }> {
  let message: MailboxConnectCheckMessage | null =
    await findMailboxForConnectionCheckById(mailboxId);

  if (!message) {
    const oauthRow = await findOAuthMailboxForConnectionCheckById(mailboxId);
    if (oauthRow) {
      const accessToken = await ensureFreshAccessToken(oauthRow);
      if (!accessToken) {
        return {
          dispatched: false,
          reason: "OAuth token refresh failed. See connection error for details.",
        };
      }
      message = {
        kind: "oauth",
        mailboxId: oauthRow.id,
        smtpHost: oauthRow.smtpHost,
        smtpPort: oauthRow.smtpPort,
        imapHost: oauthRow.imapHost,
        imapPort: oauthRow.imapPort,
        username: oauthRow.emailAddress,
        accessToken,
      };
    }
  }

  if (!message) {
    return {
      dispatched: false,
      reason: "Mailbox not found or missing SMTP/IMAP credentials.",
    };
  }

  const sqsClient = new SQSClient({});
  await sqsClient.send(
    new SendMessageCommand({
      QueueUrl: queueUrl,
      MessageBody: JSON.stringify(message satisfies MailboxConnectCheckMessage),
    }),
  );

  return { dispatched: true };
}

// ─── Result processor ────────────────────────────────────────────────────────

/**
 * Persist the outcome of a single mailbox connection check.
 * Delegates directly to the repository — service layer exists to allow future
 * cross-cutting concerns (notifications, audit log, metrics) without touching
 * the repository.
 */
export async function processConnectionResult(
  mailboxId: string,
  smtpOk: boolean,
  imapOk: boolean,
  errorMessage?: string,
): Promise<void> {
  const connected = smtpOk && imapOk;
  await updateMailboxConnectionResult(mailboxId, connected, errorMessage);
}
