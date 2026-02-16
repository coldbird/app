import { getHealthDashboard } from "@/services/health-dashboard.service";
import { serializeForClient } from "@/lib/utils";
import { AdminHealthDashboard } from "@/components/admin/admin-health-dashboard";

export default async function AdminHealthPage() {
  const dashboard = await getHealthDashboard(); // Unscoped — admin sees all

  return (
    <AdminHealthDashboard dashboard={serializeForClient(dashboard)} />
  );
}
