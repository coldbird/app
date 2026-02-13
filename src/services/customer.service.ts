import type { ActionResult } from "@/types";
import type { CustomerStatus } from "@/prisma/enums";
import {
  findAllCustomers,
  findCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
} from "@/repositories/customer.repository";

export async function listCustomers(): Promise<ActionResult<Awaited<ReturnType<typeof findAllCustomers>>>> {
  const customers = await findAllCustomers();
  return { success: true, data: customers };
}

export async function getCustomer(id: string): Promise<ActionResult<Awaited<ReturnType<typeof findCustomerById>>>> {
  const customer = await findCustomerById(id);
  if (!customer) {
    return { success: false, error: "Customer not found." };
  }
  return { success: true, data: customer };
}

export async function addCustomer(data: {
  name: string;
  email: string;
  phone?: string;
  notes?: string;
  primaryDomain?: string;
}): Promise<ActionResult> {
  await createCustomer(data);
  return { success: true };
}

export async function editCustomer(
  id: string,
  data: {
    name?: string;
    email?: string;
    phone?: string;
    notes?: string;
    primaryDomain?: string;
    status?: string;
  },
): Promise<ActionResult> {
  const existing = await findCustomerById(id);
  if (!existing) {
    return { success: false, error: "Customer not found." };
  }
  await updateCustomer(id, { ...data, status: data.status as CustomerStatus });
  return { success: true };
}

export async function removeCustomer(id: string): Promise<ActionResult> {
  const existing = await findCustomerById(id);
  if (!existing) {
    return { success: false, error: "Customer not found." };
  }
  await deleteCustomer(id);
  return { success: true };
}
