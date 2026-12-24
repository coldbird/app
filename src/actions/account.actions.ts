"use server";

import { auth } from "@/lib/auth";
import type { ActionResult } from "@/types";
import { updateNameSchema } from "@/lib/validators/auth";
import { updateUserName } from "@/repositories/user.repository";
import { withValidation } from "@/actions/helpers";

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
