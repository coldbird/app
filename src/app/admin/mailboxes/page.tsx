import {
  findAdminMailboxesPaginated,
  countAdminMailboxesByStatus,
  findAdminDomainsForFilter,
} from "@/repositories/admin.repository";
import { serializeForClient } from "@/lib/utils";
import { AdminPageClient } from "@/components/admin/admin-page-client";

interface AdminMailboxesPageProps {
  searchParams: Promise<{
    status?: string;
    search?: string;
    domain?: string;
    page?: string;
  }>;
}

export default async function AdminMailboxesPage({ searchParams }: AdminMailboxesPageProps) {
  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page ?? "1", 10) || 1);
  const status = params.status || "ALL";
  const search = params.search || "";
  const domainId = params.domain || "";

  const filters = {
    status,
    search: search || undefined,
    domainId: domainId || undefined,
  };

  const [result, statusCounts, domains] = await Promise.all([
    findAdminMailboxesPaginated({ ...filters, page }),
    countAdminMailboxesByStatus({ search: filters.search, domainId: filters.domainId }),
    findAdminDomainsForFilter(),
  ]);

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <AdminPageClient
          mailboxes={serializeForClient(result.items)}
          total={result.total}
          page={result.page}
          pageSize={result.pageSize}
          statusCounts={statusCounts}
          domains={serializeForClient(domains)}
          filters={{ status, search, domainId }}
        />
      </div>
    </div>
  );
}
