import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { findAllDomainProviders } from "@/repositories/domain-provider.repository";
import { DomainProviderListClient } from "@/components/domain-providers/domain-provider-list-client";
import { serializeForClient } from "@/lib/utils";

export default async function DomainProvidersPage() {
  const session = await auth();
  if (!session?.user?.id) { redirect("/login"); }
  const userId = session.user.id;
  const providers = await findAllDomainProviders(userId);

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <div className="px-4 lg:px-6">
          <DomainProviderListClient
            providers={serializeForClient(
              providers.map((p: { id: string; name: string; type: string; status: string; apiKey: string; lastValidatedAt: Date | null; createdAt: Date }) => ({
                id: p.id,
                name: p.name,
                type: p.type,
                status: p.status,
                apiKey: p.apiKey,
                lastValidatedAt: p.lastValidatedAt,
                createdAt: p.createdAt,
              })),
            )}
          />
        </div>
      </div>
    </div>
  );
}
