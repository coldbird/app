"use server";

import { signIn } from "@/lib/auth";
import type { ActionResult } from "@/types";
import { loginSchema } from "@/lib/validators/auth";
import { DEFAULT_LOGIN_REDIRECT } from "@/lib/constants";
import { withValidation } from "@/actions/helpers";

export async function loginAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    email: formData.get("email"),
    password: formData.get("password"),
  };

  return withValidation(loginSchema, raw, async (data) => {
    try {
      await signIn("credentials", {
        email: data.email,
        password: data.password,
        redirectTo: DEFAULT_LOGIN_REDIRECT,
      });

      return { success: true };
    } catch (error) {
      if (error instanceof Error && error.message.includes("NEXT_REDIRECT")) {
        throw error;
      }

      return { success: false, error: "Invalid email or password." };
    }
  });
}
