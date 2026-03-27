import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { getMailboxSpamDetail, getSpamTestConfig } from "@/services/spam-test.service";
import { SpamTestDetailClient } from "@/components/spam-test/spam-test-detail-client";
import { serializeForClient } from "@/lib/utils";
import { findMailboxById } from "@/repositories/mailbox.repository";

interface SpamTestDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function SpamTestDetailPage({ params }: SpamTestDetailPageProps) {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/login");

  const { id: mailboxId } = await params;
  const mailbox = await findMailboxById(mailboxId, session.user.id);
  if (!mailbox) notFound();

  const [result, configResult] = await Promise.all([
    getMailboxSpamDetail(mailboxId, 4),
    getSpamTestConfig(session.user.id),
  ]);
  const tests = result.success ? (result.data ?? []) : [];
  const seedCount = configResult.success && configResult.data ? configResult.data.seedEmails.length : 0;

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <SpamTestDetailClient
        mailboxEmail={mailbox.emailAddress}
        mailboxId={mailboxId}
        tests={serializeForClient(tests)}
        seedCount={seedCount}
      />
    </div>
  );
}
