import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { findAllSequencers } from "@/repositories/sequencer.repository";
import { findAllCustomers } from "@/repositories/customer.repository";
import { findAllDomains } from "@/repositories/domain.repository";
import { SequencerListClient } from "@/components/sequencers/sequencer-list-client";
import { serializeForClient } from "@/lib/utils";

export default async function SequencersPage() {
  const session = await auth();
  if (!session?.user?.id) { redirect("/login"); }
  const userId = session.user.id;
  const [sequencers, customers, domains] = await Promise.all([
    findAllSequencers(userId),
    findAllCustomers(userId),
    findAllDomains(userId),
  ]);

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <div className="px-4 lg:px-6">
          <SequencerListClient
            sequencers={serializeForClient(sequencers)}
            customers={serializeForClient(
              customers.map((c: { id: string; name: string }) => ({
                id: c.id,
                name: c.name,
              })),
            )}
            domains={serializeForClient(
              domains.map((d: { id: string; name: string; customerId: string }) => ({
                id: d.id,
                name: d.name,
                customerId: d.customerId,
              })),
            )}
          />
        </div>
      </div>
    </div>
  );
}
