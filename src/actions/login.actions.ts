"use server";

import { signIn } from "@/lib/auth";
import type { ActionResult } from "@/types";
import { loginSchema } from "@/lib/validators/auth";
import { DEFAULT_LOGIN_REDIRECT } from "@/lib/constants";

export async function loginAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    email: formData.get("email"),
    password: formData.get("password"),
  };

  const parsed = loginSchema.safeParse(raw);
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

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirectTo: DEFAULT_LOGIN_REDIRECT,
    });

    return { success: true };
  } catch (error) {
    if (error instanceof Error && error.message.includes("NEXT_REDIRECT")) {
      throw error;
    }

    return { success: false, error: "Invalid email or password." };
  }
}
