"use server";

import type { ActionResult } from "@/types";
import { resetPasswordSchema } from "@/lib/validators/auth";
import { resetPassword } from "@/services/auth.service";
import { withValidation } from "@/actions/helpers";

export async function resetPasswordAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    token: formData.get("token"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  };

  return withValidation(resetPasswordSchema, raw, async (data) => {
    const result = await resetPassword(data.token, data.password);

    if (!result.success) {
      return { success: false, error: result.error };
    }

    return { success: true };
  });
}
