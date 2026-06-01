"use server";

import { withAuth, withAuthValidation } from "@/actions/helpers";
import {
  exportMailboxesSchema,
  createPresetSchema,
  updatePresetSchema,
} from "@/lib/validators/mailbox-export";
import {
  buildCsvBundle,
  savePresetFromInline,
  ExportCapExceededError,
} from "@/services/mailbox-export.service";
import {
  listPresets,
  updatePreset,
  softDeletePreset,
  type PresetSummary,
} from "@/repositories/mailbox-export-preset.repository";
import type { ActionResult } from "@/types";

// ─── Export mailboxes ───────────────────────────────────────────────────

interface ExportResult {
  readonly files: readonly { filename: string; contentBase64: string }[];
  readonly totalRows: number;
  readonly presetName: string;
}

export async function exportMailboxesAction(
  rawInput: unknown,
): Promise<ActionResult<ExportResult>> {
  return withAuthValidation(exportMailboxesSchema, rawInput, async (data, userId) => {
    try {
      const bundle = await buildCsvBundle({
        userId,
        presetId: data.presetId,
        inlineConfig: data.inlineConfig,
        filters: data.filters,
        selectedIds: data.selectedIds,
        includeSystemMailboxes: data.includeSystemMailboxes,
      });

      const files = bundle.files.map((f) => ({
        filename: f.filename,
        contentBase64: Buffer.from(f.content, "utf-8").toString("base64"),
      }));

      return {
        success: true,
        data: { files, totalRows: bundle.totalRows, presetName: bundle.presetName },
      };
    } catch (err) {
      if (err instanceof ExportCapExceededError) {
        return {
          success: false,
          error: `Exports are capped at 10,000 mailboxes per run. You have ${err.count}. Use filters to narrow down.`,
        };
      }
      throw err;
    }
  });
}

// ─── Create preset ──────────────────────────────────────────────────────

export async function createMailboxExportPresetAction(
  rawInput: unknown,
): Promise<ActionResult<{ id: string; name: string }>> {
  return withAuthValidation(createPresetSchema, rawInput, async (data, userId) => {
    const preset = await savePresetFromInline(
      userId,
      data.name,
      data.description,
      data.config,
      data.includeSystemMailboxes,
    );
    return { success: true, data: { id: preset.id, name: preset.name } };
  });
}

// ─── Update preset ──────────────────────────────────────────────────────

export async function updateMailboxExportPresetAction(
  id: string,
  rawInput: unknown,
): Promise<ActionResult<{ id: string }>> {
  return withAuthValidation(updatePresetSchema, rawInput, async (data, userId) => {
    await updatePreset(id, userId, data);
    return { success: true, data: { id } };
  });
}

// ─── Delete preset ──────────────────────────────────────────────────────

export async function deleteMailboxExportPresetAction(
  id: string,
): Promise<ActionResult<{ id: string }>> {
  return withAuth(async (userId) => {
    await softDeletePreset(id, userId);
    return { success: true, data: { id } };
  });
}

// ─── List presets ───────────────────────────────────────────────────────

export async function listMailboxExportPresetsAction(): Promise<
  ActionResult<{ presets: PresetSummary[] }>
> {
  return withAuth(async (userId) => {
    const presets = await listPresets(userId);
    return { success: true, data: { presets } };
  });
}
