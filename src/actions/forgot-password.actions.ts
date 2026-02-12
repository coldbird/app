"use server";

import type { ActionResult } from "@/types";
import { forgotPasswordSchema } from "@/lib/validators/auth";
import { requestPasswordReset } from "@/services/auth.service";

export async function forgotPasswordAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = { email: formData.get("email") };

  const parsed = forgotPasswordSchema.safeParse(raw);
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

  const result = await requestPasswordReset(parsed.data.email);

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true };
}
