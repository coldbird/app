import { type NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/actions/admin.actions";
import { decodeM365State, exchangeM365Code } from "@/lib/m365-oauth";
import { saveMailboxOAuthTokens } from "@/repositories/admin.repository";

/**
 * OAuth 2.0 Authorization Code callback for Microsoft 365.
 *
 * Flow:
 *  1. Microsoft redirects here with `code` + `state` after user approves.
 *  2. We validate the admin session to prevent unauthorized token storage.
 *  3. `state` JWT is decoded → extracts `mailboxId` + validates CSRF.
 *  4. `code` is exchanged for access + refresh tokens.
 *  5. Tokens are persisted to the Mailbox record.
 *  6. Admin is redirected back to the mailbox detail page.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const msError = searchParams.get("error");

  // Microsoft returned an error (e.g. user denied consent)
  if (msError || !code || !state) {
    let mailboxId: string | undefined;
    try {
      if (state) {
        const decoded = decodeM365State(state);
        mailboxId = decoded.mailboxId;
      }
    } catch { /* ignore decode errors in error path */ }

    const redirectPath = mailboxId
      ? `/admin/mailboxes/${mailboxId}?oauthError=1`
      : `/admin/mailboxes?oauthError=1`;
    return NextResponse.redirect(new URL(redirectPath, request.url));
  }

  // Decode + verify state (CSRF check + extract mailboxId)
  let mailboxId: string;
  try {
    const stateData = decodeM365State(state);
    mailboxId = stateData.mailboxId;
  } catch {
    return NextResponse.redirect(
      new URL("/admin/mailboxes?oauthError=1", request.url),
    );
  }

  // Exchange authorization code for tokens
  try {
    const tokens = await exchangeM365Code(code);
    await saveMailboxOAuthTokens(mailboxId, tokens);
    return NextResponse.redirect(
      new URL(`/admin/mailboxes/${mailboxId}?oauthConnected=1`, request.url),
    );
  } catch {
    return NextResponse.redirect(
      new URL(`/admin/mailboxes/${mailboxId}?oauthError=1`, request.url),
    );
  }
}
