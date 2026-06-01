"use client";

import { useCallback } from "react";
import { Button } from "@/components/ui/button";
import { IconCheck, IconDownload, IconRefresh } from "@tabler/icons-react";
import { downloadExportFiles, type DownloadFile } from "@/lib/csv-export/download";

interface StepDoneProps {
  readonly files: readonly DownloadFile[];
  readonly totalRows: number;
  readonly presetName: string;
  readonly savedPresetName: string | null;
  readonly onDone: () => void;
  readonly onExportMore: () => void;
}

export function StepDone({
  files,
  totalRows,
  presetName,
  savedPresetName,
  onDone,
  onExportMore,
}: StepDoneProps) {
  const handleRedownload = useCallback(async () => {
    await downloadExportFiles(files, presetName);
  }, [files, presetName]);

  const filename =
    files.length === 1 ? files[0].filename : `${presetName}.zip`;

  return (
    <div className="flex flex-col items-center gap-5 py-6">
      {/* Success icon */}
      <div className="flex items-center justify-center size-14 rounded-full bg-green-100 dark:bg-green-900/30">
        <IconCheck className="size-7 text-green-600 dark:text-green-400" />
      </div>

      <div className="text-center space-y-1">
        <h3 className="text-lg font-semibold">
          Exported {totalRows.toLocaleString()} mailboxes
        </h3>
        <p className="text-sm text-muted-foreground">
          {files.length} file{files.length > 1 ? "s" : ""} ready
        </p>
      </div>

      {/* Download card */}
      <div className="flex items-center gap-3 rounded-lg border px-4 py-3 w-full max-w-sm">
        <span className="flex-1 text-sm font-medium truncate">{filename}</span>
        <Button size="sm" variant="outline" onClick={handleRedownload}>
          <IconDownload className="mr-1.5 size-3.5" />
          Download
        </Button>
      </div>

      {/* Saved preset notice */}
      {savedPresetName && (
        <p className="text-sm text-muted-foreground text-center max-w-sm">
          Saved as &ldquo;{savedPresetName}&rdquo;. You can re-export with one
          click from the Export menu.
        </p>
      )}

      {/* Actions */}
      <div className="flex items-center gap-3 pt-2">
        <Button variant="outline" onClick={onDone}>
          Done
        </Button>
        <Button variant="ghost" onClick={onExportMore}>
          <IconRefresh className="mr-1.5 size-3.5" />
          Export more…
        </Button>
      </div>
    </div>
  );
}
