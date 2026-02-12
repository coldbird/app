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
import { withValidation } from "@/actions/helpers";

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

  return withValidation(createVirtualProfileSchema, raw, (data) =>
    addVirtualProfile({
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
    photoUrl: formData.get("photoUrl"),
    gender: formData.get("gender") || undefined,
    age: formData.get("age") ? Number(formData.get("age")) : undefined,
  };

  return withValidation(updateVirtualProfileSchema, raw, (data) =>
    editVirtualProfile(data.id, {
      firstName: data.firstName,
      lastName: data.lastName,
      photoUrl: data.photoUrl || undefined,
      gender: data.gender,
      age: data.age,
    }),
  );
}

export async function deleteVirtualProfileAction(id: string): Promise<ActionResult> {
  return removeVirtualProfile(id);
}
