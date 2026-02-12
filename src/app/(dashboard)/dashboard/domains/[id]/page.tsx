import { notFound } from "next/navigation";
import { findDomainById } from "@/repositories/domain.repository";
import { DomainDetailClient } from "@/components/domains/domain-detail-client";
import { serializeForClient } from "@/lib/utils";

export default async function DomainDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const domain = await findDomainById(id);

  if (!domain) {
    notFound();
  }

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <DomainDetailClient domain={serializeForClient(domain)} />
      </div>
    </div>
  );
}
