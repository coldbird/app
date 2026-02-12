import { prisma } from "@/lib/db";

export async function findAllMailboxes() {
  return prisma.mailbox.findMany({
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
    where: { domainId },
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
    where: { virtualProfileId },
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
  return prisma.mailbox.findUnique({
    where: { id },
    include: {
      domain: { select: { id: true, name: true } },
      virtualProfile: { select: { id: true, firstName: true, lastName: true, photoUrl: true } },
      sequencerMailboxes: {
        include: {
          sequencer: { select: { id: true, name: true, type: true } },
        },
      },
    },
  });
}

export async function findMailboxByEmail(emailAddress: string) {
  return prisma.mailbox.findUnique({ where: { emailAddress } });
}

export async function createMailbox(data: {
  emailAddress: string;
  password: string;
  provider: string;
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

export async function updateMailboxStatus(id: string, status: string) {
  return prisma.mailbox.update({ where: { id }, data: { status } });
}

export async function deleteMailbox(id: string) {
  return prisma.mailbox.delete({ where: { id } });
}

export async function bulkUpdateMailboxStatus(ids: string[], status: string) {
  return prisma.mailbox.updateMany({
    where: { id: { in: ids } },
    data: { status },
  });
}

export async function countMailboxes() {
  return prisma.mailbox.count();
}

export async function countMailboxesByStatus(status: string) {
  return prisma.mailbox.count({ where: { status } });
}

export async function countMailboxesByProvider(provider: string) {
  return prisma.mailbox.count({ where: { provider } });
}
