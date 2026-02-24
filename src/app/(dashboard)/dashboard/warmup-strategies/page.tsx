import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { findAllWarmupStrategies } from "@/repositories/warmup-strategy.repository";
import { findAllCustomers } from "@/repositories/customer.repository";
import { findAllTags } from "@/repositories/tag.repository";
import { WarmupStrategyListClient } from "@/components/sequencers/warmup-strategy-list-client";
import { serializeForClient } from "@/lib/utils";

export default async function WarmupStrategiesPage() {
  const session = await auth();
  if (!session?.user?.id) { redirect("/login"); }
  const userId = session.user.id;
  const [strategies, customers, tags] = await Promise.all([
    findAllWarmupStrategies(userId),
    findAllCustomers(userId),
    findAllTags(userId),
  ]);

  const tagOptions = tags.map((t) => ({ id: t.id, label: t.label }));

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <div className="px-4 lg:px-6">
          <WarmupStrategyListClient
            strategies={serializeForClient(strategies)}
            customers={serializeForClient(
              customers.map((c: { id: string; name: string }) => ({
                id: c.id,
                name: c.name,
              })),
            )}
            tagOptions={tagOptions}
          />
        </div>
      </div>
    </div>
  );
}
