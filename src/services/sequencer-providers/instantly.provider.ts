import type { ActionResult } from "@/types";
import { http, httpGet, httpPost, httpPatch, httpDelete } from "@/lib/http";
import type { AxiosError } from "axios";
import type {
  SequencerProvider,
  AddMailboxResult,
  WarmupConfig,
  ProviderWarmupStatus,
  ProviderAccountInfo,
  WarmupAnalyticsEntry,
  ProviderWebhook,
} from "./types";

/** Extract a human-readable error message from an Axios error */
function extractApiError(err: unknown, fallback: string): string {
  const axErr = err as AxiosError<{ message?: string; error?: string }>;
  const data = axErr?.response?.data;
  if (data?.message) return data.message;
  if (data?.error) return data.error;
  if (axErr?.message) return axErr.message;
  return fallback;
}

// ─── Instantly API v2 ───────────────────────────────────────────────────────

const BASE_URL = "https://api.instantly.ai/api/v2";

/** Build `Authorization: Bearer <key>` headers */
function authHeaders(apiKey: string) {
  return { headers: { Authorization: `Bearer ${apiKey}` } };
}

/** Map our mailbox provider to Instantly provider_code */
function toProviderCode(provider?: string): number {
  switch (provider) {
    case "GSUITE": return 2;       // Google
    case "MICROSOFT365": return 3; // Microsoft
    default: return 1;             // Custom IMAP/SMTP
  }
}

// ─── Instantly Response Types ───────────────────────────────────────────────

interface InstantlyAccount {
  readonly email?: string;
  readonly status?: number;
  readonly warmup_status?: number;
  readonly stat_warmup_score?: number | null;
  readonly daily_limit?: number | null;
  readonly warmup?: {
    readonly limit?: number;
    readonly reply_rate?: number;
    readonly increment?: string;
    readonly advanced?: {
      readonly open_rate?: number;
      readonly spam_protection_rate?: number;
      readonly mark_important_rate?: number;
      readonly warm_custom_tracking_domain?: boolean;
      readonly weekday_only?: boolean;
      readonly read_emulation?: boolean;
    };
  };
}

interface InstantlyAccountList {
  readonly items?: InstantlyAccount[];
  readonly next_starting_after?: string;
}

interface InstantlyWarmupAnalyticsResponse {
  readonly email_date_data?: Record<string, Record<string, {
    readonly sent_count?: number;
    readonly inbox_count?: number;
    readonly spam_count?: number;
    readonly reply_count?: number;
    readonly health_score?: number;
  }>>;
  readonly aggregate_data?: Record<string, unknown>;
}

interface InstantlyWebhook {
  readonly id?: string;
  readonly target_hook_url?: string;
  readonly event_type?: string | null;
  readonly name?: string | null;
  readonly status?: number | null;
}

interface InstantlyWebhookList {
  readonly items?: InstantlyWebhook[];
  readonly next_starting_after?: string;
}

// ─── Provider Implementation ────────────────────────────────────────────────

export const instantlyProvider: SequencerProvider = {

  // ── Validate API Key ──
  async validateApiKey(apiKey: string): Promise<ActionResult> {
    const result = await httpGet<InstantlyAccountList>(
      `${BASE_URL}/accounts`,
      { params: { limit: 1 }, ...authHeaders(apiKey) },
    );
    if (!result) {
      return { success: false, error: "Invalid API key or Instantly is unreachable." };
    }
    return { success: true };
  },

  // ── Add Mailbox (Create Account) ──
  async addMailbox(
    apiKey: string,
    rawEmail: string,
    firstName: string,
    lastName: string,
    smtpConfig?: {
      smtpHost: string; smtpPort: number; smtpUsername: string; smtpPassword: string;
      imapHost: string; imapPort: number; imapUsername: string; imapPassword: string;
      providerCode: number;
    },
  ): Promise<ActionResult<AddMailboxResult>> {
    const email = rawEmail.toLowerCase();
    const body: Record<string, unknown> = {
      email,
      first_name: firstName,
      last_name: lastName,
      provider_code: smtpConfig?.providerCode ?? 1,
      imap_username: smtpConfig?.imapUsername ?? email,
      imap_password: smtpConfig?.imapPassword ?? "",
      imap_host: smtpConfig?.imapHost ?? "",
      imap_port: smtpConfig?.imapPort ?? 993,
      smtp_username: smtpConfig?.smtpUsername ?? email,
      smtp_password: smtpConfig?.smtpPassword ?? "",
      smtp_host: smtpConfig?.smtpHost ?? "",
      smtp_port: smtpConfig?.smtpPort ?? 587,
    };

    // Try creating the account — use http directly to capture error details
    let createError: string | null = null;
    let accountAlreadyAdded = false;
    try {
      const res = await http.post<InstantlyAccount>(
        `${BASE_URL}/accounts`,
        body,
        authHeaders(apiKey),
      );
      if (res.data?.email) {
        return { success: true, data: { providerAccountId: res.data.email } };
      }
    } catch (err) {
      createError = extractApiError(err, "Failed to create account on Instantly.");
      // Instantly returns this when the account exists on this or another workspace
      accountAlreadyAdded = createError.toLowerCase().includes("already been added");
      if (!accountAlreadyAdded) {
        console.warn(`[instantly] POST /accounts failed for ${email}: ${createError}`);
      }
    }

    // Account may already exist on Instantly — check before failing
    const existing = await httpGet<InstantlyAccount>(
      `${BASE_URL}/accounts/${encodeURIComponent(email)}`,
      authHeaders(apiKey),
    );
    if (existing?.email) {
      return {
        success: true,
        data: {
          providerAccountId: existing.email,
          alreadyExisted: true,
          warmupStatus: existing.warmup_status ?? 0,
        },
      };
    }

    // Account exists on Instantly (possibly different workspace) but GET can't access it.
    // Still treat as success — use the email directly as the provider account ID.
    if (accountAlreadyAdded) {
      return {
        success: true,
        data: {
          providerAccountId: email,
          alreadyExisted: true,
          warmupStatus: 0,
          inaccessible: true,
        },
      };
    }

    // Both create and lookup failed — return the specific Instantly error
    return {
      success: false,
      error: createError ?? "Failed to add mailbox to Instantly.",
    };
  },

  // ── Remove Mailbox (Delete Account) ──
  async removeMailbox(apiKey: string, providerAccountId: string): Promise<ActionResult> {
    const result = await httpDelete<{ email?: string }>(
      `${BASE_URL}/accounts/${encodeURIComponent(providerAccountId.toLowerCase())}`,
      authHeaders(apiKey),
    );
    if (result === null) {
      return { success: false, error: "Failed to remove mailbox from Instantly." };
    }
    return { success: true };
  },

  // ── Get Account ──
  async getAccount(
    apiKey: string,
    email: string,
  ): Promise<ActionResult<ProviderAccountInfo>> {
    const result = await httpGet<InstantlyAccount>(
      `${BASE_URL}/accounts/${encodeURIComponent(email.toLowerCase())}`,
      authHeaders(apiKey),
    );
    if (!result?.email) {
      return { success: false, error: "Account not found on Instantly." };
    }
    return {
      success: true,
      data: {
        email: result.email,
        status: result.status ?? 0,
        warmup_status: result.warmup_status ?? 0,
        warmup_score: result.stat_warmup_score ?? null,
        daily_limit: result.daily_limit ?? null,
        warmup: result.warmup,
      },
    };
  },

  // ── Update Account ──
  async updateAccount(
    apiKey: string,
    email: string,
    data: Record<string, unknown>,
  ): Promise<ActionResult> {
    const result = await httpPatch<InstantlyAccount>(
      `${BASE_URL}/accounts/${encodeURIComponent(email.toLowerCase())}`,
      data,
      authHeaders(apiKey),
    );
    if (result === null) {
      return { success: false, error: "Failed to update account on Instantly." };
    }
    return { success: true };
  },

  // ── Enable Warmup ──
  async startWarmup(
    apiKey: string,
    providerAccountId: string,
    config: WarmupConfig,
  ): Promise<ActionResult> {
    // First update warmup settings on the account
    const warmupPayload = {
      warmup: {
        limit: config.initialDailyLimit,
        reply_rate: config.replyRate,
        increment: config.initialIncreasePerDay ? "enabled" : "disabled",
        advanced: {
          open_rate: config.openRate,
          spam_protection_rate: config.spamProtection,
          mark_important_rate: config.markImportant,
          warm_custom_tracking_domain: config.warmCustomTrackingDomain,
          weekday_only: config.weekdaysOnly,
          read_emulation: config.readEmulation,
        },
      },
      daily_limit: config.postInitialDailyLimit,
    };

    const patchResult = await httpPatch<InstantlyAccount>(
      `${BASE_URL}/accounts/${encodeURIComponent(providerAccountId.toLowerCase())}`,
      warmupPayload,
      authHeaders(apiKey),
    );
    if (patchResult === null) {
      return { success: false, error: "Failed to update warmup settings on Instantly \u2014 account may not be provisioned yet." };
    }

    // Then enable warmup
    const result = await httpPost<{ status?: string }>(
      `${BASE_URL}/accounts/warmup/enable`,
      { emails: [providerAccountId.toLowerCase()] },
      authHeaders(apiKey),
    );
    if (result === null) {
      return { success: false, error: "Failed to enable warmup on Instantly." };
    }
    return { success: true };
  },

  // ── Disable Warmup (Pause) ──
  async pauseWarmup(apiKey: string, providerAccountId: string): Promise<ActionResult> {
    const result = await httpPost<{ status?: string }>(
      `${BASE_URL}/accounts/warmup/disable`,
      { emails: [providerAccountId.toLowerCase()] },
      authHeaders(apiKey),
    );
    if (result === null) {
      return { success: false, error: "Failed to pause warmup on Instantly." };
    }
    return { success: true };
  },

  // ── Get Warmup Status ──
  async getWarmupStatus(
    apiKey: string,
    providerAccountId: string,
  ): Promise<ActionResult<ProviderWarmupStatus>> {
    const result = await httpGet<InstantlyAccount>(
      `${BASE_URL}/accounts/${encodeURIComponent(providerAccountId.toLowerCase())}`,
      authHeaders(apiKey),
    );
    if (!result) {
      return { success: false, error: "Failed to get warmup status from Instantly." };
    }

    // Instantly v2 warmup_status: 0=Paused, 1=Active, -1=Banned, -2=SpamFolderUnknown, -3=PermanentSuspension
    const ws = result.warmup_status ?? 0;
    const statusMap: Record<number, ProviderWarmupStatus["status"]> = {
      0: "PAUSED",
      1: "WARMING",
      [-1]: "FAILED",
      [-2]: "FAILED",
      [-3]: "FAILED",
    };
    const status = statusMap[ws] ?? "PAUSED";
    return { success: true, data: { status } };
  },

  // ── Warmup Analytics ──
  async getWarmupAnalytics(
    apiKey: string,
    emails: string[],
  ): Promise<ActionResult<WarmupAnalyticsEntry[]>> {
    const lowercasedEmails = emails.map((e) => e.toLowerCase());

    // Instantly API limits emails to 100 per request — batch accordingly
    const BATCH_SIZE = 10;
    const allEntries: WarmupAnalyticsEntry[] = [];

    for (let i = 0; i < lowercasedEmails.length; i += BATCH_SIZE) {
      const batch = lowercasedEmails.slice(i, i + BATCH_SIZE);

      let result: InstantlyWarmupAnalyticsResponse;
      try {
        const res = await http.post<InstantlyWarmupAnalyticsResponse>(
          `${BASE_URL}/accounts/warmup-analytics`,
          { emails: batch },
          authHeaders(apiKey),
        );
        result = res.data;
      } catch (err: unknown) {
        const message = extractApiError(err, "Failed to fetch warmup analytics from Instantly.");
        console.error("[Instantly] Warmup analytics error (batch %d):", i / BATCH_SIZE + 1, message);
        return { success: false, error: message };
      }

      if (!result) {
        return { success: false, error: "Empty response from Instantly warmup analytics." };
      }

      const emailDateData = result.email_date_data ?? {};
      for (const email of Object.keys(emailDateData)) {
        const dateMap = emailDateData[email] ?? {};
        for (const [date, stats] of Object.entries(dateMap)) {
          allEntries.push({
            email,
            date,
            sent: stats?.sent_count ?? 0,
            landed_inbox: stats?.inbox_count ?? 0,
            landed_spam: stats?.spam_count ?? 0,
            replied: stats?.reply_count ?? 0,
            health_score: stats?.health_score ?? 0,
          });
        }
      }
    }

    return { success: true, data: allEntries };
  },

  // ── Register Webhook ──
  async registerWebhook(
    apiKey: string,
    webhookUrl: string,
    eventType: string,
    name: string,
  ): Promise<ActionResult<ProviderWebhook>> {
    const result = await httpPost<InstantlyWebhook>(
      `${BASE_URL}/webhooks`,
      {
        target_hook_url: webhookUrl,
        event_type: eventType,
        name,
      },
      authHeaders(apiKey),
    );
    if (!result?.id) {
      return { success: false, error: "Failed to register webhook on Instantly." };
    }
    return {
      success: true,
      data: {
        id: result.id,
        target_hook_url: result.target_hook_url ?? webhookUrl,
        event_type: result.event_type ?? null,
        name: result.name ?? null,
        status: result.status ?? null,
      },
    };
  },

  // ── List Webhooks ──
  async listWebhooks(
    apiKey: string,
  ): Promise<ActionResult<ProviderWebhook[]>> {
    const result = await httpGet<InstantlyWebhookList>(
      `${BASE_URL}/webhooks`,
      { params: { limit: 100 }, ...authHeaders(apiKey) },
    );
    if (!result) {
      return { success: false, error: "Failed to list webhooks from Instantly." };
    }
    const webhooks: ProviderWebhook[] = (result.items ?? []).map((w) => ({
      id: w.id ?? "",
      target_hook_url: w.target_hook_url ?? "",
      event_type: w.event_type ?? null,
      name: w.name ?? null,
      status: w.status ?? null,
    }));
    return { success: true, data: webhooks };
  },

  // ── Delete Webhook ──
  async deleteWebhook(
    apiKey: string,
    webhookId: string,
  ): Promise<ActionResult> {
    const result = await httpDelete<InstantlyWebhook>(
      `${BASE_URL}/webhooks/${webhookId}`,
      authHeaders(apiKey),
    );
    if (result === null) {
      return { success: false, error: "Failed to delete webhook from Instantly." };
    }
    return { success: true };
  },
};
