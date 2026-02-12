import { z } from "zod";
import { idSchema } from "./shared";

// ─── Sequencer Validators ───────────────────────────────────────────────────

export const createSequencerSchema = z.object({
  name: z.string().min(1, "Name is required.").max(100),
  type: z.enum(["INSTANTLY", "SMARTLEAD", "PLUSVIBE", "EMAIL_BISON"]),
  apiKey: z.string().min(10, "API key must be at least 10 characters."),
  isGlobal: z.coerce.boolean(),
  customerId: z.string().optional(),
  defaultDomain: z.string().optional(),
}).refine(
  (data) => data.isGlobal || (data.customerId && data.customerId.length > 0),
  { message: "Customer is required when not global.", path: ["customerId"] },
);

export const updateSequencerSchema = z.object({
  id: idSchema,
  name: z.string().min(1).max(100).optional(),
  apiKey: z.string().min(10).optional(),
  isGlobal: z.coerce.boolean().optional(),
  customerId: z.string().nullable().optional(),
  defaultDomain: z.string().nullable().optional(),
});

export const connectMailboxSchema = z.object({
  mailboxId: idSchema,
  sequencerId: idSchema,
});

export const disconnectMailboxSchema = z.object({
  mailboxId: idSchema,
  sequencerId: idSchema,
});

export type CreateSequencerInput = z.infer<typeof createSequencerSchema>;
export type UpdateSequencerInput = z.infer<typeof updateSequencerSchema>;
export type ConnectMailboxInput = z.infer<typeof connectMailboxSchema>;
