"use client";

import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconDownload, IconFilePlus, IconBolt, IconTrash } from "@tabler/icons-react";
import { useServerAction } from "@/hooks/use-server-action";
import { exportMailboxesAction, deleteMailboxExportPresetAction } from "@/actions/mailbox-export.actions";
import { downloadExportFiles } from "@/lib/csv-export/download";
import { ExportWizardDialog } from "./export-wizard-dialog";
import type { PresetSummary } from "@/repositories/mailbox-export-preset.repository";

interface ExportMenuProps {
  readonly presets: readonly PresetSummary[];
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
  readonly totalCount: number;
  readonly onAfterExport: () => void;
}

export function ExportMenu({
  presets,
  selectedIds,
  filters,
  totalCount,
  onAfterExport,
}: ExportMenuProps) {
  const [wizardOpen, setWizardOpen] = useState(false);
  const [localPresets, setLocalPresets] = useState(presets);
  const { execute, isPending } = useServerAction({
    successMessage: "Export downloaded.",
  });
  const { execute: executeDelete } = useServerAction({
    successMessage: "Preset deleted.",
  });

  const effectiveCount = selectedIds.length > 0 ? selectedIds.length : totalCount;
  const label =
    selectedIds.length > 0
      ? `Export ${selectedIds.length} selected`
      : `Export ${totalCount} filtered`;

  // Keep local presets in sync with parent
  const [prevPresets, setPrevPresets] = useState(presets);
  if (presets !== prevPresets) {
    setLocalPresets(presets);
    setPrevPresets(presets);
  }

  const handleDeletePreset = useCallback(
    (presetId: string) => {
      setLocalPresets((prev) => prev.filter((p) => p.id !== presetId));
      executeDelete(() => deleteMailboxExportPresetAction(presetId));
    },
    [executeDelete],
  );

  const handleQuickExport = useCallback(
    (presetId: string, _presetName: string) => {
      execute(async () => {
        const result = await exportMailboxesAction({
          presetId,
          selectedIds: selectedIds.length > 0 ? selectedIds as string[] : undefined,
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
          onAfterExport();
        }

        return result;
      });
    },
    [execute, selectedIds, filters, onAfterExport],
  );

  if (totalCount === 0 && selectedIds.length === 0) return null;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="sm" variant="outline" disabled={isPending}>
            <IconDownload className="mr-1.5 size-4" />
            {isPending ? "Exporting…" : label}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72">
          {localPresets.length > 0 && (
            <>
              <DropdownMenuLabel className="text-xs text-muted-foreground">
                Quick export
              </DropdownMenuLabel>
              {localPresets.map((p) => (
                <DropdownMenuItem
                  key={p.id}
                  onClick={() => handleQuickExport(p.id, p.name)}
                  disabled={isPending}
                  className="group"
                >
                  <IconBolt className="mr-2 size-4 text-amber-500" />
                  <span className="flex-1 truncate">{p.name}</span>
                  <span className="ml-2 text-xs text-muted-foreground tabular-nums group-hover:hidden">
                    {effectiveCount}
                  </span>
                  <button
                    className="ml-2 hidden group-hover:flex items-center justify-center size-5 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeletePreset(p.id);
                    }}
                  >
                    <IconTrash className="size-3.5" />
                  </button>
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
            </>
          )}
          <DropdownMenuItem onClick={() => setWizardOpen(true)}>
            <IconFilePlus className="mr-2 size-4" />
            New export from sample CSV…
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ExportWizardDialog
        open={wizardOpen}
        onOpenChange={setWizardOpen}
        selectedIds={selectedIds}
        filters={filters}
        totalCount={effectiveCount}
        onAfterExport={onAfterExport}
      />
    </>
  );
}
