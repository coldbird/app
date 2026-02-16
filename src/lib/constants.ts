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
  "/admin",
  "/api/webhooks",
] as const;

export const DEFAULT_LOGIN_REDIRECT = "/dashboard";

export const DASHBOARD_ROUTES = {
  HOME: "/dashboard",
  CUSTOMERS: "/dashboard/customers",
  DOMAINS: "/dashboard/domains",
  DOMAIN_PROVIDERS: "/dashboard/domain-providers",
  PROFILES: "/dashboard/profiles",
  MAILBOXES: "/dashboard/mailboxes",
  MAILBOX_HEALTH: "/dashboard/mailbox-health",
  SEQUENCERS: "/dashboard/sequencers",
  WARMUP_STRATEGIES: "/dashboard/warmup-strategies",
  ANALYTICS: "/dashboard/analytics",
  SETTINGS: "/dashboard/settings",
  ACCOUNT: "/dashboard/account",
} as const;

export const ADMIN_ROUTE = "/admin" as const;

// ─── Webhook Configuration ──────────────────────────────────────────────────

export const WEBHOOK_BASE_URL =
  process.env.WEBHOOK_BASE_URL ?? "https://app.coldbirds.com";

export const WEBHOOK_ROUTES = {
  INSTANTLY: "/api/webhooks/instantly",
} as const;
