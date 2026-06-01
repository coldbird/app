"use client";

import { useState, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  IconArrowLeft,
  IconDownload,
  IconAlertTriangle,
  IconPackage,
  IconFile,
} from "@tabler/icons-react";
import { useServerAction } from "@/hooks/use-server-action";
import {
  exportMailboxesAction,
  createMailboxExportPresetAction,
} from "@/actions/mailbox-export.actions";
import { downloadExportFiles, type DownloadFile } from "@/lib/csv-export/download";
import { FIELD_CATALOG } from "@/lib/csv-export/field-catalog";
import type { ExportColumn } from "@/lib/csv-export/csv-renderer";

interface StepReviewProps {
  readonly columns: ExportColumn[];
  readonly totalCount: number;
  readonly selectedIds: readonly string[];
  readonly filters: {
    readonly statuses: readonly string[];
    readonly providers: readonly string[];
    readonly search: string;
    readonly domainId: string;
    readonly customerId: string;
    readonly profileId: string;
    readonly isAdmin: boolean | null;
  };
  readonly onBack: () => void;
  readonly onComplete: (
    files: DownloadFile[],
    totalRows: number,
    presetName: string,
    savedAs: string | null,
  ) => void;
}

export function StepReview({
  columns,
  totalCount,
  selectedIds,
  filters,
  onBack,
  onComplete,
}: StepReviewProps) {
  const [savePreset, setSavePreset] = useState(false);
  const [presetName, setPresetName] = useState("");
  const { execute, isPending } = useServerAction({
    successMessage: "Export ready.",
    refresh: false,
  });

  const fileCount = Math.ceil(totalCount / 500);
  const hasSensitive = useMemo(
    () =>
      columns.some(
        (c) => c.source === "field" && c.field && FIELD_CATALOG[c.field].sensitive,
      ),
    [columns],
  );

  const now = new Date();
  const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const baseFilename =
    savePreset && presetName
      ? presetName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
      : `mailboxes-${dateStr}`;
  const downloadName =
    fileCount > 1 ? `${baseFilename}.zip` : `${baseFilename}.csv`;

  const canExport = !savePreset || presetName.trim().length > 0;

  const handleExport = useCallback(() => {
    execute(async () => {
      // If saving preset, create it first
      let savedAs: string | null = null;
      if (savePreset && presetName.trim()) {
        const presetResult = await createMailboxExportPresetAction({
          name: presetName.trim(),
          config: { columns },
          includeSystemMailboxes: false,
        });
        if (presetResult.success && presetResult.data) {
          savedAs = presetResult.data.name;
        }
      }

      // Build and download
      const result = await exportMailboxesAction({
        inlineConfig: { columns },
        selectedIds: selectedIds.length > 0 ? [...selectedIds] as string[] : undefined,
        filters:
          selectedIds.length > 0
            ? undefined
            : {
                statuses: filters.statuses.length > 0 ? [...filters.statuses] : undefined,
                providers: filters.providers.length > 0 ? [...filters.providers] : undefined,
                search: filters.search || undefined,
                domainId: filters.domainId || undefined,
                customerId: filters.customerId || undefined,
                profileId: filters.profileId || undefined,
                isAdmin: filters.isAdmin,
              },
      });

      if (result.success && result.data) {
        await downloadExportFiles(result.data.files, result.data.presetName);
        onComplete(
          result.data.files as DownloadFile[],
          result.data.totalRows,
          result.data.presetName,
          savedAs,
        );
      }

      return result;
    });
  }, [execute, columns, selectedIds, filters, savePreset, presetName, onComplete]);

  return (
    <div className="space-y-5">
      {/* Summary */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium">Ready to export</h3>

        <div className="flex items-center gap-4 text-sm">
          <span className="flex items-center gap-1.5">
            <IconPackage className="size-4 text-muted-foreground" />
            <strong>{totalCount}</strong> mailboxes
          </span>
          <span className="text-muted-foreground">→</span>
          <span className="flex items-center gap-1.5">
            <IconFile className="size-4 text-muted-foreground" />
            <strong>{fileCount}</strong> CSV file{fileCount > 1 ? "s" : ""}
            <span className="text-muted-foreground">(500 per file)</span>
          </span>
        </div>

        <p className="text-xs text-muted-foreground">
          Will download as: <strong>{downloadName}</strong>
        </p>
      </div>

      {/* Sensitive warning */}
      {hasSensitive && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30 px-4 py-3">
          <IconAlertTriangle className="size-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
          <p className="text-sm text-amber-800 dark:text-amber-200">
            This export includes passwords. Only share with your sequencer.
          </p>
        </div>
      )}

      {/* Save preset */}
      <div className="space-y-3 border-t pt-4">
        <div className="flex items-center gap-2">
          <Checkbox
            id="save-preset"
            checked={savePreset}
            onCheckedChange={(v) => setSavePreset(v === true)}
          />
          <Label htmlFor="save-preset" className="text-sm cursor-pointer">
            Save this format for next time
          </Label>
        </div>

        {savePreset && (
          <div className="space-y-1.5 pl-6">
            <Input
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder="e.g. Instantly v1 — high warmup throughput"
              className="h-9 text-sm"
              maxLength={80}
            />
            <p className="text-xs text-muted-foreground">
              You&apos;ll see it in the Export menu as a one-click option.
            </p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between pt-2">
        <Button variant="outline" size="sm" onClick={onBack} disabled={isPending}>
          <IconArrowLeft className="mr-1.5 size-3.5" />
          Back
        </Button>
        <Button
          size="sm"
          onClick={handleExport}
          disabled={isPending || !canExport}
        >
          <IconDownload className="mr-1.5 size-3.5" />
          {isPending ? "Exporting…" : "Download"}
        </Button>
      </div>
    </div>
  );
}
