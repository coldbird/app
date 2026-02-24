import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  findDomainsPaginated,
  countDomainsByNsStatusGroup,
  countDomainsByDnsStatusGroup,
} from "@/repositories/domain.repository";
import { findAllCustomers } from "@/repositories/customer.repository";
import { DomainListClient } from "@/components/domains/domain-list-client";
import { serializeForClient } from "@/lib/utils";

function parseCommaSeparated(value: string | undefined): string[] {
  if (!value) return [];
  return value.split(",").filter(Boolean);
}

interface DomainsPageProps {
  searchParams: Promise<{
    nsStatus?: string;
    dnsStatus?: string;
    search?: string;
    customer?: string;
    page?: string;
  }>;
}

export default async function DomainsPage({ searchParams }: DomainsPageProps) {
  const session = await auth();
  if (!session?.user?.id) { redirect("/login"); }
  const userId = session.user.id;
  const params = await searchParams;

  const pageParam = params.page;
  const pageStr = pageParam ? pageParam : "1";
  const parsedPage = parseInt(pageStr, 10);
  const page = Math.max(1, parsedPage > 0 ? parsedPage : 1);
  const nsStatuses = parseCommaSeparated(params.nsStatus);
  const dnsStatuses = parseCommaSeparated(params.dnsStatus);
  const search = params.search || "";
  const customerId = params.customer || "";

  const filters = {
    userId,
    nsStatuses: nsStatuses.length > 0 ? nsStatuses : undefined,
    dnsStatuses: dnsStatuses.length > 0 ? dnsStatuses : undefined,
    search: search || undefined,
    customerId: customerId || undefined,
  };

  const [result, nsStatusCounts, dnsStatusCounts, customers] = await Promise.all([
    findDomainsPaginated({ ...filters, page }),
    countDomainsByNsStatusGroup({
      userId,
      dnsStatuses: filters.dnsStatuses,
      search: filters.search,
      customerId: filters.customerId,
    }),
    countDomainsByDnsStatusGroup({
      userId,
      nsStatuses: filters.nsStatuses,
      search: filters.search,
      customerId: filters.customerId,
    }),
    findAllCustomers(userId),
  ]);

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <DomainListClient
          domains={serializeForClient(result.items)}
          total={result.total}
          page={result.page}
          pageSize={result.pageSize}
          nsStatusCounts={nsStatusCounts}
          dnsStatusCounts={dnsStatusCounts}
          filters={{ nsStatuses, dnsStatuses, search, customerId }}
          customers={serializeForClient(
            customers.map((c: { id: string; name: string }) => ({
              id: c.id,
              name: c.name,
            })),
          )}
        />
      </div>
    </div>
  );
}
