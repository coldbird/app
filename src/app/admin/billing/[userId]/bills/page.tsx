import Link from "next/link";
import { notFound } from "next/navigation";
import { IconArrowLeft } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared";
import { listBillsForUser } from "@/services/billing-run.service";
import { getBillingProfileData } from "@/services/billing.service";
import { serializeForClient } from "@/lib/utils";
import { BillsListTable } from "@/components/admin/billing/bills-list-table";
import { BackfillBillsButton } from "@/components/admin/billing/backfill-bills-button";
import type { MonthlyBillSummary } from "@/types/billing.types";

interface BillsPageProps {
  params: Promise<{ userId: string }>;
}

export default async function AdminBillingBillsPage({ params }: BillsPageProps) {
  const { userId } = await params;

  const [profileResult, billsResult] = await Promise.all([
    getBillingProfileData(userId),
    listBillsForUser(userId),
  ]);

  if (!profileResult.success || !profileResult.data) {
    notFound();
  }

  const { userName, userEmail } = profileResult.data;
  const billingStartDate = profileResult.data.profile?.billingStartDate ?? new Date().toISOString();
  const bills = serializeForClient(
    billsResult.success ? (billsResult.data ?? []) : [],
  ) as MonthlyBillSummary[];

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/admin/billing">
            <IconArrowLeft className="size-4" />
            Back to Billing
          </Link>
        </Button>
      </div>
      <div className="flex items-center justify-between">
        <PageHeader
          title={`Bills — ${userName ?? userEmail}`}
          description={`Monthly bill history for ${userEmail}.`}
        />
        <div className="flex items-center gap-2">
          <BackfillBillsButton userId={userId} billingStartDate={billingStartDate} />
          <Button variant="outline" size="sm" asChild>
            <Link href={`/admin/billing/${userId}/profile`}>Edit Profile</Link>
          </Button>
        </div>
      </div>
      <BillsListTable bills={bills} />
    </div>
  );
}
