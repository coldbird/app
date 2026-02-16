import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getHealthDashboard } from "@/services/health-dashboard.service";
import { serializeForClient } from "@/lib/utils";
import { HealthDashboardClient } from "@/components/health/health-dashboard-client";

export default async function MailboxHealthPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/login");

  const dashboard = await getHealthDashboard(session.user.id);

  return (
    <HealthDashboardClient dashboard={serializeForClient(dashboard)} />
  );
}
