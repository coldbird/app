"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "@/components/ui/tooltip";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  IconArrowLeft,
  IconShieldCheck,
  IconCopy,
  IconEye,
  IconEyeOff,
  IconServer,
  IconUser,
  IconLock,
  IconKey,
  IconPencil,
  IconPlugConnected,
  IconLoader2,
  IconCircleCheck,
  IconCircleX,
  IconBan,
  IconPlayerPlay,
} from "@tabler/icons-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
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
import { updateMailboxPasswordAction, updateMailboxStatusAction, verifyMailboxConnectionAction, updateMailboxProviderAction } from "@/actions/mailbox.actions";
import { useServerAction } from "@/hooks/use-server-action";
import { MailboxWarmupPanel } from "./mailbox-warmup-panel";
import { MAILBOX_PROVIDER_CONFIG, MAILBOX_PROVIDER_OPTIONS } from "@/lib/ui-constants";
import { generateTotpCode } from "@/lib/totp";

// ─── Types ──────────────────────────────────────────────────────────────────

interface SequencerMailbox {
  id: string;
  warmupStatus: string;
  warmupStartedAt: string | null;
  healthStatus: string;
  healthReason: string | null;
  createdAt: string;
  sequencer: {
    id: string;
    name: string;
    type: string;
  };
}

interface MailboxDetail {
  id: string;
  emailAddress: string;
  password: string | null;
  provider: string;
  status: string;
  isAdmin: boolean;
  smtpHost: string | null;
  smtpPort: number | null;
  smtpUsername: string | null;
  smtpPassword: string | null;
  imapHost: string | null;
  imapPort: number | null;
  imapUsername: string | null;
  imapPassword: string | null;
  appPassword: string | null;
  totpSecret: string | null;
  adminConfirmed: boolean;
  adminConfirmedAt: string | null;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
  domain: {
    id: string;
    name: string;
    customerId: string;
    customer: { id: string; name: string };
  };
  virtualProfile: {
    id: string;
    firstName: string;
    lastName: string;
    photoUrl: string | null;
    gender: string | null;
    age: number | null;
  };
  sequencerMailboxes: SequencerMailbox[];
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function copy(text: string, label = "Copied") {
  navigator.clipboard.writeText(text);
  toast.success(`${label} copied to clipboard`);
}

function formatDate(dateStr: string | null) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function PasswordField({
  label,
  value,
}: {
  label: string;
  value: string | null;
}) {
  const [visible, setVisible] = useState(false);
  if (!value) {
    return (
      <DetailRow label={label}>
        <span className="text-muted-foreground">—</span>
      </DetailRow>
    );
  }
  return (
    <DetailRow label={label}>
      <div className="flex items-center gap-1.5">
        <code className="text-sm font-mono bg-muted px-2 py-0.5 rounded">
          {visible ? value : "••••••••"}
        </code>
        <button
          onClick={() => setVisible(!visible)}
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          {visible ? (
            <IconEyeOff className="size-4" />
          ) : (
            <IconEye className="size-4" />
          )}
        </button>
        <button
          onClick={() => copy(value, label)}
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          <IconCopy className="size-4" />
        </button>
      </div>
    </DetailRow>
  );
}

function PasswordValue({ value, label }: { value: string | null; label: string }) {
  const [visible, setVisible] = useState(false);
  if (!value) return <span className="text-muted-foreground">—</span>;
  return (
    <div className="flex items-center gap-1.5">
      <code className="text-sm font-mono bg-muted px-2 py-0.5 rounded">
        {visible ? value : "••••••••"}
      </code>
      <button
        onClick={() => setVisible(!visible)}
        className="text-muted-foreground hover:text-foreground transition-colors"
      >
        {visible ? <IconEyeOff className="size-4" /> : <IconEye className="size-4" />}
      </button>
      <button
        onClick={() => copy(value, label)}
        className="text-muted-foreground hover:text-foreground transition-colors"
      >
        <IconCopy className="size-4" />
      </button>
    </div>
  );
}

function DetailRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between py-2">
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className="text-sm font-medium">{children}</div>
    </div>
  );
}

function TotpDisplay({ secret }: { secret: string }) {
  const generate = useCallback(() => generateTotpCode(secret), [secret]);
  const [totp, setTotp] = useState(generate);

  useEffect(() => {
    const tick = () => setTotp(generate());
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [generate]);

  const progress = totp.remainingSeconds / 30;
  const isLow = totp.remainingSeconds <= 5;

  return (
    <div className="flex items-center gap-3">
      <code className="text-lg font-mono font-bold tracking-[0.3em] bg-muted px-3 py-1 rounded">
        {totp.code}
      </code>
      <button
        onClick={() => copy(totp.code, "TOTP code")}
        className="text-muted-foreground hover:text-foreground transition-colors"
      >
        <IconCopy className="size-4" />
      </button>
      <div className="flex items-center gap-1.5">
        <div className="h-1.5 w-16 rounded-full bg-muted overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-1000 linear ${
              isLow ? "bg-destructive" : "bg-primary"
            }`}
            style={{ width: `${progress * 100}%` }}
          />
        </div>
        <span className={`text-xs tabular-nums font-mono ${isLow ? "text-destructive" : "text-muted-foreground"}`}>
          {totp.remainingSeconds}s
        </span>
      </div>
    </div>
  );
}

function ConnectionResultRow({
  label,
  result,
}: {
  label: string;
  result: { success: boolean; error?: string } | null;
}) {
  if (!result) {
    return null;
  }
  if (result.success) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400">
        <IconCircleCheck className="size-4 shrink-0" />
        <span className="font-medium">{label}</span>
        <span className="text-xs">— connected successfully</span>
      </div>
    );
  }
  const errorMsg = result.error;
  return (
    <div className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2 text-sm text-red-700 dark:text-red-400">
      <IconCircleX className="mt-0.5 size-4 shrink-0" />
      <div>
        <span className="font-medium">{label}</span>
        {errorMsg ? <p className="text-xs">{errorMsg}</p> : null}
      </div>
    </div>
  );
}

// ─── Component ──────────────────────────────────────────────────────────────

export function MailboxDetailClient({
  mailbox,
}: {
  mailbox: MailboxDetail;
}) {
  const fullName = `${mailbox.virtualProfile.firstName} ${mailbox.virtualProfile.lastName}`;
  const providerLabel =
    /* v8 ignore next */
    MAILBOX_PROVIDER_CONFIG[mailbox.provider]?.label ?? mailbox.provider;
  const isPending = mailbox.status === "PENDING";

  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [providerDialogOpen, setProviderDialogOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState(mailbox.provider);
  const [connVerifying, setConnVerifying] = useState(false);
  const [imapResult, setImapResult] = useState<{ success: boolean; error?: string } | null>(null);
  const [smtpResult, setSmtpResult] = useState<{ success: boolean; error?: string } | null>(null);
  const isSuspended = mailbox.status === "SUSPENDED";
  const { execute: executeSuspendAction, isPending: isSuspending } = useServerAction({
    successMessage: isSuspended ? "Mailbox reactivated." : "Mailbox suspended.",
  });
  const { execute: executePasswordUpdate, isPending: isUpdatingPassword } = useServerAction({
    successMessage: "Password updated.",
    onSuccess: () => {
      setPasswordDialogOpen(false);
      setNewPassword("");
    },
  });

  const { execute: executeProviderUpdate, isPending: isUpdatingProvider } = useServerAction({
    successMessage: "Provider updated.",
    onSuccess: () => setProviderDialogOpen(false),
  });

  async function handleTestConnection() {
    setConnVerifying(true);
    setImapResult(null);
    setSmtpResult(null);
    const result = await verifyMailboxConnectionAction(mailbox.id);
    setConnVerifying(false);
    if (result.data) {
      setImapResult(result.data.imap);
      setSmtpResult(result.data.smtp);
    } else {
      setImapResult({ success: false, error: result.error });
      setSmtpResult({ success: false, error: result.error });
    }
  }

  const hasConnResults = imapResult !== null || smtpResult !== null;

  return (
    <TooltipProvider>
      {/* Header */}
      <div className="flex items-center gap-4 px-4 lg:px-6">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/mailboxes">
            <IconArrowLeft className="size-4" />
          </Link>
        </Button>
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <Avatar className="size-12 ring-2 ring-background shadow-sm">
            {mailbox.virtualProfile.photoUrl && (
              <AvatarImage src={mailbox.virtualProfile.photoUrl} alt={fullName} />
            )}
            <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
              {mailbox.virtualProfile.firstName[0]}
              {mailbox.virtualProfile.lastName[0]}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold tracking-tight truncate">
                {mailbox.emailAddress}
              </h2>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => copy(mailbox.emailAddress, "Email")}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <IconCopy className="size-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>Copy email</TooltipContent>
              </Tooltip>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>{fullName}</span>
              <span>·</span>
              <Link
                href={`/dashboard/domains/${mailbox.domain.id}`}
                className="hover:underline"
              >
                {mailbox.domain.name}
              </Link>
              <span>·</span>
              <Link
                href={`/dashboard/customers/${mailbox.domain.customer.id}`}
                className="hover:underline"
              >
                {mailbox.domain.customer.name}
              </Link>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <ProviderBadge provider={mailbox.provider} />
          <StatusBadge status={mailbox.status} />
          {mailbox.isAdmin && (
            <Badge
              variant="outline"
              className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
            >
              <IconShieldCheck className="mr-1 size-3.5" />
              Admin
            </Badge>
          )}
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
        </div>
      </div>

      <div className="grid gap-6 px-4 lg:grid-cols-2 lg:px-6">
        {/* Account Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IconUser className="size-4" />
              Account Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-0 divide-y">
            <DetailRow label="Provider">
              <div className="flex items-center gap-1.5">
                {providerLabel}
                {isPending && (
                  <Dialog open={providerDialogOpen} onOpenChange={setProviderDialogOpen}>
                    <DialogTrigger asChild>
                      <button className="text-muted-foreground hover:text-foreground transition-colors" title="Change provider">
                        <IconPencil className="size-4" />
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
                              name="provider"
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
                          onClick={() => executeProviderUpdate(() => updateMailboxProviderAction(mailbox.id, selectedProvider))}
                        >
                          {isUpdatingProvider ? "Saving..." : "Update Provider"}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                )}
              </div>
            </DetailRow>
            <DetailRow label="Domain">
              <Link href={`/dashboard/domains/${mailbox.domain.id}`} className="text-primary hover:underline">
                {mailbox.domain.name}
              </Link>
            </DetailRow>
            <DetailRow label="Customer">
              <Link href={`/dashboard/customers/${mailbox.domain.customer.id}`} className="text-primary hover:underline">
                {mailbox.domain.customer.name}
              </Link>
            </DetailRow>
            <DetailRow label="Admin Account">
              {mailbox.isAdmin ? (
                <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20">
                  <IconShieldCheck className="mr-0.5 size-3" /> Yes
                </Badge>
              ) : (
                <span className="text-muted-foreground">No</span>
              )}
            </DetailRow>
            <DetailRow label="Created">{formatDate(mailbox.createdAt)}</DetailRow>
            <DetailRow label="Last Updated">{formatDate(mailbox.updatedAt)}</DetailRow>
            {mailbox.adminConfirmed && (
              <DetailRow label="Confirmed">
                <Badge variant="default">{formatDate(mailbox.adminConfirmedAt)}</Badge>
              </DetailRow>
            )}
            {mailbox.adminNotes && (
              <div className="py-3">
                <p className="text-sm text-muted-foreground mb-1">Notes</p>
                <div className="text-sm bg-muted/50 rounded-lg p-3 whitespace-pre-wrap">{mailbox.adminNotes}</div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Passwords & Security */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IconLock className="size-4" />
              Passwords & Security
            </CardTitle>
            <CardDescription>Login credentials for this mailbox.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-0 divide-y">
            <div className="flex items-center justify-between py-2">
              <span className="text-sm text-muted-foreground">Login Password</span>
              <div className="flex items-center gap-1.5">
                <PasswordValue value={mailbox.password} label="Login Password" />
                {isPending && (
                  <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
                    <DialogTrigger asChild>
                      <button className="text-muted-foreground hover:text-foreground transition-colors" title="Edit password">
                        <IconPencil className="size-4" />
                      </button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md">
                      <DialogHeader>
                        <DialogTitle>Update Mailbox Password</DialogTitle>
                        <DialogDescription>Update the login password for {mailbox.emailAddress}.</DialogDescription>
                      </DialogHeader>
                      <div className="space-y-2 py-2">
                        <Label htmlFor="new-password">New Password</Label>
                        <Input id="new-password" type="text" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Enter new password" autoFocus />
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setPasswordDialogOpen(false)}>Cancel</Button>
                        <Button disabled={!newPassword.trim() || isUpdatingPassword} onClick={() => executePasswordUpdate(() => updateMailboxPasswordAction(mailbox.id, newPassword.trim()))}>
                          {/* v8 ignore next */}
                          {isUpdatingPassword ? "Saving..." : "Update Password"}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                )}
              </div>
            </div>
            <PasswordField label="App Password" value={mailbox.appPassword} />
            {mailbox.totpSecret && (
              <>
                <Separator className="my-2" />
                <div className="pt-2 pb-1">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <IconKey className="size-3.5" />
                    Two-Factor Authentication
                  </p>
                </div>
                <div className="py-2">
                  <TotpDisplay secret={mailbox.totpSecret} />
                </div>
                <PasswordField label="Secret Key" value={mailbox.totpSecret} />
              </>
            )}
          </CardContent>
        </Card>

        {/* Email Warmup */}
        <MailboxWarmupPanel mailboxId={mailbox.id} sequencerMailboxes={mailbox.sequencerMailboxes} />

        {/* Server Configuration */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <IconServer className="size-4" />
                  Server Configuration
                </CardTitle>
                <CardDescription>SMTP and IMAP server details — for advanced users or troubleshooting.</CardDescription>
              </div>
              <Button size="sm" variant={hasConnResults ? "outline" : "default"} onClick={handleTestConnection} disabled={connVerifying}>
                {connVerifying ? <IconLoader2 className="mr-1.5 size-4 animate-spin" /> : <IconPlugConnected className="mr-1.5 size-4" />}
                {connVerifying ? "Testing…" : hasConnResults ? "Re-test" : "Test Connection"}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-0 divide-y">
                <div className="pb-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Outgoing (SMTP)</p>
                </div>
                <DetailRow label="Server">{mailbox.smtpHost ?? <span className="text-muted-foreground">—</span>}</DetailRow>
                <DetailRow label="Port">{mailbox.smtpPort ?? <span className="text-muted-foreground">—</span>}</DetailRow>
                <DetailRow label="Username">
                  {mailbox.smtpUsername ? (
                    <div className="flex items-center gap-1.5">
                      <code className="text-sm">{mailbox.smtpUsername}</code>
                      {/* v8 ignore next -- guarded by smtpUsername truthiness check above */}
                      <button onClick={() => copy(mailbox.smtpUsername ?? "", "Username")} className="text-muted-foreground hover:text-foreground">
                        <IconCopy className="size-3.5" />
                      </button>
                    </div>
                  ) : <span className="text-muted-foreground">—</span>}
                </DetailRow>
                <PasswordField label="Password" value={mailbox.smtpPassword} />
              </div>
              <div className="space-y-0 divide-y">
                <div className="pb-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Incoming (IMAP)</p>
                </div>
                <DetailRow label="Server">{mailbox.imapHost ?? <span className="text-muted-foreground">—</span>}</DetailRow>
                <DetailRow label="Port">{mailbox.imapPort ?? <span className="text-muted-foreground">—</span>}</DetailRow>
                <DetailRow label="Username">
                  {mailbox.imapUsername ? (
                    <div className="flex items-center gap-1.5">
                      <code className="text-sm">{mailbox.imapUsername}</code>
                      {/* v8 ignore next -- guarded by imapUsername truthiness check above */}
                      <button onClick={() => copy(mailbox.imapUsername ?? "", "Username")} className="text-muted-foreground hover:text-foreground">
                        <IconCopy className="size-3.5" />
                      </button>
                    </div>
                  ) : <span className="text-muted-foreground">—</span>}
                </DetailRow>
                <PasswordField label="Password" value={mailbox.imapPassword} />
              </div>
            </div>
            {hasConnResults && (
              <div className="grid gap-3 sm:grid-cols-2">
                <ConnectionResultRow label="Outgoing (SMTP)" result={smtpResult} />
                <ConnectionResultRow label="Incoming (IMAP)" result={imapResult} />
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </TooltipProvider>
  );
}
