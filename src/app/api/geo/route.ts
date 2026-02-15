import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { getGeoFromIp } from "@/lib/ipinfo";
import { saveGeoData } from "@/services/onboarding.service";

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() ?? request.headers.get("x-real-ip") ?? "127.0.0.1";

  const geo = await getGeoFromIp(ip);
  if (!geo) {
    return NextResponse.json({ error: "Failed to detect location." }, { status: 500 });
  }

  await saveGeoData(session.user.id, geo);

  return NextResponse.json({ success: true, data: geo });
}
