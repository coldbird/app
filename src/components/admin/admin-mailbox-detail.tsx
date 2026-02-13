"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  IconArrowLeft,
  IconDownload,
  IconCircleCheck,
  IconShieldCheck,
  IconServer,
  IconKey,
  IconLink,
  IconMail,
  IconWorld,
  IconLock,
  IconCopy,
  IconPencil,
} from "@tabler/icons-react";
import { toast } from "sonner";
import { StatusBadge, ProviderBadge } from "@/components/shared";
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
import { getInitials } from "@/lib/utils";
import { updateMailboxPasswordAdminAction } from "@/actions/admin.actions";
import { useServerAction } from "@/hooks/use-server-action";
import { PROVIDER_MAIL_CONFIG } from "@/lib/mail-server-config";
import { AdminMailboxWizard } from "./admin-mailbox-wizard";
import { AdminTotpDisplay } from "./admin-totp-display";
import { AdminNotesCard } from "./admin-notes-card";
import { AdminConfirmDialog } from "./admin-confirm-dialog";
import { AdminSequencerPanel } from "./admin-sequencer-panel";
import type { AdminMailboxRow, AdminSequencerOption } from "./admin-types";
import { downloadFileATag } from "@/lib/download-file";

interface AdminMailboxDetailProps {
  readonly mailbox: AdminMailboxRow;
  readonly sequencers: AdminSequencerOption[];
  readonly onBack: () => void;
}

export function AdminMailboxDetail({
  mailbox,
  sequencers,
  onBack,
}: AdminMailboxDetailProps) {
  const router = useRouter();
  const fullName = `${mailbox.virtualProfile.firstName} ${mailbox.virtualProfile.lastName}`;
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [wizardComplete, setWizardComplete] = useState(false);
  const isPending = mailbox.status === "PENDING";

  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const { execute: executePasswordUpdate, isPending: isUpdatingPassword } = useServerAction({
    successMessage: "Password updated.",
    onSuccess: () => {
      setPasswordDialogOpen(false);
      setNewPassword("");
    },
  });

  const providerConfig = PROVIDER_MAIL_CONFIG[mailbox.provider];

  function handleDownloadPhoto() {
    if (!mailbox.virtualProfile.photoUrl) {
      toast.error("No profile photo available.");
      return;
    }
    downloadFileATag(mailbox.virtualProfile.photoUrl);
  }

  function copyToClipboard(text: string, label: string) {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard.`);
  }

  return (
    <div className="space-y-6 px-4 lg:px-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="size-8" onClick={onBack}>
          <IconArrowLeft className="size-4" />
        </Button>
        <div>
          <h2 className="text-lg font-semibold">Mailbox Details</h2>
          <p className="text-xs text-muted-foreground">{mailbox.emailAddress}</p>
        </div>
      </div>

      {/* Profile Card */}
      <Card className="overflow-hidden">
        <div className="relative bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5 px-6 py-8">
          <div className="pointer-events-none absolute -right-12 -top-12 size-40 rounded-full bg-primary/5 blur-2xl" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <Avatar className="size-16 ring-4 ring-background shadow-lg">
                <AvatarImage src={mailbox.virtualProfile.photoUrl ?? undefined} />
                <AvatarFallback className="bg-primary/10 text-lg font-bold text-primary">
                  {getInitials(fullName)}
                </AvatarFallback>
              </Avatar>
              <div className="space-y-1.5">
                <h3 className="text-xl font-bold">{fullName}</h3>
                <p className="text-sm text-muted-foreground font-mono">
                  {mailbox.emailAddress}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <ProviderBadge provider={mailbox.provider} />
                  <StatusBadge status={mailbox.status} />
                  {mailbox.adminConfirmed && (
                    <Badge
                      variant="outline"
                      className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/20 text-xs"
                    >
                      <IconCircleCheck className="mr-1 size-3" />
                      Confirmed
                    </Badge>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleDownloadPhoto}>
                <IconDownload className="mr-1.5 size-4" />
                Photo
              </Button>
              {!mailbox.adminConfirmed && wizardComplete && (
                <Button
                  size="sm"
                  className="shadow-sm"
                  onClick={() => setConfirmOpen(true)}
                >
                  <IconShieldCheck className="mr-1.5 size-4" />
                  Confirm & Start Warmup
                </Button>
              )}
            </div>
          </div>
        </div>

        <CardContent className="p-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Credentials section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                <IconKey className="size-4" />
                Credentials
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Password</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-medium font-mono">
                      {mailbox.password ?? "—"}
                    </span>
                    {mailbox.password && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-6"
                        onClick={() => copyToClipboard(mailbox.password!, "Password")}
                      >
                        <IconCopy className="size-3 text-muted-foreground" />
                      </Button>
                    )}
                    {isPending && (
                      <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
                        <DialogTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-6" title="Edit password">
                            <IconPencil className="size-3 text-muted-foreground" />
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
                            <Button
                              variant="outline"
                              onClick={() => setPasswordDialogOpen(false)}
                            >
                              Cancel
                            </Button>
                            <Button
                              disabled={!newPassword.trim() || isUpdatingPassword}
                              onClick={() =>
                                executePasswordUpdate(() =>
                                  updateMailboxPasswordAdminAction(mailbox.id, newPassword.trim()),
                                )
                              }
                            >
                              {isUpdatingPassword ? "Saving..." : "Update Password"}
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    )}
                  </div>
                </div>
                {mailbox.appPassword && (
                  <InfoRow
                    label="App Password"
                    value={mailbox.appPassword}
                    mono
                    copyable
                    onCopy={copyToClipboard}
                  />
                )}
              </div>
            </div>

            {/* Domain section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                <IconWorld className="size-4" />
                Domain
              </div>
              <div className="space-y-3">
                <InfoRow label="Domain" value={mailbox.domain.name} />
                <InfoRow label="NS Status" value={mailbox.domain.nameserverStatus} />
              </div>
            </div>

            {/* SMTP — auto-derived from provider */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                <IconMail className="size-4" />
                SMTP (auto)
              </div>
              <div className="space-y-3">
                <InfoRow
                  label="Host"
                  value={mailbox.smtpHost ?? providerConfig?.smtpHost ?? null}
                />
                <InfoRow
                  label="Port"
                  value={mailbox.smtpPort ?? providerConfig?.smtpPort ?? null}
                />
              </div>
            </div>

            {/* IMAP — auto-derived from provider */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                <IconServer className="size-4" />
                IMAP (auto)
              </div>
              <div className="space-y-3">
                <InfoRow
                  label="Host"
                  value={mailbox.imapHost ?? providerConfig?.imapHost ?? null}
                />
                <InfoRow
                  label="Port"
                  value={mailbox.imapPort ?? providerConfig?.imapPort ?? null}
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* TOTP live display (show when confirmed & has secret) */}
      {mailbox.adminConfirmed && mailbox.totpSecret && (
        <Card className="overflow-hidden">
          <CardHeader className="border-b bg-muted/30">
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-lg bg-violet-500/10">
                <IconLock className="size-4 text-violet-600 dark:text-violet-400" />
              </div>
              <div>
                <CardTitle className="text-base">2FA — TOTP Code</CardTitle>
                <CardDescription>
                  Live TOTP code generated from the stored secret.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <AdminTotpDisplay secret={mailbox.totpSecret} />
          </CardContent>
        </Card>
      )}

      {/* Wizard Steps — only show when NOT yet confirmed */}
      {!mailbox.adminConfirmed && (
        <AdminMailboxWizard
          mailbox={mailbox}
          onAllStepsComplete={() => setWizardComplete(true)}
        />
      )}

      {/* Sequencer & Warmup Panel */}
      {mailbox.adminConfirmed && (
        <AdminSequencerPanel mailbox={mailbox} sequencers={sequencers} />
      )}

      {/* Legacy: show old list if not confirmed but has sequencers */}
      {!mailbox.adminConfirmed && mailbox.sequencerMailboxes.length > 0 && (
        <Card className="overflow-hidden">
          <CardHeader className="border-b bg-muted/30">
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-lg bg-blue-500/10">
                <IconLink className="size-4 text-blue-600 dark:text-blue-400" />
              </div>
              <CardTitle className="text-base">Attached Sequencers</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-3">
              {mailbox.sequencerMailboxes.map((sm) => (
                <div
                  key={sm.id}
                  className="flex items-center justify-between rounded-xl border bg-muted/20 p-4 transition-colors hover:bg-muted/40"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10">
                      <IconLink className="size-4 text-primary" />
                    </div>
                    <div>
                      <span className="text-sm font-semibold">{sm.sequencer.name}</span>
                      <p className="text-xs text-muted-foreground">{sm.sequencer.type}</p>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-xs font-medium">
                    {sm.warmupStatus}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Admin Notes */}
      <AdminNotesCard mailboxId={mailbox.id} savedNotes={mailbox.adminNotes} />

      {/* Confirm Dialog */}
      <AdminConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        mailboxId={mailbox.id}
        sequencers={sequencers}
        onConfirmed={() => {
          setConfirmOpen(false);
          router.refresh();
        }}
      />
    </div>
  );
}

// ─── Info Row ───────────────────────────────────────────────────────────────

function InfoRow({
  label,
  value,
  mono,
  copyable,
  onCopy,
}: {
  readonly label: string;
  readonly value: string | number | null;
  readonly mono?: boolean;
  readonly copyable?: boolean;
  readonly onCopy?: (text: string, label: string) => void;
}) {
  const displayValue = value ?? "—";
  const isEmpty = value === null || value === undefined;

  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className="flex items-center gap-1.5">
        <span
          className={`text-sm font-medium ${mono ? "font-mono" : ""} ${isEmpty ? "text-muted-foreground/50" : ""}`}
        >
          {isEmpty ? "—" : String(displayValue)}
        </span>
        {copyable && !isEmpty && onCopy && (
          <Button
            variant="ghost"
            size="icon"
            className="size-6"
            onClick={() => onCopy(String(value), label)}
          >
            <IconCopy className="size-3 text-muted-foreground" />
          </Button>
        )}
      </div>
    </div>
  );
}
