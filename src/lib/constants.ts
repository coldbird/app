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
  "/api/admin",
] as const;

export const DEFAULT_LOGIN_REDIRECT = "/dashboard";

// ─── Company Information ─────────────────────────────────────────────────────

export const COMPANY = {
  name: "ELITALE SOFTWARE PRIVATE LIMITED",
  address: "D-2-121, BALLABH GARDEN, Bikaner, Rajasthan, 334001",
  state: "Rajasthan",
  stateCode: "08",
  phone: "7597365803",
  email: "support@elitale.com",
  gstin: "08AAHCE7316H1ZK",
  authorisedSignatory: "Dharmendra Soni",
} as const;

// ─── Tax ────────────────────────────────────────────────────────────────────

export const GST_RATE = 0.18;

/** GST half-rate — used for CGST and SGST (each 9% for intra-state supply). */
export const GST_HALF_RATE = GST_RATE / 2;

/** SAC code for "Other Professional, Technical and Business Services" (IT/software services). */
export const HSN_SAC_CODE = "9983";

// ─── Bank Details ────────────────────────────────────────────────────────────

export const BANK_DETAILS = {
  accountName: "ELITALE SOFTWARE PRIVATE LIMITED",
  accountNumber: "42217591541",
  ifscCode: "SBIN0031597",
  bankName: "STATE BANK OF INDIA",
  branchName: "BIKANER HOUSING BOARD",
  swiftCode: "SBININBBJ60",
} as const;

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

// ─── Azure Communication Services ───────────────────────────────────────────

export const AZURE_SUBSCRIPTION_ID = process.env.AZURE_SUBSCRIPTION_ID ?? "";
export const AZURE_TENANT_ID = process.env.AZURE_TENANT_ID ?? "";
export const AZURE_CLIENT_ID = process.env.AZURE_CLIENT_ID ?? "";
export const AZURE_CLIENT_SECRET = process.env.AZURE_CLIENT_SECRET ?? "";
export const AZURE_LOCATION = process.env.AZURE_LOCATION ?? "eastus";
export const AZURE_SMTP_ENTRA_APP_ID = process.env.AZURE_SMTP_ENTRA_APP_ID ?? "";
export const AZURE_SMTP_ENTRA_CLIENT_SECRET =
  process.env.AZURE_SMTP_ENTRA_CLIENT_SECRET ?? "";
/**
 * Object ID of the **provisioning** service principal (Enterprise App → Object ID).
 * Used to auto-assign the Contributor role on first run.
 * Run: az ad sp show --id $AZURE_CLIENT_ID --query id -o tsv
 */
export const AZURE_SP_OBJECT_ID = process.env.AZURE_SP_OBJECT_ID ?? "";
/** Object ID of the Entra service principal used for SMTP auth (not the app client ID). */
export const AZURE_SMTP_ENTRA_OBJECT_ID =
  process.env.AZURE_SMTP_ENTRA_OBJECT_ID ?? "";
/**
 * Role definition ID for the RBAC role assigned to the Entra SMTP service principal
 * on the ACS resource. Default is the built-in "Contributor" role.
 * Look up at: https://learn.microsoft.com/en-us/azure/role-based-access-control/built-in-roles
 */
export const AZURE_SMTP_ROLE_DEFINITION_ID =
  process.env.AZURE_SMTP_ROLE_DEFINITION_ID ??
  "b24988ac-6180-42a0-ab88-20f7382dd24c"; // Contributor

// ─── Stalwart Mail Server ────────────────────────────────────────────────────
export const STALWART_BASE_URL = process.env.STALWART_BASE_URL ?? "";
export const STALWART_API_KEY = process.env.STALWART_API_KEY ?? "";
// Use `||` (not `??`) so an empty string env var falls back to the default.
// CI exposes STALWART_HOST from `vars.STALWART_HOST`; if the variable is
// unset, GitHub expands it to "" rather than undefined, which would otherwise
// be stored as the mailbox host and cause connect-check to dial 127.0.0.1.
export const STALWART_HOST = process.env.STALWART_HOST || "mail.coldbirds.com";
export const STALWART_IMAP_PORT = 993;
export const STALWART_SMTP_PORT = 587;