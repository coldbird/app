import { z } from "zod";
import { idSchema, emailSchema } from "./shared";

// ─── Mailbox Validators ─────────────────────────────────────────────────────

export const createMailboxSchema = z.object({
  emailAddress: emailSchema,
  password: z.string().min(1, "Password is required.").max(100),
  provider: z.enum(["GSUITE", "MICROSOFT365", "SMTP", "COLD_INFRA"]),
  domainId: idSchema,
  virtualProfileId: idSchema,
  isAdmin: z.coerce.boolean().optional().default(false),
});

export const updateMailboxStatusSchema = z.object({
  id: idSchema,
  status: z.enum(["PENDING", "CREATED", "ACTIVE", "WARMING", "PAUSED", "DISABLED"]),
});

export const updateMailboxPasswordSchema = z.object({
  id: idSchema,
  password: z.string().min(1, "Password is required.").max(100),
});

export const updateMailboxProviderSchema = z.object({
  id: idSchema,
  provider: z.enum(["GSUITE", "MICROSOFT365", "SMTP", "COLD_INFRA"]),
});

export type CreateMailboxInput = z.infer<typeof createMailboxSchema>;
export type UpdateMailboxStatusInput = z.infer<typeof updateMailboxStatusSchema>;
export type UpdateMailboxPasswordInput = z.infer<typeof updateMailboxPasswordSchema>;
export type UpdateMailboxProviderInput = z.infer<typeof updateMailboxProviderSchema>;
