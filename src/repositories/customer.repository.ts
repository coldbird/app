import { prisma } from "@/lib/db";

export async function findAllCustomers() {
  return prisma.customer.findMany({
    include: {
      _count: { select: { domains: true, virtualProfiles: true } },
      domains: {
        select: {
          _count: { select: { mailboxes: true } },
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
        include: {
          _count: { select: { mailboxes: true } },
          mailboxes: {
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
        include: { _count: { select: { mailboxes: true } } },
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
    status?: string;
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

export async function countCustomersByStatus(status: string) {
  return prisma.customer.count({ where: { status } });
}
