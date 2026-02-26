"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import jsQR from "jsqr";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  IconKey,
  IconCopy,
  IconPencil,
  IconLock,
  IconLoader2,
  IconQrcode,
  IconUpload,
  IconX,
  IconCheck,
} from "@tabler/icons-react";
import { toast } from "sonner";
import {
  updateMailboxPasswordAdminAction,
  saveAppPasswordAction,
  saveTotpSecretAction,
} from "@/actions/admin.actions";
import { useServerAction } from "@/hooks/use-server-action";
import { AdminTotpDisplay } from "./admin-totp-display";
import type { AdminMailboxRow } from "./admin-types";

// ─── Helpers ────────────────────────────────────────────────────────────────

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

function copyToClipboard(text: string, label: string) {
  navigator.clipboard.writeText(text);
  toast.success(`${label} copied to clipboard.`);
}

// ─── Types ──────────────────────────────────────────────────────────────────

interface AdminCredentialsCardProps {
  readonly mailbox: AdminMailboxRow;
  /** Called after app password is saved (GSUITE) or password is saved (others) */
  readonly onCredentialsSaved?: () => void;
}

// ─── Component ──────────────────────────────────────────────────────────────

export function AdminCredentialsCard({
  mailbox,
  onCredentialsSaved,
}: AdminCredentialsCardProps) {
  const router = useRouter();
  const isPending = mailbox.status === "PENDING";

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b bg-muted/30">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-amber-500/10">
            <IconKey className="size-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <CardTitle className="text-base">Credentials & 2FA</CardTitle>
            <CardDescription>
              Manage passwords and TOTP secrets for this mailbox.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6 p-6">
        {/* Password */}
        <PasswordSection mailbox={mailbox} isPending={isPending} />

        {/* App Password */}
        <AppPasswordSection
          mailbox={mailbox}
          onSaved={() => {
            router.refresh();
            onCredentialsSaved?.();
          }}
        />

        {/* Divider */}
        <div className="h-px bg-border" />

        {/* TOTP Section */}
        <TotpSection
          mailbox={mailbox}
          onSaved={() => {
            router.refresh();
            onCredentialsSaved?.();
          }}
        />
      </CardContent>
    </Card>
  );
}

// ─── Password ───────────────────────────────────────────────────────────────

function PasswordSection({
  mailbox,
  isPending,
}: {
  readonly mailbox: AdminMailboxRow;
  readonly isPending: boolean;
}) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const { execute, isPending: isUpdating } = useServerAction({
    successMessage: "Password updated.",
    onSuccess: () => {
      setDialogOpen(false);
      setNewPassword("");
    },
  });

  return (
    <div className="space-y-1">
      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Password
      </span>
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium font-mono">
          {mailbox.password ?? "—"}
        </span>
        <div className="flex items-center gap-1">
          {mailbox.password && (
            <Button
              variant="ghost"
              size="icon"
              className="size-7"
              /* v8 ignore next -- guarded by mailbox.password && */
              onClick={() => copyToClipboard(mailbox.password ?? "", "Password")}
            >
              <IconCopy className="size-3.5 text-muted-foreground" />
            </Button>
          )}
          {isPending && (
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="size-7" title="Edit password">
                  <IconPencil className="size-3.5 text-muted-foreground" />
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Update Mailbox Password</DialogTitle>
                  <DialogDescription>
                    Update the login password for {mailbox.emailAddress}.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-2 py-2">
                  <Label htmlFor="admin-new-password">New Password</Label>
                  <Input
                    id="admin-new-password"
                    type="text"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    autoFocus
                  />
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    disabled={!newPassword.trim() || isUpdating}
                    onClick={() =>
                      execute(() =>
                        updateMailboxPasswordAdminAction(mailbox.id, newPassword.trim()),
                      )
                    }
                  >
                    {isUpdating ? "Saving..." : "Update Password"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── App Password ───────────────────────────────────────────────────────────

function AppPasswordSection({
  mailbox,
  onSaved,
}: {
  readonly mailbox: AdminMailboxRow;
  readonly onSaved: () => void;
}) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newAppPassword, setNewAppPassword] = useState("");
  const { execute, isPending: isUpdating } = useServerAction({
    successMessage: "App password updated.",
    onSuccess: () => {
      setDialogOpen(false);
      setNewAppPassword("");
      onSaved();
    },
  });

  return (
    <div className="space-y-1">
      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        App Password
      </span>
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium font-mono">
          {mailbox.appPassword ?? "—"}
        </span>
        <div className="flex items-center gap-1">
          {mailbox.appPassword && (
            <Button
              variant="ghost"
              size="icon"
              className="size-7"
              /* v8 ignore next -- guarded by mailbox.appPassword && */
              onClick={() => copyToClipboard(mailbox.appPassword ?? "", "App Password")}
            >
              <IconCopy className="size-3.5 text-muted-foreground" />
            </Button>
          )}
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="ghost" size="icon" className="size-7" title={mailbox.appPassword ? "Edit app password" : "Set app password"}>
                <IconPencil className="size-3.5 text-muted-foreground" />
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>{mailbox.appPassword ? "Update" : "Set"} App Password</DialogTitle>
                <DialogDescription>
                  {mailbox.appPassword ? "Update" : "Set"} the app password for {mailbox.emailAddress}.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2 py-2">
                <Label htmlFor="admin-app-password">App Password</Label>
                <Input
                  id="admin-app-password"
                  type="text"
                  value={newAppPassword}
                  onChange={(e) => setNewAppPassword(e.target.value)}
                  placeholder="e.g. abcd efgh ijkl mnop"
                  autoFocus
                />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button
                  disabled={!newAppPassword.trim() || isUpdating}
                  onClick={() =>
                    execute(() =>
                      saveAppPasswordAction({ mailboxId: mailbox.id, appPassword: newAppPassword.trim() }),
                    )
                  }
                >
                  {isUpdating ? "Saving..." : "Save"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </div>
  );
}

// ─── TOTP ───────────────────────────────────────────────────────────────────

function TotpSection({
  mailbox,
  onSaved,
}: {
  readonly mailbox: AdminMailboxRow;
  readonly onSaved: () => void;
}) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newTotpSecret, setNewTotpSecret] = useState("");
  const [showQrUpload, setShowQrUpload] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { execute, isPending: isUpdating } = useServerAction({
    successMessage: "TOTP secret updated.",
    onSuccess: () => {
      setDialogOpen(false);
      setNewTotpSecret("");
      setPreviewUrl(null);
      setShowQrUpload(false);
      onSaved();
    },
  });

  async function processFile(file: File) {
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file.");
      return;
    }
    setPreviewUrl(URL.createObjectURL(file));
    setScanning(true);
    try {
      const raw = await decodeQrFromFile(file);
      const s = extractSecret(raw);
      setNewTotpSecret(s);
      toast.success("QR code scanned — secret extracted!");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setScanning(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function clearPreview() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <IconLock className="size-4 text-violet-600 dark:text-violet-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            TOTP / 2FA
          </span>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) {
            setNewTotpSecret("");
            setPreviewUrl(null);
            setShowQrUpload(false);
          }
        }}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm">
              <IconPencil className="mr-1.5 size-3.5" />
              {mailbox.totpSecret ? "Update" : "Set"} Secret
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{mailbox.totpSecret ? "Update" : "Set"} TOTP Secret</DialogTitle>
              <DialogDescription>
                Enter the base32-encoded TOTP secret for {mailbox.emailAddress}.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2">
              {/* Text input (default) */}
              <div className="space-y-2">
                <Label htmlFor="admin-totp-secret">TOTP Secret (base32)</Label>
                <Input
                  id="admin-totp-secret"
                  type="text"
                  value={newTotpSecret}
                  onChange={(e) => setNewTotpSecret(e.target.value)}
                  placeholder="e.g. JBSWY3DPEHPK3PXP"
                  className="font-mono"
                  autoFocus
                />
                <p className="text-xs text-muted-foreground">
                  Paste the base32 secret or otpauth:// URI.
                </p>
              </div>

              {/* QR toggle */}
              <button
                type="button"
                className="text-xs font-medium text-primary hover:underline"
                onClick={() => setShowQrUpload(!showQrUpload)}
              >
                {showQrUpload ? "Hide QR upload" : "Upload QR image instead"}
              </button>

              {/* QR upload (collapsible) */}
              {showQrUpload && (
                <div className="space-y-2">
                  {previewUrl ? (
                    <div className="relative flex items-center gap-4 rounded-lg border bg-muted/20 p-4">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={previewUrl}
                        alt="QR code"
                        className="size-20 rounded-md border object-contain"
                      />
                      <div className="flex-1 text-sm">
                        {scanning ? (
                          <span className="flex items-center gap-2 text-muted-foreground">
                            <IconLoader2 className="size-4 animate-spin" />
                            Decoding QR code...
                          </span>
                        ) : newTotpSecret ? (
                          <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                            <IconCheck className="size-4" />
                            Secret extracted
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
                      htmlFor="totp-qr-upload"
                      className={`flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed px-4 py-4 text-center transition-colors ${
                        dragOver
                          ? "border-primary bg-primary/5"
                          : "border-muted-foreground/25 bg-muted/10 hover:border-primary/40 hover:bg-muted/20"
                      }`}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragOver(false);
                        const file = e.dataTransfer.files[0];
                        if (file) processFile(file);
                      }}
                      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                      onDragLeave={(e) => { e.preventDefault(); setDragOver(false); }}
                    >
                      <IconQrcode className="size-8 text-violet-500" />
                      <span className="text-sm font-medium">
                        Drag & drop a QR image, or click to browse
                      </span>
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
                    id="totp-qr-upload"
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const files = e.target.files;
                      const file = files ? files[0] : undefined;
                      if (file) processFile(file);
                    }}
                  />
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button
                disabled={!newTotpSecret.trim() || isUpdating}
                onClick={() => {
                  const secret = extractSecret(newTotpSecret);
                  execute(() =>
                    saveTotpSecretAction({ mailboxId: mailbox.id, totpSecret: secret }),
                  );
                }}
              >
                {isUpdating ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Live TOTP display */}
      {mailbox.totpSecret && (
        <div className="rounded-xl border bg-muted/20 p-4">
          <AdminTotpDisplay secret={mailbox.totpSecret} />
        </div>
      )}
    </div>
  );
}
