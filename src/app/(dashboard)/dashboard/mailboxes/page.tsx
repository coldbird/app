import { findAllMailboxes } from "@/repositories/mailbox.repository";
import { findAllDomains } from "@/repositories/domain.repository";
import { findAllVirtualProfiles } from "@/repositories/virtual-profile.repository";
import { findAllCustomers } from "@/repositories/customer.repository";
import { MailboxListClient } from "@/components/mailboxes/mailbox-list-client";

export default async function MailboxesPage() {
  const [mailboxes, domains, profiles, customers] = await Promise.all([
    findAllMailboxes(),
    findAllDomains(),
    findAllVirtualProfiles(),
    findAllCustomers(),
  ]);

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <MailboxListClient
          mailboxes={JSON.parse(JSON.stringify(mailboxes))}
          customers={JSON.parse(
            JSON.stringify(
              customers.map((c: { id: string; name: string }) => ({
                id: c.id,
                name: c.name,
              })),
            ),
          )}
          domains={JSON.parse(
            JSON.stringify(
              domains.map((d: { id: string; name: string; customerId: string }) => ({
                id: d.id,
                name: d.name,
                customerId: d.customerId,
              })),
            ),
          )}
          profiles={JSON.parse(
            JSON.stringify(
              profiles.map((p: { id: string; firstName: string; lastName: string; customerId: string }) => ({
                id: p.id,
                name: `${p.firstName} ${p.lastName}`,
                customerId: p.customerId,
              })),
            ),
          )}
        />
      </div>
    </div>
  );
}
