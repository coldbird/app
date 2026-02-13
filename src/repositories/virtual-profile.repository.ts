import { prisma } from "@/lib/db";
import type { Gender } from "@/prisma/enums";

export async function findAllVirtualProfiles(userId: string) {
  return prisma.virtualProfile.findMany({
    where: { customer: { userId } },
    include: {
      customer: { select: { id: true, name: true } },
      _count: { select: { mailboxes: { where: { deletedAt: null } } } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function findVirtualProfilesByCustomerId(customerId: string, userId: string) {
  return prisma.virtualProfile.findMany({
    where: { customerId, customer: { userId } },
    include: { _count: { select: { mailboxes: { where: { deletedAt: null } } } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function findVirtualProfileById(id: string, userId: string) {
  return prisma.virtualProfile.findFirst({
    where: { id, customer: { userId } },
    include: {
      customer: { select: { id: true, name: true } },
      _count: { select: { mailboxes: { where: { deletedAt: null } } } },
    },
  });
}

export async function createVirtualProfile(data: {
  firstName: string;
  lastName: string;
  photoUrl?: string;
  gender?: Gender | null;
  age?: number;
  customerId: string;
}) {
  return prisma.virtualProfile.create({ data });
}

export async function updateVirtualProfile(
  id: string,
  data: {
    firstName?: string;
    lastName?: string;
    photoUrl?: string;
    gender?: Gender | null;
    age?: number;
  },
) {
  return prisma.virtualProfile.update({ where: { id }, data });
}

export async function deleteVirtualProfile(id: string) {
  return prisma.virtualProfile.delete({ where: { id } });
}

export async function countVirtualProfiles(userId: string) {
  return prisma.virtualProfile.count({ where: { customer: { userId } } });
}
