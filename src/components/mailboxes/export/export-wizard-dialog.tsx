"use client";

import { useState, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

import { StepUploadSample } from "./step-upload-sample";
import { StepMapColumns } from "./step-map-columns";
import { StepReview } from "./step-review";
import { StepDone } from "./step-done";
import type { ExportColumn } from "@/lib/csv-export/csv-renderer";
import type { DownloadFile } from "@/lib/csv-export/download";

// ─── Types ──────────────────────────────────────────────────────────────

type WizardStep = "upload" | "map" | "review" | "done";

const STEPS: WizardStep[] = ["upload", "map", "review", "done"];
const STEP_LABELS: Record<WizardStep, string> = {
  upload: "Upload",
  map: "Map",
  review: "Review",
  done: "Done",
};

interface WizardState {
  sampleHeaders: readonly string[];
  previewRows: readonly (readonly string[])[];
  columns: ExportColumn[];
  savedPresetName: string | null;
  downloadedFiles: DownloadFile[];
  totalRows: number;
  presetName: string;
}

const DRAFT_KEY = "mbx-export-draft-v1";
const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;

interface ExportWizardDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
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

// ─── Draft persistence ──────────────────────────────────────────────────

function saveDraft(step: WizardStep, state: WizardState) {
  try {
    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({ step, state, timestamp: Date.now() }),
    );
  } catch {
    /* quota exceeded — ignore */
  }
}

function loadDraft(): { step: WizardStep; state: WizardState } | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Date.now() - parsed.timestamp > DRAFT_TTL_MS) {
      localStorage.removeItem(DRAFT_KEY);
      return null;
    }
    return { step: parsed.step, state: parsed.state };
  } catch {
    return null;
  }
}

function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    /* ignore */
  }
}

// ─── Component ──────────────────────────────────────────────────────────

export function ExportWizardDialog({
  open,
  onOpenChange,
  selectedIds,
  filters,
  totalCount,
  onAfterExport,
}: ExportWizardDialogProps) {
  const [step, setStep] = useState<WizardStep>("upload");
  const [showResume, setShowResume] = useState(false);
  const [state, setState] = useState<WizardState>({
    sampleHeaders: [],
    previewRows: [],
    columns: [],
    savedPresetName: null,
    downloadedFiles: [],
    totalRows: 0,
    presetName: "",
  });

  // Check for draft on open
  const [prevOpen, setPrevOpen] = useState(false);
  if (open && !prevOpen) {
    const draft = loadDraft();
    if (draft && draft.step !== "done") {
      setShowResume(true);
    }
  }
  if (open !== prevOpen) {
    setPrevOpen(open);
  }

  const handleResume = useCallback(() => {
    const draft = loadDraft();
    if (draft) {
      setStep(draft.step);
      setState(draft.state);
    }
    setShowResume(false);
  }, []);

  const handleStartOver = useCallback(() => {
    clearDraft();
    setShowResume(false);
    setStep("upload");
    setState({
      sampleHeaders: [],
      previewRows: [],
      columns: [],
      savedPresetName: null,
      downloadedFiles: [],
      totalRows: 0,
      presetName: "",
    });
  }, []);

  const handleSampleParsed = useCallback(
    (headers: readonly string[], previewRows: readonly (readonly string[])[], columns: ExportColumn[]) => {
      const newState = { ...state, sampleHeaders: headers, previewRows, columns };
      setState(newState);
      setStep("map");
      saveDraft("map", newState);
    },
    [state],
  );

  const handleMappingComplete = useCallback(
    (columns: ExportColumn[]) => {
      const newState = { ...state, columns };
      setState(newState);
      setStep("review");
      saveDraft("review", newState);
    },
    [state],
  );

  const handleExportComplete = useCallback(
    (files: DownloadFile[], totalRows: number, presetName: string, savedAs: string | null) => {
      setState((prev) => ({
        ...prev,
        downloadedFiles: files,
        totalRows,
        presetName,
        savedPresetName: savedAs,
      }));
      setStep("done");
      clearDraft();
    },
    [],
  );

  const handleDone = useCallback(() => {
    onOpenChange(false);
    onAfterExport();
    // Reset after animation
    setTimeout(handleStartOver, 300);
  }, [onOpenChange, onAfterExport, handleStartOver]);

  const handleExportMore = useCallback(() => {
    handleStartOver();
  }, [handleStartOver]);

  const currentStepIndex = STEPS.indexOf(step);

  return (
    <Dialog open={open} onOpenChange={(o) => {
      if (!o && step !== "done") {
        saveDraft(step, state);
      }
      onOpenChange(o);
    }}>
      <DialogContent className="max-w-4xl w-[95vw] max-h-[90vh] overflow-y-auto sm:max-h-[85vh]">
        <DialogHeader>
          <DialogTitle>Export mailboxes to CSV</DialogTitle>
        </DialogHeader>

        {/* Stepper */}
        <div className="flex items-center gap-1 mb-4">
          {STEPS.map((s, i) => (
            <div key={s} className="flex items-center gap-1 flex-1">
              <div
                className={`flex items-center justify-center size-7 rounded-full text-xs font-medium border transition-colors ${
                  i <= currentStepIndex
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-muted text-muted-foreground border-border"
                }`}
              >
                {i + 1}
              </div>
              <span
                className={`text-xs ${
                  i <= currentStepIndex ? "text-foreground font-medium" : "text-muted-foreground"
                }`}
              >
                {STEP_LABELS[s]}
              </span>
              {i < STEPS.length - 1 && (
                <div
                  className={`flex-1 h-px mx-1 ${
                    i < currentStepIndex ? "bg-primary" : "bg-border"
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        {/* Resume banner */}
        {showResume && (
          <div className="flex items-center gap-3 rounded-lg border bg-amber-50 dark:bg-amber-950/30 px-4 py-3 mb-4">
            <span className="text-sm flex-1">Resume your previous export?</span>
            <Button size="sm" variant="outline" onClick={handleStartOver}>
              Start over
            </Button>
            <Button size="sm" onClick={handleResume}>
              Resume
            </Button>
          </div>
        )}

        {/* Steps */}
        {step === "upload" && !showResume && (
          <StepUploadSample onParsed={handleSampleParsed} />
        )}
        {step === "map" && (
          <StepMapColumns
            sampleHeaders={state.sampleHeaders}
            previewRows={state.previewRows}
            initialColumns={state.columns}
            onBack={() => setStep("upload")}
            onComplete={handleMappingComplete}
          />
        )}
        {step === "review" && (
          <StepReview
            columns={state.columns}
            totalCount={totalCount}
            selectedIds={selectedIds}
            filters={filters}
            onBack={() => setStep("map")}
            onComplete={handleExportComplete}
          />
        )}
        {step === "done" && (
          <StepDone
            files={state.downloadedFiles}
            totalRows={state.totalRows}
            presetName={state.presetName}
            savedPresetName={state.savedPresetName}
            onDone={handleDone}
            onExportMore={handleExportMore}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
