/**
 * AWS Lambda handler invoked by EventBridge Cron (once per day at 8:05 AM UTC).
 * Collects spam test results for all RUNNING tests dispatched 2+ minutes earlier.
 */
export async function handler(): Promise<void> {
  const url = `${process.env.APP_URL}/api/cron/spam-test-collect`;
  const secret = process.env.CRON_SECRET;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${secret}` },
  });

  const body = await res.json();
  console.info("[spam-test-collect-cron]", JSON.stringify(body));

  if (!res.ok) {
    throw new Error(`Spam test collect cron failed with status ${res.status}`);
  }
}
