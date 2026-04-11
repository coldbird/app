// App-wide constants

export const AUTH_TOKEN_EXPIRY_HOURS = 1;

export const AUTH_ROUTES = {
  LOGIN: "/auth/login",
  SIGNUP: "/auth/signup",
  FORGOT_PASSWORD: "/auth/forgot-password",
  RESET_PASSWORD: "/auth/reset-password",
  VERIFY_EMAIL: "/auth/verify-email",
} as const;

export const PUBLIC_ROUTES = [
  AUTH_ROUTES.LOGIN,
  AUTH_ROUTES.SIGNUP,
  AUTH_ROUTES.FORGOT_PASSWORD,
  AUTH_ROUTES.RESET_PASSWORD,
  AUTH_ROUTES.VERIFY_EMAIL,
  "/.well-known/microsoft-identity-association.json",
  "/admin",
  "/api/webhooks",
  "/api/cron",
  "/api/admin/oauth",
] as const;

export const DEFAULT_LOGIN_REDIRECT = "/dashboard";

// ─── Tax ────────────────────────────────────────────────────────────────────

export const GST_RATE = 0.18;

// ─── Health / Analytics ─────────────────────────────────────────────────

/** Mailbox statuses considered "active" across all health queries. */
export const ACTIVE_MAILBOX_STATUSES = ["ACTIVE", "WARMING", "CREATED"] as const;

/** Mailbox statuses that are actively being monitored (in warmup pool). */
export const MONITORED_MAILBOX_STATUSES = ["ACTIVE", "WARMING"] as const;

export const DASHBOARD_ROUTES = {
  HOME: "/dashboard",
  CUSTOMERS: "/dashboard/customers",
  DOMAINS: "/dashboard/domains",
  DOMAIN_PROVIDERS: "/dashboard/domain-providers",
  PROFILES: "/dashboard/profiles",
  MAILBOXES: "/dashboard/mailboxes",
  SEQUENCERS: "/dashboard/sequencers",
  WARMUP_STRATEGIES: "/dashboard/warmup-strategies",
  TAGS: "/dashboard/tags",
  BOOKINGS: "/dashboard/bookings",
  REPLY: "/dashboard/reply",
  SPAM_TEST: "/dashboard/spam-test",
  ANALYTICS: "/dashboard/analytics",
  SETTINGS: "/dashboard/settings",
  ACCOUNT: "/dashboard/account",
} as const;

export const ADMIN_ROUTE = "/admin" as const;

// ─── Provider API Configuration ─────────────────────────────────────────────

export const INSTANTLY_BASE_URL = "https://api.instantly.ai/api/v2";

/** Build `Authorization: Bearer <key>` headers for Instantly API. */
export function instantlyAuthHeaders(apiKey: string) {
  return { headers: { Authorization: `Bearer ${apiKey}` } };
}

// ─── Webhook Configuration ──────────────────────────────────────────────────

export const WEBHOOK_BASE_URL =
  process.env.WEBHOOK_BASE_URL ?? "https://app.coldbirds.com";

export const WEBHOOK_ROUTES = {
  INSTANTLY: "/api/webhooks/instantly",
} as const;

export const AUTH_TRUST_HOST = process.env.AUTH_TRUST_HOST === 'true' ? true : false

export const AUTH_URL =
  process.env.AUTH_URL ?? "https://app.coldbirds.com";