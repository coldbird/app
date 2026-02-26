"use client";

import { useRef, useState } from "react";
import jsQR from "jsqr";
import { errorFallback } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  IconLoader2,
  IconDeviceFloppy,
  IconKey,
  IconCheck,
  IconQrcode,
  IconUpload,
  IconX,
} from "@tabler/icons-react";
import { toast } from "sonner";
import { saveTotpSecretAction } from "@/actions/admin.actions";
import { AdminTotpDisplay } from "./admin-totp-display";

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Extract the TOTP secret from a string that may be:
 *  - a raw base32 secret
 *  - an otpauth:// URI (from a QR code)
 */
function extractSecret(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("otpauth://")) {
    try {
      const url = new URL(trimmed);
      return url.searchParams.get("secret") ?? trimmed;
    } catch {
      return trimmed;
    }
  }
  return trimmed;
}

/**
 * Decode a QR code from an image File and return the raw text content.
 * Runs entirely client-side using a canvas + jsQR.
 */
function decodeQrFromFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Could not create canvas context."));
          return;
        }
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, img.width, img.height);
        const code = jsQR(imageData.data, img.width, img.height);
        if (code) {
          resolve(code.data);
        } else {
          reject(new Error("No QR code found in the image."));
        }
      };
      img.onerror = () => reject(new Error("Failed to load image."));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error("Failed to read file."));
    reader.readAsDataURL(file);
  });
}

// ─── Component ──────────────────────────────────────────────────────────────

interface AdminStepTotpProps {
  readonly mailboxId: string;
  readonly savedSecret: string | null;
  readonly onSaved: (secret: string) => void;
}

export function AdminStepTotp({
  mailboxId,
  savedSecret,
  onSaved,
}: AdminStepTotpProps) {
  const [secret, setSecret] = useState(savedSecret ?? "");
  const [saving, setSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(!!savedSecret);
  const [scanning, setScanning] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleSave() {
    const s = extractSecret(secret);
    /* v8 ignore start -- button disabled when !secret.trim() */
    if (!s) {
      toast.error("Please enter a TOTP secret.");
      return;
    }
    /* v8 ignore stop */
    setSaving(true);
    const result = await saveTotpSecretAction({
      mailboxId,
      totpSecret: s,
    });
    setSaving(false);
    if (result.success) {
      toast.success("TOTP secret saved.");
      setSecret(s);
      setIsSaved(true);
      onSaved(s);
    } else {
      toast.error(errorFallback(result.error, "Failed to save TOTP secret."));
    }
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    /* v8 ignore next 2 -- defensive guard for empty file picker */
    const file = e.target.files?.[0];
    if (!file) return;
    await processFile(file);
  }

  async function processFile(file: File) {
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file.");
      return;
    }

    // Show preview
    setPreviewUrl(URL.createObjectURL(file));
    setScanning(true);

    try {
      const raw = await decodeQrFromFile(file);
      const s = extractSecret(raw);
      setSecret(s);
      setIsSaved(false);
      toast.success("QR code scanned — secret extracted!");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setScanning(false);
      // Reset the file input so the same file can be re-selected
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(true);
  }

  function handleDragLeave(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
  }

  function clearPreview() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b bg-muted/30">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-violet-500/10">
            <IconKey className="size-4 text-violet-600 dark:text-violet-400" />
          </div>
          <div>
            <CardTitle className="text-base">
              Step 1 — Set Up TOTP (2FA)
            </CardTitle>
            <CardDescription>
              Upload a QR code image or paste the secret manually. Once saved, a
              live code will appear.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 p-6">
        {/* QR upload area */}
        <div className="space-y-2">
          <Label>Upload QR Code</Label>
          <div className="relative">
            {previewUrl ? (
              <div className="relative flex items-center gap-4 rounded-lg border bg-muted/20 p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt="QR code"
                  className="size-24 rounded-md border object-contain"
                />
                <div className="flex-1 text-sm">
                  {scanning ? (
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <IconLoader2 className="size-4 animate-spin" />
                      Decoding QR code...
                    </span>
                  ) : secret ? (
                    <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                      <IconCheck className="size-4" />
                      Secret extracted successfully
                    </span>
                  ) : (
                    <span className="text-red-600 dark:text-red-400">
                      No QR code detected
                    </span>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-2 top-2 size-6"
                  onClick={clearPreview}
                >
                  <IconX className="size-3.5" />
                </Button>
              </div>
            ) : (
              <label
                htmlFor="qr-upload"
                className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed px-6 py-5 text-center transition-colors ${
                  dragOver
                    ? "border-primary bg-primary/5"
                    : "border-muted-foreground/25 bg-muted/10 hover:border-primary/40 hover:bg-muted/20"
                }`}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
              >
                <div className="flex size-10 items-center justify-center rounded-full bg-violet-500/10">
                  <IconQrcode className="size-5 text-violet-600 dark:text-violet-400" />
                </div>
                <div>
                  <span className="text-sm font-medium">
                    Drag &amp; drop a QR image here, or click to browse
                  </span>
                  <p className="text-xs text-muted-foreground">
                    PNG, JPG, or WEBP — decoded in your browser
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-1 pointer-events-none"
                  tabIndex={-1}
                >
                  <IconUpload className="mr-1.5 size-3.5" />
                  Choose File
                </Button>
              </label>
            )}
            <input
              ref={fileInputRef}
              id="qr-upload"
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={handleFileChange}
            />
          </div>
        </div>

        {/* Divider */}
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-border" />
          <span className="text-xs font-medium text-muted-foreground">OR</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        {/* Manual secret input */}
        <div className="space-y-2">
          <Label htmlFor="totpSecret">TOTP Secret (base32)</Label>
          <div className="flex gap-2">
            <Input
              id="totpSecret"
              type="text"
              value={secret}
              onChange={(e) => {
                setSecret(e.target.value);
                setIsSaved(false);
              }}
              placeholder="e.g. JBSWY3DPEHPK3PXP or otpauth://..."
              className="flex-1 font-mono"
            />
            <Button
              onClick={handleSave}
              disabled={saving || !secret.trim()}
              variant={isSaved ? "outline" : "default"}
              className="shrink-0"
            >
              {saving ? (
                <IconLoader2 className="mr-1.5 size-4 animate-spin" />
              ) : isSaved ? (
                <IconCheck className="mr-1.5 size-4 text-emerald-600" />
              ) : (
                <IconDeviceFloppy className="mr-1.5 size-4" />
              )}
              {isSaved ? "Saved" : "Save Secret"}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Paste the base32 secret or otpauth:// URI from the QR code.
          </p>
        </div>

        {/* Live TOTP display (only after save) */}
        {isSaved && secret && (
          <div className="rounded-xl border bg-muted/20 p-4">
            <AdminTotpDisplay secret={secret} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
