import { SQSClient, SendMessageBatchCommand } from "@aws-sdk/client-sqs";
import {
  findMailboxesForConnectionCheck,
  updateMailboxConnectionResult,
} from "@/repositories/mailbox-connect.repository";
import type { MailboxConnectCheckMessage } from "@/types/mailbox-connect.types";

// SQS hard limit — SendMessageBatch accepts at most 10 entries per call.
const SQS_BATCH_SIZE = 10;

// ─── Dispatch ────────────────────────────────────────────────────────────────

/**
 * Fetch all eligible mailboxes and enqueue them via SQS in batches of 10.
 * Returns the number of messages dispatched.
 *
 * Batching reduces API call count by 10× (1k mailboxes → 100 calls instead of
 * 1k) which avoids throttling and lowers cost. The SQS client is created
 * inside the function so Jest mocks applied at test setup time are picked up.
 */
export async function dispatchConnectionChecks(
  queueUrl: string,
): Promise<{ dispatched: number }> {
  const sqsClient = new SQSClient({});
  const mailboxes = await findMailboxesForConnectionCheck();

  const batches: MailboxConnectCheckMessage[][] = [];
  for (let i = 0; i < mailboxes.length; i += SQS_BATCH_SIZE) {
    batches.push(mailboxes.slice(i, i + SQS_BATCH_SIZE));
  }

  await Promise.all(
    batches.map((batch) =>
      sqsClient.send(
        new SendMessageBatchCommand({
          QueueUrl: queueUrl,
          Entries: batch.map((msg, idx) => ({
            // SQS batch entry Id must be unique within the request and ≤ 80 chars.
            Id: `${idx}-${msg.mailboxId}`.slice(0, 80),
            MessageBody: JSON.stringify(msg satisfies MailboxConnectCheckMessage),
          })),
        }),
      ),
    ),
  );

  return { dispatched: mailboxes.length };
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
