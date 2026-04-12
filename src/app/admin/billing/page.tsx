import { PageHeader } from "@/components/shared";
import { listUsersForBilling } from "@/services/billing.service";
import { serializeForClient } from "@/lib/utils";
import { BillingUsersTable } from "@/components/admin/billing/billing-users-table";
import type { UserBillingRow } from "@/types/billing.types";

export default async function AdminBillingPage() {
  const result = await listUsersForBilling();
  const users = result.success && result.data
    ? (serializeForClient(result.data) as UserBillingRow[])
    : [];

  return (
    <div className="flex flex-col gap-6 p-6">
      <PageHeader
        title="Billing"
        description="Manage billing profiles and view estimated monthly costs for each user."
      />
      <BillingUsersTable users={users} />
    </div>
  );
}
