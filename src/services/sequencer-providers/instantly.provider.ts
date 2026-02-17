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

/** Extract a human-readable error message from an Axios error, including status code and full response detail */
function extractApiError(err: unknown, fallback: string): string {
  const axErr = err as AxiosError<Record<string, unknown>>;
  const status = axErr?.response?.status;
  const data = axErr?.response?.data;

  // Build detail from all available response fields
  const parts: string[] = [];
  if (status) parts.push(`HTTP ${status}`);

  if (data && typeof data === "object") {
    // Collect known error fields
    const msg = data.message ?? data.error ?? data.detail ?? data.error_message;
    if (typeof msg === "string") {
      parts.push(msg);
    }
    // If there are additional detail fields beyond simple message, stringify them
    const { message: _m, error: _e, detail: _d, error_message: _em, ...rest } = data;
    if (Object.keys(rest).length > 0) {
      parts.push(`Details: ${JSON.stringify(rest)}`);
    }
  } else if (axErr?.message) {
    parts.push(axErr.message);
  }

  return parts.length > 0 ? parts.join(" — ") : fallback;
}

// ─── Instantly API v2 ───────────────────────────────────────────────────────

const BASE_URL = "https://api.instantly.ai/api/v2";

/** Build `Authorization: Bearer <key>` headers */
function authHeaders(apiKey: string) {
  return { headers: { Authorization: `Bearer ${apiKey}` } };
}

// ─── Instantly Response Types ───────────────────────────────────────────────

interface InstantlyAccount {
  readonly email?: string;
  readonly status?: number;
  readonly warmup_status?: number;
  readonly stat_warmup_score?: number | null;
  readonly daily_limit?: number | null;
  readonly enable_slow_ramp?: boolean;
  readonly warmup?: {
    readonly limit?: number;
    readonly reply_rate?: number;
    readonly increment?: string;
    readonly advanced?: {
      readonly open_rate?: number;
      readonly spam_save_rate?: number;
      readonly important_rate?: number;
      readonly warm_ctd?: boolean;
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
    readonly sent?: number;
    readonly landed_inbox?: number;
    readonly landed_spam?: number;
    readonly received?: number;
  }>>;
  readonly aggregate_data?: Record<string, {
    readonly sent?: number;
    readonly landed_inbox?: number;
    readonly landed_spam?: number;
    readonly received?: number;
    readonly health_score?: number;
    readonly health_score_label?: string;
  }>;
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
    const accountPayload: Record<string, unknown> = {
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

    // ── Step 1: Check if account already exists on Instantly ──
    const existing = await httpGet<InstantlyAccount>(
      `${BASE_URL}/accounts/${encodeURIComponent(email)}`,
      authHeaders(apiKey),
    );

    if (existing?.email) {
      // Account exists in our workspace — update credentials via PATCH so they stay current
      console.info(`[instantly] Account ${email} already exists — updating credentials via PATCH.`);
      const { email: _emailField, first_name: _fn, last_name: _ln, ...updateFields } = accountPayload;
      const patchResult = await httpPatch<InstantlyAccount>(
        `${BASE_URL}/accounts/${encodeURIComponent(email)}`,
        updateFields,
        authHeaders(apiKey),
      );
      if (!patchResult) {
        console.warn(`[instantly] PATCH credentials for ${email} failed — proceeding with existing account.`);
      }

      return {
        success: true,
        data: {
          providerAccountId: existing.email,
          alreadyExisted: true,
          warmupStatus: existing.warmup_status ?? 0,
        },
      };
    }

    // ── Step 2: Account doesn't exist — try creating it ──
    let createError: string | null = null;
    let accountAlreadyAdded = false;
    let createHttpStatus: number | undefined;
    try {
      const res = await http.post<InstantlyAccount>(
        `${BASE_URL}/accounts`,
        accountPayload,
        authHeaders(apiKey),
      );
      if (res.data?.email) {
        return { success: true, data: { providerAccountId: res.data.email } };
      }
    } catch (err) {
      const axErr = err as AxiosError<Record<string, unknown>>;
      createHttpStatus = axErr?.response?.status;
      createError = extractApiError(err, "Failed to create account on Instantly.");
      // Instantly returns "already been added" when account exists on another workspace
      accountAlreadyAdded = createError.toLowerCase().includes("already been added");
      console.error(
        `[instantly] POST /accounts failed for ${email}:`,
        `Status: ${createHttpStatus}`,
        `Response: ${JSON.stringify(axErr?.response?.data)}`,
        `Message: ${createError}`,
      );
    }

    // ── Step 3: POST failed — re-check GET in case account was partially created ──
    // Instantly sometimes creates the account but still returns 400 if it couldn't do
    // the initial SMTP/IMAP connectivity check ("Unable to connect"). The account may
    // still exist on the platform and be usable for warmup once DNS/creds settle.
    const recheckExisting = await httpGet<InstantlyAccount>(
      `${BASE_URL}/accounts/${encodeURIComponent(email)}`,
      authHeaders(apiKey),
    );
    if (recheckExisting?.email) {
      console.info(
        `[instantly] POST failed for ${email} but GET found account — treating as existing. ` +
        `Status on Instantly: ${recheckExisting.status}, warmup: ${recheckExisting.warmup_status}`,
      );
      return {
        success: true,
        data: {
          providerAccountId: recheckExisting.email,
          alreadyExisted: true,
          warmupStatus: recheckExisting.warmup_status ?? 0,
        },
      };
    }

    // ── Step 4: Account exists on another workspace (GET can't access it) ──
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

    // ── Step 5: Genuine failure — surface the real Instantly error ──
    return {
      success: false,
      error: createError ?? "Failed to add mailbox to Instantly. No error details available.",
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
    // Map Instantly API field names to our internal interface names
    const rawAdvanced = result.warmup?.advanced;
    return {
      success: true,
      data: {
        email: result.email,
        status: result.status ?? 0,
        warmup_status: result.warmup_status ?? 0,
        warmup_score: result.stat_warmup_score ?? null,
        daily_limit: result.daily_limit ?? null,
        enable_slow_ramp: result.enable_slow_ramp,
        warmup: result.warmup ? {
          limit: result.warmup.limit,
          reply_rate: result.warmup.reply_rate,
          increment: result.warmup.increment,
          advanced: rawAdvanced ? {
            open_rate: rawAdvanced.open_rate,
            spam_protection_rate: rawAdvanced.spam_save_rate,
            mark_important_rate: rawAdvanced.important_rate,
            warm_custom_tracking_domain: rawAdvanced.warm_ctd,
            weekday_only: rawAdvanced.weekday_only,
            read_emulation: rawAdvanced.read_emulation,
          } : undefined,
        } : undefined,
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
    const emailLower = providerAccountId.toLowerCase();

    // Check current warmup status first
    const account = await httpGet<InstantlyAccount>(
      `${BASE_URL}/accounts/${encodeURIComponent(emailLower)}`,
      authHeaders(apiKey),
    );
    const isWarmupActive = account?.warmup_status === 1;

    // Update warmup settings on the account
    // NOTE: Instantly API v2 uses different field names than our internal interface:
    //   spam_save_rate (not spam_protection_rate)
    //   important_rate (not mark_important_rate)
    //   warm_ctd (not warm_custom_tracking_domain)
    const warmupPayload = {
      warmup: {
        limit: config.dailyWarmupLimit,
        reply_rate: config.replyRate,
        increment: String(config.incrementPerDay),
        advanced: {
          open_rate: config.openRate,
          spam_save_rate: config.spamProtection,
          important_rate: config.markImportant,
          warm_ctd: config.warmCustomTrackingDomain,
          weekday_only: config.weekdaysOnly,
          read_emulation: config.readEmulation,
        },
      },
      enable_slow_ramp: !config.disableSlowRamp,
    };

    const patchResult = await httpPatch<InstantlyAccount>(
      `${BASE_URL}/accounts/${encodeURIComponent(emailLower)}`,
      warmupPayload,
      authHeaders(apiKey),
    );
    if (patchResult === null) {
      return { success: false, error: "Failed to update warmup settings on Instantly \u2014 account may not be provisioned yet." };
    }

    // Only enable warmup if it's not already active
    if (!isWarmupActive) {
      const result = await httpPost<{ status?: string }>(
        `${BASE_URL}/accounts/warmup/enable`,
        { emails: [emailLower] },
        authHeaders(apiKey),
      );
      if (result === null) {
        return { success: false, error: "Failed to enable warmup on Instantly." };
      }
    }
    return { success: true };
  },

  // ── Update Warmup Settings (no enable/disable toggle) ──
  async updateWarmupSettings(
    apiKey: string,
    providerAccountId: string,
    config: WarmupConfig,
  ): Promise<ActionResult> {
    const warmupPayload = {
      warmup: {
        limit: config.dailyWarmupLimit,
        reply_rate: config.replyRate,
        increment: String(config.incrementPerDay),
        advanced: {
          open_rate: config.openRate,
          spam_save_rate: config.spamProtection,
          important_rate: config.markImportant,
          warm_ctd: config.warmCustomTrackingDomain,
          weekday_only: config.weekdaysOnly,
          read_emulation: config.readEmulation,
        },
      },
      enable_slow_ramp: !config.disableSlowRamp,
    };

    const patchResult = await httpPatch<InstantlyAccount>(
      `${BASE_URL}/accounts/${encodeURIComponent(providerAccountId.toLowerCase())}`,
      warmupPayload,
      authHeaders(apiKey),
    );
    if (patchResult === null) {
      return { success: false, error: "Failed to update warmup settings on Instantly — account may not be provisioned yet." };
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

    // Instantly API limits emails to 100 per request
    const BATCH_SIZE = 100;
    const allEntries: WarmupAnalyticsEntry[] = [];
    const batchErrors: string[] = [];

    for (let i = 0; i < lowercasedEmails.length; i += BATCH_SIZE) {
      const batch = lowercasedEmails.slice(i, i + BATCH_SIZE);

      let result: InstantlyWarmupAnalyticsResponse | null = null;
      const MAX_RETRIES = 3;
      for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        try {
          const res = await http.post<InstantlyWarmupAnalyticsResponse>(
            `${BASE_URL}/accounts/warmup-analytics`,
            { emails: batch },
            authHeaders(apiKey),
          );
          result = res.data;
          break;
        } catch (err: unknown) {
          const axErr = err as import("axios").AxiosError;
          const status = axErr?.response?.status;
          // Retry on 429 (rate limit) or 5xx (server error)
          if (attempt < MAX_RETRIES && (status === 429 || (status != null && status >= 500))) {
            const delay = Math.min(1000 * Math.pow(2, attempt - 1), 8000);
            console.warn(`[Instantly] Warmup analytics batch ${i / BATCH_SIZE + 1} — HTTP ${status}, retry ${attempt}/${MAX_RETRIES} in ${delay}ms`);
            await new Promise((r) => setTimeout(r, delay));
            continue;
          }
          const message = extractApiError(err, "Failed to fetch warmup analytics from Instantly.");
          console.error("[Instantly] Warmup analytics error (batch %d):", i / BATCH_SIZE + 1, message);
          batchErrors.push(message);
          break;
        }
      }

      if (!result) continue;

      const emailDateData = result.email_date_data ?? {};
      for (const email of Object.keys(emailDateData)) {
        const dateMap = emailDateData[email] ?? {};
        for (const [date, stats] of Object.entries(dateMap)) {
          const inbox = stats?.landed_inbox ?? 0;
          const spam = stats?.landed_spam ?? 0;
          const total = inbox + spam;
          const healthScore = total > 0 ? Math.round((inbox / total) * 100) : 0;

          allEntries.push({
            email,
            date,
            sent: stats?.sent ?? 0,
            landed_inbox: inbox,
            landed_spam: spam,
            replied: stats?.received ?? 0,
            health_score: healthScore,
          });
        }
      }
    }

    // If ALL batches failed, return error
    if (allEntries.length === 0 && batchErrors.length > 0) {
      return { success: false, error: batchErrors[0] };
    }

    if (batchErrors.length > 0) {
      console.warn(`[Instantly] Warmup analytics completed with ${batchErrors.length} batch error(s) — partial results returned`);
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
