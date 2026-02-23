"use client";

import { useState, useTransition, useCallback } from "react";
import Link from "next/link";
import type {
  PaginatedMailboxHealth,
  HealthDomainOption,
  MailboxHealthStatus,
} from "@/types/health.types";
import { getMailboxesHealthPaginatedAction } from "@/actions/health-views.actions";
import { PageHeader, Pagination } from "@/components/shared";
import { AllMailboxesFilterBar } from "@/components/health/all-mailboxes-filter-bar";
import { AllMailboxesTable } from "@/components/health/all-mailboxes-table";
import { Button } from "@/components/ui/button";
import { IconArrowLeft, IconLoader2 } from "@tabler/icons-react";

interface AllMailboxesPageClientProps {
  readonly initialData: PaginatedMailboxHealth;
  readonly domainOptions: readonly HealthDomainOption[];
  readonly initialStatus?: MailboxHealthStatus;
}

function parseWarmupRange(range: string): { min?: number; max?: number } {
  if (range === "any") return {};
  const [minStr, maxStr] = range.split("-");
  return {
    /* v8 ignore next */
    min: minStr ? Number(minStr) : undefined,
    /* v8 ignore next */
    max: maxStr ? Number(maxStr) : undefined,
  };
}

export function AllMailboxesPageClient({ initialData, domainOptions, initialStatus = "all" }: AllMailboxesPageClientProps) {
  const [data, setData] = useState<PaginatedMailboxHealth>(initialData);
  const [search, setSearch] = useState("");
  const [domainId, setDomainId] = useState<string | undefined>(undefined);
  const [provider, setProvider] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<MailboxHealthStatus>(initialStatus);
  const [warmupRange, setWarmupRange] = useState("any");
  const [isPending, startTransition] = useTransition();
  const [searchTimeout, setSearchTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);

  const fetchPage = useCallback((page: number, overrides?: {
    search?: string; domainId?: string; provider?: string; status?: MailboxHealthStatus; warmupRange?: string;
  }) => {
    const s = overrides && overrides.search !== undefined ? overrides.search : search;
    const d = overrides && overrides.domainId !== undefined ? overrides.domainId : domainId;
    const p = overrides && overrides.provider !== undefined ? overrides.provider : provider;
    const st = overrides && overrides.status !== undefined ? overrides.status : status;
    const w = parseWarmupRange(overrides && overrides.warmupRange !== undefined ? overrides.warmupRange : warmupRange);

    startTransition(async () => {
      const result = await getMailboxesHealthPaginatedAction({
        page,
        search: s || undefined,
        domainId: d,
        provider: p,
        status: st,
        warmupDaysMin: w.min,
        warmupDaysMax: w.max,
      });
      if (result.success && result.data) setData(result.data);
    });
  }, [search, domainId, provider, status, warmupRange]);

  function handleSearchChange(value: string) {
    setSearch(value);
    if (searchTimeout) clearTimeout(searchTimeout);
    const timeout = setTimeout(() => fetchPage(1, { search: value }), 300);
    setSearchTimeout(timeout);
  }

  function handleDomainChange(value: string) {
    const newDomainId = value === "all" ? undefined : value;
    setDomainId(newDomainId);
    fetchPage(1, { domainId: newDomainId });
  }

  function handleProviderChange(value: string) {
    const newProvider = value === "all" ? undefined : value;
    setProvider(newProvider);
    fetchPage(1, { provider: newProvider });
  }

  function handleStatusChange(value: MailboxHealthStatus) {
    setStatus(value);
    fetchPage(1, { status: value });
  }

  function handleWarmupChange(value: string) {
    setWarmupRange(value);
    fetchPage(1, { warmupRange: value });
  }

  function handleClear() {
    setSearch("");
    setDomainId(undefined);
    setProvider(undefined);
    setStatus("all");
    setWarmupRange("any");
    fetchPage(1, { search: "", domainId: undefined, provider: undefined, status: "all", warmupRange: "any" });
  }

  const hasActiveFilters = !!search || !!domainId || !!provider || status !== "all" || warmupRange !== "any";

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <PageHeader
        title="All Mailbox Analytics"
        description="Complete list of all active mailboxes with health scores, warmup status, and 7-day trends. Use filters to narrow down the view."
      >
        <Button variant="outline" size="sm" asChild>
          <Link href="/dashboard/analytics">
            <IconArrowLeft className="mr-1 size-3.5" />
            Back to Dashboard
          </Link>
        </Button>
      </PageHeader>

      <div className="flex items-center gap-2">
        <AllMailboxesFilterBar
          search={search}
          domainId={domainId}
          provider={provider}
          status={status}
          warmupRange={warmupRange}
          domainOptions={domainOptions}
          onSearchChange={handleSearchChange}
          onDomainChange={handleDomainChange}
          onProviderChange={handleProviderChange}
          onStatusChange={handleStatusChange}
          onWarmupChange={handleWarmupChange}
          onClear={handleClear}
          hasActiveFilters={hasActiveFilters}
        />
        {isPending && <IconLoader2 className="size-4 animate-spin text-muted-foreground" />}
      </div>

      <AllMailboxesTable mailboxes={data.items} />

      <Pagination
        page={data.page}
        pageSize={data.pageSize}
        total={data.total}
        onPageChange={(page) => fetchPage(page)}
      />
    </div>
  );
}
