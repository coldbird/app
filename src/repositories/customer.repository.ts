import { prisma } from "@/lib/db";
import type { CustomerStatus } from "@/prisma/enums";

export async function findAllCustomers(userId: string) {
  return prisma.customer.findMany({
    where: { userId },
    include: {
      _count: { select: { domains: { where: { deletedAt: null } }, virtualProfiles: true } },
      domains: {
        where: { deletedAt: null },
        select: {
          _count: { select: { mailboxes: { where: { deletedAt: null } } } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function findCustomerById(id: string, userId: string) {
  return prisma.customer.findFirst({
    where: { id, userId },
    include: {
      domains: {
        where: { deletedAt: null },
        include: {
          _count: { select: { mailboxes: { where: { deletedAt: null } } } },
          mailboxes: {
            where: { deletedAt: null },
            include: {
              virtualProfile: { select: { id: true, firstName: true, lastName: true, photoUrl: true } },
              sequencerMailboxes: { include: { sequencer: { select: { id: true, name: true, type: true } } } },
            },
            orderBy: { createdAt: "desc" },
          },
        },
        orderBy: { createdAt: "desc" },
      },
      virtualProfiles: {
        include: { _count: { select: { mailboxes: { where: { deletedAt: null } } } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });
}

export async function createCustomer(data: {
  userId: string;
  name: string;
  email?: string;
  phone?: string;
  notes?: string;
  primaryDomain?: string;
}) {
  return prisma.customer.create({ data });
}

export async function updateCustomer(
  id: string,
  userId: string,
  data: {
    name?: string;
    email?: string;
    phone?: string;
    notes?: string;
    primaryDomain?: string;
    status?: CustomerStatus;
  },
) {
  return prisma.customer.updateMany({ where: { id, userId }, data });
}

export async function deleteCustomer(id: string, userId: string) {
  return prisma.customer.deleteMany({ where: { id, userId } });
}

export async function findCustomerByPrimaryDomain(primaryDomain: string, excludeId?: string) {
  return prisma.customer.findFirst({
    where: {
      primaryDomain,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true },
  });
}

export async function countCustomers(userId: string) {
  return prisma.customer.count({ where: { userId } });
}

export async function countCustomersByStatus(userId: string, status: CustomerStatus) {
  return prisma.customer.count({ where: { userId, status } });
}
