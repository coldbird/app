"use client";

import { useState } from "react";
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
  IconMail,
  IconShieldCheck,
  IconCopy,
  IconEye,
  IconEyeOff,
  IconServer,
  IconFlame,
  IconUser,
  IconWorld,
  IconCalendar,
  IconLock,
  IconKey,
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
import { updateMailboxPasswordAction } from "@/actions/mailbox.actions";
import { useServerAction } from "@/hooks/use-server-action";
import {
  WARMUP_STATUS_CONFIG,
  SEQUENCER_TYPE_CONFIG,
  MAILBOX_PROVIDER_CONFIG,
} from "@/lib/ui-constants";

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

// ─── Component ──────────────────────────────────────────────────────────────

export function MailboxDetailClient({
  mailbox,
}: {
  mailbox: MailboxDetail;
}) {
  const fullName = `${mailbox.virtualProfile.firstName} ${mailbox.virtualProfile.lastName}`;
  const providerLabel =
    MAILBOX_PROVIDER_CONFIG[mailbox.provider]?.label ?? mailbox.provider;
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
        </div>
      </div>

      <div className="grid gap-6 px-4 lg:grid-cols-2 lg:px-6">
        {/* Profile & Account Info */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IconUser className="size-4" />
              Profile & Account
            </CardTitle>
            <CardDescription>Virtual profile and account details.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-0 divide-y">
            <DetailRow label="Full Name">{fullName}</DetailRow>
            <DetailRow label="Email">
              <div className="flex items-center gap-1.5">
                <code className="text-sm">{mailbox.emailAddress}</code>
                <button
                  onClick={() => copy(mailbox.emailAddress, "Email")}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <IconCopy className="size-3.5" />
                </button>
              </div>
            </DetailRow>
            <DetailRow label="Provider">{providerLabel}</DetailRow>
            <DetailRow label="Domain">
              <Link
                href={`/dashboard/domains/${mailbox.domain.id}`}
                className="text-primary hover:underline"
              >
                {mailbox.domain.name}
              </Link>
            </DetailRow>
            <DetailRow label="Customer">
              <Link
                href={`/dashboard/customers/${mailbox.domain.customer.id}`}
                className="text-primary hover:underline"
              >
                {mailbox.domain.customer.name}
              </Link>
            </DetailRow>
            <DetailRow label="Admin Account">
              {mailbox.isAdmin ? (
                <Badge
                  variant="outline"
                  className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                >
                  <IconShieldCheck className="mr-0.5 size-3" />
                  Yes — {providerLabel}
                </Badge>
              ) : (
                <span className="text-muted-foreground">No</span>
              )}
            </DetailRow>
            {mailbox.virtualProfile.gender && (
              <DetailRow label="Gender">
                {mailbox.virtualProfile.gender}
              </DetailRow>
            )}
            {mailbox.virtualProfile.age && (
              <DetailRow label="Age">
                {mailbox.virtualProfile.age}
              </DetailRow>
            )}
            <DetailRow label="Profile Photo">
              {mailbox.virtualProfile.photoUrl ? (
                <Avatar className="size-8">
                  <AvatarImage src={mailbox.virtualProfile.photoUrl} />
                  <AvatarFallback className="text-[10px] bg-primary/10 text-primary">
                    {mailbox.virtualProfile.firstName[0]}
                    {mailbox.virtualProfile.lastName[0]}
                  </AvatarFallback>
                </Avatar>
              ) : (
                <span className="text-muted-foreground">Not set</span>
              )}
            </DetailRow>
            <DetailRow label="Admin Confirmed">
              {mailbox.adminConfirmed ? (
                <Badge variant="default">
                  Confirmed {formatDate(mailbox.adminConfirmedAt)}
                </Badge>
              ) : (
                <Badge variant="secondary">Not confirmed</Badge>
              )}
            </DetailRow>
          </CardContent>
        </Card>

        {/* Credentials */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IconLock className="size-4" />
              Credentials
            </CardTitle>
            <CardDescription>
              Login password, app password, and server credentials.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-0 divide-y">
            <div className="flex items-center justify-between py-2">
              <span className="text-sm text-muted-foreground">Login Password</span>
              <div className="flex items-center gap-1.5">
                <PasswordValue value={mailbox.password} label="Login Password" />
                {isPending && (
                  <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
                    <DialogTrigger asChild>
                      <button
                        className="text-muted-foreground hover:text-foreground transition-colors"
                        title="Edit password"
                      >
                        <IconPencil className="size-4" />
                      </button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md">
                      <DialogHeader>
                        <DialogTitle>Update Mailbox Password</DialogTitle>
                        <DialogDescription>
                          Update the login password for {mailbox.emailAddress}.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-2 py-2">
                        <Label htmlFor="new-password">New Password</Label>
                        <Input
                          id="new-password"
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
                              updateMailboxPasswordAction(mailbox.id, newPassword.trim()),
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
            <PasswordField label="App Password" value={mailbox.appPassword} />
            <Separator className="my-2" />
            <div className="pt-2 pb-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <IconServer className="size-3.5" />
                SMTP
              </p>
            </div>
            <DetailRow label="Host">
              {mailbox.smtpHost ?? (
                <span className="text-muted-foreground">—</span>
              )}
            </DetailRow>
            <DetailRow label="Port">
              {mailbox.smtpPort ?? (
                <span className="text-muted-foreground">—</span>
              )}
            </DetailRow>
            <DetailRow label="Username">
              {mailbox.smtpUsername ? (
                <div className="flex items-center gap-1.5">
                  <code className="text-sm">{mailbox.smtpUsername}</code>
                  <button
                    onClick={() => copy(mailbox.smtpUsername!, "Username")}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <IconCopy className="size-3.5" />
                  </button>
                </div>
              ) : (
                <span className="text-muted-foreground">—</span>
              )}
            </DetailRow>
            <PasswordField label="SMTP Password" value={mailbox.smtpPassword} />
            <Separator className="my-2" />
            <div className="pt-2 pb-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <IconServer className="size-3.5" />
                IMAP
              </p>
            </div>
            <DetailRow label="Host">
              {mailbox.imapHost ?? (
                <span className="text-muted-foreground">—</span>
              )}
            </DetailRow>
            <DetailRow label="Port">
              {mailbox.imapPort ?? (
                <span className="text-muted-foreground">—</span>
              )}
            </DetailRow>
            <DetailRow label="Username">
              {mailbox.imapUsername ? (
                <div className="flex items-center gap-1.5">
                  <code className="text-sm">{mailbox.imapUsername}</code>
                  <button
                    onClick={() => copy(mailbox.imapUsername!, "Username")}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <IconCopy className="size-3.5" />
                  </button>
                </div>
              ) : (
                <span className="text-muted-foreground">—</span>
              )}
            </DetailRow>
            <PasswordField label="IMAP Password" value={mailbox.imapPassword} />
          </CardContent>
        </Card>

        {/* Sequencers & Warmup */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IconFlame className="size-4" />
              Sequencers & Warmup
            </CardTitle>
            <CardDescription>
              Connected sequencers and warmup status.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {mailbox.sequencerMailboxes.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No sequencers connected to this mailbox.
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {mailbox.sequencerMailboxes.map((sm) => {
                  const cfg = SEQUENCER_TYPE_CONFIG[sm.sequencer.type];
                  const warmup = WARMUP_STATUS_CONFIG[sm.warmupStatus];
                  const isUnhealthy = sm.healthStatus === "UNHEALTHY";

                  return (
                    <Card
                      key={sm.id}
                      className={`overflow-hidden ${isUnhealthy ? "border-red-500/30" : ""}`}
                    >
                      <CardContent className="p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-lg">{cfg?.icon ?? "?"}</span>
                            <span className="font-semibold text-sm">
                              {sm.sequencer.name}
                            </span>
                          </div>
                          <Badge
                            variant="outline"
                            className={`text-[10px] px-1.5 py-0 ${cfg?.bg ?? ""}`}
                          >
                            {cfg?.label ?? sm.sequencer.type}
                          </Badge>
                        </div>
                        <Separator />
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">
                              Warmup Status
                            </span>
                            <Badge
                              variant="outline"
                              className={`text-[10px] px-1.5 py-0 ${warmup?.bg ?? ""}`}
                            >
                              {warmup?.label ?? sm.warmupStatus}
                            </Badge>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">
                              Health
                            </span>
                            <Badge
                              variant="outline"
                              className={`text-[10px] px-1.5 py-0 ${
                                isUnhealthy
                                  ? "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20"
                                  : sm.healthStatus === "CHECKING"
                                    ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
                                    : "bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20"
                              }`}
                            >
                              {sm.healthStatus}
                            </Badge>
                          </div>
                          {isUnhealthy && sm.healthReason && (
                            <p className="text-xs text-red-600 dark:text-red-400 bg-red-500/5 rounded p-2">
                              {sm.healthReason}
                            </p>
                          )}
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">
                              Warmup Started
                            </span>
                            <span>
                              {sm.warmupStartedAt
                                ? formatDate(sm.warmupStartedAt)
                                : "—"}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">
                              Connected
                            </span>
                            <span>{formatDate(sm.createdAt)}</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Timestamps & Notes */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IconCalendar className="size-4" />
              Timeline & Notes
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-0 divide-y">
            <DetailRow label="Created At">
              {formatDate(mailbox.createdAt)}
            </DetailRow>
            <DetailRow label="Last Updated">
              {formatDate(mailbox.updatedAt)}
            </DetailRow>
            {mailbox.adminConfirmedAt && (
              <DetailRow label="Admin Confirmed At">
                {formatDate(mailbox.adminConfirmedAt)}
              </DetailRow>
            )}
            {mailbox.adminNotes && (
              <div className="py-3">
                <p className="text-sm text-muted-foreground mb-1">
                  Admin Notes
                </p>
                <div className="text-sm bg-muted/50 rounded-lg p-3 whitespace-pre-wrap">
                  {mailbox.adminNotes}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </TooltipProvider>
  );
}
