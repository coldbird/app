"use server";

import type { ActionResult } from "@/types";
import { signupSchema } from "@/lib/validators/auth";
import { registerUser } from "@/services/auth.service";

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

  const parsed = signupSchema.safeParse(raw);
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

  const result = await registerUser(
    parsed.data.name,
    parsed.data.email,
    parsed.data.password,
  );

  if (!result.success) {
    return { success: false, error: result.error };
  }

  return {
    success: true,
    data: undefined,
    error: undefined,
  };
}
