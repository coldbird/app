import { prisma } from "@/lib/db";
import type { CustomerStatus } from "@/prisma/enums";

export async function findAllCustomers() {
  return prisma.customer.findMany({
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

export async function findCustomerById(id: string) {
  return prisma.customer.findUnique({
    where: { id },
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
  name: string;
  email: string;
  phone?: string;
  notes?: string;
  primaryDomain?: string;
}) {
  return prisma.customer.create({ data });
}

export async function updateCustomer(
  id: string,
  data: {
    name?: string;
    email?: string;
    phone?: string;
    notes?: string;
    primaryDomain?: string;
    status?: CustomerStatus;
  },
) {
  return prisma.customer.update({ where: { id }, data });
}

export async function deleteCustomer(id: string) {
  return prisma.customer.delete({ where: { id } });
}

export async function countCustomers() {
  return prisma.customer.count();
}

export async function countCustomersByStatus(status: CustomerStatus) {
  return prisma.customer.count({ where: { status } });
}
