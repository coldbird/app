"use server";

import bcrypt from "bcryptjs";
import { auth } from "@/lib/auth";
import type { ActionResult } from "@/types";
import { updateProfileSchema, changePasswordSchema } from "@/lib/validators/auth";
import {
  findUserById,
  findUserByEmail,
  updateUserProfile,
  updateUserPasswordById,
} from "@/repositories/user.repository";
import { withValidation } from "@/actions/helpers";

const SALT_ROUNDS = 12;

export async function updateProfileAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Not authenticated." };
  }

  const raw = {
    name: formData.get("name"),
    email: formData.get("email"),
  };

  return withValidation(updateProfileSchema, raw, async (data) => {
    const currentUser = await findUserById(session.user!.id!);
    if (!currentUser) {
      return { success: false, error: "User not found." };
    }

    // Check if email changed and is already taken
    if (data.email !== currentUser.email) {
      const existing = await findUserByEmail(data.email);
      if (existing) {
        return {
          success: false,
          error: "Validation failed.",
          fieldErrors: { email: ["This email is already in use."] },
        };
      }
    }

    await updateUserProfile(session.user!.id!, {
      name: data.name,
      email: data.email,
    });

    return { success: true };
  });
}

export async function changePasswordAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Not authenticated." };
  }

  const raw = {
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  };

  return withValidation(changePasswordSchema, raw, async (data) => {
    const currentUser = await findUserById(session.user!.id!);
    if (!currentUser || !currentUser.password) {
      return { success: false, error: "User not found." };
    }

    const passwordMatch = await bcrypt.compare(
      data.currentPassword,
      currentUser.password,
    );
    if (!passwordMatch) {
      return {
        success: false,
        error: "Validation failed.",
        fieldErrors: { currentPassword: ["Current password is incorrect."] },
      };
    }

    const hashedPassword = await bcrypt.hash(data.newPassword, SALT_ROUNDS);
    await updateUserPasswordById(session.user!.id!, hashedPassword);

    return { success: true };
  });
}
