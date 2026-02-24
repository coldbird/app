"use server";

import bcrypt from "bcryptjs";
import { auth } from "@/lib/auth";
import type { ActionResult } from "@/types";
import { updateNameSchema, requestEmailChangeSchema, changePasswordSchema } from "@/lib/validators/auth";
import {
  findUserById,
  updateUserName,
  updateUserPasswordById,
} from "@/repositories/user.repository";
import { requestEmailChange, verifyEmailChange } from "@/services/auth.service";
import { z } from "zod";
import { withValidation } from "@/actions/helpers";

const SALT_ROUNDS = 12;

export async function updateNameAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Not authenticated." };
  }

  const userId = session.user.id;
  const raw = { name: formData.get("name") };

  return withValidation(updateNameSchema, raw, async (data) => {
    await updateUserName(userId, data.name);
    return { success: true };
  });
}

export async function requestEmailChangeAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Not authenticated." };
  }

  const userId = session.user.id;
  const raw = { email: formData.get("email") };

  return withValidation(requestEmailChangeSchema, raw, async (data) => {
    return requestEmailChange(userId, data.email);
  });
}

const verifyEmailChangeOtpSchema = z.object({
  code: z.string().length(6, "Verification code must be 6 digits."),
});

export async function verifyEmailChangeAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, error: "Not authenticated." };
  }

  const userId = session.user.id;
  const raw = { code: formData.get("code") };

  return withValidation(verifyEmailChangeOtpSchema, raw, async (data) => {
    return verifyEmailChange(userId, data.code);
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

  const userId = session.user.id;
  const raw = {
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  };

  return withValidation(changePasswordSchema, raw, async (data) => {
    const currentUser = await findUserById(userId);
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
    await updateUserPasswordById(userId, hashedPassword);

    return { success: true };
  });
}
