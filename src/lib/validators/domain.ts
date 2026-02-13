import { z } from "zod";
import { idSchema, optionalString } from "./shared";

// ─── Domain Validators ──────────────────────────────────────────────────────

export const createDomainSchema = z.object({
  name: z
    .string()
    .min(1, "Domain name is required.")
    .max(253)
    .regex(
      /^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9](?:\.[a-zA-Z]{2,})+$/,
      "Please enter a valid domain name (e.g. example.com).",
    ),
  customerId: idSchema,
});

export const updateDomainSchema = z.object({
  id: idSchema,
  cloudflareZoneId: optionalString(100),
});

export type CreateDomainInput = z.infer<typeof createDomainSchema>;
export type UpdateDomainInput = z.infer<typeof updateDomainSchema>;
