/**
 * IMAP service — folder listing and email fetching.
 * Each function creates a short-lived connection (connect → operate → disconnect).
 */

import { ImapFlow, type FetchMessageObject } from "imapflow";
import type { MailboxConnectionConfig, EmailFolder, EmailHeader, EmailAddress, WarmupFilterConfig } from "@/types/reply.types";
import {
  isWarmupEmail,
  parseClassificationHeaders,
  WARMUP_CLASSIFICATION_HEADERS,
} from "@/services/warmup-classifier.service";

// ─── Connection helper ──────────────────────────────────────────────────────

function createClient(config: MailboxConnectionConfig): ImapFlow {
  const auth = config.accessToken
    ? { user: config.user, accessToken: config.accessToken }
    : { user: config.user, pass: config.pass };

  const client = new ImapFlow({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth,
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

/** Shared headers always fetched from IMAP. */
const BASE_HEADERS = ["message-id", "in-reply-to", "references"] as const;

/** Build the headers list depending on whether warmup classification is needed. */
function buildFetchHeaders(warmupConfig?: WarmupFilterConfig): string[] {
  if (warmupConfig) {
    return [...BASE_HEADERS, ...WARMUP_CLASSIFICATION_HEADERS];
  }
  return [...BASE_HEADERS];
}

/** Parse a raw FetchMessageObject into an EmailHeader. */
function toEmailHeader(
  msg: FetchMessageObject,
  warmupConfig?: WarmupFilterConfig,
): EmailHeader {
  const env = msg.envelope;
  const rawHeaders = msg.headers?.toString() ?? "";
  const headers = Object.fromEntries(
    rawHeaders
      .split("\r\n")
      .filter(Boolean)
      .map((line: string) => {
        const idx = line.indexOf(":");
        return idx > 0
          ? [line.slice(0, idx).toLowerCase().trim(), line.slice(idx + 1).trim()]
          : [line.toLowerCase(), ""];
      }),
  );

  const flags = [...(msg.flags ?? [])];
  const from = extractEnvelopeAddresses(env?.from)[0] ?? { name: "", address: "" };
  const to = extractEnvelopeAddresses(env?.to);
  const subject = env?.subject ?? "(No Subject)";

  let isWarmup = false;
  if (warmupConfig) {
    const classHeaders = parseClassificationHeaders(rawHeaders);
    isWarmup = isWarmupEmail(from, to, subject, classHeaders, warmupConfig);
  }

  return {
    uid: msg.uid,
    messageId: env?.messageId ?? headers["message-id"] ?? "",
    subject,
    from,
    to,
    date: env?.date?.toISOString() ?? new Date().toISOString(),
    flags,
    snippet: env?.subject?.slice(0, 100) ?? "",
    inReplyTo: env?.inReplyTo ?? headers["in-reply-to"],
    references: headers["references"],
    isRead: flags.includes("\\Seen"),
    isWarmup,
  };
}

/**
 * Fetch emails with optional warmup filtering.
 *
 * When `warmupConfig` is provided AND `hideWarmup` is true:
 *   - Fetches ALL envelopes in the folder (UID-based)
 *   - Classifies each email as warmup or not
 *   - Paginates over the **filtered** set (non-warmup only)
 *   - Returns `filteredTotal` for accurate pagination
 *
 * When warmup filtering is off, uses fast sequence-number pagination.
 */
export async function fetchEmails(
  config: MailboxConnectionConfig,
  folder: string,
  page: number,
  pageSize: number,
  warmupConfig?: WarmupFilterConfig,
  hideWarmup = false,
): Promise<{ emails: EmailHeader[]; total: number; filteredTotal?: number }> {
  const client = createClient(config);
  try {
    await client.connect();
    const lock = await client.getMailboxLock(folder);

    try {
      const mb = client.mailbox;
      const total = mb ? (mb.exists ?? 0) : 0;
      if (total === 0) return { emails: [], total: 0 };

      const fetchHeaders = buildFetchHeaders(warmupConfig);

      // ─── Filtered mode: classify all, then paginate ───────────────
      if (warmupConfig && hideWarmup) {
        return await fetchFilteredEmails(
          client, total, page, pageSize, fetchHeaders, warmupConfig,
        );
      }

      // ─── Normal mode: sequence-number range pagination ────────────
      const end = total - (page - 1) * pageSize;
      const start = Math.max(1, end - pageSize + 1);
      if (end <= 0) return { emails: [], total };

      const range = `${start}:${end}`;
      const messages: FetchMessageObject[] = [];

      for await (const msg of client.fetch(range, {
        envelope: true,
        flags: true,
        bodyStructure: true,
        headers: fetchHeaders,
      })) {
        messages.push(msg);
      }

      messages.sort((a, b) => {
        const dateA = a.envelope?.date?.getTime() ?? 0;
        const dateB = b.envelope?.date?.getTime() ?? 0;
        return dateB - dateA;
      });

      const emails = messages.map((msg) => toEmailHeader(msg, warmupConfig));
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

/**
 * Fetch all envelopes, classify, filter out warmup, paginate.
 * Used when hideWarmup is active.
 */
async function fetchFilteredEmails(
  client: ImapFlow,
  total: number,
  page: number,
  pageSize: number,
  fetchHeaders: string[],
  warmupConfig: WarmupFilterConfig,
): Promise<{ emails: EmailHeader[]; total: number; filteredTotal: number }> {
  const allMessages: FetchMessageObject[] = [];

  // Fetch all emails envelope+flags+headers in one pass
  const range = `1:${total}`;
  for await (const msg of client.fetch(range, {
    envelope: true,
    flags: true,
    bodyStructure: true,
    headers: fetchHeaders,
  })) {
    allMessages.push(msg);
  }

  // Classify and filter
  const allHeaders = allMessages.map((msg) => toEmailHeader(msg, warmupConfig));
  const filtered = allHeaders.filter((e) => !e.isWarmup);

  // Sort newest first
  filtered.sort((a, b) => {
    const dateA = new Date(a.date).getTime();
    const dateB = new Date(b.date).getTime();
    return dateB - dateA;
  });

  const filteredTotal = filtered.length;
  const startIdx = (page - 1) * pageSize;
  const pageEmails = filtered.slice(startIdx, startIdx + pageSize);

  return { emails: pageEmails, total, filteredTotal };
}
