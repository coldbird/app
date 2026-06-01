/** RFC 4180 CSV renderer with chunking support. */

import { FIELD_CATALOG, type MailboxExportField, type MailboxForExport } from "./field-catalog";

// ─── Types ──────────────────────────────────────────────────────────────

export interface ExportColumn {
  readonly header: string;
  readonly source: "field" | "default";
  readonly field?: MailboxExportField;
  readonly defaultValue?: string;
}

export interface RenderOptions {
  readonly columns: readonly ExportColumn[];
  readonly mailboxes: readonly MailboxForExport[];
  readonly chunkSize?: number;
}

export interface RenderedChunk {
  readonly filename: string;
  readonly content: string;
}

// ─── CSV helpers ────────────────────────────────────────────────────────

const NEEDS_QUOTING = /[",\n\r]/;

function quoteCell(value: string): string {
  if (NEEDS_QUOTING.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function renderRow(cells: readonly string[]): string {
  return cells.map(quoteCell).join(",");
}

function renderCell(column: ExportColumn, mailbox: MailboxForExport): string {
  if (column.source === "default") {
    return column.defaultValue ?? "";
  }
  if (column.field) {
    const descriptor = FIELD_CATALOG[column.field];
    return descriptor.render(mailbox);
  }
  return "";
}

// ─── Main renderer ──────────────────────────────────────────────────────

const DEFAULT_CHUNK_SIZE = 500;

export function renderCsvChunks(
  opts: RenderOptions,
  baseName: string,
): RenderedChunk[] {
  const { columns, mailboxes, chunkSize = DEFAULT_CHUNK_SIZE } = opts;
  const headerRow = renderRow(columns.map((c) => c.header));

  if (mailboxes.length === 0) {
    return [{ filename: `${baseName}.csv`, content: headerRow + "\r\n" }];
  }

  const totalChunks = Math.ceil(mailboxes.length / chunkSize);
  const isSingle = totalChunks === 1;
  const chunks: RenderedChunk[] = [];

  for (let i = 0; i < totalChunks; i++) {
    const slice = mailboxes.slice(i * chunkSize, (i + 1) * chunkSize);
    const rows = slice.map((m) =>
      renderRow(columns.map((c) => renderCell(c, m))),
    );
    const content = [headerRow, ...rows].join("\r\n") + "\r\n";
    const suffix = isSingle ? "" : `-${String(i + 1).padStart(3, "0")}`;
    const filename = `${baseName}${suffix}.csv`;
    chunks.push({ filename, content });
  }

  return chunks;
}
