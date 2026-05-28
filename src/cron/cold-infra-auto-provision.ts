/**
 * AWS Lambda handler triggered by SQS (1 message per invocation, no batching).
 * For each domain message:
 *   1. Poll advanceProvisionStep in a time-budget loop until COMPLETED or budget exhausted.
 *   2. On COMPLETED, call provision-mailbox for each pending mailbox.
 *   3. On budget exhaustion → return batchItemFailure (SQS redelivers after visibility timeout).
 *
 * The state machine is idempotent, so duplicate deliveries are safe.
 */

import type { SQSBatchResponse, SQSEvent, SQSRecord } from "aws-lambda";
import type {
  ColdInfraAutoProvisionMessage,
  AdvanceProvisionResponse,
  ProvisionMailboxResponse,
} from "@/types/cold-infra-auto-provision.types";

const BUDGET_MS = 9 * 60 * 1_000; // 9 minutes
const DELAY_ACTIVE_MS = 5_000;
const DELAY_PENDING_ERR_MS = 10_000;
const DELAY_VERIFYING_MS = 30_000;
// Must be >= maxDuration of the advance & provision-mailbox API routes (120s)
// so we don't abort calls that the server may still successfully complete.
const FETCH_TIMEOUT_MS = 120_000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callAdvance(appUrl: string, secret: string, domainId: string): Promise<AdvanceProvisionResponse> {
  const res = await fetch(`${appUrl}/api/cron/cold-infra-provision/advance`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
    body: JSON.stringify({ domainId }),
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`advance API HTTP ${res.status}`);
  }
  return res.json() as Promise<AdvanceProvisionResponse>;
}

async function callProvisionMailbox(appUrl: string, secret: string, mailboxId: string): Promise<void> {
  const res = await fetch(`${appUrl}/api/cron/cold-infra-provision/provision-mailbox`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
    body: JSON.stringify({ mailboxId }),
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  const data = await res.json() as ProvisionMailboxResponse;
  if (!data.ok) {
    // Soft failure — logged but NOT re-thrown; Lambda does not batchItemFailure.
    // Mailbox stays PENDING; next 15-min cron dispatch will retry.
    console.warn(
      "[cold-infra-auto-provision] mailbox provision failed (will retry on next cron)",
      JSON.stringify({ mailboxId, error: data.error }),
    );
  }
}

async function processRecord(record: SQSRecord, appUrl: string, secret: string): Promise<void> {
  const msg = JSON.parse(record.body) as ColdInfraAutoProvisionMessage;
  const { domainId, domainName } = msg;

  console.info("[cold-infra-auto-provision] starting", JSON.stringify({ domainId, domainName }));

  const deadline = Date.now() + BUDGET_MS;
  let pendingMailboxIds: string[] = [];

  while (Date.now() < deadline) {
    const result = await callAdvance(appUrl, secret, domainId);

    console.info(
      "[cold-infra-auto-provision] advance",
      JSON.stringify({ domainId, status: result.status, errorMessage: result.errorMessage }),
    );

    if (result.status === "COMPLETED") {
      pendingMailboxIds = result.pendingMailboxIds;
      break;
    }

    // FAILED is a terminal state for this invocation. The advance step has
    // already reset the provision to PENDING for the next attempt. Consume
    // the SQS message successfully — the 15-min dispatch cron will re-enqueue
    // this domain so it is retried without an infinite tight loop.
    if (result.status === "FAILED") {
      console.warn(
        "[cold-infra-auto-provision] domain in FAILED state; consuming message (dispatch cron will retry)",
        JSON.stringify({ domainId, errorMessage: result.errorMessage }),
      );
      return;
    }

    const delay =
      result.status === "VERIFYING_DOMAIN"
        ? DELAY_VERIFYING_MS
        : result.errorMessage
          ? DELAY_PENDING_ERR_MS
          : DELAY_ACTIVE_MS;

    if (Date.now() + delay >= deadline) {
      // Not enough budget for another iteration — bail
      throw new Error(
        `[cold-infra-auto-provision] time budget exhausted for domain ${domainId}, status=${result.status}`,
      );
    }

    await sleep(delay);
  }

  if (pendingMailboxIds.length === 0) {
    console.info("[cold-infra-auto-provision] no pending mailboxes; done", JSON.stringify({ domainId }));
    return;
  }

  // Provision mailboxes sequentially to avoid hammering Azure/Stalwart
  for (const mailboxId of pendingMailboxIds) {
    await callProvisionMailbox(appUrl, secret, mailboxId);
  }

  console.info(
    "[cold-infra-auto-provision] done",
    JSON.stringify({ domainId, mailboxCount: pendingMailboxIds.length }),
  );
}

export async function handler(event: SQSEvent): Promise<SQSBatchResponse> {
  const appUrl = process.env.APP_URL ?? "";
  const secret = process.env.CRON_SECRET ?? "";

  const results = await Promise.allSettled(
    event.Records.map((record) => processRecord(record, appUrl, secret)),
  );

  const batchItemFailures = results
    .map((result, idx) => ({ result, record: event.Records[idx] }))
    .filter(({ result }) => result.status === "rejected")
    .map(({ record, result }) => {
      console.error(
        "[cold-infra-auto-provision] record failed — will redeliver",
        JSON.stringify({
          messageId: record.messageId,
          error:
            (result as PromiseRejectedResult).reason instanceof Error
              ? (result as PromiseRejectedResult).reason.message
              : String((result as PromiseRejectedResult).reason),
        }),
      );
      return { itemIdentifier: record.messageId };
    });

  return { batchItemFailures };
}
