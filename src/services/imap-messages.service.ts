/**
 * IMAP message operations — fetch full email, search, mark read/unread, delete.
 * Separated from imap.service.ts to stay under 200 lines.
 */

import { ImapFlow } from "imapflow";
import { simpleParser, type AddressObject } from "mailparser";
import type {
  MailboxConnectionConfig,
  EmailMessage,
  EmailAddress,
  EmailAttachment,
} from "@/types/reply.types";

// ─── Connection helper (shared logic) ───────────────────────────────────────

function createClient(config: MailboxConnectionConfig): ImapFlow {
  const client = new ImapFlow({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: { user: config.user, pass: config.pass },
    logger: false,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  } as ConstructorParameters<typeof ImapFlow>[0]);

  client.on("error", () => {});
  return client;
}

function flattenAddresses(addrObj: AddressObject | AddressObject[] | undefined): EmailAddress[] {
  if (!addrObj) return [];
  const list = Array.isArray(addrObj) ? addrObj : [addrObj];
  return list.flatMap((obj) =>
    (obj.value ?? []).map((v) => ({ name: v.name ?? "", address: v.address ?? "" })),
  );
}

// ─── Resolve UID by Message-ID header ───────────────────────────────────────

export async function resolveUidByMessageId(
  config: MailboxConnectionConfig,
  folder: string,
  messageId: string,
): Promise<number | null> {
  const client = createClient(config);
  try {
    await client.connect();
    const lock = await client.getMailboxLock(folder);
    try {
      const uids = await client.search(
        { header: { "Message-ID": messageId } },
        { uid: true },
      ) as number[];
      if (uids.length > 0) return uids[0];

      // Stalwart may index message-ids without angle brackets — retry
      if (messageId.startsWith("<") && messageId.endsWith(">")) {
        const bare = messageId.slice(1, -1);
        const uids2 = await client.search(
          { header: { "Message-ID": bare } },
          { uid: true },
        ) as number[];
        if (uids2.length > 0) return uids2[0];
      }

      return null;
    } finally {
      lock.release();
    }
  } finally {
    try { await client.logout(); } catch { /* Ignore */ }
  }
}

// ─── Fetch single email ─────────────────────────────────────────────────────

export async function fetchEmailByUid(
  config: MailboxConnectionConfig,
  folder: string,
  uid: number,
): Promise<EmailMessage | null> {
  const client = createClient(config);
  try {
    await client.connect();
    const lock = await client.getMailboxLock(folder);

    try {
      const raw = await client.fetchOne(
        String(uid),
        { source: true, flags: true, envelope: true },
        { uid: true },
      );

      if (!raw) return null;

      const msg = raw;
      if (!msg.source) return null;

      const parsed = await simpleParser(msg.source);
      const flags = [...(msg.flags ?? [])];
      const env = msg.envelope;

      const attachments: EmailAttachment[] = (parsed.attachments ?? []).map(
        (att, idx) => ({
          filename: att.filename ?? `attachment-${idx}`,
          contentType: att.contentType ?? "application/octet-stream",
          size: att.size ?? 0,
          partId: String(idx),
        }),
      );

      return {
        uid,
        messageId: env?.messageId ?? parsed.messageId ?? "",
        subject: env?.subject ?? parsed.subject ?? "(No Subject)",
        from: flattenAddresses(parsed.from)[0] ?? { name: "", address: "" },
        to: flattenAddresses(parsed.to),
        cc: flattenAddresses(parsed.cc),
        bcc: flattenAddresses(parsed.bcc),
        date: env?.date?.toISOString() ?? parsed.date?.toISOString() ?? new Date().toISOString(),
        flags,
        snippet: (parsed.text ?? "").slice(0, 150),
        inReplyTo: parsed.inReplyTo ?? undefined,
        references: Array.isArray(parsed.references)
          ? parsed.references.join(" ")
          : parsed.references ?? undefined,
        isRead: flags.includes("\\Seen"),
        isWarmup: false,
        htmlBody: parsed.html || "",
        textBody: parsed.text ?? "",
        attachments,
      };
    } finally {
      lock.release();
    }
  } finally {
    try { await client.logout(); } catch { /* Ignore */ }
  }
}

// ─── Search emails ──────────────────────────────────────────────────────────

export async function searchEmails(
  config: MailboxConnectionConfig,
  folder: string,
  query: string,
): Promise<number[]> {
  const client = createClient(config);
  try {
    await client.connect();
    const lock = await client.getMailboxLock(folder);

    try {
      const uids = await client.search(
        {
          or: [
            { from: query },
            { subject: query },
            { body: query },
          ],
        },
        { uid: true },
      );
      return uids as number[];
    } finally {
      lock.release();
    }
  } finally {
    try { await client.logout(); } catch { /* Ignore */ }
  }
}

// ─── Mark read / unread ─────────────────────────────────────────────────────

export async function markAsRead(
  config: MailboxConnectionConfig,
  folder: string,
  uid: number,
): Promise<void> {
  const client = createClient(config);
  try {
    await client.connect();
    const lock = await client.getMailboxLock(folder);
    try {
      await client.messageFlagsAdd(String(uid), ["\\Seen"], { uid: true });
    } finally {
      lock.release();
    }
  } finally {
    try { await client.logout(); } catch { /* Ignore */ }
  }
}

export async function markAsUnread(
  config: MailboxConnectionConfig,
  folder: string,
  uid: number,
): Promise<void> {
  const client = createClient(config);
  try {
    await client.connect();
    const lock = await client.getMailboxLock(folder);
    try {
      await client.messageFlagsRemove(String(uid), ["\\Seen"], { uid: true });
    } finally {
      lock.release();
    }
  } finally {
    try { await client.logout(); } catch { /* Ignore */ }
  }
}

// ─── Delete email ───────────────────────────────────────────────────────────

export async function deleteEmail(
  config: MailboxConnectionConfig,
  folder: string,
  uid: number,
): Promise<void> {
  const client = createClient(config);
  try {
    await client.connect();
    const lock = await client.getMailboxLock(folder);
    try {
      await client.messageDelete(String(uid), { uid: true });
    } finally {
      lock.release();
    }
  } finally {
    try { await client.logout(); } catch { /* Ignore */ }
  }
}

// ─── Fetch raw email source ─────────────────────────────────────────────────

export async function fetchRawEmail(
  config: MailboxConnectionConfig,
  folder: string,
  uid: number,
): Promise<string | null> {
  const client = createClient(config);
  try {
    await client.connect();
    const lock = await client.getMailboxLock(folder);
    try {
      const raw = await client.fetchOne(
        String(uid),
        { source: true },
        { uid: true },
      );
      if (!raw || !raw.source) return null;
      return raw.source.toString();
    } finally {
      lock.release();
    }
  } finally {
    try { await client.logout(); } catch { /* Ignore */ }
  }
}
