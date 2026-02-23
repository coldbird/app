"use client";

import { useCallback, useRef, useState } from "react";
import { IconPhoto, IconLoader2, IconTrash, IconUpload } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import type { ActionResult } from "@/types";
import type { PresignedUrlData } from "@/actions/upload.actions";

// ─── Types ──────────────────────────────────────────────────────────────────

/** Function signature for getting a presigned upload URL */
export type GetUploadUrlFn = (
  fileName: string,
  contentType: string,
  fileSizeBytes: number,
) => Promise<ActionResult<PresignedUrlData>>;

interface ImageUploadProps {
  /** Function that returns a presigned upload URL */
  getUploadUrl: GetUploadUrlFn;
  /** Current image URL (for edit mode / preview) */
  value?: string | null;
  /** Called with the public S3 URL after successful upload, or null on remove */
  onChange: (url: string | null) => void;
  /** Disable interactions */
  disabled?: boolean;
  /** CSS class for the container */
  className?: string;
}

type UploadState = "idle" | "uploading" | "done";

const ACCEPT = "image/jpeg,image/png,image/webp,image/gif";
const MAX_SIZE_MB = 5;

// ─── Component ──────────────────────────────────────────────────────────────

export function ImageUpload({
  getUploadUrl,
  value,
  onChange,
  disabled = false,
  className,
}: ImageUploadProps) {
  const [uploadState, setUploadState] = useState<UploadState>(value ? "done" : "idle");
  const [preview, setPreview] = useState<string | null>(value ?? null);
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const uploadFile = useCallback(
    async (file: File) => {
      // Client-side validation
      if (!file.type.startsWith("image/")) {
        toast.error("Please select an image file.");
        return;
      }
      if (file.size > MAX_SIZE_MB * 1024 * 1024) {
        toast.error(`Image must be under ${MAX_SIZE_MB}MB.`);
        return;
      }

      // Show local preview immediately
      const localPreview = URL.createObjectURL(file);
      setPreview(localPreview);
      setUploadState("uploading");

      try {
        // 1. Get presigned URL from server
        const result = await getUploadUrl(
          file.name,
          file.type,
          file.size,
        );

        if (!result.success || !result.data) {
          throw new Error(result.error ?? "Failed to get upload URL.");
        }

        // 2. Upload directly to S3
        const response = await fetch(result.data.uploadUrl, {
          method: "PUT",
          body: file,
          headers: { "Content-Type": file.type },
        });

        if (!response.ok) {
          throw new Error("Upload failed. Please try again.");
        }

        // 3. Success — use the public URL
        setPreview(result.data.publicUrl);
        setUploadState("done");
        onChange(result.data.publicUrl);
      } catch (error) {
        setPreview(null);
        setUploadState("idle");
        toast.error(error instanceof Error ? error.message : "Upload failed.");
      } finally {
        URL.revokeObjectURL(localPreview);
      }
    },
    [getUploadUrl, onChange],
  );

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) uploadFile(file);
    // Reset input so the same file can be re-selected
    e.target.value = "";
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragActive(false);
    if (disabled) return;
    const file = e.dataTransfer.files[0];
    if (file) uploadFile(file);
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    if (!disabled) setDragActive(true);
  }

  function handleDragLeave(e: React.DragEvent) {
    e.preventDefault();
    setDragActive(false);
  }

  function handleRemove() {
    setPreview(null);
    setUploadState("idle");
    onChange(null);
  }

  const isUploading = uploadState === "uploading";

  return (
    <div className={className}>
      {/* Hidden file input */}
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        onChange={handleFileSelect}
        className="hidden"
        disabled={disabled || isUploading}
      />

      {preview ? (
        /* ── Preview state ── */
        <div className="relative group">
          <div className="border-input bg-muted/30 relative flex items-center justify-center overflow-hidden rounded-lg border">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={preview}
              alt="Upload preview"
              className="h-40 w-full rounded-lg object-cover"
            />
            {isUploading && (
              <div className="bg-background/60 absolute inset-0 flex items-center justify-center">
                <IconLoader2 className="text-primary size-6 animate-spin" />
              </div>
            )}
          </div>
          {!isUploading && !disabled && (
            <div className="mt-2 flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => { if (inputRef.current) inputRef.current.click(); }}
              >
                <IconUpload className="mr-1.5 size-3.5" />
                Replace
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRemove}
              >
                <IconTrash className="size-3.5" />
              </Button>
            </div>
          )}
        </div>
      ) : (
        /* ── Drop zone ── */
        <button
          type="button"
          onClick={() => { if (inputRef.current) inputRef.current.click(); }}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          disabled={disabled || isUploading}
          className={`
            border-input bg-muted/30 hover:bg-muted/50
            flex w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed
            px-4 py-8 text-center transition-colors
            disabled:pointer-events-none disabled:opacity-50
            ${dragActive ? "border-primary bg-primary/5" : ""}
          `}
        >
          <IconPhoto className="text-muted-foreground size-8" />
          <div>
            <p className="text-sm font-medium">
              Drop an image here or <span className="text-primary">browse</span>
            </p>
            <p className="text-muted-foreground mt-1 text-xs">
              JPG, PNG, WebP or GIF · Max {MAX_SIZE_MB}MB
            </p>
          </div>
        </button>
      )}
    </div>
  );
}
