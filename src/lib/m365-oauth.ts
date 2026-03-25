/**
 * Microsoft 365 OAuth 2.0 helpers — Authorization Code Flow
 *
 * Scope: SMTP.Send + offline_access (for refresh tokens)
 * Azure app credentials come from env vars (shared coldBirds app).
 */

import jwt from "jsonwebtoken";
import { httpPost } from "@/lib/http";

// ─── Types ───────────────────────────────────────────────────────────────────

interface M365OAuthState {
  readonly mailboxId: string;
}

interface M365TokenResponse {
  readonly access_token: string;
  readonly refresh_token: string;
  readonly expires_in: number;
}

export interface M365Tokens {
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly expiresAt: Date;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const AUTH_URL =
  "https://login.microsoftonline.com/common/oauth2/v2.0/authorize";
const TOKEN_URL =
  "https://login.microsoftonline.com/common/oauth2/v2.0/token";
const SMTP_SCOPE =
  "https://outlook.office365.com/SMTP.Send https://outlook.office365.com/IMAP.AccessAsUser.All offline_access";
const STATE_TTL_SECONDS = 600; // 10 minutes

// ─── Internal helpers ────────────────────────────────────────────────────────

function getRedirectUri(): string {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!appUrl) throw new Error("NEXT_PUBLIC_APP_URL is not set.");
  return `${appUrl}/api/admin/oauth/m365/callback`;
}

function getAzureCredentials(): { clientId: string; clientSecret: string } {
  const clientId = process.env.AZURE_CLIENT_ID;
  const clientSecret = process.env.AZURE_CLIENT_SECRET;
  if (!clientId || !clientSecret)
    throw new Error("AZURE_CLIENT_ID and AZURE_CLIENT_SECRET must be set.");
  return { clientId, clientSecret };
}

function getJwtSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not set.");
  return secret;
}

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Build the Microsoft authorization URL.
 * Embeds a signed JWT as `state` to prevent CSRF and carry `mailboxId`.
 */
export function buildM365AuthUrl(mailboxId: string): string {
  const { clientId } = getAzureCredentials();
  const state = jwt.sign({ mailboxId }, getJwtSecret(), {
    expiresIn: STATE_TTL_SECONDS,
  });

  const params = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    redirect_uri: getRedirectUri(),
    scope: SMTP_SCOPE,
    response_mode: "query",
    state,
  });

  return `${AUTH_URL}?${params.toString()}`;
}

/**
 * Validate and decode the OAuth state JWT.
 * Throws if the signature is invalid or the token has expired.
 */
export function decodeM365State(state: string): M365OAuthState {
  const secret = getJwtSecret(); // throws early if AUTH_SECRET is missing
  return jwt.verify(state, secret) as M365OAuthState;
}

/**
 * Exchange an authorization code for access + refresh tokens.
 */
export async function exchangeM365Code(code: string): Promise<M365Tokens> {
  const { clientId, clientSecret } = getAzureCredentials();

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    code,
    redirect_uri: getRedirectUri(),
    grant_type: "authorization_code",
    scope: SMTP_SCOPE,
  });

  const response = await httpPost<M365TokenResponse>(
    TOKEN_URL,
    body.toString(),
    { headers: { "Content-Type": "application/x-www-form-urlencoded" } },
  );

  if (!response) throw new Error("Failed to exchange authorization code with Microsoft.");

  return {
    accessToken: response.access_token,
    refreshToken: response.refresh_token,
    expiresAt: new Date(Date.now() + response.expires_in * 1000),
  };
}

/**
 * Refresh an expired access token using a stored refresh token.
 */
export async function refreshM365AccessToken(
  refreshToken: string,
): Promise<M365Tokens> {
  const { clientId, clientSecret } = getAzureCredentials();

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
    scope: SMTP_SCOPE,
  });

  const response = await httpPost<M365TokenResponse>(
    TOKEN_URL,
    body.toString(),
    { headers: { "Content-Type": "application/x-www-form-urlencoded" } },
  );

  if (!response) throw new Error("Failed to refresh Microsoft access token.");

  return {
    accessToken: response.access_token,
    // MS may issue a new refresh token; fall back to the existing one if not.
    refreshToken: response.refresh_token ?? refreshToken,
    expiresAt: new Date(Date.now() + response.expires_in * 1000),
  };
}
