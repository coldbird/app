import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getSpamDashboard } from "@/services/spam-test.service";
import { getDomainOptionsForUser, getMailboxOptionsForUser } from "@/services/health-dashboard.service";
import { SpamTestListClient } from "@/components/spam-test/spam-test-list-client";
import { serializeForClient } from "@/lib/utils";

export default async function SpamTestPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/login");
  const userId = session.user.id;

  const [spamResult, domainOptions, mailboxOptions] = await Promise.all([
    getSpamDashboard(userId, 4),
    getDomainOptionsForUser(userId),
    getMailboxOptionsForUser(userId),
  ]);

  const items = spamResult.success ? (spamResult.data ?? []) : [];

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <SpamTestListClient
        items={serializeForClient(items)}
        domainOptions={domainOptions}
        mailboxOptions={serializeForClient(mailboxOptions)}
      />
    </div>
  );
}
