import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getCustomerOptionsForUser, getDomainOptionsForUser, getProfileOptionsForUser } from "@/services/health-dashboard.service";
import { getMailboxesHealthPaginated } from "@/services/health-views.service";
import { serializeForClient } from "@/lib/utils";
import { AllMailboxesPageClient } from "@/components/health/all-mailboxes-page-client";
import type { MailboxHealthStatus } from "@/types/health.types";

const VALID_STATUSES = new Set<MailboxHealthStatus>(["all", "degraded", "healthy"]);

interface AllMailboxesPageProps {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AllMailboxesPage({ searchParams }: AllMailboxesPageProps) {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/login");
  const userId = session.user.id;

  const params = await searchParams;
  const rawStatus = typeof params.status === "string" ? params.status : "all";
  const initialStatus: MailboxHealthStatus = VALID_STATUSES.has(rawStatus as MailboxHealthStatus)
    ? (rawStatus as MailboxHealthStatus)
    : "all";

  const [initialData, domainOptions, customerOptions, profileOptions] = await Promise.all([
    getMailboxesHealthPaginated(userId, { page: 1, status: initialStatus }),
    getDomainOptionsForUser(userId),
    getCustomerOptionsForUser(userId),
    getProfileOptionsForUser(userId),
  ]);

  return (
    <AllMailboxesPageClient
      initialData={serializeForClient(initialData)}
      domainOptions={domainOptions}
      customerOptions={customerOptions}
      profileOptions={profileOptions}
      initialStatus={initialStatus}
    />
  );
}
