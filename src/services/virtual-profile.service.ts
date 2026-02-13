import type { ActionResult } from "@/types";
import type { Gender } from "@/prisma/enums";
import {
  findAllVirtualProfiles,
  findVirtualProfileById,
  createVirtualProfile,
  updateVirtualProfile,
  deleteVirtualProfile,
} from "@/repositories/virtual-profile.repository";
import { findCustomerById } from "@/repositories/customer.repository";

export async function listVirtualProfiles(): Promise<
  ActionResult<Awaited<ReturnType<typeof findAllVirtualProfiles>>>
> {
  const profiles = await findAllVirtualProfiles();
  return { success: true, data: profiles };
}

export async function getVirtualProfile(
  id: string,
): Promise<ActionResult<Awaited<ReturnType<typeof findVirtualProfileById>>>> {
  const profile = await findVirtualProfileById(id);
  if (!profile) {
    return { success: false, error: "Virtual profile not found." };
  }
  return { success: true, data: profile };
}

export async function addVirtualProfile(data: {
  firstName: string;
  lastName: string;
  photoUrl?: string;
  gender?: string;
  age?: number;
  customerId: string;
}): Promise<ActionResult> {
  const customer = await findCustomerById(data.customerId);
  if (!customer) {
    return { success: false, error: "Customer not found." };
  }
  await createVirtualProfile({ ...data, gender: data.gender as Gender | undefined });
  return { success: true };
}

export async function editVirtualProfile(
  id: string,
  data: {
    firstName?: string;
    lastName?: string;
    photoUrl?: string;
    gender?: string;
    age?: number;
  },
): Promise<ActionResult> {
  const existing = await findVirtualProfileById(id);
  if (!existing) {
    return { success: false, error: "Virtual profile not found." };
  }
  await updateVirtualProfile(id, { ...data, gender: data.gender as Gender | undefined });
  return { success: true };
}

export async function removeVirtualProfile(id: string): Promise<ActionResult> {
  const existing = await findVirtualProfileById(id);
  if (!existing) {
    return { success: false, error: "Virtual profile not found." };
  }
  await deleteVirtualProfile(id);
  return { success: true };
}
