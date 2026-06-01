import { z } from "zod";
import { MAILBOX_EXPORT_FIELDS } from "@/lib/csv-export/field-catalog";
import { idSchema } from "./shared";

// ─── Export column shape ────────────────────────────────────────────────

export const exportColumnSchema = z.object({
  header: z.string().min(1).max(120),
  source: z.enum(["field", "default"]),
  field: z.enum(MAILBOX_EXPORT_FIELDS).optional(),
  defaultValue: z.string().max(1000).optional(),
}).refine(
  (c) => (c.source === "field" ? !!c.field : true),
  { message: "A mailbox field is required when source is 'field'." },
);

export const exportPresetConfigSchema = z.object({
  columns: z.array(exportColumnSchema).min(1).max(200),
});

// ─── Preset CRUD ────────────────────────────────────────────────────────

export const createPresetSchema = z.object({
  name: z.string().min(1, "Name is required.").max(80),
  description: z.string().max(500).optional(),
  includeSystemMailboxes: z.boolean().default(false),
  config: exportPresetConfigSchema,
});

export const updatePresetSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  description: z.string().max(500).optional(),
  includeSystemMailboxes: z.boolean().optional(),
  config: exportPresetConfigSchema.optional(),
});

// ─── Export request ─────────────────────────────────────────────────────

export const mailboxExportFiltersSchema = z.object({
  statuses: z.array(z.string()).optional(),
  providers: z.array(z.string()).optional(),
  search: z.string().optional(),
  domainId: z.string().optional(),
  customerId: z.string().optional(),
  profileId: z.string().optional(),
  isAdmin: z.boolean().nullable().optional(),
});

export const exportMailboxesSchema = z.object({
  presetId: z.string().optional(),
  inlineConfig: exportPresetConfigSchema.optional(),
  includeSystemMailboxes: z.boolean().default(false),
  selectedIds: z.array(idSchema).optional(),
  filters: mailboxExportFiltersSchema.optional(),
}).refine(
  (v) => !!v.presetId !== !!v.inlineConfig,
  { message: "Provide exactly one of presetId or inlineConfig." },
);

// ─── Inferred types ─────────────────────────────────────────────────────

export type ExportColumn = z.infer<typeof exportColumnSchema>;
export type ExportPresetConfig = z.infer<typeof exportPresetConfigSchema>;
export type CreatePresetInput = z.infer<typeof createPresetSchema>;
export type UpdatePresetInput = z.infer<typeof updatePresetSchema>;
export type ExportMailboxesInput = z.infer<typeof exportMailboxesSchema>;
export type MailboxExportFilters = z.infer<typeof mailboxExportFiltersSchema>;
