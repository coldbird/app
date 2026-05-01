import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { countCustomers } from "@/repositories/customer.repository";
import { countDomains } from "@/repositories/domain.repository";
import { countMailboxes, countMailboxesByStatus, countMailboxesByProvider } from "@/repositories/mailbox.repository";
import { getHealthDashboard } from "@/services/health-dashboard.service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  IconUsers,
  IconWorld,
  IconMail,
  IconCircleCheck,
  IconFlame,
  IconPlayerPause,
  IconBan,
  IconPower,
  IconServer,
  IconAlertTriangle,
  IconPlugConnectedX,
} from "@tabler/icons-react";
import Link from "next/link";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) { redirect("/login"); }
  const user = session.user;
  const rawName = user.name;
  const userName = rawName ? rawName : "there";
  const userId = user.id;

  const [
    totalCustomers,
    totalDomains,
    totalMailboxes,
    activeMailboxes,
    warmingMailboxes,
    pausedMailboxes,
    suspendedMailboxes,
    disabledMailboxes,
    pendingMailboxes,
    disconnectedMailboxes,
    gsuiteCount,
    microsoft365Count,
    smtpCount,
    healthDashboard,
  ] = await Promise.all([
    countCustomers(userId),
    countDomains(userId),
    countMailboxes(userId),
    countMailboxesByStatus(userId, "ACTIVE"),
    countMailboxesByStatus(userId, "WARMING"),
    countMailboxesByStatus(userId, "PAUSED"),
    countMailboxesByStatus(userId, "SUSPENDED"),
    countMailboxesByStatus(userId, "DISABLED"),
    countMailboxesByStatus(userId, "PENDING"),
    countMailboxesByStatus(userId, "DISCONNECTED"),
    countMailboxesByProvider(userId, "GSUITE"),
    countMailboxesByProvider(userId, "MICROSOFT365"),
    countMailboxesByProvider(userId, "SMTP"),
    getHealthDashboard(userId),
  ]);

  const healthSummary = healthDashboard.summary;

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-6 py-4 md:gap-8 md:py-6">
        {/* Header */}
        <div className="px-4 lg:px-6">
          <h2 className="text-2xl font-bold tracking-tight">
            Welcome back, {userName}!
          </h2>
          <p className="text-muted-foreground mt-1">
            Here&apos;s a quick overview of your email infrastructure.
          </p>
        </div>

        {/* Health degradation alert */}
        {healthSummary.totalDegraded > 0 && (
          <div className="px-4 lg:px-6">
            <Link href="/dashboard/analytics">
              <div className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/50">
                <IconAlertTriangle className="size-5 text-amber-600 shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
                    {healthSummary.totalDegraded} mailbox{healthSummary.totalDegraded === 1 ? "" : "es"} {healthSummary.totalDegraded === 1 ? "has" : "have"} degraded deliverability
                  </p>
                  <p className="text-xs text-amber-600 dark:text-amber-400">
                    View Health Dashboard →
                  </p>
                </div>
              </div>
            </Link>
          </div>
        )}

        {/* Top-level summary cards */}
        <div className="grid gap-4 px-4 sm:grid-cols-3 lg:px-6">
          <SummaryCard
            icon={IconUsers}
            label="Customers"
            value={totalCustomers}
            href="/dashboard/customers"
          />
          <SummaryCard
            icon={IconWorld}
            label="Domains"
            value={totalDomains}
            href="/dashboard/domains"
          />
          <SummaryCard
            icon={IconMail}
            label="Mailboxes"
            value={totalMailboxes}
            href="/dashboard/mailboxes"
          />
        </div>

        {/* Mailbox health breakdown */}
        <div className="px-4 lg:px-6">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold">Mailbox Status</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <StatusRow icon={IconCircleCheck} label="Active" count={activeMailboxes} color="text-emerald-600" />
                <StatusRow icon={IconFlame} label="Warming" count={warmingMailboxes} color="text-orange-500" />
                <StatusRow icon={IconPlayerPause} label="Paused" count={pausedMailboxes} color="text-yellow-600" />
                <StatusRow icon={IconServer} label="Pending Setup" count={pendingMailboxes} color="text-blue-500" />
                <StatusRow icon={IconPlugConnectedX} label="Disconnected" count={disconnectedMailboxes} color="text-red-600" />
                <StatusRow icon={IconBan} label="Suspended" count={suspendedMailboxes} color="text-red-600" />
                <StatusRow icon={IconPower} label="Disabled" count={disabledMailboxes} color="text-red-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Provider mix */}
        <div className="px-4 lg:px-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Mailboxes by Provider</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-3">
                <ProviderRow label="Google Workspace" count={gsuiteCount} total={totalMailboxes} />
                <ProviderRow label="Microsoft 365" count={microsoft365Count} total={totalMailboxes} />
                <ProviderRow label="SMTP / Other" count={smtpCount} total={totalMailboxes} />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

/* ─── Sub-components (small, co-located since page-specific) ─────────────── */

function SummaryCard({
  icon: Icon,
  label,
  value,
  href,
}: {
  readonly icon: React.ComponentType<{ className?: string }>;
  readonly label: string;
  readonly value: number;
  readonly href: string;
}) {
  return (
    <Link href={href}>
      <Card className="transition-colors hover:border-primary/40">
        <CardContent className="flex items-center gap-4 pt-6">
          <div className="flex size-12 items-center justify-center rounded-lg bg-primary/10">
            <Icon className="size-6 text-primary" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="text-2xl font-bold">{value}</p>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function StatusRow({
  icon: Icon,
  label,
  count,
  color,
}: {
  readonly icon: React.ComponentType<{ className?: string }>;
  readonly label: string;
  readonly count: number;
  readonly color: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border px-4 py-3">
      <div className="flex items-center gap-3">
        <Icon className={`size-4 ${color}`} />
        <span className="text-sm">{label}</span>
      </div>
      <span className="text-sm font-semibold">{count}</span>
    </div>
  );
}

function ProviderRow({
  label,
  count,
  total,
}: {
  readonly label: string;
  readonly count: number;
  readonly total: number;
}) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;

  return (
    <div className="space-y-2 rounded-lg border px-4 py-3">
      <div className="flex items-center justify-between">
        <span className="text-sm">{label}</span>
        <span className="text-sm font-semibold">{count}</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-muted">
        <div
          className="h-1.5 rounded-full bg-primary transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-xs text-muted-foreground">{pct}% of total</p>
    </div>
  );
}
