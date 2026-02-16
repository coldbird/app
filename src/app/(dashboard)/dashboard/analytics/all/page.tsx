import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getDomainOptionsForUser } from "@/services/health-dashboard.service";
import { getMailboxesHealthPaginated } from "@/services/health-views.service";
import { serializeForClient } from "@/lib/utils";
import { AllMailboxesPageClient } from "@/components/health/all-mailboxes-page-client";

export default async function AllMailboxesPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/login");
  const userId = session.user.id;

  const [initialData, domainOptions] = await Promise.all([
    getMailboxesHealthPaginated(userId, { page: 1 }),
    getDomainOptionsForUser(userId),
  ]);

  return (
    <AllMailboxesPageClient
      initialData={serializeForClient(initialData)}
      domainOptions={domainOptions}
    />
  );
}
