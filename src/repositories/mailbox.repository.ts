import { prisma } from "@/lib/db";
import type { MailboxProvider, MailboxStatus } from "@/prisma/enums";

/** Shared filter to exclude soft-deleted mailboxes */
const notDeleted = { deletedAt: null } as const;

/** Join filter to scope mailboxes to a user via domain → customer */
function userScope(userId: string) {
  return { domain: { customer: { userId } } } as const;
}

export async function findAllMailboxes(userId: string) {
  return prisma.mailbox.findMany({
    where: { ...notDeleted, ...userScope(userId) },
    include: {
      domain: { select: { id: true, name: true } },
      virtualProfile: { select: { id: true, firstName: true, lastName: true, photoUrl: true } },
      sequencerMailboxes: {
        include: {
          sequencer: { select: { id: true, name: true, type: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function findMailboxesByDomainId(domainId: string, userId: string) {
  return prisma.mailbox.findMany({
    where: { domainId, ...notDeleted, ...userScope(userId) },
    include: {
      domain: { select: { id: true, name: true } },
      virtualProfile: { select: { id: true, firstName: true, lastName: true, photoUrl: true } },
      sequencerMailboxes: {
        include: {
          sequencer: { select: { id: true, name: true, type: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function findMailboxesByProfileId(virtualProfileId: string, userId: string) {
  return prisma.mailbox.findMany({
    where: { virtualProfileId, ...notDeleted, ...userScope(userId) },
    include: {
      domain: { select: { id: true, name: true } },
      virtualProfile: { select: { id: true, firstName: true, lastName: true, photoUrl: true } },
      sequencerMailboxes: {
        include: {
          sequencer: { select: { id: true, name: true, type: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function findMailboxById(id: string, userId: string) {
  return prisma.mailbox.findFirst({
    where: { id, ...notDeleted, ...userScope(userId) },
    include: {
      domain: {
        select: {
          id: true,
          name: true,
          customerId: true,
          customer: { select: { id: true, name: true } },
        },
      },
      virtualProfile: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          photoUrl: true,
          gender: true,
          age: true,
        },
      },
      sequencerMailboxes: {
        include: {
          sequencer: { select: { id: true, name: true, type: true } },
        },
      },
    },
  });
}

/** Global uniqueness check — email addresses are @unique across all users */
export async function findMailboxByEmail(emailAddress: string) {
  return prisma.mailbox.findFirst({ where: { emailAddress, ...notDeleted } });
}

export async function createMailbox(data: {
  emailAddress: string;
  password: string;
  provider: MailboxProvider;
  domainId: string;
  virtualProfileId: string;
  isAdmin?: boolean;
  smtpHost?: string;
  smtpPort?: number;
  smtpUsername?: string;
  smtpPassword?: string;
}) {
  return prisma.mailbox.create({ data });
}

export async function updateMailboxStatus(id: string, status: MailboxStatus) {
  return prisma.mailbox.update({ where: { id }, data: { status } });
}

export async function updateMailboxPassword(id: string, password: string) {
  return prisma.mailbox.update({ where: { id }, data: { password } });
}

export async function deleteMailbox(id: string) {
  return prisma.mailbox.update({ where: { id }, data: { deletedAt: new Date() } });
}

export async function bulkUpdateMailboxStatus(ids: string[], status: MailboxStatus) {
  return prisma.mailbox.updateMany({
    where: { id: { in: ids } },
    data: { status },
  });
}

export async function countMailboxes(userId: string) {
  return prisma.mailbox.count({ where: { ...notDeleted, ...userScope(userId) } });
}

export async function countMailboxesByStatus(userId: string, status: MailboxStatus) {
  return prisma.mailbox.count({ where: { status, ...notDeleted, ...userScope(userId) } });
}

export async function countMailboxesByProvider(userId: string, provider: MailboxProvider) {
  return prisma.mailbox.count({ where: { provider, ...notDeleted, ...userScope(userId) } });
}
