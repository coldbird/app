import { type NextRequest, NextResponse } from "next/server";
import { encode } from "next-auth/jwt";
import { isAdminAuthenticated } from "@/actions/admin.actions";
import { consumeImpersonationToken } from "@/repositories/admin.repository";
import { DEFAULT_LOGIN_REDIRECT } from "@/lib/constants";

/**
 * GET /api/admin/impersonate?token=<hex>
 *
 * Validates the one-time impersonation token, mints a NextAuth JWT session
 * for the target user, sets the session cookie, and redirects to the dashboard.
 *
 * Security:
 * - Requires active admin cookie on the originating request.
 * - Token is single-use and expires after 60 seconds.
 * - Token is always deleted on first lookup (prevents timing attacks).
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }

  const token = request.nextUrl.searchParams.get("token");
  if (!token) {
    return NextResponse.redirect(new URL("/admin/users", request.url));
  }

  const user = await consumeImpersonationToken(token);
  if (!user) {
    return NextResponse.redirect(new URL("/admin/users?impersonateError=1", request.url));
  }

  const useSecureCookies = process.env.NODE_ENV === "production";
  const cookieName = useSecureCookies
    ? "__Secure-authjs.session-token"
    : "authjs.session-token";
  const maxAge = 30 * 24 * 60 * 60; // 30 days

  const jwt = await encode({
    token: {
      id: user.id,
      sub: user.id,
      email: user.email,
      name: user.name ?? undefined,
    },
    secret: process.env.AUTH_SECRET ?? (() => { throw new Error("AUTH_SECRET is not configured"); })(),
    maxAge,
    salt: cookieName,
  });

  const response = NextResponse.redirect(
    new URL(DEFAULT_LOGIN_REDIRECT, request.url),
  );

  response.cookies.set(cookieName, jwt, {
    httpOnly: true,
    secure: useSecureCookies,
    sameSite: "lax",
    maxAge,
    path: "/",
  });

  return response;
}
