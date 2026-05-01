/**
 * AWS Lambda handler invoked by EventBridge Cron (twice daily at 6 AM and 6 PM UTC).
 * Makes an authenticated HTTP call to the Next.js /api/cron/mailbox-connect-check endpoint
 * which fetches all eligible mailboxes and dispatches one SQS message per mailbox.
 */
export async function handler(): Promise<void> {
  const url = `${process.env.APP_URL}/api/cron/mailbox-connect-check`;
  const secret = process.env.CRON_SECRET;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${secret}` },
    signal: AbortSignal.timeout(5 * 60 * 1000),
  });

  const body = await res.json() as unknown;
  console.info("[mailbox-connect-check-dispatch]", JSON.stringify(body));

  if (!res.ok) {
    throw new Error(
      `Mailbox connect check dispatch failed with status ${res.status}`,
    );
  }
}
