"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/types";
import type { ConnectionTestResult } from "@/services/mail-verify.service";
import {
  updateMailboxAdminSchema,
  confirmMailboxSchema,
  confirmMailboxOnlySchema,
  adminLoginSchema,
  saveTotpSecretSchema,
  saveAppPasswordSchema,
  verifyCredentialsSchema,
  updateWarmupConfigSchema,
} from "@/lib/validators/admin";
import {
  listAdminMailboxes,
  getAdminMailbox,
  updateAdminMailbox,
  confirmAndConnectMailbox,
  confirmMailboxOnly,
  saveTotpSecret,
  saveAppPassword,
  verifyCredentials,
  updateMailboxPasswordAsAdmin,
  updateMailboxProviderAsAdmin,
  adminGetMailboxProviderAccount,
  adminDisconnectMailboxFromSequencer,
  adminConnectMailboxToSequencer,
  adminEnableMailboxWarmup,
  adminDisableMailboxWarmup,
  adminGetMailboxWarmupAnalytics,
  adminRetryMailboxOnProvider,
  adminUpdateMailboxWarmupConfig,
  clearM365OAuthTokens,
} from "@/services/admin.service";
import type { ProviderAccountInfo, WarmupAnalyticsEntry } from "@/services/sequencer-providers/types";
import type { MailboxStatus } from "@/prisma/enums";
import { updateMailboxStatus } from "@/repositories/mailbox.repository";
import { withValidation } from "@/actions/helpers";
import { validateAdminCredentials } from "@/lib/admin-auth";
import { generateTotpCode } from "@/lib/totp";
import { checkDomainDnsRecords, syncStalwartDnsRecords } from "@/services/cloudflare.service";
import { cookies } from "next/headers";
import { randomBytes } from "crypto";
import { STALWART_HOST, STALWART_IMAP_PORT, STALWART_SMTP_PORT } from "@/lib/constants";
import { createStalwartAccount, getStalwartDnsRecords, deleteStalwartAccount, ensureStalwartDomain } from "@/lib/stalwart";
import { provisionColdInfraMailbox } from "@/services/cold-infra-provision.service";
import {
  createImpersonationToken,
  findAllLabels,
  findUserLabels,
  createLabel,
  assignLabelToUser,
  removeLabelFromUser,
  findUserAdminNotes,
  createAdminNote,
  deleteAdminNote,
  adminSetPhoneVerified,
  adminSetWhatsappConsent,
  findAdminMailboxById,
  markMailboxSenderUsernameCreated,
  updateMailboxAdminFields,
  type LabelItem,
  type AdminNoteItem,
} from "@/repositories/admin.repository";
import { findColdInfraByDomain } from "@/repositories/cold-infra.repository";

const ADMIN_COOKIE_NAME = "admin_session";
const ADMIN_COOKIE_VALUE = "authenticated";
const ADMIN_COOKIE_MAX_AGE = 60 * 60 * 8; // 8 hours

// ─── Auth ───────────────────────────────────────────────────────────────────

export async function adminLoginAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    email: formData.get("email"),
    password: formData.get("password"),
  };

  return withValidation(adminLoginSchema, raw, async (data) => {
    const valid = validateAdminCredentials(data.email, data.password);
    if (!valid) {
      return { success: false, error: "Invalid admin credentials." };
    }

    const cookieStore = await cookies();
    cookieStore.set(ADMIN_COOKIE_NAME, ADMIN_COOKIE_VALUE, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: ADMIN_COOKIE_MAX_AGE,
      path: "/",
    });

    return { success: true };
  });
}

export async function adminLogoutAction(): Promise<ActionResult> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE_NAME);
  return { success: true };
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  return cookieStore.get(ADMIN_COOKIE_NAME)?.value === ADMIN_COOKIE_VALUE;
}

// ─── Mailbox Listing ────────────────────────────────────────────────────────

export async function listAdminMailboxesAction(
  statusFilter?: string,
): Promise<ActionResult<unknown>> {
  return listAdminMailboxes(statusFilter);
}

export async function getAdminMailboxAction(
  id: string,
): Promise<ActionResult<unknown>> {
  return getAdminMailbox(id);
}

// ─── Mailbox Update ─────────────────────────────────────────────────────────

export async function updateAdminMailboxAction(
  data: Record<string, unknown>,
): Promise<ActionResult> {
  return withValidation(updateMailboxAdminSchema, data, (validated) =>
    updateAdminMailbox(validated.id, validated),
  );
}

// ─── Save TOTP Secret (independent) ────────────────────────────────────────

export async function saveTotpSecretAction(
  data: { mailboxId: string; totpSecret: string },
): Promise<ActionResult> {
  return withValidation(saveTotpSecretSchema, data, (validated) =>
    saveTotpSecret(validated.mailboxId, validated.totpSecret),
  );
}

// ─── Save App Password (independent) ───────────────────────────────────────

export async function saveAppPasswordAction(
  data: { mailboxId: string; appPassword: string },
): Promise<ActionResult> {
  return withValidation(saveAppPasswordSchema, data, (validated) =>
    saveAppPassword(validated.mailboxId, validated.appPassword),
  );
}

// ─── Update Mailbox Password (admin) ───────────────────────────────────────

export async function updateMailboxPasswordAdminAction(
  mailboxId: string,
  password: string,
): Promise<ActionResult> {
  if (!mailboxId || !password) {
    return { success: false, error: "Mailbox ID and password are required." };
  }
  return updateMailboxPasswordAsAdmin(mailboxId, password);
}

// ─── Update Mailbox Provider (admin) ───────────────────────────────────────

export async function adminUpdateMailboxProviderAction(
  mailboxId: string,
  provider: string,
): Promise<ActionResult> {
  const validProviders = ["GSUITE", "MICROSOFT365", "SMTP"] as const;
  if (!mailboxId || !validProviders.includes(provider as (typeof validProviders)[number])) {
    return { success: false, error: "Mailbox ID and a valid provider are required." };
  }
  return updateMailboxProviderAsAdmin(mailboxId, provider);
}

// ─── Verify Credentials ────────────────────────────────────────────────────

export async function verifyCredentialsAction(
  data: { mailboxId: string },
): Promise<ActionResult<ConnectionTestResult>> {
  return withValidation(verifyCredentialsSchema, data, (validated) =>
    verifyCredentials(validated.mailboxId),
  );
}

// ─── Confirm & Attach to Sequencer ──────────────────────────────────────────

export async function confirmMailboxAction(
  data: { mailboxId: string; sequencerId: string },
): Promise<ActionResult> {
  return withValidation(confirmMailboxSchema, data, (validated) =>
    confirmAndConnectMailbox(validated.mailboxId, validated.sequencerId),
  );
}

// ─── Confirm Only (no sequencer / warmup) ────────────────────────────────────

export async function confirmMailboxOnlyAction(
  data: { mailboxId: string },
): Promise<ActionResult> {
  return withValidation(confirmMailboxOnlySchema, data, (validated) =>
    confirmMailboxOnly(validated.mailboxId),
  );
}

// ─── DNS Record Check (DKIM + MX) ──────────────────────────────────────────

export async function checkDomainDnsRecordsAction(
  zoneId: string,
): Promise<ActionResult<{ dkim: boolean; mx: boolean }>> {
  if (!zoneId) {
    return { success: false, error: "No Cloudflare zone ID provided." };
  }
  return checkDomainDnsRecords(zoneId);
}

// ─── TOTP ───────────────────────────────────────────────────────────────────

export async function generateTotpAction(
  secret: string,
): Promise<ActionResult<{ code: string; remainingSeconds: number }>> {
  if (!secret) {
    return { success: false, error: "No TOTP secret provided." };
  }
  try {
    const result = generateTotpCode(secret);
    return { success: true, data: result };
  } catch {
    return { success: false, error: "Invalid TOTP secret. Must be a valid base32 string." };
  }
}

// ─── Toggle isAdmin ────────────────────────────────────────────────────────

export async function toggleMailboxIsAdminAction(
  mailboxId: string,
  isAdmin: boolean,
): Promise<ActionResult> {
  try {
    const { toggleMailboxIsAdmin } = await import("@/repositories/admin.repository");
    await toggleMailboxIsAdmin(mailboxId, isAdmin);
    return { success: true };
  } catch {
    return { success: false, error: "Failed to update admin status." };
  }
}

// ─── Trash management (hard delete / restore) ──────────────────────────────

export async function hardDeleteDomainAction(id: string): Promise<ActionResult> {
  try {
    const { hardDeleteDomain } = await import("@/repositories/admin.repository");
    await hardDeleteDomain(id);
    revalidatePath("/admin/trash");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to permanently delete domain." };
  }
}

export async function hardDeleteMailboxAction(id: string): Promise<ActionResult> {
  try {
    const { hardDeleteMailbox } = await import("@/repositories/admin.repository");
    // Clean up Stalwart account before removing DB record.
    // Non-fatal: a Stalwart failure must not block the permanent delete.
    const mailbox = await findAdminMailboxById(id);
    if (mailbox?.imapHost === STALWART_HOST) {
      await deleteStalwartAccount(mailbox.emailAddress).catch(() => {});
    }
    await hardDeleteMailbox(id);
    revalidatePath("/admin/trash");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to permanently delete mailbox." };
  }
}

export async function restoreDomainAction(id: string): Promise<ActionResult> {
  try {
    const { restoreDomain } = await import("@/repositories/admin.repository");
    await restoreDomain(id);
    revalidatePath("/admin/trash");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to restore domain." };
  }
}

export async function restoreMailboxAction(id: string): Promise<ActionResult> {
  try {
    const { restoreMailbox } = await import("@/repositories/admin.repository");
    await restoreMailbox(id);
    revalidatePath("/admin/trash");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to restore mailbox." };
  }
}

// ─── Admin Sequencer / Warmup Actions ───────────────────────────────────────

export async function adminGetMailboxProviderAccountAction(
  mailboxId: string,
): Promise<ActionResult<ProviderAccountInfo>> {
  return adminGetMailboxProviderAccount(mailboxId);
}

export async function adminDisconnectMailboxFromSequencerAction(
  mailboxId: string,
  sequencerId: string,
): Promise<ActionResult> {
  return adminDisconnectMailboxFromSequencer(mailboxId, sequencerId);
}

export async function adminConnectMailboxToSequencerAction(
  mailboxId: string,
  sequencerId: string,
): Promise<ActionResult> {
  return adminConnectMailboxToSequencer(mailboxId, sequencerId);
}

export async function adminEnableMailboxWarmupAction(
  mailboxId: string,
): Promise<ActionResult> {
  return adminEnableMailboxWarmup(mailboxId);
}

export async function adminDisableMailboxWarmupAction(
  mailboxId: string,
): Promise<ActionResult> {
  return adminDisableMailboxWarmup(mailboxId);
}

export async function adminGetMailboxWarmupAnalyticsAction(
  mailboxId: string,
): Promise<ActionResult<WarmupAnalyticsEntry[]>> {
  return adminGetMailboxWarmupAnalytics(mailboxId);
}

export async function adminRetryMailboxOnProviderAction(
  mailboxId: string,
): Promise<ActionResult> {
  return adminRetryMailboxOnProvider(mailboxId);
}

export async function adminUpdateMailboxWarmupConfigAction(
  data: {
    mailboxId: string;
    dailyWarmupLimit: number;
    incrementPerDay: number;
    disableSlowRamp: boolean;
    openRate: number;
    replyRate: number;
    spamProtection: number;
    markImportant: number;
    weekdaysOnly: boolean;
    readEmulation: boolean;
    warmCustomTrackingDomain: boolean;
    tagIds?: string[];
  },
): Promise<ActionResult> {
  return withValidation(updateWarmupConfigSchema, data, (validated) =>
    adminUpdateMailboxWarmupConfig(validated),
  );
}

export async function adminUpdateMailboxStatusAction(
  id: string,
  status: string,
): Promise<ActionResult> {
  const validStatuses: readonly string[] = ["ACTIVE", "SUSPENDED", "PENDING", "CREATED", "WARMING", "PAUSED", "DISABLED", "DISCONNECTED"];
  if (!id || !validStatuses.includes(status)) {
    return { success: false, error: "Invalid mailbox ID or status." };
  }
  await updateMailboxStatus(id, status as MailboxStatus);
  revalidatePath("/admin/mailboxes");
  return { success: true };
}

// ─── Microsoft 365 OAuth ───────────────────────────────────────────────────────────

/**
 * Build a Microsoft OAuth authorization URL for the given mailbox.
 * The client should redirect the page to the returned URL.
 */
export async function initiateM365OAuthAction(
  mailboxId: string,
): Promise<ActionResult<{ url: string }>> {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) return { success: false, error: "Unauthorized." };
  if (!mailboxId) return { success: false, error: "Mailbox ID is required." };

  try {
    const { buildM365AuthUrl } = await import("@/lib/m365-oauth");
    const url = buildM365AuthUrl(mailboxId);
    return { success: true, data: { url } };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to initiate OAuth.";
    return { success: false, error: message };
  }
}

/**
 * Disconnect a Microsoft 365 mailbox from OAuth (clears stored tokens).
 */
export async function disconnectM365OAuthAction(
  mailboxId: string,
): Promise<ActionResult> {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) return { success: false, error: "Unauthorized." };
  if (!mailboxId) return { success: false, error: "Mailbox ID is required." };

  const result = await clearM365OAuthTokens(mailboxId);
  if (result.success) {
    revalidatePath(`/admin/mailboxes/${mailboxId}`);
  }
  return result;
}

// ─── Impersonation ───────────────────────────────────────────────────────────

/**
 * Generate a one-time impersonation token for the given user.
 * Requires active admin session. Token expires in 60 seconds.
 */
export async function generateImpersonationTokenAction(
  userId: string,
): Promise<ActionResult<{ token: string }>> {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) return { success: false, error: "Unauthorized." };
  if (!userId) return { success: false, error: "User ID is required." };

  const token = await createImpersonationToken(userId);
  return { success: true, data: { token } };
}

// ─── Labels ──────────────────────────────────────────────────────────────────

export async function fetchAllLabelsAction(): Promise<ActionResult<LabelItem[]>> {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) return { success: false, error: "Unauthorized." };
  const labels = await findAllLabels();
  return { success: true, data: labels };
}

export async function fetchUserLabelsAction(
  userId: string,
): Promise<ActionResult<LabelItem[]>> {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) return { success: false, error: "Unauthorized." };
  if (!userId) return { success: false, error: "User ID is required." };
  const labels = await findUserLabels(userId);
  return { success: true, data: labels };
}

export async function createLabelAction(
  name: string,
  color: string,
): Promise<ActionResult<LabelItem>> {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) return { success: false, error: "Unauthorized." };
  if (!name.trim()) return { success: false, error: "Label name is required." };
  const label = await createLabel(name, color);
  return { success: true, data: label };
}

export async function assignLabelAction(
  userId: string,
  labelId: string,
): Promise<ActionResult> {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) return { success: false, error: "Unauthorized." };
  if (!userId || !labelId) return { success: false, error: "userId and labelId are required." };
  await assignLabelToUser(userId, labelId);
  return { success: true };
}

export async function removeLabelAction(
  userId: string,
  labelId: string,
): Promise<ActionResult> {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) return { success: false, error: "Unauthorized." };
  if (!userId || !labelId) return { success: false, error: "userId and labelId are required." };
  await removeLabelFromUser(userId, labelId);
  return { success: true };
}

// ─── Admin Notes ─────────────────────────────────────────────────────────────

export async function fetchUserNotesAction(
  userId: string,
): Promise<ActionResult<AdminNoteItem[]>> {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) return { success: false, error: "Unauthorized." };
  if (!userId) return { success: false, error: "User ID is required." };
  const notes = await findUserAdminNotes(userId);
  return { success: true, data: notes };
}

export async function addAdminNoteAction(
  userId: string,
  content: string,
): Promise<ActionResult<AdminNoteItem>> {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) return { success: false, error: "Unauthorized." };
  if (!userId) return { success: false, error: "User ID is required." };
  if (!content.trim()) return { success: false, error: "Note content is required." };
  const note = await createAdminNote(userId, content);
  return { success: true, data: note };
}

export async function deleteAdminNoteAction(noteId: string): Promise<ActionResult> {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) return { success: false, error: "Unauthorized." };
  if (!noteId) return { success: false, error: "Note ID is required." };
  await deleteAdminNote(noteId);
  return { success: true };
}

// ─── Admin field overrides ───────────────────────────────────────────────────

export async function adminSetPhoneVerifiedAction(
  userId: string,
  value: boolean,
): Promise<ActionResult> {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) return { success: false, error: "Unauthorized." };
  if (!userId) return { success: false, error: "User ID is required." };
  await adminSetPhoneVerified(userId, value);
  revalidatePath("/admin/users");
  return { success: true };
}

export async function adminSetWhatsappConsentAction(
  userId: string,
  value: boolean,
): Promise<ActionResult> {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) return { success: false, error: "Unauthorized." };
  if (!userId) return { success: false, error: "User ID is required." };
  await adminSetWhatsappConsent(userId, value);
  revalidatePath("/admin/users");
  return { success: true };
}

// ─── Connection Status (admin re-check) ──────────────────────────────────────

// Cooldown between admin re-check requests for the same mailbox. Without this,
// repeatedly clicking the button enqueues N concurrent SMTP/IMAP login attempts
// against the upstream provider, which can trigger rate limits or IP blocks.
const RECHECK_COOLDOWN_MS = 30_000;

/**
 * Admin-triggered re-check: enqueues a single connection check for the given
 * mailbox. The result is processed by the same SQS consumer Lambda used by
 * the scheduled cron, so the UI just needs to refresh shortly after to see
 * the updated status / connectionError / lastConnectionCheck.
 */
export async function triggerMailboxConnectionCheckAction(
  mailboxId: string,
): Promise<ActionResult<{ enqueued: boolean }>> {
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) return { success: false, error: "Unauthorized." };
  if (!mailboxId) return { success: false, error: "Mailbox ID is required." };

  const queueUrl = process.env.MAILBOX_CHECK_QUEUE_URL;
  if (!queueUrl) {
    return {
      success: false,
      error: "Connection check queue is not configured.",
    };
  }

  // Server-side cooldown — defends against rapid-fire button clicks even if
  // the client-side disabled state is bypassed.
  const { findMailboxLastConnectionCheck } = await import(
    "@/repositories/mailbox-connect.repository"
  );
  const lastCheck = await findMailboxLastConnectionCheck(mailboxId);
  if (lastCheck) {
    const elapsed = Date.now() - lastCheck.getTime();
    if (elapsed < RECHECK_COOLDOWN_MS) {
      const wait = Math.ceil((RECHECK_COOLDOWN_MS - elapsed) / 1000);
      return {
        success: false,
        error: `Please wait ${wait}s before re-checking this mailbox.`,
      };
    }
  }

  try {
    const { dispatchSingleConnectionCheck } = await import(
      "@/services/mailbox-connect.service"
    );
    const result = await dispatchSingleConnectionCheck(queueUrl, mailboxId);
    if (!result.dispatched) {
      return {
        success: false,
        error: result.reason ?? "Could not enqueue connection check.",
      };
    }
    revalidatePath(`/admin/mailboxes/${mailboxId}`);
    return { success: true, data: { enqueued: true } };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to enqueue connection check.";
    return { success: false, error: message };
  }
}

// ─── coldInfra Provisioning ──────────────────────────────────────────────────

export async function startColdInfraProvisionAction(
  domainId: string,
  domainName: string
): Promise<ActionResult> {
  if (!(await isAdminAuthenticated())) {
    return { success: false, error: "Unauthorized" };
  }
  try {
    const { createColdInfraProvision } = await import(
      "@/repositories/cold-infra.repository"
    );
    const customerId = await (async () => {
      const { prisma } = await import("@/lib/db");
      const domain = await prisma.domain.findUnique({
        where: { id: domainId },
        select: { customerId: true },
      });
      return domain?.customerId;
    })();
    if (!customerId) return { success: false, error: "Domain not found" };
    await createColdInfraProvision(customerId, domainId, domainName);
    revalidatePath(`/admin/mailboxes`);
    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to start provision.";
    return { success: false, error: message };
  }
}

export async function provisionColdInfraMailboxAction(
  mailboxId: string
): Promise<ActionResult> {
  if (!(await isAdminAuthenticated())) {
    return { success: false, error: "Unauthorized" };
  }
  try {
    await provisionColdInfraMailbox(mailboxId);
    revalidatePath(`/admin/mailboxes/${mailboxId}`);
    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to provision mailbox.";
    return { success: false, error: message };
  }
}

export async function createSenderUsernameForMailboxAction(
  mailboxId: string
): Promise<ActionResult> {
  if (!(await isAdminAuthenticated())) {
    return { success: false, error: "Unauthorized" };
  }
  try {
    const { createSenderUsername, createSmtpUsername } = await import("@/lib/azure-communication");

    const mailbox = await findAdminMailboxById(mailboxId);
    if (!mailbox) return { success: false, error: "Mailbox not found" };

    const provision = await findColdInfraByDomain(mailbox.domain.id);
    if (!provision) return { success: false, error: "No provision record found" };
    if (
      !provision.resourceGroup ||
      !provision.ecsName ||
      !provision.azureDomainName ||
      !provision.acsName
    ) {
      return { success: false, error: "Provision record is missing Azure resource details" };
    }

    // Ensure the SMTP username (AUTH credential on the ACS resource) exists
    // BEFORE creating the sender username (MailFrom on the email domain).
    // Skipping this leaves the mailbox able to receive a MAIL FROM accept but
    // unable to authenticate the SMTP relay → SMTP AUTH 535 at send time.
    // Both Azure calls are idempotent so re-invoking is safe.
    const smtpResult = await createSmtpUsername(
      provision.resourceGroup,
      provision.acsName,
      mailbox.emailAddress
    );
    if (!smtpResult.ok) return { success: false, error: `SMTP username: ${smtpResult.error}` };

    const result = await createSenderUsername(
      provision.resourceGroup,
      provision.ecsName,
      provision.azureDomainName,
      mailbox.emailAddress,
      mailbox.virtualProfile
        ? `${mailbox.virtualProfile.firstName} ${mailbox.virtualProfile.lastName}`.trim()
        : undefined
    );
    if (!result.ok) return { success: false, error: result.error };

    await markMailboxSenderUsernameCreated(mailboxId);
    revalidatePath(`/admin/mailboxes/${mailboxId}`);
    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create FROM address.";
    return { success: false, error: message };
  }
}

export async function rotateMailboxImapPasswordAction(
  mailboxId: string,
): Promise<ActionResult> {
  if (!(await isAdminAuthenticated())) {
    return { success: false, error: "Unauthorized" };
  }
  try {
    const { updateMailboxAdminFields } = await import(
      "@/repositories/admin.repository"
    );
    const { createStalwartAccount } = await import("@/lib/stalwart");

    const mailbox = await findAdminMailboxById(mailboxId);
    if (!mailbox) return { success: false, error: "Mailbox not found." };
    if (mailbox.imapHost !== STALWART_HOST) {
      return {
        success: false,
        error: "Mailbox is not provisioned via Stalwart.",
      };
    }

    const newPassword = randomBytes(16).toString("hex");
    const stalwartResult = await createStalwartAccount(
      mailbox.emailAddress,
      newPassword,
    );
    if (!stalwartResult.ok) {
      return {
        success: false,
        error: `Stalwart password update failed: ${stalwartResult.error}`,
      };
    }

    await updateMailboxAdminFields(mailboxId, { smtpPassword: newPassword, password: newPassword });
    revalidatePath(`/admin/mailboxes/${mailboxId}`);
    return { success: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to rotate IMAP password.";
    return { success: false, error: message };
  }
}

// ─── Test ACS relay SMTP connection ─────────────────────────────────────────

export async function testAcsRelayAction(
  mailboxId: string,
): Promise<ActionResult<{ smtp: ActionResult }>> {
  if (!(await isAdminAuthenticated())) {
    return { success: false, error: "Unauthorized" };
  }
  try {
    const { verifySmtpCredentials } = await import(
      "@/services/mail-verify.service"
    );

    const mailbox = await findAdminMailboxById(mailboxId);
    if (!mailbox) return { success: false, error: "Mailbox not found." };
    if (!mailbox.smtpUsername) {
      return { success: false, error: "Mailbox has no ACS SMTP username." };
    }

    const password = process.env.AZURE_SMTP_ENTRA_CLIENT_SECRET ?? "";
    if (!password) {
      return { success: false, error: "AZURE_SMTP_ENTRA_CLIENT_SECRET env var is not set." };
    }

    const smtp = await verifySmtpCredentials(
      "smtp.azurecomm.net",
      587,
      mailbox.smtpUsername,
      password,
    );

    return {
      success: smtp.success,
      data: { smtp },
      error: smtp.success ? undefined : smtp.error,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to test ACS relay.";
    return { success: false, error: message };
  }
}

// ─── Provision Stalwart account for existing mailbox ────────────────────────

export async function provisionStalwartForMailboxAction(
  mailboxId: string,
): Promise<ActionResult> {
  if (!(await isAdminAuthenticated())) {
    return { success: false, error: "Unauthorized" };
  }
  try {
    const mailbox = await findAdminMailboxById(mailboxId);
    if (!mailbox) return { success: false, error: "Mailbox not found." };

    const username = mailbox.smtpUsername ?? mailbox.emailAddress;
    const stalwartPassword = mailbox.password ?? randomBytes(16).toString("hex");

    const domainName = mailbox.emailAddress.split("@")[1] ?? "";
    const domainEnsureResult = await ensureStalwartDomain(domainName);
    if (!domainEnsureResult.ok) {
      return { success: false, error: `Stalwart: ${domainEnsureResult.error}` };
    }

    const stalwartResult = await createStalwartAccount(
      mailbox.emailAddress,
      stalwartPassword,
    );
    if (!stalwartResult.ok) {
      return { success: false, error: `Stalwart: ${stalwartResult.error}` };
    }

    await updateMailboxAdminFields(mailboxId, {
      smtpHost: STALWART_HOST,
      smtpPort: STALWART_SMTP_PORT,
      smtpUsername: username,
      smtpPassword: stalwartPassword,
      imapHost: STALWART_HOST,
      imapPort: STALWART_IMAP_PORT,
      imapUsername: username,
    });

    // ── DNS sync: pull records from Stalwart and upsert to Cloudflare ──
    // Re-sync is not "complete" until the records Stalwart wants set are
    // actually present in the Cloudflare zone (read-back verified).
    const domain = mailbox.domain;
    console.info("[provisionStalwart] DNS sync start", {
      mailboxId,
      domain: domain?.name,
      cloudflareZoneId: domain?.cloudflareZoneId,
    });
    if (!domain?.cloudflareZoneId) {
      return {
        success: false,
        error:
          "Stalwart account synced, but the domain has no Cloudflare zone — DNS records cannot be written.",
      };
    }

    const dnsResult = await getStalwartDnsRecords(domain.name);
    console.info("[provisionStalwart] getStalwartDnsRecords", {
      ok: dnsResult.ok,
      recordCount: dnsResult.ok ? dnsResult.records.length : 0,
      error: dnsResult.ok ? undefined : dnsResult.error,
    });
    if (!dnsResult.ok) {
      return {
        success: false,
        error: `Stalwart account synced, but failed to fetch DNS records: ${dnsResult.error}`,
      };
    }

    // Filter out SPF TXT records (content starts with v=spf1) to preserve Azure-provided SPF
    const filteredRecords = dnsResult.records.filter(
      (r) => !(r.type === "TXT" && r.content.startsWith("v=spf1"))
    );
    const syncResult = await syncStalwartDnsRecords(
      domain.cloudflareZoneId,
      filteredRecords,
    );
    console.info("[provisionStalwart] syncStalwartDnsRecords", {
      success: syncResult.success,
      verified: syncResult.data?.verified,
      missing: syncResult.data?.missing,
      error: syncResult.success ? undefined : syncResult.error,
    });
    if (!syncResult.success) {
      return {
        success: false,
        error: `Stalwart account synced, but Cloudflare DNS sync failed: ${syncResult.error}`,
      };
    }
    if (!syncResult.data?.verified) {
      const missing = syncResult.data?.missing ?? [];
      return {
        success: false,
        error: `Stalwart account synced, but DNS records did not verify in Cloudflare. Missing: ${missing.join(", ")}`,
      };
    }

    revalidatePath(`/admin/mailboxes/${mailboxId}`);
    return { success: true };
  } catch (err) {
    console.error("[provisionStalwart] error", err);
    const message =
      err instanceof Error ? err.message : "Failed to provision Stalwart.";
    return { success: false, error: message };
  }
}
