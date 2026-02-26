"use client";

import { useState, useTransition, useCallback, useEffect } from "react";
import { errorFallback } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  IconPlugConnected,
  IconPlugConnectedX,
  IconFlame,
  IconPlayerPause,
  IconChartBar,
  IconRefresh,
  IconLoader2,
  IconAlertTriangle,
  IconHeartbeat,
  IconSettings,
} from "@tabler/icons-react";
import { toast } from "sonner";
import {
  adminDisconnectMailboxFromSequencerAction,
  adminConnectMailboxToSequencerAction,
  adminGetMailboxProviderAccountAction,
  adminEnableMailboxWarmupAction,
  adminDisableMailboxWarmupAction,
  adminGetMailboxWarmupAnalyticsAction,
  adminRetryMailboxOnProviderAction,
  adminUpdateMailboxWarmupConfigAction,
} from "@/actions/admin.actions";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { AdminMailboxRow, AdminSequencerOption } from "./admin-types";
import type { ProviderAccountInfo, WarmupAnalyticsEntry } from "@/services/sequencer-providers/types";
import { listTagOptionsAction } from "@/actions/tag.actions";
import { TagMultiSelect, type TagOption } from "@/components/shared";

// ─── Status label helpers ───────────────────────────────────────────────────

const WARMUP_STATUS_LABELS: Record<number, string> = {
  0: "Paused",
  1: "Active",
  [-1]: "Banned",
  [-2]: "Spam Folder Unknown",
  [-3]: "Permanent Suspension",
};

const ACCOUNT_STATUS_LABELS: Record<number, string> = {
  1: "Active",
  2: "Paused",
  [-1]: "Connection Error",
  [-2]: "Soft Bounce Error",
  [-3]: "Sending Error",
};

function warmupStatusColor(status: number) {
  if (status === 1) return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/20";
  if (status === 0) return "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/20";
  return "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/20";
}

function accountStatusColor(status: number) {
  if (status === 1) return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/20";
  if (status === 2) return "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/20";
  return "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/20";
}

/**
 * Format a rate value from Instantly for display.
 * Old data stores as decimal (0.87 = 87%), new data stores as whole number (87 = 87%).
 */
function formatRate(val: number | undefined | null): string {
  if (val === null || val === undefined) return "—";
  // If <= 1, it's a legacy decimal value — multiply by 100
  const pct = val <= 1 ? Math.round(val * 100) : Math.round(val);
  return `${pct}%`;
}

/**
 * Extract the raw whole-number rate from an Instantly-returned value.
 * Legacy decimals (0.87) → 87, whole numbers (87) → 87.
 */
function extractRate(val: number | undefined | null, fallback: number): number {
  if (val === null || val === undefined) return fallback;
  return val <= 1 ? Math.round(val * 100) : Math.round(val);
}

// ─── Types ──────────────────────────────────────────────────────────────────

interface AdminSequencerPanelProps {
  readonly mailbox: AdminMailboxRow;
  readonly sequencers: AdminSequencerOption[];
}

// ─── Component ──────────────────────────────────────────────────────────────

export function AdminSequencerPanel({ mailbox, sequencers }: AdminSequencerPanelProps) {
  const isConnected = mailbox.sequencerMailboxes.length > 0;
  const currentLink = mailbox.sequencerMailboxes[0];
  const healthStatus = currentLink?.healthStatus ?? "HEALTHY";
  const healthReason = currentLink?.healthReason ?? null;

  const [selectedSequencerId, setSelectedSequencerId] = useState<string>("");
  const [isPending, startTransition] = useTransition();
  const [accountInfo, setAccountInfo] = useState<ProviderAccountInfo | null>(null);
  const [analytics, setAnalytics] = useState<WarmupAnalyticsEntry[] | null>(null);
  const [loadingAccount, setLoadingAccount] = useState(false);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [retrying, setRetrying] = useState(false);

  // Load account info when connected
  const loadAccountInfo = useCallback(async () => {
    if (!isConnected) return;
    setLoadingAccount(true);
    try {
      const result = await adminGetMailboxProviderAccountAction(mailbox.id);
      if (result.success && result.data) {
        setAccountInfo(result.data as unknown as ProviderAccountInfo);
      }
    } finally {
      setLoadingAccount(false);
    }
  }, [isConnected, mailbox.id]);

  useEffect(() => {
    loadAccountInfo();
  }, [loadAccountInfo]);

  // ── Connect ──
  function handleConnect() {
    /* v8 ignore start -- button disabled when !selectedSequencerId */
    if (!selectedSequencerId) {
      toast.error("Select a sequencer first.");
      return;
    }
    /* v8 ignore stop */
    startTransition(async () => {
      const result = await adminConnectMailboxToSequencerAction(mailbox.id, selectedSequencerId);
      if (result.success) {
        toast.success("Connected to sequencer.");
        window.location.reload();
      } else {
        /* v8 ignore next -- error always present on failure */
        toast.error(result.error ?? "Failed to connect.");
      }
    });
  }

  // ── Disconnect ──
  function handleDisconnect() {
    /* v8 ignore next -- button only rendered when isConnected */
    if (!currentLink) return;
    const link = currentLink;
    startTransition(async () => {
      const result = await adminDisconnectMailboxFromSequencerAction(mailbox.id, link.sequencer.id);
      if (result.success) {
        toast.success("Disconnected from sequencer.");
        window.location.reload();
      } else {
        toast.error(errorFallback(result.error, "Failed to disconnect."));
      }
    });
  }

  // ── Enable Warmup ──
  function handleEnableWarmup() {
    startTransition(async () => {
      const result = await adminEnableMailboxWarmupAction(mailbox.id);
      if (result.success) {
        toast.success("Warmup enabled.");
        loadAccountInfo();
      } else {
        toast.error(result.error ?? "Failed to enable warmup.");
      }
    });
  }

  // ── Disable Warmup ──
  function handleDisableWarmup() {
    startTransition(async () => {
      const result = await adminDisableMailboxWarmupAction(mailbox.id);
      if (result.success) {
        toast.success("Warmup paused.");
        loadAccountInfo();
      } else {
        toast.error(result.error ?? "Failed to pause warmup.");
      }
    });
  }

  // ── Load Analytics ──
  async function handleLoadAnalytics() {
    setLoadingAnalytics(true);
    try {
      const result = await adminGetMailboxWarmupAnalyticsAction(mailbox.id);
      if (result.success && result.data) {
        setAnalytics(result.data as unknown as WarmupAnalyticsEntry[]);
      } else {
        toast.error(result.error ?? "Failed to load analytics.");
      }
    } finally {
      setLoadingAnalytics(false);
    }
  }

  // ── Retry connection on provider ──
  async function handleRetry() {
    setRetrying(true);
    try {
      const result = await adminRetryMailboxOnProviderAction(mailbox.id);
      if (result.success) {
        toast.success("Mailbox re-added to provider successfully.");
        window.location.reload();
      } else {
        toast.error(result.error ?? "Retry failed.");
      }
    } finally {
      setRetrying(false);
    }
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b bg-muted/30">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-orange-500/10">
              <IconFlame className="size-4 text-orange-600 dark:text-orange-400" />
            </div>
            <div>
              <CardTitle className="text-base">Sequencer & Warmup</CardTitle>
              <CardDescription>
                {/* v8 ignore next -- currentLink guaranteed when isConnected */}
                {isConnected ? `Connected to ${currentLink?.sequencer.name}` : "Not connected to any sequencer."}
              </CardDescription>
            </div>
          </div>
          {isConnected && (
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              disabled={loadingAccount}
              onClick={loadAccountInfo}
            >
              {loadingAccount ? (
                <IconLoader2 className="size-4 animate-spin" />
              ) : (
                <IconRefresh className="size-4" />
              )}
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {/* ── Not Connected: Show connect control ── */}
        {!isConnected && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Select a sequencer to connect this mailbox to Instantly for warmup and campaigns.
            </p>
            <div className="flex items-center gap-2">
              <Select value={selectedSequencerId} onValueChange={setSelectedSequencerId}>
                <SelectTrigger className="flex-1">
                  <SelectValue placeholder="Choose a sequencer…" />
                </SelectTrigger>
                <SelectContent>
                  {sequencers.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name} ({s.type})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button onClick={handleConnect} disabled={isPending || !selectedSequencerId}>
                <IconPlugConnected className="mr-1.5 size-4" />
                {isPending ? "Connecting…" : "Connect"}
              </Button>
            </div>
          </div>
        )}

        {/* ── Connected: Show status & controls ── */}
        {isConnected && (
          <>
            {/* Health Status Alert */}
            {healthStatus === "UNHEALTHY" && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-red-500/10">
                    <IconAlertTriangle className="size-4 text-red-600 dark:text-red-400" />
                  </div>
                  <div className="flex-1 space-y-1">
                    <p className="text-sm font-semibold text-red-700 dark:text-red-400">
                      Mailbox Unhealthy
                    </p>
                    {healthReason && (
                      <p className="text-xs text-red-600/80 dark:text-red-400/80 font-mono break-all">
                        {healthReason}
                      </p>
                    )}
                    {currentLink && currentLink.healthCheckedAt && (
                      <p className="text-xs text-muted-foreground">
                        Detected: {new Date(currentLink.healthCheckedAt).toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={handleRetry}
                  disabled={retrying}
                  className="w-full"
                >
                  {retrying ? (
                    <>
                      <IconLoader2 className="mr-1.5 size-4 animate-spin" />
                      Retrying…
                    </>
                  ) : (
                    <>
                      <IconRefresh className="mr-1.5 size-4" />
                      Retry Connection on Provider
                    </>
                  )}
                </Button>
              </div>
            )}

            {healthStatus === "CHECKING" && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
                <div className="flex items-center gap-3">
                  <IconLoader2 className="size-4 animate-spin text-amber-600 dark:text-amber-400" />
                  <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
                    Admin is checking this mailbox&hellip;
                  </p>
                </div>
              </div>
            )}

            {healthStatus === "HEALTHY" && isConnected && (
              <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
                <IconHeartbeat className="size-3.5" />
                <span>Healthy</span>
              </div>
            )}

            {/* Account Status */}
            {accountInfo && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <StatusCard
                    label="Account"
                    value={ACCOUNT_STATUS_LABELS[accountInfo.status] ?? "Unknown"}
                    badgeClass={accountStatusColor(accountInfo.status)}
                  />
                  <StatusCard
                    label="Warmup"
                    value={WARMUP_STATUS_LABELS[accountInfo.warmup_status] ?? "Unknown"}
                    badgeClass={warmupStatusColor(accountInfo.warmup_status)}
                  />
                  <StatusCard
                    label="Warmup Score"
                    value={accountInfo.warmup_score !== null && accountInfo.warmup_score !== undefined ? `${accountInfo.warmup_score}%` : "—"}
                  />
                  <StatusCard
                    label="Daily Limit"
                    value={accountInfo.daily_limit !== null && accountInfo.daily_limit !== undefined ? String(accountInfo.daily_limit) : "—"}
                  />
                </div>

                {/* Warmup Config Summary */}
                {accountInfo.warmup && (
                  <div className="rounded-xl border bg-muted/20 p-4">
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Warmup Config
                      </p>
                      <WarmupConfigDialog
                        mailboxId={mailbox.id}
                        accountInfo={accountInfo}
                        onSuccess={loadAccountInfo}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-3">
                      <ConfigItem label="Limit" value={accountInfo.warmup.limit} />
                      <ConfigItem label="Reply Rate" value={formatRate(accountInfo.warmup.reply_rate)} />
                      <ConfigItem label="Increment" value={accountInfo.warmup.increment} />
                      <ConfigItem label="Slow Ramp" value={accountInfo.enable_slow_ramp ? "Enabled" : "Disabled"} />
                      {accountInfo.warmup.advanced && (
                        <>
                          <ConfigItem label="Open Rate" value={formatRate(accountInfo.warmup.advanced.open_rate)} />
                          <ConfigItem label="Spam Prot." value={formatRate(accountInfo.warmup.advanced.spam_protection_rate)} />
                          <ConfigItem label="Mark Important" value={formatRate(accountInfo.warmup.advanced.mark_important_rate)} />
                          <ConfigItem label="Weekdays Only" value={accountInfo.warmup.advanced.weekday_only ? "Yes" : "No"} />
                          <ConfigItem label="Read Emulation" value={accountInfo.warmup.advanced.read_emulation ? "Yes" : "No"} />
                          <ConfigItem label="Custom Tracking" value={accountInfo.warmup.advanced.warm_custom_tracking_domain ? "Yes" : "No"} />
                        </>
                      )}
                      <ConfigItem label="Warmup Tags" value={accountInfo.warmup_tag || "—"} />
                    </div>
                  </div>
                )}
              </div>
            )}

            {loadingAccount && !accountInfo && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <IconLoader2 className="size-4 animate-spin" />
                Loading account info…
              </div>
            )}

            <Separator />

            {/* Warmup Controls */}
            <div className="flex flex-wrap items-center gap-2">
              {accountInfo?.warmup_status !== 1 && (
                <Button size="sm" onClick={handleEnableWarmup} disabled={isPending}>
                  <IconFlame className="mr-1.5 size-4" />
                  {isPending ? "Enabling…" : "Enable Warmup"}
                </Button>
              )}
              {accountInfo?.warmup_status === 1 && (
                <Button size="sm" variant="outline" onClick={handleDisableWarmup} disabled={isPending}>
                  <IconPlayerPause className="mr-1.5 size-4" />
                  {isPending ? "Pausing…" : "Pause Warmup"}
                </Button>
              )}
              {accountInfo && (
                <WarmupConfigDialog
                  mailboxId={mailbox.id}
                  accountInfo={accountInfo}
                  onSuccess={loadAccountInfo}
                  triggerVariant="toolbar"
                />
              )}
              <Button size="sm" variant="outline" onClick={handleLoadAnalytics} disabled={loadingAnalytics}>
                <IconChartBar className="mr-1.5 size-4" />
                {loadingAnalytics ? "Loading…" : "Warmup Analytics"}
              </Button>
              <Button size="sm" variant="destructive" onClick={handleDisconnect} disabled={isPending}>
                <IconPlugConnectedX className="mr-1.5 size-4" />
                Disconnect
              </Button>
            </div>

            {/* Analytics Table */}
            {analytics && analytics.length > 0 && (
              <>
                <Separator />
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Warmup Analytics (last {analytics.length} days)
                  </p>
                  <div className="max-h-64 overflow-auto rounded-xl border">
                    <table className="w-full text-sm">
                      <thead className="sticky top-0 bg-muted/80 backdrop-blur-sm">
                        <tr>
                          <th className="px-3 py-2 text-left font-medium">Date</th>
                          <th className="px-3 py-2 text-right font-medium">Sent</th>
                          <th className="px-3 py-2 text-right font-medium">Inbox</th>
                          <th className="px-3 py-2 text-right font-medium">Spam</th>
                          <th className="px-3 py-2 text-right font-medium">Replied</th>
                          <th className="px-3 py-2 text-right font-medium">Health</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {analytics.map((row) => (
                          <tr key={row.date} className="hover:bg-muted/30">
                            <td className="px-3 py-1.5 font-mono text-xs">{row.date}</td>
                            <td className="px-3 py-1.5 text-right">{row.sent}</td>
                            <td className="px-3 py-1.5 text-right text-emerald-600">{row.landed_inbox}</td>
                            <td className="px-3 py-1.5 text-right text-red-500">{row.landed_spam}</td>
                            <td className="px-3 py-1.5 text-right">{row.replied}</td>
                            <td className="px-3 py-1.5 text-right font-semibold">
                              {row.health_score !== null && row.health_score !== undefined ? `${row.health_score}%` : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {analytics && analytics.length === 0 && (
              <p className="text-sm text-muted-foreground">No warmup analytics data available yet.</p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Sub-components ─────────────────────────────────────────────────────────

function StatusCard({
  label,
  value,
  badgeClass,
}: {
  readonly label: string;
  readonly value: string;
  readonly badgeClass?: string;
}) {
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      {badgeClass ? (
        <Badge variant="outline" className={`text-xs ${badgeClass}`}>
          {value}
        </Badge>
      ) : (
        <p className="text-sm font-semibold">{value}</p>
      )}
    </div>
  );
}

function ConfigItem({
  label,
  value,
}: {
  readonly label: string;
  readonly value: string | number | boolean | undefined | null;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-xs font-medium">{value ?? "—"}</span>
    </div>
  );
}

// ─── Warmup Config Dialog ───────────────────────────────────────────────────

function WarmupConfigDialog({
  mailboxId,
  accountInfo,
  onSuccess,
  triggerVariant = "inline",
}: {
  readonly mailboxId: string;
  readonly accountInfo: ProviderAccountInfo;
  readonly onSuccess: () => void;
  readonly triggerVariant?: "inline" | "toolbar";
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tagOptions, setTagOptions] = useState<TagOption[]>([]);

  const warmup = accountInfo.warmup;
  const advanced = warmup?.advanced;

  // Form state — prefilled from current provider values
  const [dailyWarmupLimit, setDailyWarmupLimit] = useState(warmup?.limit ?? 20);
  const [incrementPerDay, setIncrementPerDay] = useState(Number(warmup?.increment) || 0);
  const [disableSlowRamp, setDisableSlowRamp] = useState(!(accountInfo.enable_slow_ramp ?? false));
  const [replyRate, setReplyRate] = useState(extractRate(warmup?.reply_rate, 87));
  const [openRate, setOpenRate] = useState(extractRate(advanced?.open_rate, 87));
  const [spamProtection, setSpamProtection] = useState(extractRate(advanced?.spam_protection_rate, 100));
  const [markImportant, setMarkImportant] = useState(extractRate(advanced?.mark_important_rate, 36));
  const [weekdaysOnly, setWeekdaysOnly] = useState(advanced?.weekday_only ?? false);
  const [readEmulation, setReadEmulation] = useState(advanced?.read_emulation ?? true);
  const [warmCustomTrackingDomain, setWarmCustomTrackingDomain] = useState(advanced?.warm_custom_tracking_domain ?? false);
  const [tagIds, setTagIds] = useState<string[]>([]);

  // Re-sync form when accountInfo changes
  useEffect(() => {
    if (!open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Intentional: sync form state when dialog closes
      setDailyWarmupLimit(warmup?.limit ?? 20);
      setIncrementPerDay(Number(warmup?.increment) || 0);
      setDisableSlowRamp(!(accountInfo.enable_slow_ramp ?? false));
      setReplyRate(extractRate(warmup?.reply_rate, 87));
      setOpenRate(extractRate(advanced?.open_rate, 87));
      setSpamProtection(extractRate(advanced?.spam_protection_rate, 100));
      setMarkImportant(extractRate(advanced?.mark_important_rate, 36));
      setWeekdaysOnly(advanced?.weekday_only ?? false);
      setReadEmulation(advanced?.read_emulation ?? true);
      setWarmCustomTrackingDomain(advanced?.warm_custom_tracking_domain ?? false);
      setTagIds([]);
    } else {
      // Load tag options when dialog opens, then resolve provider labels to IDs
      listTagOptionsAction().then((result) => {
        if (result.success && result.data) {
          setTagOptions(result.data);
          /* v8 ignore start -- warmup_tag resolution depends on Instantly state */
          const providerLabels = accountInfo.warmup_tag
            ? accountInfo.warmup_tag.split(",").map((t) => t.trim()).filter(Boolean)
            : [];
          /* v8 ignore stop */
          const resolved = providerLabels
            /* v8 ignore next -- result.data guaranteed by if guard */
            .map((label) => (result.data ?? []).find((t) => t.label === label)?.id)
            .filter((id): id is string => id !== undefined);
          setTagIds(resolved);
        }
      });
    }
  }, [accountInfo, warmup, advanced, open]);

  async function handleApply() {
    setSaving(true);
    const result = await adminUpdateMailboxWarmupConfigAction({
      mailboxId,
      dailyWarmupLimit,
      incrementPerDay,
      disableSlowRamp,
      openRate,
      replyRate,
      spamProtection,
      markImportant,
      weekdaysOnly,
      readEmulation,
      warmCustomTrackingDomain,
      tagIds,
    });
    setSaving(false);

    if (result.success) {
      toast.success("Warmup settings updated on provider.");
      setOpen(false);
      onSuccess();
    } else {
      toast.error(result.error ?? "Failed to update warmup settings.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {triggerVariant === "toolbar" ? (
          <Button variant="outline" size="sm">
            <IconSettings className="mr-1.5 size-4" />
            Update Warmup Settings
          </Button>
        ) : (
          <Button variant="ghost" size="sm" className="h-7 gap-1.5 text-xs">
            <IconSettings className="size-3.5" />
            Update Settings
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Update Warmup Settings</DialogTitle>
          <DialogDescription>
            Change the warmup configuration for this mailbox on the connected sequencer.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          {/* Number inputs row */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="wc-daily-limit">Daily Warmup Limit</Label>
              <Input
                id="wc-daily-limit"
                type="number"
                min={1}
                max={200}
                value={dailyWarmupLimit}
                onChange={(e) => setDailyWarmupLimit(Number(e.target.value))}
              />
            </div>
          </div>

          {/* Rate inputs row */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="wc-reply-rate">Reply Rate (%)</Label>
              <Input
                id="wc-reply-rate"
                type="number"
                min={1}
                max={100}
                value={replyRate}
                onChange={(e) => setReplyRate(Number(e.target.value))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="wc-open-rate">Open Rate (%)</Label>
              <Input
                id="wc-open-rate"
                type="number"
                min={1}
                max={100}
                value={openRate}
                onChange={(e) => setOpenRate(Number(e.target.value))}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="wc-spam-protection">Spam Protection (%)</Label>
              <Input
                id="wc-spam-protection"
                type="number"
                min={0}
                max={100}
                value={spamProtection}
                onChange={(e) => setSpamProtection(Number(e.target.value))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="wc-mark-important">Mark Important (%)</Label>
              <Input
                id="wc-mark-important"
                type="number"
                min={0}
                max={100}
                value={markImportant}
                onChange={(e) => setMarkImportant(Number(e.target.value))}
              />
            </div>
          </div>

          {/* Toggle switches */}
          <Separator />
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="wc-increment" className="text-sm">Increment Per Day</Label>
              <Input
                id="wc-increment"
                type="number"
                min={0}
                max={10}
                value={incrementPerDay}
                onChange={(e) => setIncrementPerDay(Number(e.target.value))}
                className="w-20"
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="wc-slow-ramp" className="text-sm">Disable Slow Warmup</Label>
              <Switch id="wc-slow-ramp" checked={disableSlowRamp} onCheckedChange={setDisableSlowRamp} />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="wc-weekdays" className="text-sm">Weekdays Only</Label>
              <Switch id="wc-weekdays" checked={weekdaysOnly} onCheckedChange={setWeekdaysOnly} />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="wc-read-emu" className="text-sm">Read Emulation</Label>
              <Switch id="wc-read-emu" checked={readEmulation} onCheckedChange={setReadEmulation} />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="wc-custom-domain" className="text-sm">Warm Custom Tracking Domain</Label>
              <Switch id="wc-custom-domain" checked={warmCustomTrackingDomain} onCheckedChange={setWarmCustomTrackingDomain} />
            </div>
          </div>
          <Separator />
          <div className="space-y-2">
            <Label className="text-sm">Warmup Tags</Label>
            <TagMultiSelect
              options={tagOptions}
              value={tagIds}
              onChange={setTagIds}
              placeholder="Select warmup tags…"
            />
            <p className="text-xs text-muted-foreground">Tags are managed in Dashboard → Tags</p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleApply} disabled={saving}>
            {saving ? (
              <>
                <IconLoader2 className="mr-1.5 size-4 animate-spin" />
                Applying…
              </>
            ) : (
              "Apply Settings"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
