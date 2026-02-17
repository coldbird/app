import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { populateDailySummaries } from "@/services/health-dashboard.service";

const MONITOR_SLUG = "health-summary";

const MONITOR_CONFIG = {
  schedule: { type: "crontab" as const, value: "0 1 * * *" },
  checkinMargin: 5,
  maxRuntime: 3,
  timezone: "Etc/UTC",
  failureIssueThreshold: 2,
  recoveryThreshold: 1,
};

export async function GET(request: Request): Promise<NextResponse> {
  const authHeader = request.headers.get("authorization");
  const expectedToken = process.env.CRON_SECRET;

  if (!expectedToken || authHeader !== `Bearer ${expectedToken}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const backfill = url.searchParams.get("backfill") === "true";

  const checkInId = Sentry.captureCheckIn(
    { monitorSlug: MONITOR_SLUG, status: "in_progress" },
    MONITOR_CONFIG,
  );

  try {
    // Default: populate yesterday's summaries. With ?backfill=true: process all historical data.
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0);

    const count = await populateDailySummaries(backfill ? undefined : yesterday);

    Sentry.captureCheckIn(
      { checkInId, monitorSlug: MONITOR_SLUG, status: "ok" },
      MONITOR_CONFIG,
    );
    return NextResponse.json({ success: true, processed: count, backfill });
  } catch (err) {
    Sentry.captureException(err);
    Sentry.captureCheckIn(
      { checkInId, monitorSlug: MONITOR_SLUG, status: "error" },
      MONITOR_CONFIG,
    );
    throw err;
  }
}
