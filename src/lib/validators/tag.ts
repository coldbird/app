import { z } from "zod";

import { idSchema } from "./shared";

// ─── Create Tag ─────────────────────────────────────────────────────────────

export const createTagSchema = z.object({
  label: z.string().min(1, "Label is required.").max(100, "Label must be 100 characters or fewer."),
  description: z.string().max(500).optional(),
  sequencerIds: z.array(idSchema).min(1, "Select at least one sequencer."),
});

export type CreateTagInput = z.infer<typeof createTagSchema>;

// ─── Update Tag ─────────────────────────────────────────────────────────────

export const updateTagSchema = z.object({
  id: idSchema,
  label: z.string().min(1).max(100).optional(),
  description: z.string().max(500).nullable().optional(),
});

export type UpdateTagInput = z.infer<typeof updateTagSchema>;
