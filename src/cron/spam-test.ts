/**
 * AWS Lambda handler invoked by EventBridge Cron (once per day).
 * Makes an authenticated HTTP call to the Next.js /api/cron/spam-test endpoint.
 */
export async function handler(): Promise<void> {
  const url = `${process.env.APP_URL}/api/cron/spam-test`;
  const secret = process.env.CRON_SECRET;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${secret}` },
  });

  const body = await res.json();
  console.info("[spam-test-cron]", JSON.stringify(body));

  if (!res.ok) {
    throw new Error(`Spam test cron failed with status ${res.status}`);
  }
}
