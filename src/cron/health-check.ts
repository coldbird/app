/**
 * AWS Lambda handler invoked by EventBridge Cron (every 6 hours).
 * Makes an authenticated HTTP call to the Next.js /api/cron/health-check endpoint.
 */
export async function handler(): Promise<void> {
  const url = `${process.env.APP_URL}/api/cron/health-check`;
  const secret = process.env.CRON_SECRET;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${secret}` },
  });

  const body = await res.json();
  console.info("[health-check-cron]", JSON.stringify(body));

  if (!res.ok) {
    throw new Error(`Health check cron failed with status ${res.status}`);
  }
}
