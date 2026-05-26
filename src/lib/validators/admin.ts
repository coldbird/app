import { z } from "zod";
import { idSchema, emailSchema } from "./shared";

/** Schema for updating mailbox admin fields (simplified — no server creds) */
export const updateMailboxAdminSchema = z.object({
  id: idSchema,
  appPassword: z.string().max(200).optional().or(z.literal("")),
  totpSecret: z.string().max(500).optional().or(z.literal("")),
  adminNotes: z.string().max(5000).optional().or(z.literal("")),
});

/** Schema for saving TOTP secret independently */
export const saveTotpSecretSchema = z.object({
  mailboxId: idSchema,
  totpSecret: z.string().max(500),
});

/** Schema for saving app password independently */
export const saveAppPasswordSchema = z.object({
  mailboxId: idSchema,
  appPassword: z.string().max(200),
});

/** Schema for verifying mailbox credentials */
export const verifyCredentialsSchema = z.object({
  mailboxId: idSchema,
});

/** Schema for admin login */
export const adminLoginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required."),
});

/** Schema for confirming a mailbox (admin approval + sequencer assignment) */
export const confirmMailboxSchema = z.object({
  mailboxId: idSchema,
  sequencerId: idSchema,
});

export const confirmMailboxOnlySchema = z.object({
  mailboxId: idSchema,
});

import { updateMailboxWarmupOverridesSchema } from "./warmup-strategy";

/** Schema for updating warmup config on a single mailbox — re-uses shared warmup validators */
export const updateWarmupConfigSchema = updateMailboxWarmupOverridesSchema;

export type UpdateMailboxAdminInput = z.infer<typeof updateMailboxAdminSchema>;
export type SaveTotpSecretInput = z.infer<typeof saveTotpSecretSchema>;
export type SaveAppPasswordInput = z.infer<typeof saveAppPasswordSchema>;
export type VerifyCredentialsInput = z.infer<typeof verifyCredentialsSchema>;
export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
export type ConfirmMailboxInput = z.infer<typeof confirmMailboxSchema>;
export type UpdateWarmupConfigInput = z.infer<typeof updateWarmupConfigSchema>;
