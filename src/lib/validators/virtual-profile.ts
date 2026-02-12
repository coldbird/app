import { z } from "zod";
import { idSchema, optionalString } from "./shared";

// ─── Virtual Profile Validators ─────────────────────────────────────────────

export const createVirtualProfileSchema = z.object({
  firstName: z.string().min(1, "First name is required.").max(100),
  lastName: z.string().min(1, "Last name is required.").max(100),
  photoUrl: z.string().url("Please enter a valid URL.").optional().or(z.literal("")),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  age: z.coerce.number().int().min(18).max(99).optional(),
  customerId: idSchema,
});

export const updateVirtualProfileSchema = z.object({
  id: idSchema,
  firstName: z.string().min(1, "First name is required.").max(100),
  lastName: z.string().min(1, "Last name is required.").max(100),
  photoUrl: z.string().url("Please enter a valid URL.").optional().or(z.literal("")),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  age: z.coerce.number().int().min(18).max(99).optional(),
});

export type CreateVirtualProfileInput = z.infer<typeof createVirtualProfileSchema>;
export type UpdateVirtualProfileInput = z.infer<typeof updateVirtualProfileSchema>;
