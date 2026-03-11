/**
 * AWS Lambda handler invoked by EventBridge Cron (daily at 1:00 AM UTC).
 * Makes an authenticated HTTP call to the Next.js /api/cron/health-summary endpoint.
 */
export async function handler(): Promise<void> {
  const url = `${process.env.APP_URL}/api/cron/health-summary`;
  const secret = process.env.CRON_SECRET;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${secret}` },
  });

  const body = await res.json();
  console.info("[health-summary-cron]", JSON.stringify(body));

  if (!res.ok) {
    throw new Error(`Health summary cron failed with status ${res.status}`);
  }
}
