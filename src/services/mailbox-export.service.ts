/** Service for building CSV export bundles from mailbox data. */

import { renderCsvChunks, type RenderedChunk, type ExportColumn } from "@/lib/csv-export/csv-renderer";
import { FIELD_CATALOG, type MailboxForExport } from "@/lib/csv-export/field-catalog";
import {
  findMailboxesForExport,
  ExportCapExceededError,
} from "@/repositories/mailbox.repository";
import {
  findPresetById,
  createPreset,
  touchPresetLastUsed,
} from "@/repositories/mailbox-export-preset.repository";
import type { ExportPresetConfig, CreatePresetInput, MailboxExportFilters } from "@/lib/validators/mailbox-export";

// ─── Types ──────────────────────────────────────────────────────────────

export interface BuildBundleInput {
  readonly userId: string;
  readonly presetId?: string;
  readonly inlineConfig?: ExportPresetConfig;
  readonly filters?: MailboxExportFilters;
  readonly selectedIds?: readonly string[];
  readonly includeSystemMailboxes?: boolean;
}

export interface ExportBundle {
  readonly files: readonly RenderedChunk[];
  readonly totalRows: number;
  readonly presetName: string;
}

// ─── Helpers ────────────────────────────────────────────────────────────

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function formatDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const h = String(now.getHours()).padStart(2, "0");
  const min = String(now.getMinutes()).padStart(2, "0");
  return `${y}${m}${d}-${h}${min}`;
}

function hasSensitiveFields(columns: readonly ExportColumn[]): boolean {
  return columns.some(
    (c) => c.source === "field" && c.field && FIELD_CATALOG[c.field].sensitive,
  );
}

function needsProfileImages(columns: readonly ExportColumn[]): boolean {
  return columns.some(
    (c) => c.source === "field" && c.field === "profileImageBase64",
  );
}

/** Fetch profile images in parallel (max 10 concurrent) and populate _profileImageBase64. */
async function hydrateProfileImages(
  mailboxes: MailboxForExport[],
): Promise<void> {
  const CONCURRENCY = 10;

  const queue = mailboxes.filter((m) => m.virtualProfile.photoUrl);
  let i = 0;

  async function fetchOne(mb: MailboxForExport): Promise<void> {
    const url = mb.virtualProfile.photoUrl;
    if (!url) return;
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) return;
      const buf = Buffer.from(await res.arrayBuffer());
      const contentType = res.headers.get("content-type") ?? "image/png";
      (mb as { _profileImageBase64?: string })._profileImageBase64 =
        `data:${contentType};base64,${buf.toString("base64")}`;
    } catch {
      // Failed to fetch image — leave empty
    }
  }

  async function worker(): Promise<void> {
    while (i < queue.length) {
      const mb = queue[i++];
      await fetchOne(mb);
    }
  }

  const workers = Array.from(
    { length: Math.min(CONCURRENCY, queue.length) },
    () => worker(),
  );
  await Promise.all(workers);
}

// ─── Build bundle ───────────────────────────────────────────────────────

export async function buildCsvBundle(
  input: BuildBundleInput,
): Promise<ExportBundle> {
  let columns: readonly ExportColumn[];
  let presetName: string;

  if (input.presetId) {
    const preset = await findPresetById(input.presetId, input.userId);
    if (!preset) {
      throw new Error("Export format not found.");
    }
    const config = preset.config as unknown as { columns: ExportColumn[] };
    columns = config.columns;
    presetName = preset.name;

    // Fire-and-forget — don't block download
    void touchPresetLastUsed(preset.id).catch(() => { /* swallow */ });
  } else if (input.inlineConfig) {
    columns = input.inlineConfig.columns;
    presetName = `mailboxes-${formatDate()}`;
  } else {
    throw new Error("Provide either a preset ID or inline config.");
  }

  const mailboxes = await findMailboxesForExport({
    userId: input.userId,
    statuses: input.filters?.statuses,
    providers: input.filters?.providers,
    search: input.filters?.search,
    domainId: input.filters?.domainId,
    customerId: input.filters?.customerId,
    virtualProfileId: input.filters?.profileId,
    isAdmin: input.filters?.isAdmin ?? undefined,
    selectedIds: input.selectedIds,
    includeSystem: input.includeSystemMailboxes,
  });

  const baseName = slugify(presetName) || `mailboxes-${formatDate()}`;

  // Hydrate base64 images if any column needs them
  if (needsProfileImages(columns)) {
    await hydrateProfileImages(mailboxes as MailboxForExport[]);
  }

  const files = renderCsvChunks(
    { columns, mailboxes, chunkSize: 500 },
    baseName,
  );

  // Audit log (console for now — integrate with real audit system later)
  console.info("[mailbox-export]", {
    userId: input.userId,
    presetId: input.presetId,
    rowCount: mailboxes.length,
    fileCount: files.length,
    hadSensitiveFields: hasSensitiveFields(columns),
  });

  return { files, totalRows: mailboxes.length, presetName };
}

// ─── Save preset ────────────────────────────────────────────────────────

export async function savePresetFromInline(
  userId: string,
  name: string,
  description: string | undefined,
  config: ExportPresetConfig,
  includeSystemMailboxes: boolean,
) {
  return createPreset(userId, {
    name,
    description,
    config,
    includeSystemMailboxes,
  } as CreatePresetInput);
}

export { ExportCapExceededError };
