"use server";

import type { ActionResult } from "@/types";
import {
  createVirtualProfileSchema,
  updateVirtualProfileSchema,
} from "@/lib/validators/virtual-profile";
import {
  listVirtualProfiles,
  getVirtualProfile,
  addVirtualProfile,
  editVirtualProfile,
  removeVirtualProfile,
} from "@/services/virtual-profile.service";
import { withAuth, withAuthValidation } from "@/actions/helpers";

export async function listVirtualProfilesAction(): Promise<ActionResult<unknown>> {
  return withAuth((userId) => listVirtualProfiles(userId));
}

export async function getVirtualProfileAction(id: string): Promise<ActionResult<unknown>> {
  return withAuth((userId) => getVirtualProfile(id, userId));
}

export async function createVirtualProfileAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    photoUrl: formData.get("photoUrl") ?? undefined,
    gender: formData.get("gender") || undefined,
    age: formData.get("age") ? Number(formData.get("age")) : undefined,
    customerId: formData.get("customerId"),
  };

  return withAuthValidation(createVirtualProfileSchema, raw, (data, userId) =>
    addVirtualProfile(userId, {
      firstName: data.firstName,
      lastName: data.lastName,
      photoUrl: data.photoUrl || undefined,
      gender: data.gender,
      age: data.age,
      customerId: data.customerId,
    }),
  );
}

export async function updateVirtualProfileAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    id: formData.get("id"),
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    photoUrl: formData.get("photoUrl") ?? undefined,
    gender: formData.get("gender") || undefined,
    age: formData.get("age") ? Number(formData.get("age")) : undefined,
  };

  return withAuthValidation(updateVirtualProfileSchema, raw, (data, userId) =>
    editVirtualProfile(data.id, userId, {
      firstName: data.firstName,
      lastName: data.lastName,
      photoUrl: data.photoUrl || undefined,
      gender: data.gender,
      age: data.age,
    }),
  );
}

export async function deleteVirtualProfileAction(id: string): Promise<ActionResult> {
  return withAuth((userId) => removeVirtualProfile(id, userId));
}
