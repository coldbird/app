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
import { Separator } from "@/components/ui/separator";
import {
  IconFlame,
  IconPlayerPause,
  IconChartBar,
  IconRefresh,
  IconLoader2,
} from "@tabler/icons-react";
import { toast } from "sonner";
import {
  getMailboxProviderAccountAction,
  enableMailboxWarmupAction,
  disableMailboxWarmupAction,
  getMailboxWarmupAnalyticsAction,
} from "@/actions/sequencer.actions";
import type { ProviderAccountInfo, WarmupAnalyticsEntry } from "@/services/sequencer-providers/types";
import {
  WARMUP_STATUS_CONFIG,
  SEQUENCER_TYPE_CONFIG,
} from "@/lib/ui-constants";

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

// ─── Types ──────────────────────────────────────────────────────────────────

interface SequencerMailboxLink {
  readonly id: string;
  readonly warmupStatus: string;
  readonly warmupStartedAt: string | null;
  readonly healthStatus: string;
  readonly healthReason: string | null;
  readonly createdAt: string;
  readonly sequencer: {
    readonly id: string;
    readonly name: string;
    readonly type: string;
  };
}

interface MailboxWarmupPanelProps {
  readonly mailboxId: string;
  readonly sequencerMailboxes: SequencerMailboxLink[];
}

// ─── Component ──────────────────────────────────────────────────────────────

export function MailboxWarmupPanel({
  mailboxId,
  sequencerMailboxes,
}: MailboxWarmupPanelProps) {
  const isConnected = sequencerMailboxes.length > 0;

  const [isPending, startTransition] = useTransition();
  const [accountInfo, setAccountInfo] = useState<ProviderAccountInfo | null>(null);
  const [analytics, setAnalytics] = useState<WarmupAnalyticsEntry[] | null>(null);
  const [loadingAccount, setLoadingAccount] = useState(false);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  // Load account info when connected
  const loadAccountInfo = useCallback(async () => {
    if (!isConnected) return;
    setLoadingAccount(true);
    try {
      const result = await getMailboxProviderAccountAction(mailboxId);
      if (result.success && result.data) {
        setAccountInfo(result.data as unknown as ProviderAccountInfo);
      }
    } finally {
      setLoadingAccount(false);
    }
  }, [isConnected, mailboxId]);

  useEffect(() => {
    loadAccountInfo();
  }, [loadAccountInfo]);

  // ── Enable Warmup ──
  function handleEnableWarmup() {
    startTransition(async () => {
      const result = await enableMailboxWarmupAction(mailboxId);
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
      const result = await disableMailboxWarmupAction(mailboxId);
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
      const result = await getMailboxWarmupAnalyticsAction(mailboxId);
      if (result.success && result.data) {
        setAnalytics(result.data as unknown as WarmupAnalyticsEntry[]);
      } else {
        toast.error(result.error ?? "Failed to load analytics.");
      }
    } finally {
      setLoadingAnalytics(false);
    }
  }

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconFlame className="size-4" />
          Sequencers & Warmup
        </CardTitle>
        <CardDescription>
          Connected sequencers, warmup status, and controls.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isConnected ? (
          <p className="text-sm text-muted-foreground">
            No sequencers connected to this mailbox.
          </p>
        ) : (
          <>
            {/* Sequencer Link Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {sequencerMailboxes.map((sm) => {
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
                          <span className="text-muted-foreground">Warmup Status</span>
                          <Badge
                            variant="outline"
                            className={`text-[10px] px-1.5 py-0 ${warmup?.bg ?? ""}`}
                          >
                            {warmup?.label ?? sm.warmupStatus}
                          </Badge>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Health</span>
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
                          <span className="text-muted-foreground">Warmup Started</span>
                          <span>{sm.warmupStartedAt ? formatDate(sm.warmupStartedAt) : "—"}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Connected</span>
                          <span>{formatDate(sm.createdAt)}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Provider Account Status */}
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
              <Button size="sm" variant="ghost" onClick={loadAccountInfo} disabled={loadingAccount}>
                <IconRefresh className={`mr-1.5 size-4 ${loadingAccount ? "animate-spin" : ""}`} />
                Refresh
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
