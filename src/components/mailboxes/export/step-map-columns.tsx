"use client";

import { useState, useMemo, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconAlertTriangle,
  IconPencil,
  IconEye,
  IconEyeOff,
  IconX,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { FIELD_CATALOG, type MailboxExportField } from "@/lib/csv-export/field-catalog";
import type { ExportColumn } from "@/lib/csv-export/csv-renderer";

// ─── Types ──────────────────────────────────────────────────────────────

interface StepMapColumnsProps {
  readonly sampleHeaders: readonly string[];
  readonly previewRows: readonly (readonly string[])[];
  readonly initialColumns: ExportColumn[];
  readonly onBack: () => void;
  readonly onComplete: (columns: ExportColumn[]) => void;
}

type MappingSource = "field" | "default" | "skip";

interface MappingEntry {
  source: MappingSource;
  field: MailboxExportField | null;
  defaultValue: string;
}

// ─── Field groups ───────────────────────────────────────────────────────

const FIELD_GROUPS: readonly { label: string; fields: readonly MailboxExportField[] }[] = [
  {
    label: "Account",
    fields: ["emailAddress", "displayName", "firstName", "lastName", "replyToEmail", "signatureHtml", "password", "provider", "domain", "customer", "status"],
  },
  {
    label: "SMTP",
    fields: ["smtpHost", "smtpPort", "smtpUsername", "smtpPassword", "smtpSsl"],
  },
  {
    label: "IMAP",
    fields: ["imapHost", "imapPort", "imapUsername", "imapPassword", "imapSsl"],
  },
  {
    label: "Warmup",
    fields: ["warmupDailyLimit", "warmupIncrementPerDay", "warmupDisableSlowRamp", "warmupOpenRate", "warmupReplyRate", "warmupSpamProtection", "warmupMarkImportant", "warmupReadEmulation", "warmupWeekdaysOnly"],
  },
  {
    label: "Other",
    fields: ["profileImageBase64", "profileImageUrl"],
  },
];

// ─── Component ──────────────────────────────────────────────────────────

export function StepMapColumns({
  sampleHeaders,
  previewRows,
  initialColumns,
  onBack,
  onComplete,
}: StepMapColumnsProps) {
  const [showPreview, setShowPreview] = useState(false);

  // Track headers as mutable state so users can add new columns
  const [headers, setHeaders] = useState<string[]>(() => [...sampleHeaders]);

  const [mappings, setMappings] = useState<MappingEntry[]>(() =>
    sampleHeaders.map((_, i) => {
      const col = initialColumns[i];
      if (!col) return { source: "skip" as const, field: null, defaultValue: "" };
      if (col.source === "field" && col.field) {
        return { source: "field" as const, field: col.field, defaultValue: "" };
      }
      if (col.source === "default") {
        return {
          source: col.defaultValue ? ("default" as const) : ("skip" as const),
          field: null,
          defaultValue: col.defaultValue ?? "",
        };
      }
      return { source: "skip" as const, field: null, defaultValue: "" };
    }),
  );

  const { matchedCount, needsAttentionCount } = useMemo(() => {
    let matched = 0;
    let needs = 0;
    for (const m of mappings) {
      if (m.source === "field" && m.field) {
        matched++;
      } else if (m.source === "skip" || (m.source === "default" && !m.defaultValue)) {
        needs++;
      }
    }
    return { matchedCount: matched, needsAttentionCount: needs };
  }, [mappings]);

  const canProceed = needsAttentionCount === 0;

  const updateMapping = useCallback((index: number, update: Partial<MappingEntry>) => {
    setMappings((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...update };
      return next;
    });
  }, []);

  const handleSourceChange = useCallback(
    (index: number, value: string) => {
      if (value === "__default__") {
        updateMapping(index, { source: "default", field: null });
      } else if (value === "__skip__") {
        updateMapping(index, { source: "skip", field: null, defaultValue: "" });
      } else {
        updateMapping(index, {
          source: "field",
          field: value as MailboxExportField,
          defaultValue: "",
        });
      }
    },
    [updateMapping],
  );

  const addColumn = useCallback(() => {
    setHeaders((prev) => [...prev, `Column ${prev.length + 1}`]);
    setMappings((prev) => [...prev, { source: "skip", field: null, defaultValue: "" }]);
  }, []);

  const removeColumn = useCallback((index: number) => {
    setHeaders((prev) => prev.filter((_, i) => i !== index));
    setMappings((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const updateHeader = useCallback((index: number, name: string) => {
    setHeaders((prev) => {
      const next = [...prev];
      next[index] = name;
      return next;
    });
  }, []);

  const handleSubmit = useCallback(() => {
    const columns: ExportColumn[] = headers.map((header, i) => {
      const m = mappings[i];
      if (m.source === "field" && m.field) {
        return { header, source: "field" as const, field: m.field };
      }
      if (m.source === "default") {
        return { header, source: "default" as const, defaultValue: m.defaultValue };
      }
      return { header, source: "default" as const, defaultValue: "" };
    });
    onComplete(columns);
  }, [headers, mappings, onComplete]);

  return (
    <div className="space-y-4">
      {/* Status bar */}
      <div className="flex items-center gap-3 text-sm">
        <span className="text-muted-foreground">
          {headers.length} columns
        </span>
        <span className="text-muted-foreground">·</span>
        {matchedCount > 0 && (
          <span className="flex items-center gap-1 text-green-600 dark:text-green-400">
            <IconCheck className="size-3.5" />
            {matchedCount} mapped
          </span>
        )}
        {needsAttentionCount > 0 && (
          <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
            <IconAlertTriangle className="size-3.5" />
            {needsAttentionCount} unmapped
          </span>
        )}
      </div>

      {/* Mapping rows */}
      <div className="space-y-2 max-h-[45vh] overflow-y-auto pr-1">
        {headers.map((header, i) => {
          const m = mappings[i];
          const isMatched = m.source === "field" && m.field;
          const isDefault = m.source === "default" && m.defaultValue;
          const needsAttention =
            m.source === "skip" || (m.source === "default" && !m.defaultValue);
          const isAdded = i >= sampleHeaders.length;

          return (
            <div
              key={`col-${i}`}
              className={`flex items-center gap-3 rounded-lg border px-3 py-2 transition-colors ${
                isMatched
                  ? "border-green-200 bg-green-50/50 dark:border-green-900 dark:bg-green-950/20"
                  : needsAttention
                    ? "border-amber-200 bg-amber-50/50 dark:border-amber-900 dark:bg-amber-950/20"
                    : "border-border"
              }`}
            >
              {/* Status dot */}
              <div
                className={`size-2 shrink-0 rounded-full ${
                  isMatched
                    ? "bg-green-500"
                    : isDefault
                      ? "bg-blue-500"
                      : "bg-amber-400"
                }`}
              />

              {/* Column name — editable for added columns */}
              {isAdded ? (
                <Input
                  value={header}
                  onChange={(e) => updateHeader(i, e.target.value)}
                  placeholder="Column name"
                  className="h-7 text-sm font-medium min-w-[120px] max-w-[160px]"
                />
              ) : (
                <span className="text-sm font-medium min-w-[120px] truncate">
                  {header}
                </span>
              )}

              {/* Arrow */}
              <IconArrowRight className="size-3.5 text-muted-foreground shrink-0" />

              {/* Mapping control */}
              <div className="flex-1 min-w-0">
                {m.source === "default" ? (
                  <div className="flex items-center gap-2">
                    <Input
                      value={m.defaultValue}
                      onChange={(e) =>
                        updateMapping(i, { defaultValue: e.target.value })
                      }
                      placeholder="Enter fixed value…"
                      className="h-8 text-sm"
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-8 shrink-0"
                      onClick={() =>
                        updateMapping(i, { source: "skip", field: null, defaultValue: "" })
                      }
                    >
                      <IconX className="size-3.5" />
                    </Button>
                  </div>
                ) : (
                  <Select
                    value={
                      m.source === "field" && m.field
                        ? m.field
                        : m.source === "skip"
                          ? "__skip__"
                          : ""
                    }
                    onValueChange={(v) => handleSourceChange(i, v)}
                  >
                    <SelectTrigger className="h-8 text-sm">
                      <SelectValue placeholder="Choose mapping…" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[280px]">
                      {FIELD_GROUPS.map((group) => (
                        <SelectGroup key={group.label}>
                          <SelectLabel className="text-xs text-muted-foreground font-semibold">
                            {group.label}
                          </SelectLabel>
                          {group.fields.map((fk) => {
                            const desc = FIELD_CATALOG[fk];
                            return (
                              <SelectItem key={fk} value={fk}>
                                {desc.sensitive && "🔒 "}{desc.label}
                              </SelectItem>
                            );
                          })}
                        </SelectGroup>
                      ))}
                      <SelectGroup>
                        <SelectLabel className="text-xs text-muted-foreground font-semibold">
                          Actions
                        </SelectLabel>
                        <SelectItem value="__default__">
                          <span className="flex items-center gap-1.5">
                            <IconPencil className="size-3" />
                            Fixed value
                          </span>
                        </SelectItem>
                        <SelectItem value="__skip__">Skip column</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                )}
              </div>

              {/* Remove button for added columns */}
              {isAdded && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="size-7 shrink-0 text-muted-foreground hover:text-destructive"
                  onClick={() => removeColumn(i)}
                >
                  <IconTrash className="size-3.5" />
                </Button>
              )}
            </div>
          );
        })}
      </div>

      {/* Add column button */}
      <Button
        variant="outline"
        size="sm"
        className="text-xs"
        onClick={addColumn}
      >
        <IconPlus className="mr-1.5 size-3.5" />
        Add column
      </Button>

      {/* Preview toggle */}
      {previewRows.length > 0 && (
        <div>
          <Button
            variant="ghost"
            size="sm"
            className="text-xs"
            onClick={() => setShowPreview((v) => !v)}
          >
            {showPreview ? (
              <IconEyeOff className="mr-1.5 size-3.5" />
            ) : (
              <IconEye className="mr-1.5 size-3.5" />
            )}
            {showPreview ? "Hide" : "Show"} sample data
          </Button>

          {showPreview && (
            <div className="mt-2 rounded-lg border overflow-x-auto">
              <table className="text-xs w-full">
                <thead>
                  <tr className="bg-muted">
                    {sampleHeaders.map((h, i) => (
                      <th key={`${h}-${i}`} className="px-3 py-1.5 text-left font-medium text-muted-foreground whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {previewRows.map((row, ri) => (
                    <tr key={ri} className="border-t">
                      {sampleHeaders.map((_, ci) => (
                        <td key={ci} className="px-3 py-1.5 whitespace-nowrap text-muted-foreground">
                          {row[ci] ?? ""}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between pt-2">
        <Button variant="outline" size="sm" onClick={onBack}>
          <IconArrowLeft className="mr-1.5 size-3.5" />
          Back
        </Button>
        <Button
          size="sm"
          onClick={handleSubmit}
          disabled={!canProceed}
          title={
            !canProceed
              ? `Map or set a value for ${needsAttentionCount} column(s) to continue.`
              : undefined
          }
        >
          Next
          <IconArrowRight className="ml-1.5 size-3.5" />
        </Button>
      </div>
    </div>
  );
}
