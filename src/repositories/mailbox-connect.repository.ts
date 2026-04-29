import { prisma } from "@/lib/db";
import type { MailboxConnectCheckMessage } from "@/types/mailbox-connect.types";

// ─── Query ──────────────────────────────────────────────────────────────────

/**
 * Find all non-deleted mailboxes that are eligible for a connection check.
 * Eligibility: status is ACTIVE, WARMING, or PAUSED, and both SMTP and IMAP
 * host/port/username/password are configured (plain-auth only — M365 OAuth
 * mailboxes are skipped in Phase 1 as they require token refresh logic).
 */
export async function findMailboxesForConnectionCheck(): Promise<MailboxConnectCheckMessage[]> {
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
    mailboxId: row.id,
    smtpHost: row.smtpHost!,
    smtpPort: row.smtpPort!,
    smtpUsername: row.smtpUsername!,
    smtpPassword: row.smtpPassword!,
    imapHost: row.imapHost!,
    imapPort: row.imapPort!,
    imapUsername: row.imapUsername!,
    imapPassword: row.imapPassword!,
  }));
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
