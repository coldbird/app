import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { getMailboxSpamDetail, getSpamTestConfig } from "@/services/spam-test.service";
import { SpamTestDetailClient } from "@/components/spam-test/spam-test-detail-client";
import { serializeForClient } from "@/lib/utils";
import { findMailboxById } from "@/repositories/mailbox.repository";
import { findSeedEmailMxByEmails } from "@/repositories/seed-email-mx.repository";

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
  const seedEmails = configResult.success && configResult.data ? configResult.data.seedEmails : [];
  const seedCount = seedEmails.length;

  const mxRows = await findSeedEmailMxByEmails(seedEmails);
  const seedEspMap: Record<string, string> = {};
  for (const r of mxRows) {
    if (r.provider && r.provider !== "UNKNOWN") {
      seedEspMap[r.email] = r.provider;
    }
  }

  const profileName = mailbox.virtualProfile
    ? `${mailbox.virtualProfile.firstName} ${mailbox.virtualProfile.lastName}`.trim()
    : undefined;
  const lastTestedAt = tests.length > 0
    ? tests[0].completedAt ?? tests[0].scheduledAt
    : null;

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <SpamTestDetailClient
        mailboxEmail={mailbox.emailAddress}
        mailboxId={mailboxId}
        tests={serializeForClient(tests)}
        seedCount={seedCount}
        seedEspMap={seedEspMap}
        profileName={profileName}
        photoUrl={mailbox.virtualProfile?.photoUrl ?? null}
        domainName={mailbox.domain.name}
        customerName={mailbox.domain.customer.name}
        createdAt={mailbox.createdAt.toISOString()}
        lastTestedAt={lastTestedAt}
      />
    </div>
  );
}
