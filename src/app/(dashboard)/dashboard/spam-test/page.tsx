import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getSpamDashboard } from "@/services/spam-test.service";
import { SpamTestListClient } from "@/components/spam-test/spam-test-list-client";
import { serializeForClient } from "@/lib/utils";

export default async function SpamTestPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/login");

  const result = await getSpamDashboard(session.user.id, 4);
  const items = result.success ? (result.data ?? []) : [];

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <SpamTestListClient items={serializeForClient(items)} />
    </div>
  );
}
