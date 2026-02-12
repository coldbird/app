"use server";

import type { ActionResult } from "@/types";
import {
  createCustomerSchema,
  updateCustomerSchema,
} from "@/lib/validators/domain";
import {
  listCustomers,
  getCustomer,
  addCustomer,
  editCustomer,
  removeCustomer,
} from "@/services/customer.service";

function extractFieldErrors(issues: { path: PropertyKey[]; message: string }[]): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of issues) {
    const field = issue.path[0]?.toString();
    if (field) {
      fieldErrors[field] = fieldErrors[field] || [];
      fieldErrors[field].push(issue.message);
    }
  }
  return fieldErrors;
}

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

  const parsed = createCustomerSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: "Validation failed.", fieldErrors: extractFieldErrors(parsed.error.issues) };
  }

  return addCustomer({
    name: parsed.data.name,
    email: parsed.data.email,
    phone: parsed.data.phone || undefined,
    primaryDomain: parsed.data.primaryDomain || undefined,
    notes: parsed.data.notes || undefined,
  });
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

  const parsed = updateCustomerSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: "Validation failed.", fieldErrors: extractFieldErrors(parsed.error.issues) };
  }

  return editCustomer(parsed.data.id, {
    name: parsed.data.name,
    email: parsed.data.email,
    phone: parsed.data.phone || undefined,
    primaryDomain: parsed.data.primaryDomain || undefined,
    notes: parsed.data.notes || undefined,
    status: parsed.data.status,
  });
}

export async function deleteCustomerAction(id: string): Promise<ActionResult> {
  return removeCustomer(id);
}
