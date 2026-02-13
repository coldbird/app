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

export async function listVirtualProfiles(userId: string): Promise<
  ActionResult<Awaited<ReturnType<typeof findAllVirtualProfiles>>>
> {
  const profiles = await findAllVirtualProfiles(userId);
  return { success: true, data: profiles };
}

export async function getVirtualProfile(
  id: string,
  userId: string,
): Promise<ActionResult<Awaited<ReturnType<typeof findVirtualProfileById>>>> {
  const profile = await findVirtualProfileById(id, userId);
  if (!profile) {
    return { success: false, error: "Virtual profile not found." };
  }
  return { success: true, data: profile };
}

export async function addVirtualProfile(
  userId: string,
  data: {
    firstName: string;
    lastName: string;
    photoUrl?: string;
    gender?: string;
    age?: number;
    customerId: string;
  },
): Promise<ActionResult> {
  const customer = await findCustomerById(data.customerId, userId);
  if (!customer) {
    return { success: false, error: "Customer not found." };
  }
  await createVirtualProfile({ ...data, gender: data.gender as Gender | undefined });
  return { success: true };
}

export async function editVirtualProfile(
  id: string,
  userId: string,
  data: {
    firstName?: string;
    lastName?: string;
    photoUrl?: string;
    gender?: string;
    age?: number;
  },
): Promise<ActionResult> {
  const existing = await findVirtualProfileById(id, userId);
  if (!existing) {
    return { success: false, error: "Virtual profile not found." };
  }
  await updateVirtualProfile(id, { ...data, gender: data.gender as Gender | undefined });
  return { success: true };
}

export async function removeVirtualProfile(id: string, userId: string): Promise<ActionResult> {
  const existing = await findVirtualProfileById(id, userId);
  if (!existing) {
    return { success: false, error: "Virtual profile not found." };
  }
  await deleteVirtualProfile(id);
  return { success: true };
}
