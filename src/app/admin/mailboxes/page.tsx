import {
  findAdminMailboxesPaginated,
  countAdminMailboxesByStatus,
  findAdminDomainsForFilter,
} from "@/repositories/admin.repository";
import { serializeForClient } from "@/lib/utils";
import { AdminPageClient } from "@/components/admin/admin-page-client";

function parseCommaSeparated(value: string | undefined): string[] {
  if (!value) return [];
  return value.split(",").filter(Boolean);
}

function parseBoolParam(value: string | undefined): boolean | undefined {
  if (value === "true") return true;
  if (value === "false") return false;
  return undefined;
}

interface AdminMailboxesPageProps {
  searchParams: Promise<{
    status?: string;
    provider?: string;
    confirmed?: string;
    isAdmin?: string;
    search?: string;
    domain?: string;
    page?: string;
  }>;
}

export default async function AdminMailboxesPage({ searchParams }: AdminMailboxesPageProps) {
  const params = await searchParams;
  const pageParam = params.page;
  const pageStr = pageParam ? pageParam : "1";
  const parsedPage = parseInt(pageStr, 10);
  const page = Math.max(1, parsedPage > 0 ? parsedPage : 1);

  const statuses = parseCommaSeparated(params.status);
  const providers = parseCommaSeparated(params.provider);
  const confirmed = parseBoolParam(params.confirmed);
  const isAdmin = parseBoolParam(params.isAdmin);
  const search = params.search || "";
  const domainId = params.domain || "";

  const filters = {
    statuses: statuses.length > 0 ? statuses : undefined,
    providers: providers.length > 0 ? providers : undefined,
    confirmed,
    isAdmin,
    search: search || undefined,
    domainId: domainId || undefined,
  };

  const [result, statusCounts, domains] = await Promise.all([
    findAdminMailboxesPaginated({ ...filters, page }),
    countAdminMailboxesByStatus({
      providers: filters.providers,
      confirmed: filters.confirmed,
      isAdmin: filters.isAdmin,
      search: filters.search,
      domainId: filters.domainId,
    }),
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
          filters={{ statuses, providers, confirmed, isAdmin, search, domainId }}
        />
      </div>
    </div>
  );
}
