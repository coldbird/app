import { AUTH_ROUTES, DEFAULT_LOGIN_REDIRECT } from "./constants";

export interface AuthentikConfig {
  readonly issuer: string;
  readonly clientId: string;
  readonly clientSecret: string;
}

type Env = Readonly<Record<string, string | undefined>>;

const DEFAULT_CALLBACK_PATH = DEFAULT_LOGIN_REDIRECT;
// "/login" is what several pages redirect to before the proxy sends users to AUTH_ROUTES.LOGIN.
const LOGIN_PATHS: readonly string[] = [AUTH_ROUTES.LOGIN, "/login"];
const DEFAULT_ENROLLMENT_FLOW = "automatedlinkedin-enrollment";

function stripTrailingSlashes(url: string): string {
  return url.replace(/\/+$/, "");
}

/**
 * Authentik OIDC settings from the environment. `AUTHENTIK_ISSUER` is the
 * provider URL (`https://<host>/application/o/<slug>/`). Keep the trailing
 * slash: Authentik reports its issuer with it, and Auth.js compares exactly.
 */
export function readAuthentikConfig(env: Env = process.env): AuthentikConfig {
  const read = (name: string): string => {
    const value = env[name]?.trim();
    if (!value) throw new Error(`${name} is not configured.`);
    return value;
  };
  return {
    issuer: read("AUTHENTIK_ISSUER"),
    clientId: read("AUTHENTIK_CLIENT_ID"),
    clientSecret: read("AUTHENTIK_CLIENT_SECRET"),
  };
}

/**
 * Authentik's RP-initiated logout URL. Sent without `post_logout_redirect_uri`
 * because Authentik rejects it unless an `id_token_hint` accompanies it.
 */
export function buildEndSessionUrl(env: Env = process.env): string | null {
  const issuer = env.AUTHENTIK_ISSUER?.trim();
  return issuer ? `${stripTrailingSlashes(issuer)}/end-session/` : null;
}

/** Authentik's self-service account page (email, password, MFA). */
export function buildAccountUrl(env: Env = process.env): string | null {
  const issuer = env.AUTHENTIK_ISSUER?.trim();
  return issuer ? `${new URL(issuer).origin}/if/user/` : null;
}

/**
 * Authentik's self-registration (enrollment) flow. Users live in one Authentik
 * directory, so any enrollment flow works; override the slug with
 * `AUTHENTIK_ENROLLMENT_FLOW`. `next` sends the person back to this app's
 * login once Authentik lets them continue.
 */
export function buildSignupUrl(env: Env = process.env): string | null {
  const issuer = env.AUTHENTIK_ISSUER?.trim();
  if (!issuer) return null;
  const slug = env.AUTHENTIK_ENROLLMENT_FLOW?.trim() || DEFAULT_ENROLLMENT_FLOW;
  const url = new URL(`/if/flow/${slug}/`, new URL(issuer).origin);
  const appUrl = env.NEXT_PUBLIC_APP_URL?.trim();
  if (appUrl) url.searchParams.set("next", `${stripTrailingSlashes(appUrl)}${AUTH_ROUTES.LOGIN}`);
  return url.toString();
}

/** Accept only same-origin app paths as a post-login destination. */
export function safeCallbackPath(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) {
    return DEFAULT_CALLBACK_PATH;
  }
  if (LOGIN_PATHS.some((path) => raw === path || raw.startsWith(`${path}?`) || raw.startsWith(`${path}/`))) {
    return DEFAULT_CALLBACK_PATH;
  }
  return raw;
}
