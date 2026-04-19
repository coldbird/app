import Link from "next/link";
import { notFound } from "next/navigation";
import { IconArrowLeft } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared";
import { getBillingProfileData } from "@/services/billing.service";
import { serializeForClient } from "@/lib/utils";
import { BillingProfileForm } from "@/components/admin/billing/billing-profile-form";
import { SendPaymentDetailsButton } from "@/components/admin/billing/send-payment-details-button";
import type { BillingProfileData } from "@/types/billing.types";

interface ProfilePageProps {
  params: Promise<{ userId: string }>;
}

export default async function AdminBillingProfilePage({ params }: ProfilePageProps) {
  const { userId } = await params;
  const result = await getBillingProfileData(userId);

  if (!result.success || !result.data) {
    notFound();
  }

  const data = serializeForClient(result.data) as BillingProfileData;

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
      <PageHeader
        title={`Billing Profile — ${data.userName ?? data.userEmail}`}
        description={`Configure billing settings and pricing for ${data.userEmail}.`}
      >
        <SendPaymentDetailsButton userId={userId} />
      </PageHeader>
      <BillingProfileForm userId={userId} data={data} />
    </div>
  );
}
