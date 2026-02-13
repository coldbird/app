import type { ActionResult } from "@/types";
import type { CustomerStatus } from "@/prisma/enums";
import {
  findAllCustomers,
  findCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
} from "@/repositories/customer.repository";

export async function listCustomers(userId: string): Promise<ActionResult<Awaited<ReturnType<typeof findAllCustomers>>>> {
  const customers = await findAllCustomers(userId);
  return { success: true, data: customers };
}

export async function getCustomer(id: string, userId: string): Promise<ActionResult<Awaited<ReturnType<typeof findCustomerById>>>> {
  const customer = await findCustomerById(id, userId);
  if (!customer) {
    return { success: false, error: "Customer not found." };
  }
  return { success: true, data: customer };
}

export async function addCustomer(
  userId: string,
  data: {
    name: string;
    email: string;
    phone?: string;
    notes?: string;
    primaryDomain?: string;
  },
): Promise<ActionResult> {
  await createCustomer({ userId, ...data });
  return { success: true };
}

export async function editCustomer(
  id: string,
  userId: string,
  data: {
    name?: string;
    email?: string;
    phone?: string;
    notes?: string;
    primaryDomain?: string;
    status?: string;
  },
): Promise<ActionResult> {
  const existing = await findCustomerById(id, userId);
  if (!existing) {
    return { success: false, error: "Customer not found." };
  }
  await updateCustomer(id, userId, { ...data, status: data.status as CustomerStatus });
  return { success: true };
}

export async function removeCustomer(id: string, userId: string): Promise<ActionResult> {
  const existing = await findCustomerById(id, userId);
  if (!existing) {
    return { success: false, error: "Customer not found." };
  }
  await deleteCustomer(id, userId);
  return { success: true };
}
