import { auth } from "@/lib/auth";
import { countCustomers, countCustomersByStatus } from "@/repositories/customer.repository";
import { countDomains, countDomainsByStatus } from "@/repositories/domain.repository";
import { countMailboxes, countMailboxesByStatus, countMailboxesByProvider } from "@/repositories/mailbox.repository";
import { countMailboxesByWarmupStatus } from "@/repositories/sequencer.repository";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  IconUsers,
  IconWorld,
  IconMail,
  IconShieldCheck,
  IconFlame,
  IconPlayerPause,
} from "@tabler/icons-react";
import Link from "next/link";

export default async function DashboardPage() {
  // Layout already ensures auth — we just need session for the greeting
  const session = await auth();
  const userName = session?.user?.name ?? "there";
  const userId = session!.user!.id;

  const [
    totalCustomers,
    activeCustomers,
    totalDomains,
    verifiedDomains,
    totalMailboxes,
    warmingMailboxes,
    activeMailboxes,
    pausedMailboxes,
    gsuiteCount,
    microsoft365Count,
    smtpCount,
  ] = await Promise.all([
    countCustomers(userId),
    countCustomersByStatus(userId, "ACTIVE"),
    countDomains(userId),
    countDomainsByStatus(userId, "VERIFIED"),
    countMailboxes(userId),
    countMailboxesByWarmupStatus(userId, "WARMING"),
    countMailboxesByStatus(userId, "ACTIVE"),
    countMailboxesByWarmupStatus(userId, "PAUSED"),
    countMailboxesByProvider(userId, "GSUITE"),
    countMailboxesByProvider(userId, "MICROSOFT365"),
    countMailboxesByProvider(userId, "SMTP"),
  ]);

  const stats = [
    {
      title: "Total Customers",
      value: totalCustomers,
      description: `${activeCustomers} active`,
      icon: IconUsers,
      href: "/dashboard/customers",
    },
    {
      title: "Total Domains",
      value: totalDomains,
      description: `${verifiedDomains} verified`,
      icon: IconWorld,
      href: "/dashboard/domains",
    },
    {
      title: "Total Mailboxes",
      value: totalMailboxes,
      description: `G Suite: ${gsuiteCount} | M365: ${microsoft365Count} | SMTP: ${smtpCount}`,
      icon: IconMail,
      href: "/dashboard/mailboxes",
    },
    {
      title: "Active Mailboxes",
      value: activeMailboxes,
      description: "Fully operational",
      icon: IconShieldCheck,
      href: "/dashboard/mailboxes",
    },
    {
      title: "Warming Up",
      value: warmingMailboxes,
      description: "Currently warming",
      icon: IconFlame,
      href: "/dashboard/mailboxes",
    },
    {
      title: "Paused",
      value: pausedMailboxes,
      description: "Temporarily paused",
      icon: IconPlayerPause,
      href: "/dashboard/mailboxes",
    },
  ];

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <div className="px-4 lg:px-6">
          <h2 className="text-2xl font-bold tracking-tight">
            Welcome back, {userName}!
          </h2>
          <p className="text-muted-foreground mt-1">
            Here&apos;s an overview of your email infrastructure.
          </p>
        </div>
        <div className="grid gap-4 px-4 sm:grid-cols-2 lg:grid-cols-3 lg:px-6">
          {stats.map((stat) => (
            <Link key={stat.title} href={stat.href}>
              <Card className="transition-colors hover:border-primary/40">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <div className="space-y-1">
                    <CardDescription>{stat.title}</CardDescription>
                    <CardTitle className="text-3xl font-bold">
                      {stat.value}
                    </CardTitle>
                  </div>
                  <stat.icon className="text-muted-foreground size-8" />
                </CardHeader>
                <div className="px-6 pb-4">
                  <p className="text-muted-foreground text-xs">{stat.description}</p>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
