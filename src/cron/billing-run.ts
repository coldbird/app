/**
 * AWS Lambda handler invoked by EventBridge Cron (daily at midnight UTC).
 * Makes an authenticated HTTP call to the Next.js /api/cron/billing-run endpoint.
 */
export async function handler(): Promise<void> {
  const url = `${process.env.APP_URL}/api/cron/billing-run`;
  const secret = process.env.CRON_SECRET;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${secret}` },
  });

  const body = await res.json();
  console.info("[billing-run-cron]", JSON.stringify(body));

  if (!res.ok) {
    throw new Error(`Billing run cron failed with status ${res.status}`);
  }
}
