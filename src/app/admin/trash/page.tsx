import { findDeletedDomains, findDeletedMailboxes } from "@/repositories/admin.repository";
import { serializeForClient } from "@/lib/utils";
import { AdminTrashClient } from "@/components/admin/admin-trash-client";

export default async function AdminTrashPage() {
  const [domains, mailboxes] = await Promise.all([
    findDeletedDomains(),
    findDeletedMailboxes(),
  ]);

  return (
    <div className="@container/main flex flex-1 flex-col">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <AdminTrashClient
          domains={serializeForClient(domains)}
          mailboxes={serializeForClient(mailboxes)}
        />
      </div>
    </div>
  );
}
