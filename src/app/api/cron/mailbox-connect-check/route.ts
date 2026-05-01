import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { dispatchConnectionChecks } from "@/services/mailbox-connect.service";

// Vercel/Lambda function timeout (seconds) — must accommodate large mailbox fan-out.
export const maxDuration = 300;

const MONITOR_SLUG = "mailbox-connect-check-dispatch";

const MONITOR_CONFIG = {
  schedule: { type: "crontab" as const, value: "0 6,18 * * *" },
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

  const queueUrl = process.env.MAILBOX_CHECK_QUEUE_URL;
  if (!queueUrl) {
    return NextResponse.json(
      { error: "MAILBOX_CHECK_QUEUE_URL is not configured." },
      { status: 500 },
    );
  }

  const checkInId = Sentry.captureCheckIn(
    { monitorSlug: MONITOR_SLUG, status: "in_progress" },
    MONITOR_CONFIG,
  );

  try {
    const result = await dispatchConnectionChecks(queueUrl);
    Sentry.captureCheckIn(
      { checkInId, monitorSlug: MONITOR_SLUG, status: "ok" },
      MONITOR_CONFIG,
    );
    return NextResponse.json({
      success: true,
      dispatched: result.dispatched,
      failed: result.failed,
    });
  } catch (err) {
    Sentry.captureException(err);
    Sentry.captureCheckIn(
      { checkInId, monitorSlug: MONITOR_SLUG, status: "error" },
      MONITOR_CONFIG,
    );
    throw err;
  }
}
