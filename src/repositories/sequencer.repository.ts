import { prisma } from "@/lib/db";
import type {
  HealthStatus,
  LinkMethod,
  SequencerStatus,
  SequencerType,
  WarmupStatus,
} from "@/prisma/enums";

// ─── Sequencer CRUD ─────────────────────────────────────────────────────────

export async function findAllSequencers(userId: string) {
  return prisma.sequencer.findMany({
    where: { userId },
    include: {
      customer: { select: { id: true, name: true } },
      _count: { select: { sequencerMailboxes: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function findSequencerById(id: string, userId: string) {
  return prisma.sequencer.findFirst({
    where: { id, userId },
    include: {
      customer: { select: { id: true, name: true } },
      _count: { select: { sequencerMailboxes: true } },
    },
  });
}

export async function findSequencersByCustomerId(customerId: string, userId: string) {
  return prisma.sequencer.findMany({
    where: { customerId, userId },
    include: { _count: { select: { sequencerMailboxes: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function findGlobalSequencers(userId: string) {
  return prisma.sequencer.findMany({
    where: { userId, isGlobal: true, status: "ACTIVE" as const },
    orderBy: { createdAt: "desc" },
  });
}

export async function findActiveSequencersForCustomer(customerId: string, userId: string) {
  return prisma.sequencer.findMany({
    where: { customerId, userId, status: "ACTIVE" as const },
    orderBy: { createdAt: "desc" },
  });
}

export async function createSequencer(data: {
  userId: string;
  name: string;
  type: SequencerType;
  apiKey: string;
  isGlobal: boolean;
  customerId?: string;
  defaultDomain?: string;
  status?: SequencerStatus;
  lastValidatedAt?: Date;
}) {
  return prisma.sequencer.create({ data });
}

export async function updateSequencer(
  id: string,
  data: {
    name?: string;
    apiKey?: string;
    isGlobal?: boolean;
    customerId?: string | null;
    defaultDomain?: string | null;
    status?: SequencerStatus;
    lastValidatedAt?: Date;
    webhookId?: string | null;
  },
) {
  return prisma.sequencer.update({ where: { id }, data });
}

export async function deleteSequencer(id: string) {
  return prisma.sequencer.delete({ where: { id } });
}

// ─── SequencerMailbox (join table) ──────────────────────────────────────────

export async function findSequencerMailbox(sequencerId: string, mailboxId: string) {
  return prisma.sequencerMailbox.findUnique({
    where: { sequencerId_mailboxId: { sequencerId, mailboxId } },
  });
}

export async function findSequencerMailboxesByMailbox(mailboxId: string) {
  return prisma.sequencerMailbox.findMany({
    where: { mailboxId },
    include: {
      sequencer: { select: { id: true, name: true, type: true, apiKey: true } },
    },
  });
}

export async function findSequencerMailboxesBySequencer(sequencerId: string) {
  return prisma.sequencerMailbox.findMany({
    where: { sequencerId },
    include: {
      mailbox: {
        select: {
          id: true,
          emailAddress: true,
          virtualProfile: { select: { firstName: true, lastName: true } },
        },
      },
    },
  });
}

export async function createSequencerMailbox(data: {
  sequencerId: string;
  mailboxId: string;
  linkMethod: LinkMethod;
  providerAccountId?: string;
  warmupStatus?: WarmupStatus;
  warmupStartedAt?: Date;
}) {
  return prisma.sequencerMailbox.create({ data });
}

export async function updateSequencerMailboxStatus(
  id: string,
  warmupStatus: WarmupStatus,
  warmupStartedAt?: Date,
) {
  return prisma.sequencerMailbox.update({
    where: { id },
    data: { warmupStatus, ...(warmupStartedAt ? { warmupStartedAt } : {}) },
  });
}

export async function deleteSequencerMailbox(id: string) {
  return prisma.sequencerMailbox.delete({ where: { id } });
}

export async function deleteSequencerMailboxByPair(sequencerId: string, mailboxId: string) {
  return prisma.sequencerMailbox.delete({
    where: { sequencerId_mailboxId: { sequencerId, mailboxId } },
  });
}

// ─── Health Tracking ────────────────────────────────────────────────────────

export async function updateSequencerMailboxHealth(
  id: string,
  healthStatus: HealthStatus,
  healthReason?: string | null,
) {
  return prisma.sequencerMailbox.update({
    where: { id },
    data: { healthStatus, healthReason, healthCheckedAt: new Date() },
  });
}

/**
 * Find a SequencerMailbox by its providerAccountId (email on Instantly).
 * Used by webhook handler to locate the row for a given provider account.
 */
export async function findSequencerMailboxByProviderAccountId(providerAccountId: string) {
  return prisma.sequencerMailbox.findFirst({
    where: { providerAccountId },
    include: {
      sequencer: { select: { id: true, name: true, type: true, apiKey: true } },
      mailbox: {
        select: {
          id: true,
          emailAddress: true,
          status: true,
          domainId: true,
          domain: { select: { id: true, name: true } },
          virtualProfile: { select: { firstName: true, lastName: true } },
        },
      },
    },
  });
}

/**
 * Count distinct mailboxes connected to sequencers with a given warmup status.
 * Used by dashboard to show warming / paused / warmed counts.
 */
export async function countMailboxesByWarmupStatus(userId: string, warmupStatus: WarmupStatus) {
  return prisma.sequencerMailbox.count({
    where: {
      warmupStatus,
      mailbox: { deletedAt: null, domain: { deletedAt: null, customer: { userId } } },
    },
  });
}

/** Find all sequencers that have a specific webhookId */
export async function findSequencerByWebhookId(webhookId: string) {
  return prisma.sequencer.findFirst({ where: { webhookId } });
}

/** Find sequencer by type and apiKey */
export async function findSequencerByTypeAndApiKey(type: SequencerType, apiKey: string) {
  return prisma.sequencer.findFirst({ where: { type, apiKey } });
}
