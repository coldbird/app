import { findMailboxesWithActiveNs } from "@/repositories/admin.repository";
import { findAllSequencersAdmin } from "@/repositories/admin.repository";
import { serializeForClient } from "@/lib/utils";
import { AdminPageClient } from "@/components/admin/admin-page-client";

export default async function AdminMailboxesPage() {
  const [mailboxes, sequencers] = await Promise.all([
    findMailboxesWithActiveNs(),
    findAllSequencersAdmin(),
  ]);

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <AdminPageClient
          mailboxes={serializeForClient(mailboxes)}
          sequencers={serializeForClient(
            sequencers.map((s) => ({ id: s.id, name: s.name, type: s.type })),
          )}
        />
      </div>
    </div>
  );
}
