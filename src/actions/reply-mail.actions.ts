"use server";

import type { ActionResult } from "@/types";
import type { EmailHeader } from "@/types/reply.types";
import { withAuthValidation } from "@/actions/helpers";
import { findMailboxById } from "@/repositories/mailbox.repository";
import { resolveImapConfig, resolveSmtpConfig } from "@/lib/resolve-mail-config";
import {
  resolveUidByMessageId,
  fetchRawEmail,
  searchEmails,
  markAsRead,
  markAsUnread,
  deleteEmail,
} from "@/services/imap-messages.service";
import { fetchEmails } from "@/services/imap.service";
import { sendReplyEmail } from "@/services/reply-send.service";
import {
  searchEmailsSchema,
  composeEmailSchema,
  toggleReadSchema,
  deleteEmailSchema,
  fetchEmailSchema,
} from "@/lib/validators/reply";

// ─── Helpers ────────────────────────────────────────────────────────────────

async function resolveMailboxAndConfig(mailboxId: string, userId: string) {
  const mailbox = await findMailboxById(mailboxId, userId);
  if (!mailbox) return null;

  const imapConfig = resolveImapConfig(mailbox);
  return imapConfig ? { mailbox, imapConfig } : null;
}

// ─── Search ─────────────────────────────────────────────────────────────────

export async function searchMailboxEmails(
  rawData: unknown,
): Promise<ActionResult<EmailHeader[]>> {
  return withAuthValidation(searchEmailsSchema, rawData, async (data, userId) => {
    const resolved = await resolveMailboxAndConfig(data.mailboxId, userId);
    if (!resolved) {
      return { success: false, error: "Mailbox not found or IMAP not configured." };
    }

    const uids = await searchEmails(
      resolved.imapConfig,
      data.folder,
      data.query,
    );

    if (uids.length === 0) {
      return { success: true, data: [] };
    }

    const limitedUids = uids.slice(-50);
    const result = await fetchEmails(
      resolved.imapConfig,
      data.folder,
      1,
      50,
    );

    const filtered = result.emails.filter((e) => limitedUids.includes(e.uid));
    return { success: true, data: filtered };
  });
}

// ─── Send / Reply ───────────────────────────────────────────────────────────

export async function sendEmail(
  rawData: unknown,
): Promise<ActionResult> {
  return withAuthValidation(composeEmailSchema, rawData, async (data, userId) => {
    const mailbox = await findMailboxById(data.mailboxId, userId);
    if (!mailbox) {
      return { success: false, error: "Mailbox not found." };
    }

    const smtpConfig = resolveSmtpConfig(mailbox);
    if (!smtpConfig) {
      return { success: false, error: "SMTP not configured for this mailbox." };
    }

    const result = await sendReplyEmail(smtpConfig, {
      from: mailbox.emailAddress,
      to: data.to,
      cc: data.cc,
      subject: data.subject,
      htmlBody: data.htmlBody,
      inReplyTo: data.inReplyTo,
      references: data.references,
      attachments: data.attachments,
    });

    if (!result.success) {
      return { success: false, error: result.error ?? "Failed to send email." };
    }

    return { success: true };
  });
}

// ─── Toggle read/unread ─────────────────────────────────────────────────────

export async function toggleEmailRead(
  rawData: unknown,
): Promise<ActionResult> {
  return withAuthValidation(toggleReadSchema, rawData, async (data, userId) => {
    const resolved = await resolveMailboxAndConfig(data.mailboxId, userId);
    if (!resolved) {
      return { success: false, error: "Mailbox not found or IMAP not configured." };
    }

    const uid = await resolveUidByMessageId(
      resolved.imapConfig,
      data.folder,
      data.messageId,
    );
    if (!uid) {
      return { success: false, error: "Email not found." };
    }

    if (data.markRead) {
      await markAsRead(resolved.imapConfig, data.folder, uid);
    } else {
      await markAsUnread(resolved.imapConfig, data.folder, uid);
    }

    return { success: true };
  });
}

// ─── Delete ─────────────────────────────────────────────────────────────────

export async function deleteMailboxEmail(
  rawData: unknown,
): Promise<ActionResult> {
  return withAuthValidation(deleteEmailSchema, rawData, async (data, userId) => {
    const resolved = await resolveMailboxAndConfig(data.mailboxId, userId);
    if (!resolved) {
      return { success: false, error: "Mailbox not found or IMAP not configured." };
    }

    const uid = await resolveUidByMessageId(
      resolved.imapConfig,
      data.folder,
      data.messageId,
    );
    if (!uid) {
      return { success: false, error: "Email not found." };
    }

    await deleteEmail(resolved.imapConfig, data.folder, uid);
    return { success: true };
  });
}

// ─── Raw email source ───────────────────────────────────────────────────────

export async function getRawEmailSource(
  rawData: unknown,
): Promise<ActionResult<string>> {
  return withAuthValidation(fetchEmailSchema, rawData, async (data, userId) => {
    const resolved = await resolveMailboxAndConfig(data.mailboxId, userId);
    if (!resolved) {
      return { success: false, error: "Mailbox not found or IMAP not configured." };
    }

    const uid = await resolveUidByMessageId(
      resolved.imapConfig,
      data.folder,
      data.messageId,
    );
    if (!uid) {
      return { success: false, error: "Email not found." };
    }

    const raw = await fetchRawEmail(resolved.imapConfig, data.folder, uid);
    if (!raw) {
      return { success: false, error: "Failed to fetch raw email." };
    }

    return { success: true, data: raw };
  });
}
