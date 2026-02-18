/**
 * IMAP service — folder listing and email fetching.
 * Each function creates a short-lived connection (connect → operate → disconnect).
 */

import { ImapFlow, type FetchMessageObject } from "imapflow";
import type { MailboxConnectionConfig, EmailFolder, EmailHeader, EmailAddress } from "@/types/reply.types";

// ─── Connection helper ──────────────────────────────────────────────────────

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

  // Prevent unhandled errors from crashing the process
  client.on("error", () => {});
  return client;
}

// ─── Folder operations ──────────────────────────────────────────────────────

export async function listFolders(
  config: MailboxConnectionConfig,
): Promise<EmailFolder[]> {
  const client = createClient(config);
  try {
    await client.connect();
    const mailboxes = await client.list();

    const folders: EmailFolder[] = [];
    for (const mb of mailboxes) {
      // Skip non-selectable folders (e.g. "[Gmail]" namespace)
      if (mb.flags?.has("\\Noselect")) continue;

      let messageCount = 0;
      let unseenCount = 0;
      try {
        const status = await client.status(mb.path, {
          messages: true,
          unseen: true,
        });
        messageCount = status.messages ?? 0;
        unseenCount = status.unseen ?? 0;
      } catch {
        // Some folders may not support STATUS
      }

      folders.push({
        name: mb.name,
        path: mb.path,
        specialUse: mb.specialUse ?? undefined,
        messageCount,
        unseenCount,
      });
    }
    return folders;
  } finally {
    try {
      await client.logout();
    } catch {
      // Ignore logout errors
    }
  }
}

// ─── Email list ─────────────────────────────────────────────────────────────

function extractEnvelopeAddresses(
  envAddrs: unknown,
): EmailAddress[] {
  if (!envAddrs || !Array.isArray(envAddrs)) return [];
  return envAddrs.map((a: { name?: string; address?: string }) => ({
    name: a.name ?? "",
    address: a.address ?? "",
  }));
}

export async function fetchEmails(
  config: MailboxConnectionConfig,
  folder: string,
  page: number,
  pageSize: number,
): Promise<{ emails: EmailHeader[]; total: number }> {
  const client = createClient(config);
  try {
    await client.connect();
    const lock = await client.getMailboxLock(folder);

    try {
      const mb = client.mailbox;
      const total = mb ? (mb.exists ?? 0) : 0;
      if (total === 0) return { emails: [], total: 0 };

      // Calculate range for pagination (newest first)
      const end = total - (page - 1) * pageSize;
      const start = Math.max(1, end - pageSize + 1);
      if (end <= 0) return { emails: [], total };

      const range = `${start}:${end}`;
      const messages: FetchMessageObject[] = [];

      for await (const msg of client.fetch(range, {
        envelope: true,
        flags: true,
        bodyStructure: true,
        headers: ["message-id", "in-reply-to", "references"],
      })) {
        messages.push(msg);
      }

      // Sort newest first
      messages.sort((a, b) => {
        const dateA = a.envelope?.date?.getTime() ?? 0;
        const dateB = b.envelope?.date?.getTime() ?? 0;
        return dateB - dateA;
      });

      const emails: EmailHeader[] = messages.map((msg) => {
        const env = msg.envelope;
        const headers = msg.headers
          ? Object.fromEntries(
              msg.headers.toString()
                .split("\r\n")
                .filter(Boolean)
                .map((line: string) => {
                  const idx = line.indexOf(":");
                  return idx > 0
                    ? [line.slice(0, idx).toLowerCase().trim(), line.slice(idx + 1).trim()]
                    : [line.toLowerCase(), ""];
                }),
            )
          : {};

        const flags = [...(msg.flags ?? [])];

        return {
          uid: msg.uid,
          messageId: env?.messageId ?? headers["message-id"] ?? "",
          subject: env?.subject ?? "(No Subject)",
          from: extractEnvelopeAddresses(env?.from)?.[0] ?? {
            name: "",
            address: "",
          },
          to: extractEnvelopeAddresses(env?.to),
          date: env?.date?.toISOString() ?? new Date().toISOString(),
          flags,
          snippet: env?.subject?.slice(0, 100) ?? "",
          inReplyTo: env?.inReplyTo ?? headers["in-reply-to"],
          references: headers["references"],
          isRead: flags.includes("\\Seen"),
        };
      });

      return { emails, total };
    } finally {
      lock.release();
    }
  } finally {
    try {
      await client.logout();
    } catch {
      // Ignore
    }
  }
}
