import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { runHealthCheck } from "@/services/health-check.service";

// Vercel serverless function timeout (seconds)
export const maxDuration = 300;

const MONITOR_SLUG = "health-check";

const MONITOR_CONFIG = {
  schedule: { type: "crontab" as const, value: "0 */6 * * *" },
  checkinMargin: 5,
  maxRuntime: 5,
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
    const result = await runHealthCheck();

    if (!result.success) {
      Sentry.captureCheckIn(
        { checkInId, monitorSlug: MONITOR_SLUG, status: "error" },
        MONITOR_CONFIG,
      );
      return NextResponse.json(
        { error: result.error ?? "Health check failed." },
        { status: 500 },
      );
    }

    Sentry.captureCheckIn(
      { checkInId, monitorSlug: MONITOR_SLUG, status: "ok" },
      MONITOR_CONFIG,
    );
    return NextResponse.json({ success: true, data: result.data });
  } catch (err) {
    Sentry.captureException(err);
    Sentry.captureCheckIn(
      { checkInId, monitorSlug: MONITOR_SLUG, status: "error" },
      MONITOR_CONFIG,
    );
    throw err;
  }
}
