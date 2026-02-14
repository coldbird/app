"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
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
  IconCircleX,
  IconShieldCheck,
  IconServer,
  IconKey,
  IconLink,
  IconMail,
  IconWorld,
  IconLock,
  IconCopy,
  IconPencil,
  IconPlugConnected,
  IconLoader2,
  IconRefresh,
  IconBan,
  IconPlayerPlay,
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { getInitials } from "@/lib/utils";
import { updateMailboxPasswordAdminAction, saveAppPasswordAction, saveTotpSecretAction, verifyCredentialsAction } from "@/actions/admin.actions";
import { updateMailboxStatusAction } from "@/actions/mailbox.actions";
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
}

export function AdminMailboxDetail({
  mailbox,
  sequencers,
}: AdminMailboxDetailProps) {
  const router = useRouter();
  const fullName = `${mailbox.virtualProfile.firstName} ${mailbox.virtualProfile.lastName}`;
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [wizardComplete, setWizardComplete] = useState(false);
  const isPending = mailbox.status === "PENDING";
  const isSuspended = mailbox.status === "SUSPENDED";

  const { execute: executeSuspendAction, isPending: isSuspending } = useServerAction({
    successMessage: isSuspended ? "Mailbox reactivated." : "Mailbox suspended.",
    onSuccess: () => router.refresh(),
  });

  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [appPasswordDialogOpen, setAppPasswordDialogOpen] = useState(false);
  const [newAppPassword, setNewAppPassword] = useState("");
  const [totpDialogOpen, setTotpDialogOpen] = useState(false);
  const [newTotpSecret, setNewTotpSecret] = useState("");
  const { execute: executePasswordUpdate, isPending: isUpdatingPassword } = useServerAction({
    successMessage: "Password updated.",
    onSuccess: () => {
      setPasswordDialogOpen(false);
      setNewPassword("");
    },
  });
  const { execute: executeAppPasswordUpdate, isPending: isUpdatingAppPassword } = useServerAction({
    successMessage: "App password updated.",
    onSuccess: () => {
      setAppPasswordDialogOpen(false);
      setNewAppPassword("");
      router.refresh();
    },
  });
  const { execute: executeTotpUpdate, isPending: isUpdatingTotp } = useServerAction({
    successMessage: "TOTP secret updated.",
    onSuccess: () => {
      setTotpDialogOpen(false);
      setNewTotpSecret("");
      router.refresh();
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
        <Button variant="ghost" size="icon" className="size-8" asChild>
          <Link href="/admin/mailboxes">
            <IconArrowLeft className="size-4" />
          </Link>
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
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant={isSuspended ? "outline" : "destructive"}
                    size="sm"
                    disabled={isSuspending}
                  >
                    {isSuspending ? (
                      <IconLoader2 className="mr-1.5 size-3.5 animate-spin" />
                    ) : isSuspended ? (
                      <IconPlayerPlay className="mr-1.5 size-3.5" />
                    ) : (
                      <IconBan className="mr-1.5 size-3.5" />
                    )}
                    {isSuspended ? "Reactivate" : "Suspend"}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      {isSuspended ? "Reactivate Mailbox?" : "Suspend Mailbox?"}
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      {isSuspended
                        ? `This will reactivate ${mailbox.emailAddress} and allow it to send and receive emails again.`
                        : `This will immediately suspend ${mailbox.emailAddress}. The mailbox will stop sending and receiving emails, and any active warmup sequences will be paused. This action can be reversed later.`}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      className={isSuspended ? "" : "bg-destructive text-white hover:bg-destructive/90"}
                      onClick={() =>
                        executeSuspendAction(() =>
                          updateMailboxStatusAction(mailbox.id, isSuspended ? "ACTIVE" : "SUSPENDED"),
                        )
                      }
                    >
                      {isSuspended ? "Yes, Reactivate" : "Yes, Suspend"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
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
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">App Password</span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-medium font-mono">{mailbox.appPassword}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-6"
                        onClick={() => copyToClipboard(mailbox.appPassword!, "App Password")}
                      >
                        <IconCopy className="size-3 text-muted-foreground" />
                      </Button>
                      <Dialog open={appPasswordDialogOpen} onOpenChange={setAppPasswordDialogOpen}>
                        <DialogTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-6" title="Edit app password">
                            <IconPencil className="size-3 text-muted-foreground" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md">
                          <DialogHeader>
                            <DialogTitle>Update App Password</DialogTitle>
                            <DialogDescription>
                              Update the app password for {mailbox.emailAddress}.
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-2 py-2">
                            <Label htmlFor="admin-new-app-password">New App Password</Label>
                            <Input
                              id="admin-new-app-password"
                              type="text"
                              value={newAppPassword}
                              onChange={(e) => setNewAppPassword(e.target.value)}
                              placeholder="e.g. abcd efgh ijkl mnop"
                              autoFocus
                            />
                          </div>
                          <DialogFooter>
                            <Button variant="outline" onClick={() => setAppPasswordDialogOpen(false)}>Cancel</Button>
                            <Button
                              disabled={!newAppPassword.trim() || isUpdatingAppPassword}
                              onClick={() =>
                                executeAppPasswordUpdate(() =>
                                  saveAppPasswordAction({ mailboxId: mailbox.id, appPassword: newAppPassword.trim() }),
                                )
                              }
                            >
                              {isUpdatingAppPassword ? "Saving..." : "Update"}
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>
                )}
                {!mailbox.appPassword && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">App Password</span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm text-muted-foreground/50">—</span>
                      <Dialog open={appPasswordDialogOpen} onOpenChange={setAppPasswordDialogOpen}>
                        <DialogTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-6" title="Set app password">
                            <IconPencil className="size-3 text-muted-foreground" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md">
                          <DialogHeader>
                            <DialogTitle>Set App Password</DialogTitle>
                            <DialogDescription>
                              Set the app password for {mailbox.emailAddress}.
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-2 py-2">
                            <Label htmlFor="admin-set-app-password">App Password</Label>
                            <Input
                              id="admin-set-app-password"
                              type="text"
                              value={newAppPassword}
                              onChange={(e) => setNewAppPassword(e.target.value)}
                              placeholder="e.g. abcd efgh ijkl mnop"
                              autoFocus
                            />
                          </div>
                          <DialogFooter>
                            <Button variant="outline" onClick={() => setAppPasswordDialogOpen(false)}>Cancel</Button>
                            <Button
                              disabled={!newAppPassword.trim() || isUpdatingAppPassword}
                              onClick={() =>
                                executeAppPasswordUpdate(() =>
                                  saveAppPasswordAction({ mailboxId: mailbox.id, appPassword: newAppPassword.trim() }),
                                )
                              }
                            >
                              {isUpdatingAppPassword ? "Saving..." : "Save"}
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>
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

      {/* TOTP live display + edit (show when has secret, or allow setting) */}
      <Card className="overflow-hidden">
        <CardHeader className="border-b bg-muted/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex size-8 items-center justify-center rounded-lg bg-violet-500/10">
                <IconLock className="size-4 text-violet-600 dark:text-violet-400" />
              </div>
              <div>
                <CardTitle className="text-base">2FA — TOTP</CardTitle>
                <CardDescription>
                  {mailbox.totpSecret
                    ? "Live TOTP code generated from the stored secret."
                    : "No TOTP secret configured for this mailbox."}
                </CardDescription>
              </div>
            </div>
            <Dialog open={totpDialogOpen} onOpenChange={setTotpDialogOpen}>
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
                <div className="space-y-2 py-2">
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
                    You can also paste an otpauth:// URI — the secret will be extracted automatically.
                  </p>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setTotpDialogOpen(false)}>Cancel</Button>
                  <Button
                    disabled={!newTotpSecret.trim() || isUpdatingTotp}
                    onClick={() =>
                      executeTotpUpdate(() =>
                        saveTotpSecretAction({ mailboxId: mailbox.id, totpSecret: newTotpSecret.trim() }),
                      )
                    }
                  >
                    {isUpdatingTotp ? "Saving..." : "Save"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        {mailbox.totpSecret && (
          <CardContent className="p-6">
            <AdminTotpDisplay secret={mailbox.totpSecret} />
          </CardContent>
        )}
      </Card>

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

      {/* Connection Test */}
      <AdminConnectionTestCard
        mailboxId={mailbox.id}
        provider={mailbox.provider}
        emailAddress={mailbox.emailAddress}
      />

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

// ─── Connection Test Card ───────────────────────────────────────────────────

function AdminConnectionTestCard({
  mailboxId,
  provider,
  emailAddress,
}: {
  readonly mailboxId: string;
  readonly provider: string;
  readonly emailAddress: string;
}) {
  const [verifying, setVerifying] = useState(false);
  const [imapResult, setImapResult] = useState<{ success: boolean; error?: string } | null>(null);
  const [smtpResult, setSmtpResult] = useState<{ success: boolean; error?: string } | null>(null);

  const config = PROVIDER_MAIL_CONFIG[provider];

  async function handleVerify() {
    setVerifying(true);
    setImapResult(null);
    setSmtpResult(null);
    const result = await verifyCredentialsAction({ mailboxId });
    setVerifying(false);

    if (result.data) {
      setImapResult(result.data.imap);
      setSmtpResult(result.data.smtp);
    } else {
      setImapResult({ success: false, error: result.error });
      setSmtpResult({ success: false, error: result.error });
    }
  }

  const hasResults = imapResult !== null || smtpResult !== null;
  const allPassed = imapResult?.success && smtpResult?.success;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b bg-muted/30">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-blue-500/10">
            <IconPlugConnected className="size-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <CardTitle className="text-base">Connection Test</CardTitle>
            <CardDescription>
              Test IMAP and SMTP connectivity to verify credentials are working.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 p-6">
        {config && (
          <div className="rounded-lg border bg-muted/20 p-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-muted-foreground">IMAP Server</span>
                <p className="font-mono font-medium">
                  {config.imapHost}:{config.imapPort}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">SMTP Server</span>
                <p className="font-mono font-medium">
                  {config.smtpHost}:{config.smtpPort}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Username</span>
                <p className="font-mono font-medium">{emailAddress}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Password</span>
                <p className="font-mono font-medium text-muted-foreground">
                  {provider === "GSUITE" ? "App Password" : "Mailbox Password"}
                </p>
              </div>
            </div>
          </div>
        )}

        {hasResults && (
          <div className="space-y-2">
            <AdminConnectionResultRow label="IMAP" result={imapResult} />
            <AdminConnectionResultRow label="SMTP" result={smtpResult} />
          </div>
        )}

        <div className="flex items-center gap-2">
          <Button
            onClick={handleVerify}
            disabled={verifying}
            variant={allPassed ? "outline" : "default"}
            size="sm"
            className="shadow-sm"
          >
            {verifying ? (
              <IconLoader2 className="mr-1.5 size-4 animate-spin" />
            ) : hasResults ? (
              <IconRefresh className="mr-1.5 size-4" />
            ) : (
              <IconPlugConnected className="mr-1.5 size-4" />
            )}
            {verifying
              ? "Verifying..."
              : hasResults
                ? "Re-verify"
                : "Test Connection"}
          </Button>
          {verifying && (
            <span className="text-xs text-muted-foreground">
              Testing IMAP & SMTP...
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function AdminConnectionResultRow({
  label,
  result,
}: {
  readonly label: string;
  readonly result: { success: boolean; error?: string } | null;
}) {
  if (!result) return null;
  return result.success ? (
    <div className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400">
      <IconCircleCheck className="size-4 shrink-0" />
      <span className="font-medium">{label}</span>
      <span className="text-xs">— connected successfully</span>
    </div>
  ) : (
    <div className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2 text-sm text-red-700 dark:text-red-400">
      <IconCircleX className="mt-0.5 size-4 shrink-0" />
      <div>
        <span className="font-medium">{label}</span>
        {result.error && <p className="text-xs">{result.error}</p>}
      </div>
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
