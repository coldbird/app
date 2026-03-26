import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getSpamTestConfig } from "@/services/spam-test.service";
import { SpamTestConfigForm } from "@/components/spam-test/spam-test-config-form";
import { serializeForClient } from "@/lib/utils";
import { findSeedEmailMxByEmails } from "@/repositories/seed-email-mx.repository";

export default async function SpamTestConfigPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/login");

  const configResult = await getSpamTestConfig(session.user.id);
  const config = configResult.success ? (configResult.data ?? null) : null;

  const mxRows = await findSeedEmailMxByEmails(config?.seedEmails ?? []);
  const initialMxRecords = mxRows.map((r) => ({
    id: r.id,
    email: r.email,
    domain: r.domain,
    mxHost: r.mxHost,
    provider: r.provider,
    checkedAt: r.checkedAt.toISOString(),
  }));

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <SpamTestConfigForm
        config={serializeForClient(config)}
        initialMxRecords={initialMxRecords}
      />
    </div>
  );
}
