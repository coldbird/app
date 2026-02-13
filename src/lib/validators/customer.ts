import { z } from "zod";
import { idSchema, optionalString, domainSchema, optionalDomainSchema } from "./shared";

// ─── Customer Validators ────────────────────────────────────────────────────

export const createCustomerSchema = z.object({
  name: z.string().min(1, "Name is required.").max(200),
  email: z.string().email("Please enter a valid email address.").optional().or(z.literal("")),
  phone: optionalString(30),
  primaryDomain: domainSchema(253),
  notes: optionalString(2000),
});

export const updateCustomerSchema = z.object({
  id: idSchema,
  name: z.string().min(1, "Name is required.").max(200),
  email: z.string().email("Please enter a valid email address.").optional().or(z.literal("")),
  phone: optionalString(30),
  primaryDomain: optionalDomainSchema(253),
  notes: optionalString(2000),
  status: z.enum(["ACTIVE", "INACTIVE"]),
});

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
