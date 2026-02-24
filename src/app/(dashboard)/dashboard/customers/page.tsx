import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  findCustomersPaginated,
  countCustomersByStatusGroup,
} from "@/repositories/customer.repository";
import { CustomerListClient } from "@/components/customers/customer-list-client";
import { serializeForClient } from "@/lib/utils";

function parseCommaSeparated(value: string | undefined): string[] {
  if (!value) return [];
  return value.split(",").filter(Boolean);
}

interface CustomersPageProps {
  searchParams: Promise<{
    status?: string;
    search?: string;
    page?: string;
  }>;
}

export default async function CustomersPage({ searchParams }: CustomersPageProps) {
  const session = await auth();
  if (!session?.user?.id) { redirect("/login"); }
  const userId = session.user.id;
  const params = await searchParams;

  const pageParam = params.page;
  const pageStr = pageParam ? pageParam : "1";
  const parsedPage = parseInt(pageStr, 10);
  const page = Math.max(1, parsedPage > 0 ? parsedPage : 1);
  const statuses = parseCommaSeparated(params.status);
  const search = params.search || "";

  const filters = {
    userId,
    statuses: statuses.length > 0 ? statuses : undefined,
    search: search || undefined,
  };

  const [result, statusCounts] = await Promise.all([
    findCustomersPaginated({ ...filters, page }),
    countCustomersByStatusGroup({
      userId,
      search: filters.search,
    }),
  ]);

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <CustomerListClient
          customers={serializeForClient(result.items)}
          total={result.total}
          page={result.page}
          pageSize={result.pageSize}
          statusCounts={statusCounts}
          filters={{ statuses, search }}
        />
      </div>
    </div>
  );
}
