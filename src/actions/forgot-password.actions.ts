"use server";

import type { ActionResult } from "@/types";
import { forgotPasswordSchema } from "@/lib/validators/auth";
import { requestPasswordReset } from "@/services/auth.service";
import { withValidation } from "@/actions/helpers";

export async function forgotPasswordAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = { email: formData.get("email") };

  return withValidation(forgotPasswordSchema, raw, async (data) => {
    const result = await requestPasswordReset(data.email);

    if (!result.success) {
      return { success: false, error: result.error };
    }

    return { success: true };
  });
}
