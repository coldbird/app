import type { ActionResult } from "@/types";
import {
  findMailboxesWithActiveNs,
  findAdminMailboxById,
  updateMailboxAdminFields,
  confirmMailboxAdmin,
  saveMailboxTotpSecret,
  saveMailboxAppPassword,
  updateMailboxPasswordAdmin,
  findUserIdByCustomerId,
} from "@/repositories/admin.repository";
import { connectMailboxToSequencer } from "@/services/sequencer.service";
import { verifyMailboxCredentials } from "@/services/mail-verify.service";
import {
  PROVIDER_MAIL_CONFIG,
  getMailPassword,
} from "@/lib/mail-server-config";
import { LINK_METHOD } from "@/types";

// ─── List ───────────────────────────────────────────────────────────────────

export async function listAdminMailboxes(
  statusFilter?: string,
): Promise<ActionResult<Awaited<ReturnType<typeof findMailboxesWithActiveNs>>>> {
  const mailboxes = await findMailboxesWithActiveNs(statusFilter);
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

// ─── Verify Credentials ────────────────────────────────────────────────────

export async function verifyCredentials(
  mailboxId: string,
): Promise<ActionResult> {
  const mailbox = await findAdminMailboxById(mailboxId);
  if (!mailbox) return { success: false, error: "Mailbox not found." };

  return verifyMailboxCredentials(
    mailbox.provider,
    mailbox.emailAddress,
    mailbox.password,
    mailbox.appPassword,
  );
}

// ─── Confirm & Connect to Sequencer ─────────────────────────────────────────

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
    imapPassword: password,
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
