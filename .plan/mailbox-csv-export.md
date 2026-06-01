# Mailbox CSV Export — Template-driven, sequencer-compatible

> **Locked product decisions**
> - User triggers export from the mailbox list (filtered set or selected rows) via a "Export to CSV" button.
> - Two export entry points:
>   1. **New export** → upload a sample CSV → map columns → set defaults → optionally save preset → download.
>   2. **Saved preset** → one-click direct export using the saved column map + defaults.
> - A **preset** stores: header row (column order), column→mailbox-field mapping, and per-column default values for unmapped/empty cells (e.g. warmup config, sequence config).
> - Presets are user-scoped, named (e.g. "Instantly v1 — high warmup throughput"), and reusable across customers/filters.
> - Output is **chunked at 500 rows per file**. >500 mailboxes ⇒ multiple files (`<preset>-001.csv`, `-002.csv`, …); ≤500 ⇒ a single file. Multiple files are bundled as a ZIP.
> - Export honors the **exact filter set in the URL** plus optional row selection. If rows are selected, only selected rows export (ignore filter set).
> - Sensitive fields (`password`, `smtpPassword`, `appPassword`, `oauthRefreshToken`, `totpSecret`) **are exportable** because the destination (sequencer) needs them — but the export action is admin/owner-only and audit-logged.
> - System mailboxes (`isSystem=true`) are excluded by default; a preset flag can opt them in.
> - Out of scope (this plan): direct API push to Instantly/Smartlead, scheduled/recurring exports, encryption-at-rest of downloads.

---

## Architecture summary

```
MailboxListClient
   ↓ "Export to CSV" button (enabled when totalAll > 0)
ExportMailboxesDialog
   ├── Step 1: pick preset OR "New from sample CSV"
   ├── Step 2 (new only): upload sample → parse header → ColumnMapper
   │      • for each sample column: map to mailbox field OR set static default
   │      • mailbox-field source = enum from lib/csv-export/field-catalog.ts
   ├── Step 3: review + optional "Save as preset" (name required)
   └── Step 4: download
        ↓
exportMailboxesAction(presetIdOrInlineConfig, filters, selectedIds?)
   ↓
mailbox-export.service.buildCsvBundle()
   • loads mailboxes via findMailboxesForExport()  ← new repo fn (no pagination, capped)
   • applies preset header + map + defaults via csv-renderer
   • chunks at 500 rows, returns { files: [{name, content}], totalRows }
   ↓
client receives base64 chunks (or a single signed S3 URL for large exports — see Phase 6)
   → triggers download (single file or ZIP)
```

---

## Phase 1 — Schema

### 1.1 Migration: `add_mailbox_export_preset`

```prisma
model MailboxExportPreset {
  id          String   @id @default(cuid())
  userId      String
  name        String                                  // user-visible name, unique per user
  description String?  @db.Text
  // Ordered list of output columns. Stored as JSON to avoid a child table for v1.
  // Shape: { columns: ExportColumn[] } where ExportColumn is:
  //   { header: string; source: "field" | "default"; field?: MailboxExportField; defaultValue?: string }
  config      Json
  includeSystemMailboxes Boolean @default(false)
  lastUsedAt  DateTime?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  deletedAt   DateTime?

  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, name])
  @@index([userId])
  @@index([deletedAt])
}
```

**Guidelines:**
- Additive only. No backfill. Do **not** `migrate reset`.
- `config` is `Json` to keep schema flexible; validation lives in Zod (Phase 3.2).
- Add `mailboxExportPresets MailboxExportPreset[]` to the `User` model.
- Run `npx prisma migrate dev --name add_mailbox_export_preset`.

---

## Phase 2 — Field catalog & CSV utilities

### 2.1 `src/lib/csv-export/field-catalog.ts`

Single source of truth for which mailbox fields can be exported and how each is rendered.

```ts
export const MAILBOX_EXPORT_FIELDS = [
  "emailAddress",
  "displayName",          // computed: virtualProfile.firstName + " " + lastName
  "firstName",
  "lastName",
  "password",
  "smtpHost",
  "smtpPort",
  "smtpUsername",
  "smtpPassword",
  "smtpSsl",              // computed: always "true" (or derived from port 465/587)
  "imapHost",
  "imapPort",
  "imapUsername",
  "imapPassword",
  "imapSsl",              // computed
  "provider",
  "domain",               // domain.name
  "customer",             // domain.customer.name
  "warmupDailyLimit",
  "warmupIncrementPerDay",
  "warmupOpenRate",
  "warmupReplyRate",
  // ...one entry per exportable column from schema
] as const;

export type MailboxExportField = typeof MAILBOX_EXPORT_FIELDS[number];

export interface FieldDescriptor {
  readonly key: MailboxExportField;
  readonly label: string;                  // UI label in the mapper
  readonly sensitive: boolean;             // marks password-class fields
  readonly render: (m: MailboxForExport) => string;
}

export const FIELD_CATALOG: Readonly<Record<MailboxExportField, FieldDescriptor>>;
```

**Guidelines:**
- Render functions return `string` always (empty string for null). Never `null`/`undefined` in CSV cells.
- `MailboxForExport` is the exact shape returned by `findMailboxesForExport` (see Phase 4.1) — share the type via `import type`.
- Keep render logic pure & synchronous. No DB calls.

### 2.2 `src/lib/csv-export/csv-renderer.ts`

```ts
export interface ExportColumn {
  readonly header: string;
  readonly source: "field" | "default";
  readonly field?: MailboxExportField;
  readonly defaultValue?: string;
}

export interface RenderOptions {
  readonly columns: readonly ExportColumn[];
  readonly mailboxes: readonly MailboxForExport[];
  readonly chunkSize?: number;            // default 500
}

export interface RenderedChunk { readonly filename: string; readonly content: string; }

export function renderCsvChunks(opts: RenderOptions, baseName: string): RenderedChunk[];
```

**Guidelines:**
- RFC 4180 quoting: wrap any cell containing `,`, `"`, `\n`, or `\r` in `"`, escape `"` as `""`.
- Always emit the header row in every chunk.
- Chunk naming: `${baseName}-001.csv`, `${baseName}-002.csv`. Zero-pad to 3 digits.
- Single chunk ⇒ `${baseName}.csv` (no suffix).
- Co-locate `csv-renderer.spec.ts` with cases for: empty mailboxes, quoting, chunk boundary at exactly 500, 501, 1000, 1500 rows.

### 2.3 `src/lib/csv-export/sample-parser.ts`

```ts
export interface ParsedSample {
  readonly headers: readonly string[];
  readonly previewRows: readonly (readonly string[])[]; // first 3 rows
}

export function parseSampleCsv(text: string): ParsedSample;
```

**Guidelines:**
- Tolerate BOM, CRLF, quoted fields.
- Throw a typed `CsvParseError` with a human-readable message; the dialog renders it inline.
- Hard cap input at 256 KB (sample CSVs are tiny by definition).

---

## Phase 3 — Validators

### 3.1 `src/lib/validators/mailbox-export.ts`

```ts
export const exportColumnSchema = z.object({
  header: z.string().min(1).max(120),
  source: z.enum(["field", "default"]),
  field: z.enum(MAILBOX_EXPORT_FIELDS).optional(),
  defaultValue: z.string().max(1000).optional(),
}).refine(
  (c) => (c.source === "field" ? !!c.field : true),
  { message: "field is required when source is 'field'" },
);

export const exportPresetConfigSchema = z.object({
  columns: z.array(exportColumnSchema).min(1).max(200),
});

export const createPresetSchema = z.object({
  name: z.string().min(1).max(80),
  description: z.string().max(500).optional(),
  includeSystemMailboxes: z.boolean().default(false),
  config: exportPresetConfigSchema,
});

export const exportMailboxesSchema = z.object({
  presetId: z.string().cuid().optional(),
  inlineConfig: exportPresetConfigSchema.optional(),
  includeSystemMailboxes: z.boolean().default(false),
  selectedIds: z.array(z.string().cuid()).optional(),
  filters: mailboxListFiltersSchema.optional(),         // reuse from existing validators
}).refine(
  (v) => !!v.presetId !== !!v.inlineConfig,
  { message: "Provide exactly one of presetId or inlineConfig" },
);
```

---

## Phase 4 — Repository layer

### 4.1 `src/repositories/mailbox.repository.ts` (extend)

```ts
export interface ExportFilters extends Omit<MailboxListFilters, never> {
  readonly selectedIds?: readonly string[];
  readonly includeSystem?: boolean;
}

export async function findMailboxesForExport(filters: ExportFilters): Promise<MailboxForExport[]>;
```

**Guidelines:**
- Reuse `buildMailboxListWhere`; layer on `id: { in: selectedIds }` when provided and ignore other filters (selection overrides filters).
- Default `isSystem: false` unless `includeSystem === true`.
- `select`/`include` must cover every field the catalog references — no lazy loads inside `render`.
- **Hard cap at 10,000 rows.** Throw a typed error above that; surface to UI as "Refine your filter — export limit is 10,000 mailboxes."
- No pagination. Single query. `orderBy: { emailAddress: "asc" }` for deterministic chunks.

### 4.2 `src/repositories/mailbox-export-preset.repository.ts` (new)

```ts
export async function createPreset(userId: string, input: CreatePresetInput): Promise<MailboxExportPreset>;
export async function listPresets(userId: string): Promise<MailboxExportPreset[]>;
export async function findPresetById(id: string, userId: string): Promise<MailboxExportPreset | null>;
export async function updatePreset(id: string, userId: string, input: UpdatePresetInput): Promise<MailboxExportPreset>;
export async function softDeletePreset(id: string, userId: string): Promise<void>;
export async function touchPresetLastUsed(id: string): Promise<void>;
```

**Guidelines:**
- Always scope queries by `userId` and `deletedAt: null`.
- `listPresets` orders by `lastUsedAt desc nulls last, name asc`.

---

## Phase 5 — Service layer

### 5.1 `src/services/mailbox-export.service.ts` (new)

```ts
export interface BuildBundleInput {
  readonly userId: string;
  readonly presetId?: string;
  readonly inlineConfig?: ExportPresetConfig;
  readonly filters?: MailboxListFilters;
  readonly selectedIds?: readonly string[];
  readonly includeSystemMailboxes?: boolean;
}

export interface ExportBundle {
  readonly files: readonly RenderedChunk[];
  readonly totalRows: number;
  readonly presetName: string;
}

export async function buildCsvBundle(input: BuildBundleInput): Promise<ExportBundle>;
export async function savePresetFromInline(userId: string, name: string, description: string | undefined, config: ExportPresetConfig, includeSystemMailboxes: boolean): Promise<MailboxExportPreset>;
```

**Guidelines:**
- Resolve config: `presetId` → load preset (404 if not found); else use `inlineConfig`.
- Fetch mailboxes via `findMailboxesForExport`.
- Call `renderCsvChunks` with the resolved columns.
- `baseName` = slugified preset name OR `mailboxes-${YYYYMMDD-HHmm}` for inline-only.
- If `presetId` used, call `touchPresetLastUsed` (fire-and-forget — do not block download).
- Log an audit event: `{ userId, presetId?, rowCount, fileCount, hadSensitiveFields }`.

### 5.2 Reuse / wire-up

- No new HTTP. No external SDKs. No `lib/http.ts` usage.

---

## Phase 6 — Actions

### 6.1 `src/actions/mailbox-export.actions.ts` (new)

All actions use `withValidation` + return `ActionResult<T>`.

```ts
export async function exportMailboxesAction(input: ExportMailboxesInput):
  Promise<ActionResult<{ files: { filename: string; contentBase64: string }[]; totalRows: number; presetName: string }>>;

export async function createMailboxExportPresetAction(input: CreatePresetInput):
  Promise<ActionResult<{ id: string; name: string }>>;

export async function updateMailboxExportPresetAction(id: string, input: UpdatePresetInput):
  Promise<ActionResult<{ id: string }>>;

export async function deleteMailboxExportPresetAction(id: string):
  Promise<ActionResult<{ id: string }>>;

export async function listMailboxExportPresetsAction():
  Promise<ActionResult<{ presets: PresetSummary[] }>>;
```

**Guidelines:**
- `exportMailboxesAction` returns CSV bodies as base64 strings (server actions cannot stream binary). Soft cap response at ~8 MB total; if exceeded, switch strategy:
  - Upload chunks to S3 via existing `s3.service.ts`, return signed URLs (15 min TTL).
  - Decision flag inside service, transparent to client.
- All actions require an authenticated session; permission check = "user owns these mailboxes" is already enforced via `userScope`.

### 6.2 Page wiring

- `src/app/(dashboard)/dashboard/mailboxes/page.tsx` → fetch presets list server-side, pass to `MailboxListClient`.

---

## Phase 7 — UI & UX

> **UX north star:** a non-technical user who has never seen the feature should be able to export 2,000 mailboxes to Instantly in under 60 seconds, without reading any docs.

### 7.1 UX principles (apply everywhere in this feature)

1. **Show, don't tell.** Every step shows a live preview of what will be exported (row count, file count, first 3 rows).
2. **One decision per screen.** Never ask the user to do mapping + naming + filtering at the same time.
3. **Smart defaults.** Auto-detect column mappings by fuzzy-matching sample headers (`Email`, `email_address`, `EMAIL` → `emailAddress`). User only confirms.
4. **Recover, don't block.** Errors offer the next action inline ("Wrong file? Re-upload" instead of just "Invalid CSV").
5. **No jargon.** "Mailbox field" not "DB column". "SMTP password" not "encrypted credential". "Download" not "export bundle".
6. **Reversible.** Every step has Back. Closing mid-flow saves a draft for 24 h so the user can resume.

### 7.2 Entry point — the Export button

Location: header `CardAction` of mailboxes page, left of "Add Mailbox".

```
┌────────────────────────────────────────┐
│  [⬇ Export ▾]   [+ Add Mailbox]        │
└────────────────────────────────────────┘
       │
       ▼ (dropdown opens)
  ┌──────────────────────────────────────────┐
  │ Quick export                              │
  │  ⚡ Instantly v1 — high warmup    1,247  │  ← saved presets, ordered by lastUsedAt
  │  ⚡ Smartlead default              1,247  │     count = mailboxes that will export
  │  ⚡ Lemlist basic                  1,247  │
  │ ───────────────────────────────────────── │
  │  📄 New export from sample CSV…           │
  │  ⚙  Manage saved formats…                 │
  └──────────────────────────────────────────┘
```

**Behaviour:**
- Button label changes based on selection:
  - 0 selected → "Export all 1,247 filtered"
  - N selected → "Export 23 selected"
- Quick-export rows show the count badge in muted text so the user knows *what* they're about to download before clicking.
- Clicking a saved preset = immediate download, no dialog. A toast appears: "Preparing 3 CSV files…" → "Downloaded ✓".
- If `totalAll === 0`, the button is **hidden** (not disabled — empty state already explains there's nothing to export).

### 7.3 The dialog — guided wizard

Used only for "New export from sample CSV". 4 steps, visible stepper at top, Back/Next at bottom. Each step is one component.

```
┌─ Export mailboxes to CSV ───────────────────────────── ✕ ┐
│                                                          │
│  ●━━━━━━○━━━━━━○━━━━━━○                                  │
│  Upload   Map    Review  Done                            │
│  ─────────────────────────────────────────────────────  │
│                                                          │
│            [ step content here ]                         │
│                                                          │
│  ─────────────────────────────────────────────────────  │
│                              [ Back ]      [ Next → ]    │
└──────────────────────────────────────────────────────────┘
```

#### Step 1 — Upload sample

```
┌──────────────────────────────────────────────┐
│  Which sequencer are you uploading to?       │
│                                              │
│  Drop your sequencer's sample CSV here.      │
│  We'll match it column-by-column.            │
│                                              │
│   ┌────────────────────────────────────┐    │
│   │                                    │    │
│   │      ⬆  Drag CSV or click          │    │
│   │      Max 256 KB · headers required │    │
│   │                                    │    │
│   └────────────────────────────────────┘    │
│                                              │
│  Don't have one? [ Use Instantly template ]  │
│                  [ Use Smartlead template ]  │
│                  [ Use Lemlist template ]    │
└──────────────────────────────────────────────┘
```

- **Bundled templates** ship in `src/lib/csv-export/templates/*.csv` so the user is never stuck if they lost their sample file. Templates are real CSVs shipped with the build (verified against current sequencer docs at build time — see Phase 9).
- Drag-and-drop + click-to-browse. Single file only.
- On success → auto-advance to Step 2. No "Next" click needed.
- Error states render *inside* the drop zone, not as a toast:
  - "File too big (480 KB). Sample CSVs should only contain headers + a couple of example rows."
  - "We couldn't read this file. Is it really a CSV? [ Try another ]"

#### Step 2 — Map columns

The hardest screen. Make it impossible to get wrong.

```
┌─────────────────────────────────────────────────────────────────┐
│  We found 14 columns in your sample. Confirm what each one is. │
│                                                                 │
│  ✓ 11 auto-matched     ⚠ 3 need your attention                  │
│                                                                 │
│  ┌─ Sample column ─────┬─ Where does this come from? ──────┐   │
│  │ Email               │ [📧 Email address          ▾]  ✓  │   │
│  │ Password            │ [🔒 SMTP password          ▾]  ✓  │   │
│  │ SMTP Host           │ [🌐 SMTP host              ▾]  ✓  │   │
│  │ SMTP Port           │ [#  SMTP port              ▾]  ✓  │   │
│  │ SMTP Username       │ [👤 SMTP username          ▾]  ✓  │   │
│  │ Display Name        │ [🏷 Display name           ▾]  ✓  │   │
│  │ Daily Limit         │ [✏ Fixed value: 30      ] ⚠      │   │  ← unmatched, user typed default
│  │ Track Domain        │ [— Choose…                 ▾]  ⚠ │   │  ← needs attention
│  │ Tag                 │ [✏ Fixed value:          ]       │   │
│  └─────────────────────┴────────────────────────────────────┘   │
│                                                                 │
│   ▸ Show 3 preview rows                                         │
└─────────────────────────────────────────────────────────────────┘
```

**Mechanics:**
- **Auto-match** runs on mount using fuzzy similarity (Dice coefficient on lowercased, de-punctuated tokens) against `FIELD_CATALOG[*].label` AND a per-field synonym list (`emailAddress`: ["email", "email address", "e-mail", "from"]). Threshold ≥ 0.8 = auto-match.
- Three states per row, color-coded:
  - ✓ green: auto-matched, user can change.
  - ⚠ amber: ambiguous / needs choice. Counter at top tells user how many remain.
  - ✏ neutral: user has typed a fixed default value.
- Dropdown groups: **Mailbox fields** (📧 sensitive ones marked), **Use a fixed value** (opens inline input), **Skip this column** (writes empty string).
- "Show preview rows" expands a mini-table showing 3 real mailboxes rendered through the current mapping. Updates live as the user changes mappings — closes the gap between "I made a choice" and "what will the file actually look like".
- Next button is disabled until 0 amber rows remain. Tooltip on disabled state: "Set a value for 'Track Domain' to continue."

#### Step 3 — Review & save

```
┌────────────────────────────────────────────────────────┐
│  Ready to export                                       │
│                                                        │
│  📦 1,247 mailboxes  →  3 CSV files  (500 per file)    │
│  📁 Will download as: mailboxes-2026-06-02.zip         │
│                                                        │
│  ⚠ This export includes passwords. Only share with    │
│    your sequencer.                                     │
│                                                        │
│  ─────────────────────────────────────────────────────│
│                                                        │
│  ☐ Save this format for next time                      │
│     ┌─────────────────────────────────────────────┐   │  ← input appears when checked
│     │ e.g. Instantly v1 — high warmup throughput  │   │
│     └─────────────────────────────────────────────┘   │
│     You'll see it in the Export menu as a one-click   │
│     option.                                            │
│                                                        │
│                              [ Back ]   [ ⬇ Download ] │
└────────────────────────────────────────────────────────┘
```

- Filename preview is **literal** — what they see is what hits their Downloads folder.
- Sensitive-field warning only appears if mapping actually includes one. Don't cry wolf.
- "Save this format" is unchecked by default (KISS — don't force naming for one-offs).
- If checked, name input shows real-time validation: "✓ Available" / "✗ You already have a format called this".

#### Step 4 — Done

```
┌──────────────────────────────────────────────┐
│            ✓ Exported 1,247 mailboxes        │
│                                              │
│   mailboxes-2026-06-02.zip   [ ⬇ Download ]  │
│                                              │
│   Saved as "Instantly v1 — high warmup"     │
│   You can re-export with one click from the  │
│   Export menu.                               │
│                                              │
│              [ Done ]   [ Export more… ]     │
└──────────────────────────────────────────────┘
```

- Download starts automatically; this screen lets the user **re-trigger** download if their browser blocked it.
- "Export more" returns to Step 1 (lets a power user prep another sequencer back-to-back).

### 7.4 Manage saved formats screen

Route: `/dashboard/mailboxes/export-formats` (linked from dropdown footer).

```
Saved export formats                              [+ New format]

┌────────────────────────────────────────────────────────────────┐
│ Name                       Columns  Last used         Actions  │
│ ──────────────────────────────────────────────────────────────│
│ Instantly v1 — high wu     14       2 hours ago      ⋯         │
│ Smartlead default          12       Yesterday        ⋯         │
│ Lemlist basic              9        Never            ⋯         │
└────────────────────────────────────────────────────────────────┘
```

Row actions (⋯ menu): **Edit**, **Duplicate**, **Rename**, **Delete**. Edit reopens the wizard pre-filled at Step 2.

### 7.5 Empty / edge states (designed explicitly — no defaults)

| Situation | What user sees |
|---|---|
| No mailboxes match filter & user clicks preset | Toast: "No mailboxes match your current filters. Clear filters or pick others." (link clears filters). |
| Export > 10,000 cap | Inline error in Step 3: "Exports are capped at 10,000 mailboxes per run. You have 12,847. Use the customer/domain filter to narrow down, then try again." |
| Sample CSV has duplicate headers | Step 1 error: "We found 2 columns named 'Email'. CSVs need unique headers. Rename one and re-upload." |
| Saved preset references a field that no longer exists (schema change) | Preset shown in dropdown with a warning icon. Quick-export disabled; tooltip: "This format uses an outdated field. [ Open to fix ]". |
| Browser blocks auto-download (popup blocker) | Step 4 shows the manual Download button prominently; banner: "Your browser blocked the download. Click below to save the file." |
| Network failure mid-export | Toast with retry: "Export failed. [ Retry ]". No partial files leak. |

### 7.6 Component file map (under `src/components/mailboxes/export/`)

| File | Responsibility |
|---|---|
| `export-menu.tsx` | The dropdown button — quick presets + "New export" + "Manage". Owns the immediate-export path for saved presets. |
| `export-wizard-dialog.tsx` | Dialog shell + stepper + Back/Next. Holds wizard state (mapping, filename, preset draft). |
| `step-upload-sample.tsx` | Drop zone + bundled-template buttons + parse-error display. |
| `step-map-columns.tsx` | Auto-match runner + the mapping table + live preview drawer. |
| `step-review.tsx` | Row/file count summary + sensitive warning + save-preset form. |
| `step-done.tsx` | Success card + manual download button + "Export more" reset. |
| `mapping-row.tsx` | One row of the mapper (sample column ↔ target dropdown OR fixed-value input). Pure presentational. |
| `field-picker.tsx` | Grouped `<Select>`: Mailbox fields / Fixed value / Skip. Reused by `mapping-row`. |
| `preview-drawer.tsx` | The collapsible 3-row preview. Pure presentational. |
| `saved-formats-table.tsx` | The manage-formats page table. |

### 7.7 Auto-match heuristic (in `src/lib/csv-export/auto-match.ts`)

```ts
export interface AutoMatchResult {
  readonly mapping: Readonly<Record<string, MailboxExportField | null>>; // sample header → field or null
  readonly matchedCount: number;
  readonly ambiguousCount: number;
}

export function autoMatchHeaders(sampleHeaders: readonly string[]): AutoMatchResult;
```

- Implements Dice coefficient on bigrams of normalized strings (`lowercase`, strip non-alphanumeric).
- Synonym table colocated in `field-catalog.ts` (`FIELD_CATALOG[key].synonyms: readonly string[]`).
- Threshold 0.8 → auto-match; 0.5–0.8 → returned as suggestion (rendered in dropdown with a "suggested" badge but not auto-selected); < 0.5 → no suggestion.
- Spec: `auto-match.spec.ts` — verify Instantly, Smartlead, Lemlist real header sets all reach ≥ 90% auto-match.

### 7.8 Draft persistence (so closing the dialog isn't punitive)

- On every wizard state change, persist `{ step, mapping, sampleHeaders, presetDraft }` to `localStorage` under key `mbx-export-draft-v1`.
- TTL 24 h (timestamp stored alongside).
- On dialog open: if draft exists, show a top banner "Resume your previous export? [ Resume ] [ Start over ]".
- Cleared on successful download.

### 7.9 Integration with `mailbox-list-client.tsx`

- New prop: `readonly presets: readonly PresetSummary[]`.
- New prop: `readonly totalForExport: number` (count under current filter, ignoring pagination — already in `total`).
- Render `<ExportMenu mode={selected.size > 0 ? "selection" : "filter"} count={selected.size || total} … />` in `CardAction`.
- After successful export with selection mode, call `setSelected(new Set())` so the user isn't left with stale highlights.

### 7.10 Download mechanics — `src/lib/csv-export/download.ts` (client-only)

- 1 file → `Blob` + anchor click → suggested filename from server.
- ≥ 2 files → build ZIP with `jszip` (add to deps if missing). One click, one file. Never spawn 4 download prompts.
- Signed-URL response (large exports) → fetch each URL client-side, build the same ZIP, then click. Keeps the user's experience identical regardless of backend strategy.
- File-saver fallback: use a hidden `<a download>` element; do not rely on `window.open` (popup blockers).

### 7.11 Accessibility & responsive

- Dialog: full-screen on `<sm`, centered modal on `≥sm`. Min target size 44 px on mobile.
- Mapping table: on mobile, collapses to a stacked card per row (sample header on top, picker below).
- Stepper: visible labels on desktop, numeric dots on mobile with an aria-live announcement when step changes.
- All form controls labeled; the wizard is fully keyboard-navigable (Tab order matches visual order; Enter advances when Next is enabled).
- Color is never the only signal — ✓ / ⚠ / ✏ glyphs accompany the green / amber / neutral states.

---

## Phase 8 — Testing (TDD — write specs FIRST)

Co-located spec files required for everything new:

| Spec | Key cases |
|---|---|
| `lib/csv-export/csv-renderer.spec.ts` | quoting, chunking at 500/501/1000, single-file naming, default-value substitution, header order |
| `lib/csv-export/sample-parser.spec.ts` | BOM, CRLF, quoted commas, oversize input rejection, duplicate-header error |
| `lib/csv-export/auto-match.spec.ts` | Instantly/Smartlead/Lemlist headers reach ≥90% auto-match, synonym hits, threshold boundary cases |
| `lib/csv-export/field-catalog.spec.ts` | every field has render + label + synonyms; sensitive flag on password-class fields; render returns string for null sources |
| `repositories/mailbox.repository.spec.ts` (extend) | `findMailboxesForExport`: selection overrides filter, system excluded by default, 10k cap throws |
| `repositories/mailbox-export-preset.repository.spec.ts` | scoping by userId, soft-delete hides preset, `touchPresetLastUsed` updates timestamp |
| `services/mailbox-export.service.spec.ts` | preset path, inline path, preset+inline rejected, missing preset throws, sensitive audit log emitted |
| `actions/mailbox-export.actions.spec.ts` | zod failures → `ActionResult.success=false`, S3 fallback when payload > threshold, unauth → redirect |
| `components/mailboxes/export/*.spec.tsx` | dialog flow, mapper change events, save-preset checkbox toggles name input, error states render, draft-resume banner appears when localStorage has draft, mobile stacked layout below `sm` breakpoint |

Run `npm test` — zero failures required before marking complete.

---

## Phase 9 — Rollout checklist

1. Run `npx prisma migrate dev --name add_mailbox_export_preset`.
2. Land Phases 2–5 with full spec coverage.
3. Ship bundled sequencer templates at `src/lib/csv-export/templates/{instantly,smartlead,lemlist}.csv`. Add a CI step (`scripts/verify-export-templates.ts`) that re-fetches each sequencer's documented sample on every build and fails if headers drift.
4. Land action + UI behind a feature flag (`NEXT_PUBLIC_MAILBOX_EXPORT_ENABLED`) for first deploy; remove flag after one week of clean usage.
5. Run an internal usability pass: 1 non-technical teammate exports 2,000 mailboxes to Instantly **without instructions**. Time-to-success target: <60 s. Record any hesitation points and fix before flag removal.
6. Add a one-line note to `MEMORY.md` linking this plan once shipped.

---

## Deliberately not in this plan (explicit YAGNI)

- **No shared/team presets.** User-scoped only. Add later if requested.
- **No per-field transforms** (uppercase, prefix, etc.). The "static default" covers 90% of real cases; bespoke transforms can be a v2.
- **No preview-with-real-data step.** Adds complexity; the field catalog + sample headers are enough to validate the mapping.
- **No CSV import here.** This plan is export-only; import is a separate feature.
- **No reusable `<ColumnMapper>` abstraction.** Single consumer; promote only when a 2nd export surface appears (KISS).
