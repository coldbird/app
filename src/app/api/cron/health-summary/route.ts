import { NextResponse } from "next/server";
import { populateDailySummaries } from "@/services/health-dashboard.service";

export async function GET(request: Request): Promise<NextResponse> {
  const authHeader = request.headers.get("authorization");
  const expectedToken = process.env.CRON_SECRET;

  if (!expectedToken || authHeader !== `Bearer ${expectedToken}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const backfill = url.searchParams.get("backfill") === "true";

  // Default: populate yesterday's summaries. With ?backfill=true: process all historical data.
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  yesterday.setHours(0, 0, 0, 0);

  const count = await populateDailySummaries(backfill ? undefined : yesterday);

  return NextResponse.json({ success: true, processed: count, backfill });
}
