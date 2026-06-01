/** Parse a sample CSV file to extract headers and preview rows. */

// ─── Types ──────────────────────────────────────────────────────────────

export interface ParsedSample {
  readonly headers: readonly string[];
  readonly previewRows: readonly (readonly string[])[];
}

export class CsvParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CsvParseError";
  }
}

// ─── Constants ──────────────────────────────────────────────────────────

const MAX_INPUT_BYTES = 256 * 1024; // 256 KB
const MAX_PREVIEW_ROWS = 3;

// ─── Parser ─────────────────────────────────────────────────────────────

function parseRow(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let inQuotes = false;
  let i = 0;

  while (i < line.length) {
    const ch = line[i];

    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i++;
        continue;
      }
      current += ch;
      i++;
    } else {
      if (ch === '"') {
        inQuotes = true;
        i++;
        continue;
      }
      if (ch === ",") {
        cells.push(current);
        current = "";
        i++;
        continue;
      }
      current += ch;
      i++;
    }
  }

  cells.push(current);
  return cells;
}

function splitLines(text: string): string[] {
  // Handle CRLF, LF, and CR
  return text.split(/\r\n|\n|\r/).filter((line) => line.trim().length > 0);
}

export function parseSampleCsv(text: string): ParsedSample {
  if (new Blob([text]).size > MAX_INPUT_BYTES) {
    throw new CsvParseError(
      `File is too large (max ${MAX_INPUT_BYTES / 1024} KB). Sample CSVs should only contain headers and a few example rows.`,
    );
  }

  // Strip BOM
  const cleaned = text.replace(/^\uFEFF/, "");
  const lines = splitLines(cleaned);

  if (lines.length === 0) {
    throw new CsvParseError("The CSV file appears to be empty. It needs at least a header row.");
  }

  const headers = parseRow(lines[0]).map((h) => h.trim());

  if (headers.length === 0 || (headers.length === 1 && headers[0] === "")) {
    throw new CsvParseError("No columns found. Make sure the first row contains column headers separated by commas.");
  }

  // Check for duplicates
  const seen = new Set<string>();
  for (const h of headers) {
    const lower = h.toLowerCase();
    if (seen.has(lower)) {
      throw new CsvParseError(
        `Duplicate column "${h}" found. CSVs need unique column headers. Rename one and re-upload.`,
      );
    }
    seen.add(lower);
  }

  const previewRows: string[][] = [];
  for (let i = 1; i < lines.length && previewRows.length < MAX_PREVIEW_ROWS; i++) {
    previewRows.push(parseRow(lines[i]));
  }

  return { headers, previewRows };
}
