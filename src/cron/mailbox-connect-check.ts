/**
 * AWS Lambda handler triggered by SQS.
 * Each invocation processes a batch (default 10) of mailbox connection check messages:
 *   1. Parse each SQS message body as MailboxConnectCheckMessage
 *   2. Test SMTP and IMAP credentials in parallel (plain-auth)
 *   3. POST the result back to the Next.js API for DB persistence
 *
 * Records within a batch are processed in parallel for throughput.
 * Failed records are reported individually via batchItemFailures so SQS only
 * redelivers the failures (not the whole batch). After maxReceiveCount retries,
 * the message is routed to the Dead Letter Queue (DLQ).
 */

import type { SQSBatchResponse, SQSEvent, SQSRecord } from "aws-lambda";
import {
  verifySmtpCredentials,
  verifyImapCredentials,
  verifySmtpWithOAuth,
  verifyImapWithOAuth,
} from "@/services/mail-verify.service";
import {
  parseConnectCheckMessage,
  type MailboxConnectCheckMessage,
  type MailboxConnectResultPayload,
} from "@/types/mailbox-connect.types";

async function verifyMessage(msg: MailboxConnectCheckMessage) {
  if (msg.kind === "oauth") {
    return Promise.all([
      verifySmtpWithOAuth(msg.smtpHost, msg.smtpPort, msg.username, msg.accessToken),
      verifyImapWithOAuth(msg.imapHost, msg.imapPort, msg.username, msg.accessToken),
    ]);
  }
  return Promise.all([
    verifySmtpCredentials(msg.smtpHost, msg.smtpPort, msg.smtpUsername, msg.smtpPassword),
    verifyImapCredentials(msg.imapHost, msg.imapPort, msg.imapUsername, msg.imapPassword),
  ]);
}

async function processRecord(record: SQSRecord): Promise<void> {
  const msg = parseConnectCheckMessage(record.body);

  const [smtpResult, imapResult] = await verifyMessage(msg);

  // Build a combined error string if one or both checks failed
  const errors: string[] = [];
  if (!smtpResult.success && smtpResult.error) errors.push(smtpResult.error);
  if (!imapResult.success && imapResult.error) errors.push(imapResult.error);
  const errorMessage = errors.length > 0 ? errors.join("; ") : undefined;

  const payload: MailboxConnectResultPayload = {
    mailboxId: msg.mailboxId,
    smtpOk: smtpResult.success,
    imapOk: imapResult.success,
    ...(errorMessage !== undefined && { errorMessage }),
  };

  const url = `${process.env.APP_URL}/api/cron/mailbox-connect-check/result`;
  const secret = process.env.CRON_SECRET;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${secret}`,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(30_000),
  });

  if (!res.ok) {
    throw new Error(
      `Result callback failed for mailbox ${msg.mailboxId}: HTTP ${res.status}`,
    );
  }

  console.info(
    "[mailbox-connect-check]",
    JSON.stringify({ mailboxId: msg.mailboxId, smtpOk: payload.smtpOk, imapOk: payload.imapOk }),
  );
}

export async function handler(event: SQSEvent): Promise<SQSBatchResponse> {
  // Process records in parallel — each record is independent (different mailbox)
  // and dominated by SMTP/IMAP I/O wait, so concurrency is essentially free.
  const results = await Promise.allSettled(
    event.Records.map((record) => processRecord(record)),
  );

  // Report only the failed records so SQS retries them individually.
  // Successful records are deleted from the queue.
  const batchItemFailures = results
    .map((result, idx) => ({ result, record: event.Records[idx] }))
    .filter(({ result }) => result.status === "rejected")
    .map(({ record, result }) => {
      console.error(
        "[mailbox-connect-check] record failed",
        JSON.stringify({
          messageId: record.messageId,
          error: (result as PromiseRejectedResult).reason instanceof Error
            ? ((result as PromiseRejectedResult).reason as Error).message
            : String((result as PromiseRejectedResult).reason),
        }),
      );
      return { itemIdentifier: record.messageId };
    });

  return { batchItemFailures };
}
