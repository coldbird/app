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

// ─── Re-exports for backward compatibility ──────────────────────────────────
// New code should import from the specific validator file directly.

export {
  createCustomerSchema,
  updateCustomerSchema,
  type CreateCustomerInput,
  type UpdateCustomerInput,
} from "./customer";

export {
  createMailboxSchema,
  updateMailboxStatusSchema,
  updateMailboxInstantlySchema,
  type CreateMailboxInput,
  type UpdateMailboxStatusInput,
  type UpdateMailboxInstantlyInput,
} from "./mailbox";

export {
  createVirtualProfileSchema,
  updateVirtualProfileSchema,
  type CreateVirtualProfileInput,
  type UpdateVirtualProfileInput,
} from "./virtual-profile";
