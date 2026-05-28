import { notFound } from "next/navigation";
import { findAdminMailboxById, findAllSequencersAdmin } from "@/repositories/admin.repository";
import { findColdInfraByDomain } from "@/repositories/cold-infra.repository";
import { serializeForClient } from "@/lib/utils";
import { AdminMailboxDetail } from "@/components/admin/admin-mailbox-detail";

export default async function AdminMailboxDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [mailbox, sequencers] = await Promise.all([
    findAdminMailboxById(id),
    findAllSequencersAdmin(),
  ]);

  if (!mailbox) {
    notFound();
  }

  const rawProvision =
    mailbox.provider === "COLD_INFRA"
      ? await findColdInfraByDomain(mailbox.domain.id)
      : null;

  const coldInfraProvision = rawProvision
    ? {
        id: rawProvision.id,
        status: String(rawProvision.status),
        failedStep: rawProvision.failedStep ?? null,
        stepLog: rawProvision.stepLog,
        errorMessage: rawProvision.errorMessage,
        verificationRecords: rawProvision.verificationRecords as Record<string, unknown> | null,
      }
    : null;

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <AdminMailboxDetail
          mailbox={serializeForClient(mailbox)}
          sequencers={serializeForClient(
            sequencers.map((s) => ({ id: s.id, name: s.name, type: s.type })),
          )}
          initialColdInfraProvision={serializeForClient(coldInfraProvision)}
          acsSmtpPassword={mailbox.provider === "COLD_INFRA" ? (process.env.AZURE_SMTP_ENTRA_CLIENT_SECRET ?? null) : null}
        />
      </div>
    </div>
  );
}
