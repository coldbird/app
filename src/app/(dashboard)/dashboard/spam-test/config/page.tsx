import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getSpamTestConfig } from "@/services/spam-test.service";
import { SpamTestConfigForm } from "@/components/spam-test/spam-test-config-form";
import { serializeForClient } from "@/lib/utils";

export default async function SpamTestConfigPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/login");

  const configResult = await getSpamTestConfig(session.user.id);
  const config = configResult.success ? (configResult.data ?? null) : null;

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <SpamTestConfigForm config={serializeForClient(config)} />
    </div>
  );
}
