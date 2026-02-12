"use server";

import type { ActionResult } from "@/types";
import { signupSchema } from "@/lib/validators/auth";
import { registerUser } from "@/services/auth.service";
import { withValidation } from "@/actions/helpers";

export async function signupAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  };

  return withValidation(signupSchema, raw, async (data) => {
    const result = await registerUser(data.name, data.email, data.password);

    if (!result.success) {
      return { success: false, error: result.error };
    }

    return { success: true, data: undefined, error: undefined };
  });
}
