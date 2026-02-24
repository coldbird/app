import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  findProfilesPaginated,
  countProfilesByGenderGroup,
} from "@/repositories/virtual-profile.repository";
import { findAllCustomers } from "@/repositories/customer.repository";
import { ProfileListClient } from "@/components/profiles/profile-list-client";
import { serializeForClient } from "@/lib/utils";

function parseCommaSeparated(value: string | undefined): string[] {
  if (!value) return [];
  return value.split(",").filter(Boolean);
}

interface ProfilesPageProps {
  searchParams: Promise<{
    gender?: string;
    search?: string;
    customer?: string;
    page?: string;
  }>;
}

export default async function ProfilesPage({ searchParams }: ProfilesPageProps) {
  const session = await auth();
  if (!session?.user?.id) { redirect("/login"); }
  const userId = session.user.id;
  const params = await searchParams;

  const pageParam = params.page;
  const pageStr = pageParam ? pageParam : "1";
  const parsedPage = parseInt(pageStr, 10);
  const page = Math.max(1, parsedPage > 0 ? parsedPage : 1);
  const genders = parseCommaSeparated(params.gender);
  const search = params.search || "";
  const customerId = params.customer || "";

  const filters = {
    userId,
    genders: genders.length > 0 ? genders : undefined,
    search: search || undefined,
    customerId: customerId || undefined,
  };

  const [result, genderCounts, customers] = await Promise.all([
    findProfilesPaginated({ ...filters, page }),
    countProfilesByGenderGroup({
      userId,
      search: filters.search,
      customerId: filters.customerId,
    }),
    findAllCustomers(userId),
  ]);

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <ProfileListClient
          profiles={serializeForClient(result.items)}
          total={result.total}
          page={result.page}
          pageSize={result.pageSize}
          genderCounts={genderCounts}
          filters={{ genders, search, customerId }}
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
