"use server";

import type { ActionResult } from "@/types";
import { verifyEmail } from "@/services/auth.service";

export async function verifyEmailAction(token: string): Promise<ActionResult> {
  if (!token) {
    return { success: false, error: "Verification token is missing." };
  }

  return verifyEmail(token);
}
