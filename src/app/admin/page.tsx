import { findMailboxesWithActiveNs } from "@/repositories/admin.repository";
import { findAllSequencers } from "@/repositories/sequencer.repository";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  IconMail,
  IconCircleCheck,
  IconAlertTriangle,
  IconPlugConnected,
  IconFlame,
  IconArrowUpRight,
  IconShieldCheck,
} from "@tabler/icons-react";
import Link from "next/link";

export default async function AdminOverviewPage() {
  const [mailboxes, sequencers] = await Promise.all([
    findMailboxesWithActiveNs(),
    findAllSequencers(),
  ]);

  const pending = mailboxes.filter((m) => m.status === "PENDING").length;
  const confirmed = mailboxes.filter((m) => m.adminConfirmed).length;
  const unconfirmed = mailboxes.filter((m) => !m.adminConfirmed).length;
  const warming = mailboxes.filter((m) => m.status === "WARMING").length;

  const stats = [
    {
      title: "Total Mailboxes",
      value: mailboxes.length,
      description: "With active nameservers",
      icon: IconMail,
      iconColor: "text-blue-600 dark:text-blue-400",
      iconBg: "bg-blue-500/10",
      href: "/admin/mailboxes",
    },
    {
      title: "Pending Setup",
      value: pending,
      description: `${unconfirmed} unconfirmed`,
      icon: IconAlertTriangle,
      iconColor: "text-amber-600 dark:text-amber-400",
      iconBg: "bg-amber-500/10",
      href: "/admin/mailboxes",
    },
    {
      title: "Confirmed",
      value: confirmed,
      description: "Admin approved",
      icon: IconCircleCheck,
      iconColor: "text-emerald-600 dark:text-emerald-400",
      iconBg: "bg-emerald-500/10",
      href: "/admin/mailboxes",
    },
    {
      title: "Warming Up",
      value: warming,
      description: "Currently warming",
      icon: IconFlame,
      iconColor: "text-orange-600 dark:text-orange-400",
      iconBg: "bg-orange-500/10",
      href: "/admin/mailboxes",
    },
    {
      title: "Sequencers",
      value: sequencers.length,
      description: `${sequencers.filter((s) => s.status === "ACTIVE").length} active`,
      icon: IconPlugConnected,
      iconColor: "text-violet-600 dark:text-violet-400",
      iconBg: "bg-violet-500/10",
      href: "/admin/mailboxes",
    },
  ];

  return (
    <div className="@container/main flex flex-1 flex-col">
      <div className="flex flex-col gap-6 py-4 md:gap-8 md:py-6">
        {/* Hero */}
        <div className="px-4 lg:px-6">
          <div className="relative overflow-hidden rounded-xl border bg-gradient-to-br from-primary/5 via-background to-primary/5 p-6 md:p-8">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
                    <IconShieldCheck className="size-5 text-primary" />
                  </div>
                  <h2 className="text-2xl font-bold tracking-tight">
                    Admin Dashboard
                  </h2>
                </div>
                <p className="max-w-lg text-sm text-muted-foreground">
                  Platform-level mailbox management and warmup operations.
                  Configure credentials, TOTP, and connect mailboxes to
                  sequencers for automated warming.
                </p>
              </div>
              <Link
                href="/admin/mailboxes"
                className="hidden items-center gap-1 rounded-lg border bg-background px-4 py-2 text-sm font-medium shadow-sm transition-colors hover:bg-accent md:flex"
              >
                Manage Mailboxes
                <IconArrowUpRight className="size-4" />
              </Link>
            </div>
            {/* decorative gradient blobs */}
            <div className="pointer-events-none absolute -right-20 -top-20 size-60 rounded-full bg-primary/5 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-16 size-48 rounded-full bg-primary/5 blur-3xl" />
          </div>
        </div>

        {/* Stats */}
        <div className="grid gap-4 px-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 lg:px-6">
          {stats.map((stat) => (
            <Link key={stat.title} href={stat.href} className="group">
              <Card className="relative overflow-hidden transition-all duration-200 group-hover:shadow-md group-hover:border-primary/20">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardDescription className="text-xs font-medium uppercase tracking-wider">
                      {stat.title}
                    </CardDescription>
                    <div
                      className={`flex size-8 items-center justify-center rounded-lg ${stat.iconBg}`}
                    >
                      <stat.icon className={`size-4 ${stat.iconColor}`} />
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardTitle className="text-3xl font-bold tabular-nums">
                    {stat.value}
                  </CardTitle>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {stat.description}
                  </p>
                </CardContent>
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-transparent via-primary/20 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
