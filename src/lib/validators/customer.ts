import { z } from "zod";
import { emailSchema, idSchema, optionalString } from "./shared";

// ─── Customer Validators ────────────────────────────────────────────────────

export const createCustomerSchema = z.object({
  name: z.string().min(1, "Name is required.").max(200),
  email: emailSchema,
  phone: optionalString(30),
  primaryDomain: z.string().min(1, "Primary domain is required.").max(253),
  notes: optionalString(2000),
});

export const updateCustomerSchema = z.object({
  id: idSchema,
  name: z.string().min(1, "Name is required.").max(200),
  email: emailSchema,
  phone: optionalString(30),
  primaryDomain: optionalString(253),
  notes: optionalString(2000),
  status: z.enum(["ACTIVE", "INACTIVE"]),
});

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
