import { z } from "zod";

// ─── Reply Feature Validators ───────────────────────────────────────────────

export const fetchEmailsSchema = z.object({
  mailboxId: z.string().min(1, "Mailbox ID is required."),
  folder: z.string().min(1, "Folder is required.").default("INBOX"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  hideWarmup: z.boolean().default(true),
});

export const fetchEmailSchema = z.object({
  mailboxId: z.string().min(1, "Mailbox ID is required."),
  folder: z.string().min(1, "Folder is required."),
  messageId: z.string().min(1, "Message ID is required."),
  uid: z.coerce.number().int().positive().optional(),
});

export const searchEmailsSchema = z.object({
  mailboxId: z.string().min(1, "Mailbox ID is required."),
  folder: z.string().min(1, "Folder is required.").default("INBOX"),
  query: z.string().min(1, "Search query is required."),
});

const MAX_ATTACHMENT_SIZE = 5 * 1024 * 1024; // 5 MB

const attachmentSchema = z.object({
  filename: z.string().min(1),
  contentType: z.string().min(1),
  content: z.string().min(1, "Attachment content is required."),
}).refine(
  (att) => {
    // base64 string length ≈ 4/3 of actual bytes
    const estimatedBytes = Math.ceil(att.content.length * 3 / 4);
    return estimatedBytes <= MAX_ATTACHMENT_SIZE;
  },
  { message: "Attachment exceeds 5 MB limit." },
);

export const composeEmailSchema = z.object({
  mailboxId: z.string().min(1, "Mailbox ID is required."),
  to: z.string().min(1, "Recipient is required."),
  cc: z.string().optional(),
  subject: z.string().min(1, "Subject is required."),
  htmlBody: z.string().min(1, "Email body is required."),
  inReplyTo: z.string().optional(),
  references: z.string().optional(),
  attachments: z.array(attachmentSchema).max(10).optional(),
});

export const toggleReadSchema = z.object({
  mailboxId: z.string().min(1, "Mailbox ID is required."),
  folder: z.string().min(1, "Folder is required."),
  messageId: z.string().min(1, "Message ID is required."),
  markRead: z.boolean(),
});

export const deleteEmailSchema = z.object({
  mailboxId: z.string().min(1, "Mailbox ID is required."),
  folder: z.string().min(1, "Folder is required."),
  messageId: z.string().min(1, "Message ID is required."),
});

// ─── Inferred types ─────────────────────────────────────────────────────────

export type FetchEmailsInput = z.infer<typeof fetchEmailsSchema>;
export type FetchEmailInput = z.infer<typeof fetchEmailSchema>;
export type SearchEmailsInput = z.infer<typeof searchEmailsSchema>;
export type ComposeEmailInput = z.infer<typeof composeEmailSchema>;
export type ToggleReadInput = z.infer<typeof toggleReadSchema>;
export type DeleteEmailInput = z.infer<typeof deleteEmailSchema>;
