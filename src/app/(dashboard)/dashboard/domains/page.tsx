import { auth } from "@/lib/auth";
import { findAllDomains } from "@/repositories/domain.repository";
import { findAllCustomers } from "@/repositories/customer.repository";
import { DomainListClient } from "@/components/domains/domain-list-client";
import { serializeForClient } from "@/lib/utils";

export default async function DomainsPage() {
  const session = await auth();
  const userId = session!.user!.id;
  const [domains, customers] = await Promise.all([
    findAllDomains(userId),
    findAllCustomers(userId), 
  ]);

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <DomainListClient
          domains={serializeForClient(domains)}
          customers={serializeForClient(customers.map((c: { id: string; name: string }) => ({ id: c.id, name: c.name })))}
        />
      </div>
    </div>
  );
}
