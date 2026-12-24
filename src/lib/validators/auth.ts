import { z } from "zod";

export const updateNameSchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters.")
    .max(100, "Name must be less than 100 characters."),
});

export type UpdateNameInput = z.infer<typeof updateNameSchema>;
