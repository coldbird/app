import { NextResponse } from "next/server";
import { buildSignupUrl } from "@/lib/authentik-config";
import { AUTH_ROUTES } from "@/lib/constants";

/** Registration lives in Authentik; send visitors to its enrollment flow. */
export function GET(request: Request): NextResponse {
  return NextResponse.redirect(buildSignupUrl() ?? new URL(AUTH_ROUTES.LOGIN, request.url));
}
