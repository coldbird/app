"use server";

import type { ActionResult } from "@/types";
import type {
  EmailFolder,
  EmailMessage,
  PaginatedEmails,
  ReplyMailboxOption,
  WarmupFilterConfig,
} from "@/types/reply.types";
import { withAuth, withAuthValidation } from "@/actions/helpers";
import { findMailboxById, findMailboxOptions } from "@/repositories/mailbox.repository";
import { findUserDomainNames } from "@/repositories/domain.repository";
import { resolveImapConfig } from "@/lib/resolve-mail-config";
import { listFolders, fetchEmails } from "@/services/imap.service";
import {
  fetchEmailByUid,
  resolveUidByMessageId,
  markAsRead,
} from "@/services/imap-messages.service";
import { fetchEmailsSchema, fetchEmailSchema } from "@/lib/validators/reply";

// ─── Helpers ────────────────────────────────────────────────────────────────

async function resolveMailboxAndConfig(mailboxId: string, userId: string) {
  const mailbox = await findMailboxById(mailboxId, userId);
  if (!mailbox) return null;

  const imapConfig = resolveImapConfig(mailbox);
  return imapConfig ? { mailbox, imapConfig } : null;
}

// ─── Mailbox options for selector ───────────────────────────────────────────

export async function getReplyMailboxOptions(): Promise<
  ActionResult<ReplyMailboxOption[]>
> {
  return withAuth(async (userId) => {
    const options = await findMailboxOptions(userId);
    const mapped: ReplyMailboxOption[] = options.map((m) => ({
      id: m.id,
      emailAddress: m.emailAddress,
      provider: "",
    }));
    return { success: true, data: mapped };
  });
}

// ─── Folders ────────────────────────────────────────────────────────────────

export async function getMailboxFolders(
  mailboxId: string,
): Promise<ActionResult<EmailFolder[]>> {
  return withAuth(async (userId) => {
    const resolved = await resolveMailboxAndConfig(mailboxId, userId);
    if (!resolved) {
      return { success: false, error: "Mailbox not found or IMAP not configured." };
    }
    const folders = await listFolders(resolved.imapConfig);
    return { success: true, data: folders };
  });
}

// ─── Email list ─────────────────────────────────────────────────────────────

async function buildWarmupConfig(userId: string): Promise<WarmupFilterConfig> {
  const userDomains = await findUserDomainNames(userId);
  return { userDomains };
}

export async function getEmails(
  rawData: unknown,
): Promise<ActionResult<PaginatedEmails>> {
  return withAuthValidation(fetchEmailsSchema, rawData, async (data, userId) => {
    const resolved = await resolveMailboxAndConfig(data.mailboxId, userId);
    if (!resolved) {
      return { success: false, error: "Mailbox not found or IMAP not configured." };
    }

    const warmupConfig = await buildWarmupConfig(userId);
    const result = await fetchEmails(
      resolved.imapConfig,
      data.folder,
      data.page,
      data.pageSize,
      warmupConfig,
      data.hideWarmup,
    );

    const effectiveTotal = result.filteredTotal ?? result.total;

    return {
      success: true,
      data: {
        emails: result.emails,
        total: result.total,
        filteredTotal: result.filteredTotal,
        page: data.page,
        pageSize: data.pageSize,
        totalPages: Math.ceil(effectiveTotal / data.pageSize),
      },
    };
  });
}

// ─── Single email ───────────────────────────────────────────────────────────

export async function getEmailDetail(
  rawData: unknown,
): Promise<ActionResult<EmailMessage>> {
  return withAuthValidation(fetchEmailSchema, rawData, async (data, userId) => {
    const resolved = await resolveMailboxAndConfig(data.mailboxId, userId);
    if (!resolved) {
      return { success: false, error: "Mailbox not found or IMAP not configured." };
    }

    // Prefer UID lookup (direct, no IMAP SEARCH) when the caller already
    // knows the UID from the email list. Fall back to HEADER search for
    // URL-loaded emails where only the messageId is available.
    let uid: number | null = data.uid ?? null;
    if (!uid) {
      uid = await resolveUidByMessageId(
        resolved.imapConfig,
        data.folder,
        data.messageId,
      );
    }
    if (!uid) {
      return { success: false, error: "Email not found." };
    }

    const email = await fetchEmailByUid(
      resolved.imapConfig,
      data.folder,
      uid,
    );

    if (!email) {
      return { success: false, error: "Email not found." };
    }

    // Mark as read on open
    try {
      await markAsRead(resolved.imapConfig, data.folder, uid);
    } catch {
      // Non-critical — don't fail the read
    }

    return { success: true, data: email };
  });
}
