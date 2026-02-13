import { prisma } from "@/lib/db";
import type { MailboxProvider, MailboxStatus } from "@/prisma/enums";

/** Shared filter to exclude soft-deleted mailboxes */
const notDeleted = { deletedAt: null } as const;

export async function findAllMailboxes() {
  return prisma.mailbox.findMany({
    where: notDeleted,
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

export async function findMailboxesByDomainId(domainId: string) {
  return prisma.mailbox.findMany({
    where: { domainId, ...notDeleted },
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

export async function findMailboxesByProfileId(virtualProfileId: string) {
  return prisma.mailbox.findMany({
    where: { virtualProfileId, ...notDeleted },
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

export async function findMailboxById(id: string) {
  return prisma.mailbox.findFirst({
    where: { id, ...notDeleted },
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

export async function deleteMailbox(id: string) {
  return prisma.mailbox.update({ where: { id }, data: { deletedAt: new Date() } });
}

export async function bulkUpdateMailboxStatus(ids: string[], status: MailboxStatus) {
  return prisma.mailbox.updateMany({
    where: { id: { in: ids } },
    data: { status },
  });
}

export async function countMailboxes() {
  return prisma.mailbox.count({ where: notDeleted });
}

export async function countMailboxesByStatus(status: MailboxStatus) {
  return prisma.mailbox.count({ where: { status, ...notDeleted } });
}

export async function countMailboxesByProvider(provider: MailboxProvider) {
  return prisma.mailbox.count({ where: { provider, ...notDeleted } });
}
