import { findAllDomains } from "@/repositories/domain.repository";
import { findAllCustomers } from "@/repositories/customer.repository";
import { DomainListClient } from "@/components/domains/domain-list-client";

export default async function DomainsPage() {
  const [domains, customers] = await Promise.all([
    findAllDomains(),
    findAllCustomers(),
  ]);

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <DomainListClient
          domains={JSON.parse(JSON.stringify(domains))}
          customers={JSON.parse(JSON.stringify(customers.map((c: { id: string; name: string }) => ({ id: c.id, name: c.name }))))}
        />
      </div>
    </div>
  );
}
