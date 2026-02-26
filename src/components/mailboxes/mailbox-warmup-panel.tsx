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
  IconSettings,
} from "@tabler/icons-react";
import { toast } from "sonner";
import {
  getMailboxProviderAccountAction,
  enableMailboxWarmupAction,
  disableMailboxWarmupAction,
  getMailboxWarmupAnalyticsAction,
  updateMailboxWarmupConfigAction,
} from "@/actions/sequencer.actions";
import { listTagOptionsAction } from "@/actions/tag.actions";
import type { ProviderAccountInfo, WarmupAnalyticsEntry } from "@/services/sequencer-providers/types";
import { TagMultiSelect, type TagOption } from "@/components/shared";
import {
  WARMUP_STATUS_CONFIG,
  SEQUENCER_TYPE_CONFIG,
} from "@/lib/ui-constants";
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
  /* v8 ignore next */
  return "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/20";
}

function formatDate(dateStr: string | null) {
  /* v8 ignore next */
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Format a rate value from Instantly for display.
 * Old data stores as decimal (0.87 = 87%), new data stores as whole number (87 = 87%).
 */
function formatRate(val: number | undefined | null): string {
  if (val === null || val === undefined) return "—";
  const pct = val <= 1 ? Math.round(val * 100) : Math.round(val);
  return `${pct}%`;
}

/**
 * Extract the raw whole-number rate from an Instantly-returned value.
 */
function extractRate(val: number | undefined | null, fallback: number): number {
  if (val === null || val === undefined) return fallback;
  return val <= 1 ? Math.round(val * 100) : Math.round(val);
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

  /* v8 ignore next */
  const pauseBtnText = isPending ? "Pausing\u2026" : "Pause";
  /* v8 ignore next */
  const enableBtnText = isPending ? "Enabling\u2026" : "Enable Warmup";

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <IconFlame className="size-4" />
              Email Warmup
            </CardTitle>
            <CardDescription>
              {isConnected ? "Warming up your mailbox to improve deliverability." : "Connect a sequencer to start warming up this mailbox."}
            </CardDescription>
          </div>
          {isConnected && (
            <div className="flex items-center gap-2">
              {accountInfo?.warmup_status === 1 ? (
                <Button size="sm" variant="outline" onClick={handleDisableWarmup} disabled={isPending}>
                  <IconPlayerPause className="mr-1.5 size-4" />
                  {pauseBtnText}
                </Button>
              ) : (
                <Button size="sm" onClick={handleEnableWarmup} disabled={isPending}>
                  <IconFlame className="mr-1.5 size-4" />
                  {enableBtnText}
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={loadAccountInfo} disabled={loadingAccount}>
                <IconRefresh className={`size-4 ${loadingAccount ? "animate-spin" : ""}`} />
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isConnected ? (
          <p className="text-sm text-muted-foreground">
            No sequencers connected to this mailbox.
          </p>
        ) : (
          <>
            {/* At-a-Glance Status */}
            {accountInfo && (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <StatusCard
                  label="Warmup"
                  value={WARMUP_STATUS_LABELS[accountInfo.warmup_status] ?? "Unknown"}
                  badgeClass={warmupStatusColor(accountInfo.warmup_status)}
                />
                <StatusCard
                  label="Health Score"
                  value={accountInfo.warmup_score !== null && accountInfo.warmup_score !== undefined ? `${accountInfo.warmup_score}%` : "—"}
                />
                <StatusCard
                  label="Daily Limit"
                  value={accountInfo.daily_limit !== null && accountInfo.daily_limit !== undefined ? String(accountInfo.daily_limit) : "—"}
                />
                <StatusCard
                  label="Account"
                  value={ACCOUNT_STATUS_LABELS[accountInfo.status] ?? "Unknown"}
                  badgeClass={accountStatusColor(accountInfo.status)}
                />
              </div>
            )}

            {loadingAccount && !accountInfo && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <IconLoader2 className="size-4 animate-spin" />
                Loading warmup status…
              </div>
            )}

            {/* Connected Sequencers */}
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Connected Sequencers</p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {sequencerMailboxes.map((sm) => {
                const cfg = SEQUENCER_TYPE_CONFIG[sm.sequencer.type];
                const warmup = WARMUP_STATUS_CONFIG[sm.warmupStatus];
                /* v8 ignore next */
                const warmupBg = warmup?.bg ?? "";
                /* v8 ignore next */
                const warmupLabel = warmup?.label ?? sm.warmupStatus;
                const isUnhealthy = sm.healthStatus === "UNHEALTHY";

                return (
                  <Card key={sm.id} className={`overflow-hidden ${isUnhealthy ? "border-red-500/30" : ""}`}>
                    <CardContent className="p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{cfg?.icon ?? "?"}</span>
                          <span className="font-semibold text-sm">{sm.sequencer.name}</span>
                        </div>
                        <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${warmupBg}`}>
                          {warmupLabel}
                        </Badge>
                      </div>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Health</span>
                          <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${
                            isUnhealthy ? "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20"
                              : sm.healthStatus === "CHECKING" ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
                              : "bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20"
                          }`}>{sm.healthStatus}</Badge>
                        </div>
                        {isUnhealthy && sm.healthReason && (
                          <p className="text-xs text-red-600 dark:text-red-400 bg-red-500/5 rounded p-2">{sm.healthReason}</p>
                        )}
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Since</span>
                          <span className="text-xs">{sm.warmupStartedAt ? formatDate(sm.warmupStartedAt) : "—"}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
              </div>
            </div>

            {/* Warmup Config */}
            {accountInfo?.warmup && (
              <div className="rounded-xl border bg-muted/20 p-4">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Warmup Settings
                  </p>
                  <WarmupConfigDialog mailboxId={mailboxId} accountInfo={accountInfo} onSuccess={loadAccountInfo} />
                </div>
                <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-3">
                  <ConfigItem label="Daily Limit" value={accountInfo.warmup.limit} />
                  <ConfigItem label="Reply Rate" value={formatRate(accountInfo.warmup.reply_rate)} />
                  <ConfigItem label="Increment/Day" value={accountInfo.warmup.increment ?? "0"} />
                  <ConfigItem label="Slow Ramp" value={accountInfo.enable_slow_ramp ? "Enabled" : "Disabled"} />
                  {accountInfo.warmup.advanced && (
                    <>
                      <ConfigItem label="Open Rate" value={formatRate(accountInfo.warmup.advanced.open_rate)} />
                      <ConfigItem label="Spam Protection" value={formatRate(accountInfo.warmup.advanced.spam_protection_rate)} />
                      <ConfigItem label="Mark Important" value={formatRate(accountInfo.warmup.advanced.mark_important_rate)} />
                      <ConfigItem label="Weekdays Only" value={accountInfo.warmup.advanced.weekday_only ? "Yes" : "No"} />
                      <ConfigItem label="Read Emulation" value={accountInfo.warmup.advanced.read_emulation ? "Yes" : "No"} />
                      <ConfigItem label="Custom Tracking Domain" value={accountInfo.warmup.advanced.warm_custom_tracking_domain ? "Yes" : "No"} />
                    </>
                  )}
                  <ConfigItem label="Warmup Tags" value={accountInfo.warmup_tag || "—"} />
                </div>
              </div>
            )}

            <Separator />

            {/* Secondary Actions */}
            <div className="flex flex-wrap items-center gap-2">
              {accountInfo && (
                <WarmupConfigDialog mailboxId={mailboxId} accountInfo={accountInfo} onSuccess={loadAccountInfo} triggerVariant="toolbar" />
              )}
              <Button size="sm" variant="outline" onClick={handleLoadAnalytics} disabled={loadingAnalytics}>
                <IconChartBar className="mr-1.5 size-4" />
                {loadingAnalytics ? "Loading…" : "View Analytics"}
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
          // Resolve provider warmup_tag labels to tag IDs
          const providerLabels = accountInfo.warmup_tag
            ? accountInfo.warmup_tag.split(",").map((t) => t.trim()).filter(Boolean)
            : [];
          const resolved = providerLabels
            /* v8 ignore next -- guarded by result.data truthiness check above */
            .map((label) => (result.data ?? []).find((t) => t.label === label)?.id)
            .filter((id): id is string => id !== undefined);
          setTagIds(resolved);
        }
      });
    }
  }, [accountInfo, warmup, advanced, open]);

  async function handleApply() {
    setSaving(true);
    const result = await updateMailboxWarmupConfigAction(mailboxId, {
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
      toast.success("Warmup settings updated.");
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
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="wu-daily-limit">Daily Warmup Limit</Label>
              <Input
                id="wu-daily-limit"
                type="number"
                min={1}
                max={200}
                value={dailyWarmupLimit}
                onChange={(e) => setDailyWarmupLimit(Number(e.target.value))}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="wu-reply-rate">Reply Rate (%)</Label>
              <Input
                id="wu-reply-rate"
                type="number"
                min={1}
                max={100}
                value={replyRate}
                onChange={(e) => setReplyRate(Number(e.target.value))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="wu-open-rate">Open Rate (%)</Label>
              <Input
                id="wu-open-rate"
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
              <Label htmlFor="wu-spam-protection">Spam Protection (%)</Label>
              <Input
                id="wu-spam-protection"
                type="number"
                min={0}
                max={100}
                value={spamProtection}
                onChange={(e) => setSpamProtection(Number(e.target.value))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="wu-mark-important">Mark Important (%)</Label>
              <Input
                id="wu-mark-important"
                type="number"
                min={0}
                max={100}
                value={markImportant}
                onChange={(e) => setMarkImportant(Number(e.target.value))}
              />
            </div>
          </div>
          <Separator />
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label htmlFor="wu-increment" className="text-sm">Increment Per Day</Label>
              <Input
                id="wu-increment"
                type="number"
                min={0}
                max={10}
                value={incrementPerDay}
                onChange={(e) => setIncrementPerDay(Number(e.target.value))}
                className="w-20"
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="wu-slow-ramp" className="text-sm">Disable Slow Warmup</Label>
              <Switch id="wu-slow-ramp" checked={disableSlowRamp} onCheckedChange={setDisableSlowRamp} />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="wu-weekdays" className="text-sm">Weekdays Only</Label>
              <Switch id="wu-weekdays" checked={weekdaysOnly} onCheckedChange={setWeekdaysOnly} />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="wu-read-emu" className="text-sm">Read Emulation</Label>
              <Switch id="wu-read-emu" checked={readEmulation} onCheckedChange={setReadEmulation} />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="wu-custom-domain" className="text-sm">Warm Custom Tracking Domain</Label>
              <Switch id="wu-custom-domain" checked={warmCustomTrackingDomain} onCheckedChange={setWarmCustomTrackingDomain} />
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
