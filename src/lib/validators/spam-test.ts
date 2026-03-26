import { z } from "zod";
import { emailSchema } from "./shared";

// ─── Attachment Item ──────────────────────────────────────────────────────────

export const spamTestAttachmentSchema = z.object({
  name: z.string().min(1).max(255),
  url: z.string().min(1),
  key: z.string().min(1),
  mimeType: z.string().min(1),
  sizeBytes: z.coerce.number().int().positive(),
});

// ─── Config ──────────────────────────────────────────────────────────────────

export const saveSpamTestConfigSchema = z.object({
  fromName: z.string().min(1, "From name is required.").max(100),
  subjectLine: z.string().min(1, "Subject line is required.").max(255),
  bodyHtml: z.string().min(1, "Email body is required."),
  attachments: z.array(spamTestAttachmentSchema).max(10).optional().default([]),
  seedEmails: z
    .array(emailSchema)
    .min(1, "Add at least one seed email address.")
    .max(100, "Maximum 100 seed addresses allowed."),
  testsPerDay: z.coerce.number().int().min(0).max(10),
  enabled: z.coerce.boolean(),
});

export type SaveSpamTestConfigInput = z.infer<typeof saveSpamTestConfigSchema>;
