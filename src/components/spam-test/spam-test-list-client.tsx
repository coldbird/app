"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { IconShieldSearch, IconSettings, IconSearch, IconX, IconPlayerPlay, IconDownload } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { DomainFilterCombobox } from "@/components/health/domain-filter-combobox";
import { SpamTestRunButton } from "@/components/spam-test/spam-test-run-button";
import { SpamTestBulkRunDialog } from "@/components/spam-test/spam-test-bulk-run-dialog";
import { getUntestedMailboxesAction, exportSpamTestReportAction } from "@/actions/spam-test.actions";
import { cn } from "@/lib/utils";
import type { SpamTestDashboardItem, SpamTestDaySummary } from "@/types";
import type { HealthDomainOption } from "@/types/health.types";

interface MailboxOption {
  readonly id: string;
  readonly emailAddress: string;
  readonly domainId: string;
}

interface SpamTestListClientProps {
  readonly items: SpamTestDashboardItem[];
  readonly domainOptions: readonly HealthDomainOption[];
  readonly mailboxOptions: readonly MailboxOption[];
  readonly seedCount: number;
}

function DayCell({ summary }: { summary: SpamTestDaySummary | undefined }) {
  if (!summary || summary.totalCount === 0) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }
  const pct = Math.round(summary.inboxRate * 100);
  return (
    <div className="flex flex-col items-center gap-0.5">
      <span
        className={cn(
          "text-sm font-semibold",
          pct >= 80 ? "text-green-600" : pct >= 50 ? "text-yellow-600" : "text-red-600",
        )}
      >
        {pct}%
      </span>
      <span className="text-[10px] text-muted-foreground">
        {summary.inboxCount}/{summary.totalCount}
      </span>
    </div>
  );
}

export function SpamTestListClient({ items, domainOptions, mailboxOptions, seedCount }: SpamTestListClientProps) {
  const [search, setSearch] = useState("");
  const [domainId, setDomainId] = useState<string | undefined>(undefined);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 20;
  const router = useRouter();

  const [bulkRunOpen, setBulkRunOpen] = useState(false);
  const [bulkRunLoading, setBulkRunLoading] = useState(false);
  const [bulkRunMailboxes, setBulkRunMailboxes] = useState<{ id: string; emailAddress: string }[]>([]);
  const [exporting, setExporting] = useState(false);

  async function handleBulkRunOpen() {
    setBulkRunOpen(true);
    setBulkRunLoading(true);
    setBulkRunMailboxes([]);
    const result = await getUntestedMailboxesAction();
    if (result.success && result.data) {
      setBulkRunMailboxes(result.data);
    }
    setBulkRunLoading(false);
  }

  async function handleExport() {
    setExporting(true);
    try {
      const result = await exportSpamTestReportAction();
      if (result.success && result.data) {
        const blob = new Blob([result.data], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `spam-test-report-${new Date().toISOString().split("T")[0]}.csv`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } finally {
      setExporting(false);
    }
  }

  const itemMap = useMemo(
    () => new Map(items.map((item) => [item.mailboxId, item])),
    [items],
  );

  const filtered = useMemo(() => {
    return mailboxOptions.filter((m) => {
      const matchesDomain = !domainId || m.domainId === domainId;
      const matchesSearch =
        !search || m.emailAddress.toLowerCase().includes(search.toLowerCase());
      return matchesDomain && matchesSearch;
    });
  }, [mailboxOptions, domainId, search]);

  const paginated = useMemo(
    () => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filtered, page],
  );

  // Collect all distinct day labels from items (up to 4, newest last)
  const dayHeaders = useMemo(() => {
    const allDates = new Set<string>();
    for (const item of items) {
      for (const d of item.daySummaries) allDates.add(d.date);
    }
    return Array.from(allDates).sort().slice(-4);
  }, [items]);

  const hasActiveFilters = !!search || !!domainId;

  function handleClear() {
    setSearch("");
    setDomainId(undefined);
    setPage(1);
  }

  function handleDomainChange(value: string) {
    setDomainId(value === "all" ? undefined : value);
    setPage(1);
  }

  return (
    <div className="flex flex-col gap-6 px-4 lg:px-6 py-4">
      <PageHeader
        title="Spam Test"
        description="Inbox placement monitoring — last 4 days results per active mailbox."
      >
        <Button
          variant="outline"
          size="sm"
          onClick={handleExport}
          disabled={exporting || mailboxOptions.length === 0}
        >
          <IconDownload className="mr-2 size-4" />
          {exporting ? "Exporting…" : "Export CSV"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={handleBulkRunOpen}
          disabled={seedCount === 0 || mailboxOptions.length === 0}
        >
          <IconPlayerPlay className="mr-2 size-4" />
          Run All Untested
        </Button>
        <Button variant="outline" size="sm" asChild>
          <Link href="/dashboard/spam-test/config">
            <IconSettings className="mr-2 size-4" />
            Configure
          </Link>
        </Button>
      </PageHeader>

      <SpamTestBulkRunDialog
        open={bulkRunOpen}
        onOpenChange={setBulkRunOpen}
        mailboxes={bulkRunMailboxes}
        loading={bulkRunLoading}
        seedCount={seedCount}
      />

      {mailboxOptions.length === 0 ? (
        <EmptyState
          icon={<IconShieldSearch className="size-8 text-muted-foreground" />}
          title="No active mailboxes"
          description="Configure your test email and seed addresses, then activate mailboxes to start testing."
          actionLabel="Configure Now"
          onAction={() => { window.location.href = "/dashboard/spam-test/config"; }}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-[240px]">
              <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="Search mailbox..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="h-8 pl-9 text-xs"
              />
            </div>

            <DomainFilterCombobox
              options={domainOptions}
              value={domainId}
              onChange={handleDomainChange}
            />

            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={handleClear} className="h-8 text-xs">
                <IconX className="mr-1 size-3.5" />
                Clear
              </Button>
            )}
          </div>

          {filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground">No mailboxes match filters.</p>
          ) : (
            <>
            <div className="rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 hover:bg-muted/30">
                    <TableHead className="min-w-[200px]">Mailbox</TableHead>
                    {dayHeaders.map((date) => (
                      <TableHead key={date} className="w-24 text-center">
                        {new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </TableHead>
                    ))}
                    <TableHead className="w-20 text-center">Avg</TableHead>
                    <TableHead className="w-28">Last Test</TableHead>
                    <TableHead className="w-32" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.map((m) => {
                    const data = itemMap.get(m.id);
                    const avgPct = data ? Math.round(data.avgInboxRate * 100) : null;
                    const hasAnyTest = data?.daySummaries.some((d) => d.totalCount > 0) ?? false;
                    const summaryByDate = data
                      ? new Map(data.daySummaries.map((d) => [d.date, d]))
                      : new Map<string, SpamTestDaySummary>();

                    return (
                      <TableRow
                        key={m.id}
                        className="cursor-pointer"
                        onClick={() => router.push(`/dashboard/spam-test/${m.id}`)}
                      >
                        <TableCell>
                          <span className="text-sm font-medium">{m.emailAddress}</span>
                        </TableCell>

                        {dayHeaders.map((date) => (
                          <TableCell key={date} className="text-center">
                            <DayCell summary={summaryByDate.get(date)} />
                          </TableCell>
                        ))}

                        <TableCell className="text-center">
                          {hasAnyTest && avgPct !== null ? (
                            <span
                              className={cn(
                                "text-sm font-bold",
                                avgPct >= 80 ? "text-green-600" : avgPct >= 50 ? "text-yellow-600" : "text-red-600",
                              )}
                            >
                              {avgPct}%
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>

                        <TableCell>
                          {data?.lastTestAt ? (
                            <span className="text-xs text-muted-foreground">
                              {new Date(data.lastTestAt).toLocaleDateString()}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>

                        <TableCell onClick={(e) => { e.stopPropagation(); }}>
                          <SpamTestRunButton mailboxId={m.id} seedCount={seedCount} />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
            <Pagination
              page={page}
              pageSize={PAGE_SIZE}
              total={filtered.length}
              onPageChange={setPage}
            />
            </>
          )}
        </>
      )}
    </div>
  );
}

