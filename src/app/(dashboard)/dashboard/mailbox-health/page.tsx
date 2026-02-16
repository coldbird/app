import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getHealthDashboard, getHealthAnalytics, getDomainOptionsForUser, getMailboxOptionsForUser } from "@/services/health-dashboard.service";
import { getSparklines, getHeatmap, getAllMailboxesHealth } from "@/services/health-views.service";
import { getProviderComparison } from "@/services/health-provider.service";
import { serializeForClient } from "@/lib/utils";
import { HealthDashboardClient } from "@/components/health/health-dashboard-client";

export default async function MailboxHealthPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/login");
  const userId = session.user.id;

  const [dashboard, analytics, domainOptions, mailboxOptions, providerMetrics, heatmapCells, allMailboxes] =
    await Promise.all([
      getHealthDashboard(userId),
      getHealthAnalytics(userId, {}),
      getDomainOptionsForUser(userId),
      getMailboxOptionsForUser(userId),
      getProviderComparison(userId),
      getHeatmap(userId),
      getAllMailboxesHealth(userId),
    ]);

  // Fetch sparklines for degraded mailboxes (depends on dashboard result)
  const degradedIds = dashboard.degradedMailboxes.map((m) => m.id);
  const sparklineMap = await getSparklines(degradedIds);
  const sparklines = Object.fromEntries(sparklineMap);

  return (
    <HealthDashboardClient
      dashboard={serializeForClient(dashboard)}
      analytics={serializeForClient(analytics)}
      domainOptions={domainOptions}
      mailboxOptions={mailboxOptions}
      sparklines={sparklines}
      providerMetrics={serializeForClient(providerMetrics)}
      heatmapCells={serializeForClient(heatmapCells)}
      allMailboxes={serializeForClient(allMailboxes)}
    />
  );
}
