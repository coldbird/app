import { prisma } from "@/lib/db";
import type { PlainAuthConnectCheckMessage } from "@/types/mailbox-connect.types";

// Raw OAuth row used by the service layer to refresh tokens before enqueue.
export interface OAuthMailboxRow {
  readonly id: string;
  readonly emailAddress: string;
  readonly smtpHost: string;
  readonly smtpPort: number;
  readonly imapHost: string;
  readonly imapPort: number;
  readonly oauthAccessToken: string | null;
  readonly oauthRefreshToken: string;
  readonly oauthTokenExpiresAt: Date | null;
}

// ─── Query ──────────────────────────────────────────────────────────────────

/**
 * Find all non-deleted mailboxes that are eligible for a connection check.
 * Eligibility: status is ACTIVE, WARMING, or PAUSED, and both SMTP and IMAP
 * host/port/username/password are configured (plain-auth only — M365 OAuth
 * mailboxes are skipped in Phase 1 as they require token refresh logic).
 */
export async function findMailboxesForConnectionCheck(): Promise<PlainAuthConnectCheckMessage[]> {
  const rows = await prisma.mailbox.findMany({
    where: {
      deletedAt: null,
      status: { in: ["ACTIVE", "WARMING", "PAUSED"] },
      // Both SMTP and IMAP credentials must be present
      smtpHost: { not: null },
      smtpPort: { not: null },
      smtpUsername: { not: null },
      smtpPassword: { not: null },
      imapHost: { not: null },
      imapPort: { not: null },
      imapUsername: { not: null },
      imapPassword: { not: null },
    },
    select: {
      id: true,
      smtpHost: true,
      smtpPort: true,
      smtpUsername: true,
      smtpPassword: true,
      imapHost: true,
      imapPort: true,
      imapUsername: true,
      imapPassword: true,
    },
  });

  // The where clause guarantees all fields are non-null; assert for TS
  return rows.map((row) => ({
    kind: "plain" as const,
    mailboxId: row.id,
    smtpHost: row.smtpHost as string,
    smtpPort: row.smtpPort as number,
    smtpUsername: row.smtpUsername as string,
    smtpPassword: row.smtpPassword as string,
    imapHost: row.imapHost as string,
    imapPort: row.imapPort as number,
    imapUsername: row.imapUsername as string,
    imapPassword: row.imapPassword as string,
  }));
}

/**
 * Find a single mailbox by ID and return its check message if eligible.
 * Same credential-eligibility filter as findMailboxesForConnectionCheck, but
 * does NOT restrict on status — admins may re-check any non-deleted mailbox
 * (including DISCONNECTED ones).
 *
 * Returns null if the mailbox is missing, soft-deleted, or lacks SMTP/IMAP
 * credentials.
 */
export async function findMailboxForConnectionCheckById(
  id: string,
): Promise<PlainAuthConnectCheckMessage | null> {
  const row = await prisma.mailbox.findFirst({
    where: {
      id,
      deletedAt: null,
      smtpHost: { not: null },
      smtpPort: { not: null },
      smtpUsername: { not: null },
      smtpPassword: { not: null },
      imapHost: { not: null },
      imapPort: { not: null },
      imapUsername: { not: null },
      imapPassword: { not: null },
    },
    select: {
      id: true,
      smtpHost: true,
      smtpPort: true,
      smtpUsername: true,
      smtpPassword: true,
      imapHost: true,
      imapPort: true,
      imapUsername: true,
      imapPassword: true,
    },
  });

  if (!row) return null;

  return {
    kind: "plain",
    mailboxId: row.id,
    smtpHost: row.smtpHost as string,
    smtpPort: row.smtpPort as number,
    smtpUsername: row.smtpUsername as string,
    smtpPassword: row.smtpPassword as string,
    imapHost: row.imapHost as string,
    imapPort: row.imapPort as number,
    imapUsername: row.imapUsername as string,
    imapPassword: row.imapPassword as string,
  };
}

// ─── Update ─────────────────────────────────────────────────────────────────

/**
 * Persist the result of a connection check for a single mailbox.
 *
 * Connected: restore to ACTIVE only if status was DISCONNECTED (don't override
 * PAUSED/SUSPENDED/etc.); clear connectionError; stamp lastConnectionCheck.
 *
 * Disconnected: set status = DISCONNECTED; record errorMessage; stamp
 * lastConnectionCheck.
 */
export async function updateMailboxConnectionResult(
  id: string,
  connected: boolean,
  errorMessage?: string,
): Promise<void> {
  const now = new Date();

  if (connected) {
    // Atomic: restore status (only if DISCONNECTED) AND clear error in one transaction.
    // Without $transaction, a row could be deleted between the two queries causing the
    // second update() to throw P2025.
    await prisma.$transaction([
      prisma.mailbox.updateMany({
        where: { id, status: "DISCONNECTED" },
        data: { status: "ACTIVE" },
      }),
      prisma.mailbox.update({
        where: { id },
        data: { connectionError: null, lastConnectionCheck: now },
      }),
    ]);
  } else {
    await prisma.mailbox.update({
      where: { id },
      data: {
        status: "DISCONNECTED",
        connectionError: errorMessage ?? "Connection check failed.",
        lastConnectionCheck: now,
      },
    });
  }
}

// ─── OAuth queries ──────────────────────────────────────────────────────────

/**
 * Find non-deleted Microsoft 365 mailboxes that are eligible for an OAuth-based
 * connection check. Eligibility: status ACTIVE/WARMING/PAUSED, provider
 * MICROSOFT365, has a refresh token, and SMTP+IMAP host/port are configured.
 *
 * The access token may be missing or expired — the service layer is responsible
 * for refreshing it before enqueueing.
 */
export async function findOAuthMailboxesForConnectionCheck(): Promise<OAuthMailboxRow[]> {
  const rows = await prisma.mailbox.findMany({
    where: {
      deletedAt: null,
      status: { in: ["ACTIVE", "WARMING", "PAUSED"] },
      provider: "MICROSOFT365",
      oauthRefreshToken: { not: null },
      smtpHost: { not: null },
      smtpPort: { not: null },
      imapHost: { not: null },
      imapPort: { not: null },
    },
    select: {
      id: true,
      emailAddress: true,
      smtpHost: true,
      smtpPort: true,
      imapHost: true,
      imapPort: true,
      oauthAccessToken: true,
      oauthRefreshToken: true,
      oauthTokenExpiresAt: true,
    },
  });

  return rows.map((row) => ({
    id: row.id,
    emailAddress: row.emailAddress,
    smtpHost: row.smtpHost as string,
    smtpPort: row.smtpPort as number,
    imapHost: row.imapHost as string,
    imapPort: row.imapPort as number,
    oauthAccessToken: row.oauthAccessToken,
    oauthRefreshToken: row.oauthRefreshToken as string,
    oauthTokenExpiresAt: row.oauthTokenExpiresAt,
  }));
}

/**
 * Same as findOAuthMailboxesForConnectionCheck but for a single mailbox
 * (admin-triggered re-check). Returns null if the mailbox does not exist or
 * is not OAuth-eligible.
 */
export async function findOAuthMailboxForConnectionCheckById(
  id: string,
): Promise<OAuthMailboxRow | null> {
  const row = await prisma.mailbox.findFirst({
    where: {
      id,
      deletedAt: null,
      provider: "MICROSOFT365",
      oauthRefreshToken: { not: null },
      smtpHost: { not: null },
      smtpPort: { not: null },
      imapHost: { not: null },
      imapPort: { not: null },
    },
    select: {
      id: true,
      emailAddress: true,
      smtpHost: true,
      smtpPort: true,
      imapHost: true,
      imapPort: true,
      oauthAccessToken: true,
      oauthRefreshToken: true,
      oauthTokenExpiresAt: true,
    },
  });

  if (!row) return null;

  return {
    id: row.id,
    emailAddress: row.emailAddress,
    smtpHost: row.smtpHost as string,
    smtpPort: row.smtpPort as number,
    imapHost: row.imapHost as string,
    imapPort: row.imapPort as number,
    oauthAccessToken: row.oauthAccessToken,
    oauthRefreshToken: row.oauthRefreshToken as string,
    oauthTokenExpiresAt: row.oauthTokenExpiresAt,
  };
}

/**
 * Fetch the most recent connection check timestamp for a mailbox.
 * Used to enforce a server-side cooldown on the admin re-check button.
 * Returns null if the mailbox doesn't exist or has never been checked.
 */
export async function findMailboxLastConnectionCheck(
  id: string,
): Promise<Date | null> {
  const row = await prisma.mailbox.findUnique({
    where: { id },
    select: { lastConnectionCheck: true },
  });
  return row?.lastConnectionCheck ?? null;
}
