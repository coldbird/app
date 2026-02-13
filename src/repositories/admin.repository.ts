import { prisma } from "@/lib/db";

/**
 * Find all mailboxes whose domain nameserverStatus is ACTIVE.
 * Includes domain, profile, and sequencer link data.
 */
export async function findMailboxesWithActiveNs(statusFilter?: string) {
  const where: Record<string, unknown> = {
    domain: { nameserverStatus: "ACTIVE", deletedAt: null },
  };
  if (statusFilter && statusFilter !== "ALL") {
    where.status = statusFilter;
  }
  return prisma.mailbox.findMany({
    where,
    include: {
      domain: { select: { id: true, name: true, nameserverStatus: true, cloudflareZoneId: true } },
      virtualProfile: {
        select: { id: true, firstName: true, lastName: true, photoUrl: true },
      },
      sequencerMailboxes: {
        include: {
          sequencer: { select: { id: true, name: true, type: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

/**
 * Find a single mailbox by ID with all admin-relevant fields.
 */
export async function findAdminMailboxById(id: string) {
  return prisma.mailbox.findUnique({
    where: { id },
    select: {
      id: true,
      emailAddress: true,
      password: true,
      provider: true,
      status: true,
      isAdmin: true,
      appPassword: true,
      totpSecret: true,
      smtpHost: true,
      smtpPort: true,
      smtpUsername: true,
      smtpPassword: true,
      imapHost: true,
      imapPort: true,
      imapUsername: true,
      imapPassword: true,
      adminNotes: true,
      adminConfirmed: true,
      adminConfirmedAt: true,
      createdAt: true,
      updatedAt: true,
      domain: { select: { id: true, name: true, nameserverStatus: true, customerId: true, cloudflareZoneId: true } },
      virtualProfile: {
        select: { id: true, firstName: true, lastName: true, photoUrl: true },
      },
      sequencerMailboxes: {
        include: {
          sequencer: { select: { id: true, name: true, type: true } },
        },
      },
    },
  });
}

/**
 * Update mailbox with admin-specific fields.
 */
export async function updateMailboxAdminFields(
  id: string,
  data: {
    appPassword?: string | null;
    totpSecret?: string | null;
    smtpHost?: string | null;
    smtpPort?: number | null;
    smtpUsername?: string | null;
    smtpPassword?: string | null;
    imapHost?: string | null;
    imapPort?: number | null;
    imapUsername?: string | null;
    imapPassword?: string | null;
    adminNotes?: string | null;
  },
) {
  return prisma.mailbox.update({ where: { id }, data });
}

/**
 * Save only the TOTP secret for a mailbox (independent save).
 */
export async function saveMailboxTotpSecret(id: string, totpSecret: string | null) {
  return prisma.mailbox.update({
    where: { id },
    data: { totpSecret },
  });
}

/**
 * Save only the app password for a mailbox (independent save).
 */
export async function saveMailboxAppPassword(id: string, appPassword: string | null) {
  return prisma.mailbox.update({
    where: { id },
    data: { appPassword },
  });
}

/**
 * Auto-populate server credentials and mark as admin-confirmed.
 */
export async function confirmMailboxAdmin(
  id: string,
  serverConfig: {
    smtpHost: string;
    smtpPort: number;
    smtpUsername: string;
    smtpPassword: string;
    imapHost: string;
    imapPort: number;
    imapUsername: string;
    imapPassword: string;
  },
) {
  return prisma.mailbox.update({
    where: { id },
    data: {
      adminConfirmed: true,
      adminConfirmedAt: new Date(),
      status: "ACTIVE",
      ...serverConfig,
    },
  });
}
