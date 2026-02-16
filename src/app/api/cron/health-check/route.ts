import { NextResponse } from "next/server";
import { runHealthCheck } from "@/services/health-check.service";

export async function GET(request: Request): Promise<NextResponse> {
  const authHeader = request.headers.get("authorization");
  const expectedToken = process.env.CRON_SECRET;

  if (!expectedToken || authHeader !== `Bearer ${expectedToken}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await runHealthCheck();

  if (!result.success) {
    return NextResponse.json(
      { error: result.error ?? "Health check failed." },
      { status: 500 },
    );
  }

  return NextResponse.json({ success: true, data: result.data });
}
