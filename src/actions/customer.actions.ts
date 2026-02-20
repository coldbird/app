"use server";

import type { ActionResult } from "@/types";
import {
  createCustomerSchema,
  updateCustomerSchema,
} from "@/lib/validators/customer";
import {
  listCustomers,
  getCustomer,
  addCustomer,
  editCustomer,
  removeCustomer,
} from "@/services/customer.service";
import { withAuth, withAuthValidation } from "@/actions/helpers";

export async function listCustomersAction(): Promise<ActionResult<unknown>> {
  return withAuth((userId) => listCustomers(userId));
}

export async function getCustomerAction(id: string): Promise<ActionResult<unknown>> {
  return withAuth((userId) => getCustomer(id, userId));
}

export async function createCustomerAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    name: formData.get("name"),
    email: formData.get("email") ?? undefined,
    phone: formData.get("phone") ?? undefined,
    primaryDomain: formData.get("primaryDomain"),
    notes: formData.get("notes") ?? undefined,
  };

  return withAuthValidation(createCustomerSchema, raw, (data, userId) =>
    addCustomer(userId, {
      name: data.name,
      email: data.email || undefined,
      phone: data.phone || undefined,
      primaryDomain: data.primaryDomain || undefined,
      notes: data.notes || undefined,
    }),
  );
}

export async function updateCustomerAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    id: formData.get("id"),
    name: formData.get("name"),
    email: formData.get("email") ?? undefined,
    phone: formData.get("phone") ?? undefined,
    primaryDomain: formData.get("primaryDomain") ?? undefined,
    notes: formData.get("notes") ?? undefined,
    status: formData.get("status"),
  };

  return withAuthValidation(updateCustomerSchema, raw, (data, userId) =>
    editCustomer(data.id, userId, {
      name: data.name,
      email: data.email,
      phone: data.phone || undefined,
      primaryDomain: data.primaryDomain || undefined,
      notes: data.notes || undefined,
      status: data.status,
    }),
  );
}

export async function deleteCustomerAction(id: string): Promise<ActionResult> {
  return withAuth((userId) => removeCustomer(id, userId));
}
