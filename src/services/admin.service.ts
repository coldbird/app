import { LINK_METHOD, type ActionResult } from "@/types";
import { verifyMailboxCredentials, type ConnectionTestResult } from "@/services/mail-verify.service";
import {
  findMailboxesWithActiveNs,
  findAdminMailboxById,
  updateMailboxAdminFields,
  confirmMailboxAdmin,
  saveMailboxTotpSecret,
  saveMailboxAppPassword,
  updateMailboxPasswordAdmin,
  updateMailboxProviderAdmin,
  findUserIdByCustomerId,
  findMailboxOAuthFields,
  saveMailboxOAuthTokens,
  clearMailboxOAuthTokens,
} from "@/repositories/admin.repository";
import {
  connectMailboxToSequencer,
  disconnectMailboxFromSequencer,
  getMailboxProviderAccount,
  enableMailboxWarmup,
  disableMailboxWarmup,
  getMailboxWarmupAnalytics,
  retryMailboxOnProvider,
} from "@/services/sequencer.service";
import {
  PROVIDER_MAIL_CONFIG,
  getMailPassword,
} from "@/lib/mail-server-config";
import { updateMailboxConnectionResult } from "@/repositories/mailbox-connect.repository";
import type { ProviderAccountInfo, WarmupAnalyticsEntry } from "@/services/sequencer-providers/types";
import { enforceCtdConfig, extractEmailDomain } from "@/services/sequencer-providers/ctd-guard";
import { toWarmupConfig, resolveProviderTagIds } from "@/services/warmup-strategy.service";
import { persistWarmupOverrides, toIncomingConfig } from "@/services/warmup-overrides.service";
import { findTagsByIds } from "@/repositories/tag.repository";
import type { UpdateWarmupConfigInput } from "@/lib/validators/admin";

// ─── List ───────────────────────────────────────────────────────────────────

export async function listAdminMailboxes(
  statusFilter?: string,
): Promise<ActionResult<Awaited<ReturnType<typeof findMailboxesWithActiveNs>>>> {
  const filters = statusFilter ? { statuses: [statusFilter] } : undefined;
  const mailboxes = await findMailboxesWithActiveNs(filters);
  return { success: true, data: mailboxes };
}

// ─── Get ────────────────────────────────────────────────────────────────────

export async function getAdminMailbox(
  id: string,
): Promise<ActionResult<Awaited<ReturnType<typeof findAdminMailboxById>>>> {
  const mailbox = await findAdminMailboxById(id);
  if (!mailbox) return { success: false, error: "Mailbox not found." };
  return { success: true, data: mailbox };
}

// ─── Update (general admin fields) ─────────────────────────────────────────

export async function updateAdminMailbox(
  id: string,
  data: {
    appPassword?: string;
    totpSecret?: string;
    adminNotes?: string;
  },
): Promise<ActionResult> {
  const existing = await findAdminMailboxById(id);
  if (!existing) return { success: false, error: "Mailbox not found." };

  const cleanData: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (key === "id") continue; // skip the id field
    cleanData[key] = value === "" || value === undefined ? null : value;
  }

  await updateMailboxAdminFields(id, cleanData as Parameters<typeof updateMailboxAdminFields>[1]);
  return { success: true };
}

// ─── Save TOTP Secret (independent save) ────────────────────────────────────

export async function saveTotpSecret(
  mailboxId: string,
  totpSecret: string,
): Promise<ActionResult> {
  const mailbox = await findAdminMailboxById(mailboxId);
  if (!mailbox) return { success: false, error: "Mailbox not found." };

  await saveMailboxTotpSecret(mailboxId, totpSecret || null);
  return { success: true };
}

// ─── Save App Password (independent save) ───────────────────────────────────

export async function saveAppPassword(
  mailboxId: string,
  appPassword: string,
): Promise<ActionResult> {
  const mailbox = await findAdminMailboxById(mailboxId);
  if (!mailbox) return { success: false, error: "Mailbox not found." };

  await saveMailboxAppPassword(mailboxId, appPassword || null);
  return { success: true };
}

// ─── Update Mailbox Password (admin) ────────────────────────────────────────

export async function updateMailboxPasswordAsAdmin(
  mailboxId: string,
  password: string,
): Promise<ActionResult> {
  const mailbox = await findAdminMailboxById(mailboxId);
  if (!mailbox) return { success: false, error: "Mailbox not found." };
  if (mailbox.status !== "PENDING") {
    return { success: false, error: "Password can only be updated for mailboxes with PENDING status." };
  }
  await updateMailboxPasswordAdmin(mailboxId, password);
  return { success: true };
}

export async function updateMailboxProviderAsAdmin(
  mailboxId: string,
  provider: string,
): Promise<ActionResult> {
  const mailbox = await findAdminMailboxById(mailboxId);
  if (!mailbox) return { success: false, error: "Mailbox not found." };
  if (mailbox.status !== "PENDING") {
    return { success: false, error: "Provider can only be changed for mailboxes with PENDING status." };
  }
  const config = PROVIDER_MAIL_CONFIG[provider];
  const smtpPassword = getMailPassword(provider, mailbox.password ?? null, mailbox.appPassword ?? null);
  const serverConfig = {
    smtpHost: config.smtpHost,
    smtpPort: config.smtpPort,
    smtpUsername: mailbox.emailAddress,
    smtpPassword,
    imapHost: config.imapHost,
    imapPort: config.imapPort,
    imapUsername: mailbox.emailAddress,
  };
  await updateMailboxProviderAdmin(mailboxId, provider, serverConfig);
  return { success: true };
}

// ─── Verify Credentials ────────────────────────────────────────────────────

/**
 * Retrieve (and auto-refresh if needed) a valid M365 OAuth access token.
 * Returns null when no OAuth connection exists or refresh fails.
 */
export async function getValidM365AccessToken(mailboxId: string): Promise<string | null> {
  const fields = await findMailboxOAuthFields(mailboxId);
  if (!fields?.oauthAccessToken) return null;

  // Token still valid with a 60s safety buffer
  const bufferMs = 60_000;
  if (
    fields.oauthTokenExpiresAt &&
    fields.oauthTokenExpiresAt.getTime() - bufferMs > Date.now()
  ) {
    return fields.oauthAccessToken;
  }

  // Try refreshing
  if (!fields.oauthRefreshToken) return null;

  try {
    const { refreshM365AccessToken } = await import("@/lib/m365-oauth");
    const newTokens = await refreshM365AccessToken(fields.oauthRefreshToken);
    await saveMailboxOAuthTokens(mailboxId, newTokens);
    return newTokens.accessToken;
  } catch {
    return null;
  }
}

/**
 * Clear M365 OAuth tokens (disconnect OAuth).
 */
export async function clearM365OAuthTokens(mailboxId: string): Promise<ActionResult> {
  const mailbox = await findAdminMailboxById(mailboxId);
  if (!mailbox) return { success: false, error: "Mailbox not found." };
  await clearMailboxOAuthTokens(mailboxId);
  return { success: true };
}

export async function verifyCredentials(
  mailboxId: string,
): Promise<ActionResult<ConnectionTestResult>> {
  const mailbox = await findAdminMailboxById(mailboxId);
  if (!mailbox) return { success: false, error: "Mailbox not found." };

  const oauthAccessToken =
    mailbox.provider === "MICROSOFT365"
      ? await getValidM365AccessToken(mailboxId)
      : undefined;

  const result = await verifyMailboxCredentials(
    mailbox.provider,
    mailbox.emailAddress,
    mailbox.password,
    mailbox.appPassword,
    oauthAccessToken ?? undefined,
  );

  // Persist the test outcome so Connection Status stays in sync.
  const connected = result.success && !!result.data?.imap.success && !!result.data?.smtp.success;
  await updateMailboxConnectionResult(
    mailboxId,
    connected,
    connected ? undefined : result.error ?? "Manual verification failed.",
  );

  // Auto-confirm COLD_INFRA mailboxes when credentials are verified successfully.
  if (
    connected &&
    result.data &&
    mailbox.provider === "COLD_INFRA" &&
    !mailbox.adminConfirmed &&
    mailbox.smtpHost && mailbox.smtpPort && mailbox.smtpUsername && mailbox.smtpPassword &&
    mailbox.imapHost && mailbox.imapPort && mailbox.imapUsername
  ) {
    await confirmMailboxAdmin(mailboxId, {
      smtpHost: mailbox.smtpHost,
      smtpPort: mailbox.smtpPort,
      smtpUsername: mailbox.smtpUsername,
      smtpPassword: mailbox.smtpPassword,
      imapHost: mailbox.imapHost,
      imapPort: mailbox.imapPort,
      imapUsername: mailbox.imapUsername,
    });
    return {
      success: true,
      data: { ...result.data, autoActivated: true },
    };
  }

  return result;
}

// ─── Confirm & Connect to Sequencer ─────────────────────────────────────────

/**
 * Confirms the mailbox (marks adminConfirmed, sets server credentials) WITHOUT
 * connecting to a sequencer or starting warmup.  Used when the admin wants to
 * confirm the account first and wire up the sequencer separately.
 */
export async function confirmMailboxOnly(mailboxId: string): Promise<ActionResult> {
  const mailbox = await findAdminMailboxById(mailboxId);
  if (!mailbox) return { success: false, error: "Mailbox not found." };

  if (mailbox.adminConfirmed) {
    return { success: false, error: "Mailbox is already confirmed." };
  }

  const config = PROVIDER_MAIL_CONFIG[mailbox.provider];
  if (!config) {
    return { success: false, error: `Unknown provider: ${mailbox.provider}` };
  }

  if (mailbox.provider === "MICROSOFT365" && mailbox.oauthAccessToken) {
    await confirmMailboxAdmin(mailboxId, {
      smtpHost: config.smtpHost,
      smtpPort: config.smtpPort,
      smtpUsername: mailbox.emailAddress,
      smtpPassword: "",
      imapHost: config.imapHost,
      imapPort: config.imapPort,
      imapUsername: mailbox.emailAddress,
    });
    return { success: true };
  }

  const password = getMailPassword(mailbox.provider, mailbox.password, mailbox.appPassword);
  if (!password) {
    return { success: false, error: "Cannot confirm: mail password is not configured." };
  }

  await confirmMailboxAdmin(mailboxId, {
    smtpHost: config.smtpHost,
    smtpPort: config.smtpPort,
    smtpUsername: mailbox.emailAddress,
    smtpPassword: password,
    imapHost: config.imapHost,
    imapPort: config.imapPort,
    imapUsername: mailbox.emailAddress,
  });

  return { success: true };
}

export async function confirmAndConnectMailbox(
  mailboxId: string,
  sequencerId: string,
): Promise<ActionResult> {
  const mailbox = await findAdminMailboxById(mailboxId);
  if (!mailbox) return { success: false, error: "Mailbox not found." };

  if (mailbox.adminConfirmed) {
    return { success: false, error: "Mailbox is already confirmed." };
  }

  // Resolve server config from provider
  const config = PROVIDER_MAIL_CONFIG[mailbox.provider];
  if (!config) {
    return { success: false, error: `Unknown provider: ${mailbox.provider}` };
  }

  // ── M365 OAuth path ─────────────────────────────────────────────────────
  // When an OAuth token is present, skip the password requirement entirely.
  // Hosts/ports are stored; runtime auth uses the token (auto-refreshed).
  if (mailbox.provider === "MICROSOFT365" && mailbox.oauthAccessToken) {
    await confirmMailboxAdmin(mailboxId, {
      smtpHost: config.smtpHost,
      smtpPort: config.smtpPort,
      smtpUsername: mailbox.emailAddress,
      smtpPassword: "",
      imapHost: config.imapHost,
      imapPort: config.imapPort,
      imapUsername: mailbox.emailAddress,
    });

    const oauthUserId = await findUserIdByCustomerId(mailbox.domain.customerId);
    if (!oauthUserId) {
      return { success: false, error: "Confirmed, but could not resolve mailbox owner." };
    }

    const oauthConnectResult = await connectMailboxToSequencer(
      mailboxId,
      sequencerId,
      LINK_METHOD.MANUAL,
      oauthUserId,
    );

    if (!oauthConnectResult.success) {
      return {
        success: false,
        error: `Confirmed, but sequencer connection failed: ${oauthConnectResult.error}`,
      };
    }

    return { success: true };
  }

  // ── Password-based path (GSuite, SMTP, M365 without OAuth) ──────────────
  const password = getMailPassword(
    mailbox.provider,
    mailbox.password,
    mailbox.appPassword,
  );
  if (!password) {
    return {
      success: false,
      error: "Cannot confirm: mail password is not configured.",
    };
  }

  // Auto-populate server credentials
  const serverConfig = {
    smtpHost: config.smtpHost,
    smtpPort: config.smtpPort,
    smtpUsername: mailbox.emailAddress,
    smtpPassword: password,
    imapHost: config.imapHost,
    imapPort: config.imapPort,
    imapUsername: mailbox.emailAddress,
  };

  // Mark as confirmed with populated server details
  await confirmMailboxAdmin(mailboxId, serverConfig);

  // Resolve the userId from the mailbox owner for user-scoped sequencer connection
  const userId = await findUserIdByCustomerId(mailbox.domain.customerId);
  if (!userId) {
    return { success: false, error: "Confirmed, but could not resolve mailbox owner." };
  }

  // Connect to sequencer & start warmup
  const connectResult = await connectMailboxToSequencer(
    mailboxId,
    sequencerId,
    LINK_METHOD.MANUAL,
    userId,
  );

  if (!connectResult.success) {
    return {
      success: false,
      error: `Confirmed, but sequencer connection failed: ${connectResult.error}`,
    };
  }

  return { success: true };
}

// ─── Admin Helper: Resolve userId from mailboxId ────────────────────────────

async function resolveUserIdForMailbox(mailboxId: string): Promise<ActionResult<string>> {
  const mailbox = await findAdminMailboxById(mailboxId);
  if (!mailbox) return { success: false, error: "Mailbox not found." };

  const userId = await findUserIdByCustomerId(mailbox.domain.customerId);
  if (!userId) return { success: false, error: "Could not resolve mailbox owner." };

  return { success: true, data: userId };
}

// ─── Admin Sequencer / Warmup Operations ────────────────────────────────────

/**
 * Admin: Get provider account info (no user session needed).
 */
export async function adminGetMailboxProviderAccount(
  mailboxId: string,
): Promise<ActionResult<ProviderAccountInfo>> {
  const userResult = await resolveUserIdForMailbox(mailboxId);
  if (!userResult.success) {
    return { success: false, error: userResult.error };
  }
  return getMailboxProviderAccount(mailboxId, userResult.data as string);
}

/**
 * Admin: Disconnect mailbox from a sequencer (no user session needed).
 */
export async function adminDisconnectMailboxFromSequencer(
  mailboxId: string,
  sequencerId: string,
): Promise<ActionResult> {
  const userResult = await resolveUserIdForMailbox(mailboxId);
  if (!userResult.success) {
    return { success: false, error: userResult.error };
  }
  return disconnectMailboxFromSequencer(mailboxId, sequencerId, userResult.data as string);
}

/**
 * Admin: Connect mailbox to a sequencer (no user session needed).
 * Unlike confirmAndConnectMailbox, this does not check adminConfirmed status.
 */
export async function adminConnectMailboxToSequencer(
  mailboxId: string,
  sequencerId: string,
): Promise<ActionResult> {
  const userResult = await resolveUserIdForMailbox(mailboxId);
  if (!userResult.success) {
    return { success: false, error: userResult.error };
  }
  return connectMailboxToSequencer(mailboxId, sequencerId, LINK_METHOD.MANUAL, userResult.data as string);
}

/**
 * Admin: Enable warmup for a connected mailbox (no user session needed).
 */
export async function adminEnableMailboxWarmup(
  mailboxId: string,
): Promise<ActionResult> {
  const userResult = await resolveUserIdForMailbox(mailboxId);
  if (!userResult.success) {
    return { success: false, error: userResult.error };
  }
  return enableMailboxWarmup(mailboxId, userResult.data as string);
}

/**
 * Admin: Disable warmup for a connected mailbox (no user session needed).
 */
export async function adminDisableMailboxWarmup(
  mailboxId: string,
): Promise<ActionResult> {
  const userResult = await resolveUserIdForMailbox(mailboxId);
  if (!userResult.success) {
    return { success: false, error: userResult.error };
  }
  return disableMailboxWarmup(mailboxId, userResult.data as string);
}

/**
 * Admin: Get warmup analytics for a connected mailbox (no user session needed).
 */
export async function adminGetMailboxWarmupAnalytics(
  mailboxId: string,
): Promise<ActionResult<WarmupAnalyticsEntry[]>> {
  const userResult = await resolveUserIdForMailbox(mailboxId);
  if (!userResult.success) {
    return { success: false, error: userResult.error };
  }
  return getMailboxWarmupAnalytics(mailboxId, userResult.data as string);
}

/**
 * Admin: Retry a mailbox connection on the provider (no user session needed).
 */
export async function adminRetryMailboxOnProvider(
  mailboxId: string,
): Promise<ActionResult> {
  const userResult = await resolveUserIdForMailbox(mailboxId);
  if (!userResult.success) {
    return { success: false, error: userResult.error };
  }
  return retryMailboxOnProvider(mailboxId, userResult.data as string);
}

/**
 * Admin: Update warmup config for a specific mailbox on its connected sequencer.
 * Pushes the new config to the provider (Instantly) without stopping/restarting warmup.
 * Also persists per-mailbox overrides (diff against resolved strategy) in the DB.
 */
export async function adminUpdateMailboxWarmupConfig(
  data: UpdateWarmupConfigInput,
): Promise<ActionResult> {
  const { findSequencerMailboxesByMailbox } = await import("@/repositories/sequencer.repository");
  const { getProvider } = await import("@/services/sequencer-providers");

  const links = await findSequencerMailboxesByMailbox(data.mailboxId);
  if (links.length === 0) {
    return { success: false, error: "Mailbox is not connected to any sequencer." };
  }

  // Persist per-mailbox overrides (diff against resolved strategy)
  const userResult = await resolveUserIdForMailbox(data.mailboxId);
  if (userResult.success) {
    await persistWarmupOverrides(data.mailboxId, userResult.data as string, toIncomingConfig(data));
  }

  const link = links[0];
  const provider = getProvider(link.sequencer.type);
  const providerAccountId = link.providerAccountId ?? data.mailboxId;

  // Resolve tag IDs to provider-specific tag IDs for the sequencer
  const tags = data.tagIds?.length ? await findTagsByIds(data.tagIds) : [];
  const providerTagIds = resolveProviderTagIds(tags, link.sequencer.id);
  const warmupConfig = toWarmupConfig({ ...data, providerTagIds });

  const emailDomain = extractEmailDomain(providerAccountId);
  const ctdResult = await enforceCtdConfig(warmupConfig, provider, emailDomain);
  if (!ctdResult.success) return { success: false, error: ctdResult.error };

  return provider.startWarmup(link.sequencer.apiKey, providerAccountId, ctdResult.data ?? warmupConfig);
}
