"use client";

import { useState, useTransition, useCallback, useEffect } from "react";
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
} from "@tabler/icons-react";
import { toast } from "sonner";
import {
  confirmMailboxAction,
  adminDisconnectMailboxFromSequencerAction,
  adminConnectMailboxToSequencerAction,
  adminGetMailboxProviderAccountAction,
  adminEnableMailboxWarmupAction,
  adminDisableMailboxWarmupAction,
  adminGetMailboxWarmupAnalyticsAction,
  adminRetryMailboxOnProviderAction,
} from "@/actions/admin.actions";
import type { AdminMailboxRow, AdminSequencerOption } from "./admin-types";
import type { ProviderAccountInfo, WarmupAnalyticsEntry } from "@/services/sequencer-providers/types";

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
    if (!selectedSequencerId) {
      toast.error("Select a sequencer first.");
      return;
    }
    startTransition(async () => {
      const result = await adminConnectMailboxToSequencerAction(mailbox.id, selectedSequencerId);
      if (result.success) {
        toast.success("Connected to sequencer.");
        window.location.reload();
      } else {
        toast.error(result.error ?? "Failed to connect.");
      }
    });
  }

  // ── Disconnect ──
  function handleDisconnect() {
    if (!currentLink) return;
    startTransition(async () => {
      const result = await adminDisconnectMailboxFromSequencerAction(mailbox.id, currentLink.sequencer.id);
      if (result.success) {
        toast.success("Disconnected from sequencer.");
        window.location.reload();
      } else {
        toast.error(result.error ?? "Failed to disconnect.");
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
                    {currentLink?.healthCheckedAt && (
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
                    value={accountInfo.warmup_score != null ? `${accountInfo.warmup_score}%` : "—"}
                  />
                  <StatusCard
                    label="Daily Limit"
                    value={accountInfo.daily_limit != null ? String(accountInfo.daily_limit) : "—"}
                  />
                </div>

                {/* Warmup Config Summary */}
                {accountInfo.warmup && (
                  <div className="rounded-xl border bg-muted/20 p-4">
                    <p className="mb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Warmup Config
                    </p>
                    <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-3">
                      <ConfigItem label="Limit" value={accountInfo.warmup.limit} />
                      <ConfigItem label="Reply Rate" value={accountInfo.warmup.reply_rate != null ? `${Math.round(accountInfo.warmup.reply_rate * 100)}%` : "—"} />
                      <ConfigItem label="Increment" value={accountInfo.warmup.increment} />
                      {accountInfo.warmup.advanced && (
                        <>
                          <ConfigItem label="Open Rate" value={accountInfo.warmup.advanced.open_rate != null ? `${Math.round(accountInfo.warmup.advanced.open_rate * 100)}%` : "—"} />
                          <ConfigItem label="Spam Prot." value={accountInfo.warmup.advanced.spam_protection_rate != null ? `${Math.round(accountInfo.warmup.advanced.spam_protection_rate * 100)}%` : "—"} />
                          <ConfigItem label="Mark Important" value={accountInfo.warmup.advanced.mark_important_rate != null ? `${Math.round(accountInfo.warmup.advanced.mark_important_rate * 100)}%` : "—"} />
                          <ConfigItem label="Weekdays Only" value={accountInfo.warmup.advanced.weekday_only ? "Yes" : "No"} />
                          <ConfigItem label="Read Emulation" value={accountInfo.warmup.advanced.read_emulation ? "Yes" : "No"} />
                        </>
                      )}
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
                              {row.health_score != null ? `${row.health_score}%` : "—"}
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
