import { findAdminUsersPaginated } from "@/repositories/admin.repository";
import { serializeForClient } from "@/lib/utils";
import { PageHeader } from "@/components/shared";
import { AdminUsersTable, type SerializedAdminUserRow } from "@/components/admin/admin-users-table";

interface AdminUsersPageProps {
  searchParams: Promise<{
    search?: string;
    page?: string;
  }>;
}

export default async function AdminUsersPage({ searchParams }: AdminUsersPageProps) {
  const params = await searchParams;
  const search = params.search ?? "";
  const page = Math.max(1, parseInt(params.page ?? "1", 10) || 1);

  const result = await findAdminUsersPaginated({ search: search || undefined, page });

  return (
    <div className="flex flex-col gap-6 p-6">
      <PageHeader
        title="Users"
        description="All registered platform users with their resource counts and onboarding status."
      />
      <AdminUsersTable
        users={serializeForClient(result.items) as SerializedAdminUserRow[]}
        total={result.total}
        page={result.page}
        pageSize={result.pageSize}
        search={search}
      />
    </div>
  );
}

