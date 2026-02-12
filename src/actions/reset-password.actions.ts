"use server";

import type { ActionResult } from "@/types";
import { resetPasswordSchema } from "@/lib/validators/auth";
import { resetPassword } from "@/services/auth.service";

export async function resetPasswordAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    token: formData.get("token"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  };

  const parsed = resetPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0]?.toString();
      if (field) {
        fieldErrors[field] = fieldErrors[field] || [];
        fieldErrors[field].push(issue.message);
      }
    }
    return { success: false, error: "Validation failed.", fieldErrors };
  }

  const result = await resetPassword(parsed.data.token, parsed.data.password);

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true };
}
