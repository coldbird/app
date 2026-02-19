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

/** Schema for updating warmup config on a single mailbox */
export const updateWarmupConfigSchema = z.object({
  mailboxId: idSchema,
  dailyWarmupLimit: z.coerce.number().int().min(1).max(200),
  incrementPerDay: z.coerce.number().int().min(0).max(10),
  disableSlowRamp: z.coerce.boolean(),
  openRate: z.coerce.number().int().min(1).max(100),
  replyRate: z.coerce.number().int().min(1).max(100),
  spamProtection: z.coerce.number().int().min(0).max(100),
  markImportant: z.coerce.number().int().min(0).max(100),
  weekdaysOnly: z.coerce.boolean(),
  readEmulation: z.coerce.boolean(),
  warmCustomTrackingDomain: z.coerce.boolean(),
  tagIds: z.array(z.string()).optional().default([]),
});

export type UpdateMailboxAdminInput = z.infer<typeof updateMailboxAdminSchema>;
export type SaveTotpSecretInput = z.infer<typeof saveTotpSecretSchema>;
export type SaveAppPasswordInput = z.infer<typeof saveAppPasswordSchema>;
export type VerifyCredentialsInput = z.infer<typeof verifyCredentialsSchema>;
export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
export type ConfirmMailboxInput = z.infer<typeof confirmMailboxSchema>;
export type UpdateWarmupConfigInput = z.infer<typeof updateWarmupConfigSchema>;
