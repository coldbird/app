"use client";

import { useState, useCallback, useRef } from "react";
import { IconUpload, IconAlertCircle, IconLayoutList } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { parseSampleCsv, CsvParseError } from "@/lib/csv-export/sample-parser";
import { autoMatchHeaders } from "@/lib/csv-export/auto-match";
import type { ExportColumn } from "@/lib/csv-export/csv-renderer";

interface StepUploadSampleProps {
  readonly onParsed: (
    headers: readonly string[],
    previewRows: readonly (readonly string[])[],
    columns: ExportColumn[],
  ) => void;
}

export function StepUploadSample({ onParsed }: StepUploadSampleProps) {
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(
    async (file: File) => {
      setError(null);

      if (!file.name.endsWith(".csv") && file.type !== "text/csv") {
        setError("Please upload a CSV file.");
        return;
      }

      try {
        const text = await file.text();
        const parsed = parseSampleCsv(text);
        const autoMatch = autoMatchHeaders(parsed.headers);

        // Build initial columns from auto-match
        const columns: ExportColumn[] = parsed.headers.map((header) => {
          const match = autoMatch.mapping[header];
          if (match && match.field && match.confidence === "auto") {
            return { header, source: "field" as const, field: match.field };
          }
          return { header, source: "default" as const, defaultValue: "" };
        });

        onParsed(parsed.headers, parsed.previewRows, columns);
      } catch (err) {
        if (err instanceof CsvParseError) {
          setError(err.message);
        } else {
          setError("We couldn't read this file. Is it really a CSV?");
        }
      }
    },
    [onParsed],
  );

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) processFile(file);
    },
    [processFile],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) processFile(file);
    },
    [processFile],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <p className="text-sm text-muted-foreground">
          Upload your sequencer&apos;s sample CSV to auto-match columns, or build your own format from scratch.
        </p>
      </div>

      {/* Drop zone */}
      <div
        role="button"
        tabIndex={0}
        className={`relative flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed p-10 transition-colors cursor-pointer ${
          isDragging
            ? "border-primary bg-primary/5"
            : error
              ? "border-destructive/50 bg-destructive/5"
              : "border-border hover:border-primary/50 hover:bg-muted/50"
        }`}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={handleFileChange}
        />

        {error ? (
          <>
            <IconAlertCircle className="size-8 text-destructive" />
            <p className="text-sm text-destructive text-center max-w-sm">{error}</p>
            <p className="text-xs text-muted-foreground">
              Wrong file?{" "}
              <span className="text-primary underline cursor-pointer">Try another</span>
            </p>
          </>
        ) : (
          <>
            <IconUpload className="size-8 text-muted-foreground" />
            <div className="text-center">
              <p className="text-sm font-medium">Drag CSV or click to browse</p>
              <p className="text-xs text-muted-foreground mt-1">
                Max 256 KB · headers required
              </p>
            </div>
          </>
        )}
      </div>

      {/* Divider */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-px bg-border" />
        <span className="text-xs text-muted-foreground">or</span>
        <div className="flex-1 h-px bg-border" />
      </div>

      {/* Build from scratch */}
      <Button
        variant="outline"
        className="w-full"
        onClick={() => onParsed([], [], [])}
      >
        <IconLayoutList className="mr-2 size-4" />
        Build columns from scratch
      </Button>
    </div>
  );
}
