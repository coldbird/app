"use server";

import type { ActionResult } from "@/types";
import {
  createVirtualProfileSchema,
  updateVirtualProfileSchema,
} from "@/lib/validators/domain";
import {
  listVirtualProfiles,
  getVirtualProfile,
  addVirtualProfile,
  editVirtualProfile,
  removeVirtualProfile,
} from "@/services/virtual-profile.service";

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

export async function listVirtualProfilesAction(): Promise<ActionResult<unknown>> {
  return listVirtualProfiles();
}

export async function getVirtualProfileAction(id: string): Promise<ActionResult<unknown>> {
  return getVirtualProfile(id);
}

export async function createVirtualProfileAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    photoUrl: formData.get("photoUrl"),
    gender: formData.get("gender") || undefined,
    age: formData.get("age") ? Number(formData.get("age")) : undefined,
    customerId: formData.get("customerId"),
  };

  const parsed = createVirtualProfileSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: "Validation failed.", fieldErrors: extractFieldErrors(parsed.error.issues) };
  }

  return addVirtualProfile({
    firstName: parsed.data.firstName,
    lastName: parsed.data.lastName,
    photoUrl: parsed.data.photoUrl || undefined,
    gender: parsed.data.gender,
    age: parsed.data.age,
    customerId: parsed.data.customerId,
  });
}

export async function updateVirtualProfileAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    id: formData.get("id"),
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    photoUrl: formData.get("photoUrl"),
    gender: formData.get("gender") || undefined,
    age: formData.get("age") ? Number(formData.get("age")) : undefined,
  };

  const parsed = updateVirtualProfileSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: "Validation failed.", fieldErrors: extractFieldErrors(parsed.error.issues) };
  }

  return editVirtualProfile(parsed.data.id, {
    firstName: parsed.data.firstName,
    lastName: parsed.data.lastName,
    photoUrl: parsed.data.photoUrl || undefined,
    gender: parsed.data.gender,
    age: parsed.data.age,
  });
}

export async function deleteVirtualProfileAction(id: string): Promise<ActionResult> {
  return removeVirtualProfile(id);
}
