import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  findMailboxesPaginated,
  countMailboxesByStatusGroup,
} from "@/repositories/mailbox.repository";
import { findDomainsWithFirstMailboxProvider } from "@/repositories/domain.repository";
import { findAllVirtualProfiles } from "@/repositories/virtual-profile.repository";
import { findAllCustomers } from "@/repositories/customer.repository";
import { listPresets } from "@/repositories/mailbox-export-preset.repository";
import { MailboxListClient } from "@/components/mailboxes/mailbox-list-client";
import { serializeForClient } from "@/lib/utils";

function parseCommaSeparated(value: string | undefined): string[] {
  if (!value) return [];
  return value.split(",").filter(Boolean);
}

interface MailboxesPageProps {
  searchParams: Promise<{
    status?: string;
    provider?: string;
    search?: string;
    domain?: string;
    customer?: string;
    profile?: string;
    admin?: string;
    page?: string;
  }>;
}

export default async function MailboxesPage({ searchParams }: MailboxesPageProps) {
  const session = await auth();
  if (!session?.user?.id) { redirect("/login"); }
  const userId = session.user.id;
  const params = await searchParams;

  const page = Math.max(1, parseInt(params.page ?? "1", 10) || 1);
  const statuses = parseCommaSeparated(params.status);
  const providers = parseCommaSeparated(params.provider);
  const search = params.search || "";
  const domainId = params.domain || "";
  const customerId = params.customer || "";
  const profileId = params.profile || "";
  const isAdmin = params.admin === "true" ? true : params.admin === "false" ? false : null;

  const filters = {
    userId,
    statuses: statuses.length > 0 ? statuses : undefined,
    providers: providers.length > 0 ? providers : undefined,
    search: search || undefined,
    domainId: domainId || undefined,
    customerId: customerId || undefined,
    virtualProfileId: profileId || undefined,
    isAdmin: isAdmin !== null ? isAdmin : undefined,
  };

  const [result, statusCounts, domainsWithProvider, profiles, customers, presets] = await Promise.all([
    findMailboxesPaginated({ ...filters, page }),
    countMailboxesByStatusGroup({
      userId,
      providers: filters.providers,
      search: filters.search,
      domainId: filters.domainId,
      customerId: filters.customerId,
      virtualProfileId: filters.virtualProfileId,
    }),
    findDomainsWithFirstMailboxProvider(userId),
    findAllVirtualProfiles(userId),
    findAllCustomers(userId),
    listPresets(userId),
  ]);

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <MailboxListClient
          mailboxes={serializeForClient(result.items)}
          total={result.total}
          page={result.page}
          pageSize={result.pageSize}
          statusCounts={statusCounts}
          filters={{ statuses, providers, search, domainId, customerId, profileId, isAdmin }}
          customers={serializeForClient(
            customers.map((c: { id: string; name: string }) => ({
              id: c.id,
              name: c.name,
            })),
          )}
          domains={serializeForClient(
            domainsWithProvider.map((d) => ({
              id: d.id,
              name: d.name,
              customerId: d.customerId,
              mailboxProvider: d.mailboxProvider,
            })),
          )}
          profiles={serializeForClient(
            profiles.map((p: { id: string; firstName: string; lastName: string; customerId: string }) => ({
              id: p.id,
              name: `${p.firstName} ${p.lastName}`,
              customerId: p.customerId,
            })),
          )}
          presets={serializeForClient(presets)}
        />
      </div>
    </div>
  );
}
