import { prisma } from "@/lib/db";
import type { MailboxStatus, MailboxProvider } from "@/prisma/enums";
import type { Prisma } from "@/prisma/client";

const ADMIN_PAGE_SIZE = 20;

// ─── Shared where clause for active-NS mailboxes ──────────────────────────

interface AdminMailboxFilters {
  readonly statuses?: readonly string[];
  readonly providers?: readonly string[];
  readonly confirmed?: boolean | undefined;
  readonly isAdmin?: boolean | undefined;
  readonly search?: string;
  readonly domainId?: string;
}

function buildAdminMailboxWhere(filters: AdminMailboxFilters): Prisma.MailboxWhereInput {
  const where: Prisma.MailboxWhereInput = {
    domain: { nameserverStatus: "ACTIVE", deletedAt: null },
    deletedAt: null,
  };

  if (filters.statuses && filters.statuses.length > 0) {
    where.status = { in: filters.statuses as MailboxStatus[] };
  }

  if (filters.providers && filters.providers.length > 0) {
    where.provider = { in: filters.providers as MailboxProvider[] };
  }

  if (filters.confirmed !== undefined) {
    where.adminConfirmed = filters.confirmed;
  }

  if (filters.isAdmin !== undefined) {
    where.isAdmin = filters.isAdmin;
  }

  if (filters.domainId) {
    where.domainId = filters.domainId;
  }

  if (filters.search) {
    const term = filters.search;
    where.OR = [
      { emailAddress: { contains: term, mode: "insensitive" } },
      { domain: { name: { contains: term, mode: "insensitive" } } },
      { virtualProfile: { firstName: { contains: term, mode: "insensitive" } } },
      { virtualProfile: { lastName: { contains: term, mode: "insensitive" } } },
    ];
  }

  return where;
}

const ADMIN_MAILBOX_INCLUDE = {
  domain: { select: { id: true, name: true, nameserverStatus: true, cloudflareZoneId: true } },
  virtualProfile: {
    select: { id: true, firstName: true, lastName: true, photoUrl: true },
  },
  sequencerMailboxes: {
    include: {
      sequencer: { select: { id: true, name: true, type: true } },
    },
  },
} as const;

/**
 * Find all sequencers (admin-level, unscoped — no user filter).
 */
export async function findAllSequencersAdmin() {
  return prisma.sequencer.findMany({
    include: {
      customer: { select: { id: true, name: true } },
      _count: { select: { sequencerMailboxes: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

/**
 * Resolve the userId for a given customer ID (admin helper).
 */
export async function findUserIdByCustomerId(customerId: string): Promise<string | null> {
  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    select: { userId: true },
  });
  return customer?.userId ?? null;
}

/**
 * Find all mailboxes whose domain nameserverStatus is ACTIVE.
 * Includes domain, profile, and sequencer link data.
 */
export async function findMailboxesWithActiveNs(filters?: AdminMailboxFilters) {
  const where = buildAdminMailboxWhere(filters ?? {});
  return prisma.mailbox.findMany({
    where,
    include: ADMIN_MAILBOX_INCLUDE,
    orderBy: { createdAt: "desc" },
  });
}

/**
 * Paginated mailbox listing with server-side search, status, and domain filters.
 */
export async function findAdminMailboxesPaginated(
  filters: AdminMailboxFilters & { page?: number },
) {
  const page = Math.max(1, filters.page ?? 1);
  const where = buildAdminMailboxWhere(filters);

  const [items, total] = await Promise.all([
    prisma.mailbox.findMany({
      where,
      include: ADMIN_MAILBOX_INCLUDE,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
    }),
    prisma.mailbox.count({ where }),
  ]);

  return { items, total, page, pageSize: ADMIN_PAGE_SIZE };
}

/**
 * Count mailboxes grouped by status for filter pills.
 * Applies search + domain filters but NOT status, so counts remain accurate across tabs.
 */
export async function countAdminMailboxesByStatus(
  filters: Omit<AdminMailboxFilters, "statuses">,
): Promise<Record<string, number>> {
  const where = buildAdminMailboxWhere({ ...filters, statuses: undefined });
  const groups = await prisma.mailbox.groupBy({
    by: ["status"],
    where,
    _count: { status: true },
  });
  const counts: Record<string, number> = {};
  for (const g of groups) {
    counts[g.status] = g._count.status;
  }
  return counts;
}

/**
 * All domains with active NS — lightweight list for the domain filter combobox.
 */
export async function findAdminDomainsForFilter() {
  return prisma.domain.findMany({
    where: { nameserverStatus: "ACTIVE", deletedAt: null },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}

/**
 * Find a single mailbox by ID with all admin-relevant fields.
 */
export async function findAdminMailboxById(id: string) {
  return prisma.mailbox.findFirst({
    where: { id, deletedAt: null },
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
      oauthAccessToken: true,
      oauthRefreshToken: true,
      oauthTokenExpiresAt: true,
      connectionError: true,
      lastConnectionCheck: true,
      senderUsernameCreated: true,
      createdAt: true,
      updatedAt: true,
      domainId: true,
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
 * Update the status of a mailbox (admin-level, no user scope).
 */
export async function updateMailboxStatusAdmin(id: string, status: string) {
  return prisma.mailbox.update({ where: { id }, data: { status: status as MailboxStatus } });
}

/**
 * Rename a mailbox email address (used by ARM-safe enforcement before Azure provisioning).
 */
export async function updateMailboxEmailAddress(id: string, emailAddress: string) {
  return prisma.mailbox.update({ where: { id }, data: { emailAddress } });
}

/**
 * Mark a mailbox's Azure MailFrom (sender username) as registered.
 */
export async function markMailboxSenderUsernameCreated(id: string) {
  return prisma.mailbox.update({
    where: { id },
    data: { senderUsernameCreated: true },
  });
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
 * Update the login password for a mailbox (admin-level, no user scope).
 */
export async function updateMailboxPasswordAdmin(id: string, password: string) {
  return prisma.mailbox.update({
    where: { id },
    data: { password },
  });
}

/**
 * Update the provider for a mailbox (admin-level, no user scope).
 */
export async function updateMailboxProviderAdmin(
  id: string,
  provider: string,
  serverConfig: {
    smtpHost: string;
    smtpPort: number;
    smtpUsername: string;
    smtpPassword: string | null;
    imapHost: string;
    imapPort: number;
    imapUsername: string;
    imapPassword: string | null;
  },
) {
  return prisma.mailbox.update({
    where: { id },
    data: { provider: provider as MailboxProvider, ...serverConfig },
  });
}

/**
 * Save Microsoft 365 OAuth tokens for a mailbox.
 */
export async function saveMailboxOAuthTokens(
  id: string,
  tokens: { accessToken: string; refreshToken: string; expiresAt: Date },
): Promise<void> {
  await prisma.mailbox.update({
    where: { id },
    data: {
      oauthAccessToken: tokens.accessToken,
      oauthRefreshToken: tokens.refreshToken,
      oauthTokenExpiresAt: tokens.expiresAt,
    },
  });
}

/**
 * Clear all stored OAuth tokens for a mailbox (disconnect).
 */
export async function clearMailboxOAuthTokens(id: string): Promise<void> {
  await prisma.mailbox.update({
    where: { id },
    data: {
      oauthAccessToken: null,
      oauthRefreshToken: null,
      oauthTokenExpiresAt: null,
    },
  });
}

/**
 * Fetch only the OAuth token fields for a mailbox (lightweight for auto-refresh checks).
 */
export async function findMailboxOAuthFields(id: string) {
  return prisma.mailbox.findFirst({
    where: { id, deletedAt: null },
    select: {
      oauthAccessToken: true,
      oauthRefreshToken: true,
      oauthTokenExpiresAt: true,
    },
  });
}

/**
 * Toggle the isAdmin flag on a mailbox.
 */
export async function toggleMailboxIsAdmin(id: string, isAdmin: boolean) {
  return prisma.mailbox.update({
    where: { id },
    data: { isAdmin },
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
      status: "ACTIVE" as const,
      ...serverConfig,
    },
  });
}

// ─── Soft-deleted (trash) queries ──────────────────────────────────────────

/**
 * Find all soft-deleted domains with customer info.
 */
export async function findDeletedDomains() {
  return prisma.domain.findMany({
    where: { deletedAt: { not: null } },
    include: {
      customer: { select: { id: true, name: true } },
      _count: { select: { mailboxes: true } },
    },
    orderBy: { deletedAt: "desc" },
  });
}

/**
 * Find all soft-deleted mailboxes with domain & profile info.
 */
export async function findDeletedMailboxes() {
  return prisma.mailbox.findMany({
    where: { deletedAt: { not: null } },
    include: {
      domain: { select: { id: true, name: true } },
      virtualProfile: { select: { id: true, firstName: true, lastName: true } },
    },
    orderBy: { deletedAt: "desc" },
  });
}

/**
 * Permanently delete a domain (hard delete).
 */
export async function hardDeleteDomain(id: string) {
  return prisma.domain.delete({ where: { id } });
}

/**
 * Permanently delete a mailbox (hard delete).
 */
export async function hardDeleteMailbox(id: string) {
  return prisma.mailbox.delete({ where: { id } });
}

/**
 * Restore a soft-deleted domain.
 */
export async function restoreDomain(id: string) {
  return prisma.domain.update({ where: { id }, data: { deletedAt: null } });
}

/**
 * Restore a soft-deleted mailbox.
 */
export async function restoreMailbox(id: string) {
  return prisma.mailbox.update({ where: { id }, data: { deletedAt: null } });
}

// ─── User management queries ────────────────────────────────────────────────

export interface AdminUserRow {
  readonly id: string;
  readonly name: string | null;
  readonly email: string;
  readonly emailVerified: Date | null;
  readonly createdAt: Date;
  readonly onboardingCompletedAt: Date | null;
  readonly phone: string | null;
  readonly phoneVerified: boolean;
  readonly whatsappConsent: boolean;
  readonly customerCount: number;
  readonly domainCount: number;
  readonly mailboxCount: number;
  readonly labels: LabelItem[];
}

/**
 * Paginated list of all platform users with resource counts.
 * Supports optional search by name or email.
 */
export async function findAdminUsersPaginated(
  filters: { readonly search?: string; readonly page?: number } = {},
) {
  const page = Math.max(1, filters.page ?? 1);
  const term = filters.search?.trim() ? `%${filters.search.trim()}%` : "%";
  const offset = (page - 1) * ADMIN_PAGE_SIZE;

  const rows = await prisma.$queryRaw<AdminUserRow[]>`
    SELECT
      u.id,
      u.name,
      u.email,
      u."emailVerified",
      u."createdAt",
      uo."completedAt" AS "onboardingCompletedAt",
      uo.phone,
      COALESCE(uo."phoneVerified", false) AS "phoneVerified",
      COALESCE(uo."whatsappConsent", false) AS "whatsappConsent",
      COUNT(DISTINCT c.id)::int AS "customerCount",
      COUNT(DISTINCT d.id)::int AS "domainCount",
      COUNT(DISTINCT m.id)::int AS "mailboxCount",
      COALESCE(
        json_agg(DISTINCT jsonb_build_object('id', l.id, 'name', l.name, 'color', l.color))
        FILTER (WHERE l.id IS NOT NULL),
        '[]'::json
      ) AS labels
    FROM "User" u
    LEFT JOIN "UserOnboarding" uo ON uo."userId" = u.id
    LEFT JOIN "Customer" c ON c."userId" = u.id
    LEFT JOIN "Domain" d ON d."customerId" = c.id AND d."deletedAt" IS NULL
    LEFT JOIN "Mailbox" m ON m."domainId" = d.id AND m."deletedAt" IS NULL
    LEFT JOIN "UserLabel" ul ON ul."userId" = u.id
    LEFT JOIN "Label" l ON l.id = ul."labelId"
    WHERE (u.email ILIKE ${term} OR COALESCE(u.name, '') ILIKE ${term})
    GROUP BY u.id, uo."completedAt", uo.phone, uo."phoneVerified", uo."whatsappConsent"
    ORDER BY u."createdAt" DESC
    LIMIT ${ADMIN_PAGE_SIZE} OFFSET ${offset}
  `;

  const [countResult] = await prisma.$queryRaw<[{ total: number }]>`
    SELECT COUNT(*)::int AS total
    FROM "User" u
    WHERE (u.email ILIKE ${term} OR COALESCE(u.name, '') ILIKE ${term})
  `;

  return { items: rows, total: countResult.total, page, pageSize: ADMIN_PAGE_SIZE };
}

// ─── Impersonation tokens ────────────────────────────────────────────────────

const IMPERSONATION_TTL_MS = 60 * 1000; // 60 seconds

/**
 * Create a one-time impersonation token for a user (60-second TTL).
 */
export async function createImpersonationToken(userId: string): Promise<string> {
  const { randomBytes } = await import("crypto");
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + IMPERSONATION_TTL_MS);

  await prisma.impersonationToken.create({ data: { userId, token, expiresAt } });

  return token;
}

/**
 * Consume an impersonation token — validates, deletes, and returns the user.
 * Returns null if the token is unknown or expired.
 */
export async function consumeImpersonationToken(
  token: string,
): Promise<{ id: string; email: string; name: string | null } | null> {
  const record = await prisma.impersonationToken.findUnique({
    where: { token },
    include: { user: { select: { id: true, email: true, name: true } } },
  });

  // Always delete so tokens can't be replayed even if expired
  if (record) {
    await prisma.impersonationToken.delete({ where: { token } });
  }

  if (!record || record.expiresAt < new Date()) {
    return null;
  }

  return record.user;
}

// ─── Labels ──────────────────────────────────────────────────────────────────

export interface LabelItem {
  readonly id: string;
  readonly name: string;
  readonly color: string;
}

export async function findAllLabels(): Promise<LabelItem[]> {
  return prisma.label.findMany({
    select: { id: true, name: true, color: true },
    orderBy: { name: "asc" },
  });
}

export async function findUserLabels(userId: string): Promise<LabelItem[]> {
  const rows = await prisma.userLabel.findMany({
    where: { userId },
    select: { label: { select: { id: true, name: true, color: true } } },
    orderBy: { label: { name: "asc" } },
  });
  return rows.map((r) => r.label);
}

export async function createLabel(name: string, color: string): Promise<LabelItem> {
  return prisma.label.create({
    data: { name: name.trim(), color },
    select: { id: true, name: true, color: true },
  });
}

export async function assignLabelToUser(userId: string, labelId: string): Promise<void> {
  await prisma.userLabel.upsert({
    where: { userId_labelId: { userId, labelId } },
    create: { userId, labelId },
    update: {},
  });
}

export async function removeLabelFromUser(userId: string, labelId: string): Promise<void> {
  await prisma.userLabel.deleteMany({ where: { userId, labelId } });
}

// ─── Admin Notes ─────────────────────────────────────────────────────────────

export interface AdminNoteItem {
  readonly id: string;
  readonly content: string;
  readonly createdAt: Date;
}

export async function findUserAdminNotes(userId: string): Promise<AdminNoteItem[]> {
  return prisma.adminNote.findMany({
    where: { userId },
    select: { id: true, content: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function createAdminNote(userId: string, content: string): Promise<AdminNoteItem> {
  return prisma.adminNote.create({
    data: { userId, content: content.trim() },
    select: { id: true, content: true, createdAt: true },
  });
}

export async function deleteAdminNote(noteId: string): Promise<void> {
  await prisma.adminNote.delete({ where: { id: noteId } });
}

// ─── Admin overrides on UserOnboarding ──────────────────────────────────────

export async function adminSetPhoneVerified(
  userId: string,
  value: boolean,
): Promise<void> {
  await prisma.userOnboarding.upsert({
    where: { userId },
    update: { phoneVerified: value },
    create: { userId, phoneVerified: value },
  });
}

export async function adminSetWhatsappConsent(
  userId: string,
  value: boolean,
): Promise<void> {
  await prisma.userOnboarding.upsert({
    where: { userId },
    update: { whatsappConsent: value },
    create: { userId, whatsappConsent: value },
  });
}
