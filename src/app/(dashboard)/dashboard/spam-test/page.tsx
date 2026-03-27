import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getSpamDashboard, getSpamTestConfig } from "@/services/spam-test.service";
import { getDomainOptionsForUser, getMailboxOptionsForUser } from "@/services/health-dashboard.service";
import { SpamTestListClient } from "@/components/spam-test/spam-test-list-client";
import { serializeForClient } from "@/lib/utils";
import type { SpamTestDashboardItem } from "@/types";

type SortColumn = "created" | "lastTest" | "avg";
type SortDir = "asc" | "desc";

const VALID_SORT_COLUMNS = new Set<string>(["created", "lastTest", "avg"]);
const VALID_SORT_DIRS = new Set<string>(["asc", "desc"]);

function parseSortParams(sort?: string, dir?: string): { sortBy: SortColumn | null; sortDir: SortDir } {
  const sortBy = sort && VALID_SORT_COLUMNS.has(sort) ? (sort as SortColumn) : null;
  const sortDir = dir && VALID_SORT_DIRS.has(dir) ? (dir as SortDir) : "asc";
  return { sortBy, sortDir };
}

function sortMailboxOptions<T extends { id: string; createdAt: Date | string }>(
  mailboxes: T[],
  items: SpamTestDashboardItem[],
  sortBy: SortColumn | null,
  sortDir: SortDir,
): T[] {
  if (!sortBy) return mailboxes;

  const itemMap = new Map(items.map((i) => [i.mailboxId, i]));
  const dir = sortDir === "asc" ? 1 : -1;

  return [...mailboxes].sort((a, b) => {
    if (sortBy === "created") {
      const aTime = new Date(a.createdAt).getTime();
      const bTime = new Date(b.createdAt).getTime();
      return (aTime - bTime) * dir;
    }
    if (sortBy === "lastTest") {
      const aVal = itemMap.get(a.id)?.lastTestAt ?? null;
      const bVal = itemMap.get(b.id)?.lastTestAt ?? null;
      if (aVal === null && bVal === null) return 0;
      if (aVal === null) return 1;
      if (bVal === null) return -1;
      return (new Date(aVal).getTime() - new Date(bVal).getTime()) * dir;
    }
    // avg
    const aData = itemMap.get(a.id);
    const bData = itemMap.get(b.id);
    const aHasData = aData?.daySummaries.some((d) => d.totalCount > 0) ?? false;
    const bHasData = bData?.daySummaries.some((d) => d.totalCount > 0) ?? false;
    if (!aHasData && !bHasData) return 0;
    if (!aHasData) return 1;
    if (!bHasData) return -1;
    return ((aData?.avgInboxRate ?? 0) - (bData?.avgInboxRate ?? 0)) * dir;
  });
}

interface SpamTestPageProps {
  searchParams: Promise<{
    search?: string;
    domain?: string;
    page?: string;
    sort?: string;
    dir?: string;
  }>;
}

export default async function SpamTestPage({ searchParams }: SpamTestPageProps) {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/login");
  const userId = session.user.id;
  const params = await searchParams;

  const { sortBy, sortDir } = parseSortParams(params.sort, params.dir);

  const initialFilters = {
    search: params.search ?? "",
    domainId: params.domain ?? "",
    page: Math.max(1, parseInt(params.page ?? "1", 10) || 1),
    sort: sortBy ?? "",
    dir: sortBy ? sortDir : "",
  };

  const [spamResult, configResult, domainOptions, mailboxOptions] = await Promise.all([
    getSpamDashboard(userId, 4),
    getSpamTestConfig(userId),
    getDomainOptionsForUser(userId),
    getMailboxOptionsForUser(userId),
  ]);

  const items = spamResult.success ? (spamResult.data ?? []) : [];
  const seedCount = configResult.success && configResult.data ? configResult.data.seedEmails.length : 0;

  const sortedMailboxes = sortMailboxOptions(mailboxOptions, items, sortBy, sortDir);

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <SpamTestListClient
        items={serializeForClient(items)}
        domainOptions={domainOptions}
        mailboxOptions={serializeForClient(sortedMailboxes)}
        seedCount={seedCount}
        initialFilters={initialFilters}
      />
    </div>
  );
}
