import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { collectScheduledSpamTestResults } from "@/services/spam-test.service";
import { reevaluateDegradationAfterSpamTests } from "@/services/health-check.service";

// Vercel serverless function timeout (seconds)
export const maxDuration = 300;

const MONITOR_SLUG = "spam-test-collect";

const MONITOR_CONFIG = {
  schedule: { type: "crontab" as const, value: "5 8 * * *" }, // daily at 8:05 UTC
  checkinMargin: 10,
  maxRuntime: 290,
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

  const checkInId = Sentry.captureCheckIn(
    { monitorSlug: MONITOR_SLUG, status: "in_progress" },
    MONITOR_CONFIG,
  );

  try {
    const result = await collectScheduledSpamTestResults();

    // Re-evaluate degradation for mailboxes that had spam tests collected
    if (result.mailboxIds.length > 0) {
      await reevaluateDegradationAfterSpamTests(result.mailboxIds);
    }

    Sentry.captureCheckIn(
      { checkInId, monitorSlug: MONITOR_SLUG, status: "ok" },
      MONITOR_CONFIG,
    );
    return NextResponse.json({ success: true, data: result });
  } catch (err) {
    Sentry.captureException(err);
    Sentry.captureCheckIn(
      { checkInId, monitorSlug: MONITOR_SLUG, status: "error" },
      MONITOR_CONFIG,
    );
    throw err;
  }
}
