import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { findMailboxById } from "@/repositories/mailbox.repository";
import { MailboxDetailClient } from "@/components/mailboxes/mailbox-detail-client";
import { serializeForClient } from "@/lib/utils";

export default async function MailboxDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) { redirect("/login"); }
  const userId = session.user.id;
  const mailbox = await findMailboxById(id, userId);

  if (!mailbox) {
    notFound();
  }

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <MailboxDetailClient mailbox={serializeForClient(mailbox)} />
      </div>
    </div>
  );
}
