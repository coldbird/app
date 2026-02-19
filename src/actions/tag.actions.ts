"use server";

import type { ActionResult } from "@/types";
import { createTagSchema, updateTagSchema } from "@/lib/validators/tag";
import { addTag, editTag, removeTag } from "@/services/tag.service";
import { findAllTags } from "@/repositories/tag.repository";
import { withAuth, withAuthValidation } from "@/actions/helpers";

export async function createTagAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    label: formData.get("label"),
    description: formData.get("description") || undefined,
    sequencerIds: JSON.parse(formData.get("sequencerIds") as string || "[]"),
  };

  return withAuthValidation(createTagSchema, raw, (data, userId) =>
    addTag(userId, data),
  );
}

export async function updateTagAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    id: formData.get("id"),
    label: formData.get("label") || undefined,
    description: formData.has("description")
      ? (formData.get("description") as string) || null
      : undefined,
  };

  return withAuthValidation(updateTagSchema, raw, (data, userId) =>
    editTag(data.id, userId, {
      label: data.label,
      description: data.description,
    }),
  );
}

export async function deleteTagAction(id: string): Promise<ActionResult> {
  return withAuth((userId) => removeTag(id, userId));
}

/** Fetch all tag options for the current user (for tag picker dropdowns) */
export async function listTagOptionsAction(): Promise<ActionResult<Array<{ id: string; label: string }>>> {
  return withAuth(async (userId) => {
    const tags = await findAllTags(userId);
    return { success: true, data: tags.map((t) => ({ id: t.id, label: t.label })) };
  });
}
