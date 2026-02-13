import { prisma } from "@/lib/db";

export async function findAllVirtualProfiles() {
  return prisma.virtualProfile.findMany({
    include: {
      customer: { select: { id: true, name: true } },
      _count: { select: { mailboxes: { where: { deletedAt: null } } } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function findVirtualProfilesByCustomerId(customerId: string) {
  return prisma.virtualProfile.findMany({
    where: { customerId },
    include: { _count: { select: { mailboxes: { where: { deletedAt: null } } } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function findVirtualProfileById(id: string) {
  return prisma.virtualProfile.findUnique({
    where: { id },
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
  gender?: string;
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
    gender?: string;
    age?: number;
  },
) {
  return prisma.virtualProfile.update({ where: { id }, data });
}

export async function deleteVirtualProfile(id: string) {
  return prisma.virtualProfile.delete({ where: { id } });
}

export async function countVirtualProfiles() {
  return prisma.virtualProfile.count();
}
