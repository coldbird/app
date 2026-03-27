import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  getHealthDashboard,
  getHealthAnalytics,
  getCustomerOptionsForUser,
  getProfileOptionsForUser,
  getDomainOptionsForUser,
  getMailboxOptionsForUser,
} from "@/services/health-dashboard.service";
import { getSparklines, getHeatmap } from "@/services/health-views.service";
import { getProviderComparison } from "@/services/health-provider.service";
import { getEspDeliverabilityData } from "@/services/health-deliverability.service";
import { serializeForClient } from "@/lib/utils";
import { HealthDashboardClient } from "@/components/health/health-dashboard-client";

export default async function AnalyticsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/login");
  const userId = session.user.id;

  const [dashboard, analytics, customerOptions, profileOptions, domainOptions, mailboxOptions, providerMetrics, heatmapCells, espDeliverability] =
    await Promise.all([
      getHealthDashboard(userId),
      getHealthAnalytics(userId, {}),
      getCustomerOptionsForUser(userId),
      getProfileOptionsForUser(userId),
      getDomainOptionsForUser(userId),
      getMailboxOptionsForUser(userId),
      getProviderComparison(userId),
      getHeatmap(userId),
      getEspDeliverabilityData(userId),
    ]);

  // Fetch sparklines for degraded mailboxes (depends on dashboard result)
  const degradedIds = dashboard.degradedMailboxes.map((m) => m.id);
  const sparklineMap = await getSparklines(degradedIds);
  const sparklines = Object.fromEntries(sparklineMap);

  return (
    <HealthDashboardClient
      dashboard={serializeForClient(dashboard)}
      analytics={serializeForClient(analytics)}
      customerOptions={customerOptions}
      profileOptions={profileOptions}
      domainOptions={domainOptions}
      mailboxOptions={mailboxOptions}
      sparklines={sparklines}
      providerMetrics={serializeForClient(providerMetrics)}
      espDeliverability={serializeForClient(espDeliverability)}
      heatmapCells={serializeForClient(heatmapCells)}
    />
  );
}
