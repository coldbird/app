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
import { withValidation } from "@/actions/helpers";

export async function listCustomersAction(): Promise<ActionResult<unknown>> {
  return listCustomers();
}

export async function getCustomerAction(id: string): Promise<ActionResult<unknown>> {
  return getCustomer(id);
}

export async function createCustomerAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    primaryDomain: formData.get("primaryDomain"),
    notes: formData.get("notes"),
  };

  return withValidation(createCustomerSchema, raw, (data) =>
    addCustomer({
      name: data.name,
      email: data.email,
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
    email: formData.get("email"),
    phone: formData.get("phone"),
    primaryDomain: formData.get("primaryDomain"),
    notes: formData.get("notes"),
    status: formData.get("status"),
  };

  return withValidation(updateCustomerSchema, raw, (data) =>
    editCustomer(data.id, {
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
  return removeCustomer(id);
}
