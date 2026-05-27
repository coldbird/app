/**
 * AWS Lambda handler invoked by EventBridge Cron (every 15 minutes).
 * Makes an authenticated HTTP call to the Next.js dispatch endpoint which
 * finds all eligible domains and enqueues one SQS message per domain.
 */
export async function handler(): Promise<void> {
  const url = `${process.env.APP_URL}/api/cron/cold-infra-provision/dispatch`;
  const secret = process.env.CRON_SECRET;

  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}` },
    signal: AbortSignal.timeout(5 * 60 * 1_000),
  });

  const body = await res.json() as unknown;
  console.info("[cold-infra-auto-provision-dispatch]", JSON.stringify(body));

  if (!res.ok) {
    throw new Error(
      `Cold infra auto-provision dispatch failed with status ${res.status}`,
    );
  }
}
