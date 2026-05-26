"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  IconArrowLeft,
  IconDownload,
  IconCircleCheck,
  IconShieldCheck,
  IconLink,
  IconLoader2,
  IconBan,
  IconPlayerPlay,
  IconPencil,
} from "@tabler/icons-react";
import { toast } from "sonner";
import { StatusBadge, ProviderBadge } from "@/components/shared";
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
import { cn, getInitials } from "@/lib/utils";
import { adminUpdateMailboxStatusAction, adminUpdateMailboxProviderAction } from "@/actions/admin.actions";
import { MAILBOX_PROVIDER_CONFIG, MAILBOX_PROVIDER_OPTIONS } from "@/lib/ui-constants";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useServerAction } from "@/hooks/use-server-action";
import { AdminMailboxWizard } from "./admin-mailbox-wizard";
import { AdminNotesCard } from "./admin-notes-card";
import { AdminConfirmDialog } from "./admin-confirm-dialog";
import { AdminSequencerPanel } from "./admin-sequencer-panel";
import { AdminCredentialsCard } from "./admin-credentials-card";
import { AdminConnectionTestCard } from "./admin-connection-test-card";
import { AdminConnectionStatusCard } from "./admin-connection-status-card";
import { AdminServerInfoCard } from "./admin-server-info-card";
import { AdminQuickActivate } from "./admin-quick-activate";
import { ColdInfraProvisionPanel, type ColdInfraProvisionStatus } from "./cold-infra-provision-panel";
import type { AdminMailboxRow, AdminSequencerOption } from "./admin-types";
import { downloadFileATag } from "@/lib/download-file";

// ─── Types ──────────────────────────────────────────────────────────────────

interface AdminMailboxDetailProps {
  readonly mailbox: AdminMailboxRow;
  readonly sequencers: AdminSequencerOption[];
  readonly initialColdInfraProvision?: ColdInfraProvisionStatus | null;
  readonly acsSmtpPassword?: string | null;
}

// ─── Component ──────────────────────────────────────────────────────────────

export function AdminMailboxDetail({
  mailbox,
  sequencers,
  initialColdInfraProvision,
  acsSmtpPassword,
}: AdminMailboxDetailProps) {
  const router = useRouter();
  const fullName = `${mailbox.virtualProfile.firstName} ${mailbox.virtualProfile.lastName}`;
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [_wizardComplete, setWizardComplete] = useState(false);
  const isSuspended = mailbox.status === "SUSPENDED";
  const isPending = mailbox.status === "PENDING";
  const [providerDialogOpen, setProviderDialogOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState(mailbox.provider);

  const { execute: executeSuspendAction, isPending: isSuspending } = useServerAction({
    successMessage: isSuspended ? "Mailbox reactivated." : "Mailbox suspended.",
    onSuccess: () => router.refresh(),
  });

  const { execute: executeProviderUpdate, isPending: isUpdatingProvider } = useServerAction({
    successMessage: "Provider updated.",
    onSuccess: () => {
      setProviderDialogOpen(false);
      router.refresh();
    },
  });

  function handleDownloadPhoto() {
    if (!mailbox.virtualProfile.photoUrl) {
      toast.error("No profile photo available.");
      return;
    }
    downloadFileATag(mailbox.virtualProfile.photoUrl);
  }

  return (
    <div className="space-y-6 px-4 lg:px-6">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          onClick={() => {
            // Prefer browser back so any filters/page in the URL on the
            // mailbox list are restored. Fall back to the bare list page if
            // there's no history (deep-link / fresh tab).
            if (window.history.length > 1) {
              router.back();
            } else {
              router.push("/admin/mailboxes");
            }
          }}
        >
          <IconArrowLeft className="size-4" />
        </Button>
        <div>
          <h2 className="text-lg font-semibold">Mailbox Details</h2>
          <p className="text-xs text-muted-foreground">{mailbox.emailAddress}</p>
        </div>
      </div>

      {/* ── Profile Card ───────────────────────────────────────────────── */}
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
                  {isPending && (
                    <Dialog open={providerDialogOpen} onOpenChange={setProviderDialogOpen}>
                      <DialogTrigger asChild>
                        <button className="text-muted-foreground hover:text-foreground transition-colors" title="Change provider">
                          <IconPencil className="size-3.5" />
                        </button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-sm">
                        <DialogHeader>
                          <DialogTitle>Change Provider</DialogTitle>
                          <DialogDescription>Select the email provider for {mailbox.emailAddress}.</DialogDescription>
                        </DialogHeader>
                        <div className="flex flex-col gap-2 py-2">
                          {MAILBOX_PROVIDER_OPTIONS.map((p) => (
                            <label
                              key={p}
                              className={cn(
                                "flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 transition-colors",
                                selectedProvider === p ? "border-primary bg-primary/5" : "border-input hover:bg-accent",
                              )}
                            >
                              <input
                                type="radio"
                                name="admin-provider"
                                value={p}
                                checked={selectedProvider === p}
                                onChange={() => setSelectedProvider(p)}
                                className="sr-only"
                              />
                              <span className="inline-flex size-5 items-center justify-center rounded border bg-muted text-[10px] font-bold">
                                {MAILBOX_PROVIDER_CONFIG[p]?.icon ?? "?"}
                              </span>
                              <span className="text-sm font-medium">{MAILBOX_PROVIDER_CONFIG[p]?.label ?? p}</span>
                            </label>
                          ))}
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setProviderDialogOpen(false)}>Cancel</Button>
                          <Button
                            disabled={selectedProvider === mailbox.provider || isUpdatingProvider}
                            onClick={() => executeProviderUpdate(() => adminUpdateMailboxProviderAction(mailbox.id, selectedProvider))}
                          >
                            {isUpdatingProvider ? "Saving..." : "Update Provider"}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  )}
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
              {(mailbox.status === "ACTIVE" || isSuspended) && (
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
                          adminUpdateMailboxStatusAction(mailbox.id, isSuspended ? "ACTIVE" : "SUSPENDED"),
                        )
                      }
                    >
                      {isSuspended ? "Yes, Reactivate" : "Yes, Suspend"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              )}
              {!mailbox.adminConfirmed && (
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
      </Card>

      {/* ── coldInfra Azure Infrastructure ────────────────────────────── */}
      {mailbox.provider === "COLD_INFRA" && (
        <ColdInfraProvisionPanel
          mailbox={mailbox}
          initialProvision={initialColdInfraProvision ?? null}
          acsSmtpPassword={acsSmtpPassword}
        />
      )}

      {/* ── Credentials & TOTP ─────────────────────────────────────────── */}
      <AdminCredentialsCard mailbox={mailbox} />

      {/* ── Wizard Steps (manual flow — only when NOT yet confirmed) ──── */}
      {!mailbox.adminConfirmed && (
        <AdminMailboxWizard
          mailbox={mailbox}
          onAllStepsComplete={() => setWizardComplete(true)}
        />
      )}

      {/* ── Quick Activate (only when NOT yet confirmed) ───────────────── */}
      {!mailbox.adminConfirmed && (
        <AdminQuickActivate mailbox={mailbox} sequencers={sequencers} />
      )}

      {/* ── Connection Test ────────────────────────────────────────────── */}
      <AdminConnectionTestCard
        mailboxId={mailbox.id}
        provider={mailbox.provider}
        emailAddress={mailbox.emailAddress}
        oauthConnected={mailbox.oauthAccessToken !== null}
        oauthTokenExpiresAt={mailbox.oauthTokenExpiresAt}
      />
      {/* ── Automated Connection Status (cron-driven) ─────────────── */}
      <AdminConnectionStatusCard        mailboxId={mailbox.id}        status={mailbox.status}
        connectionError={mailbox.connectionError}
        lastConnectionCheck={mailbox.lastConnectionCheck}
      />
      {/* ── Admin Notes ────────────────────────────────────────────────── */}
      <AdminNotesCard mailboxId={mailbox.id} savedNotes={mailbox.adminNotes} />

      {/* ── Sequencer & Warmup Panel (only when confirmed) ─────────────── */}
      {mailbox.adminConfirmed && (
        <AdminSequencerPanel mailbox={mailbox} sequencers={sequencers} />
      )}

      {/* ── Legacy: attached sequencers (not confirmed but has some) ──── */}
      {!mailbox.adminConfirmed && mailbox.sequencerMailboxes.length > 0 && (
        <Card className="overflow-hidden p-6">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-muted-foreground">
            <IconLink className="size-4" />
            Attached Sequencers
          </div>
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
        </Card>
      )}

      {/* ── Domain / SMTP / IMAP reference info ────────────────────────── */}
      <AdminServerInfoCard mailbox={mailbox} />

      {/* ── Confirm Dialog (opened from profile card button) ───────────── */}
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
