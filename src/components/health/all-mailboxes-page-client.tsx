"use client";

import { useState, useTransition, useCallback } from "react";
import Link from "next/link";
import type {
  PaginatedMailboxHealth,
  HealthDomainOption,
  HealthCustomerOption,
  HealthProfileOption,
  MailboxHealthStatus,
} from "@/types/health.types";
import { getMailboxesHealthPaginatedAction } from "@/actions/health-views.actions";
import { getProfileOptionsAction, getDomainOptionsAction } from "@/actions/health.actions";
import { PageHeader, Pagination } from "@/components/shared";
import { AllMailboxesFilterBar } from "@/components/health/all-mailboxes-filter-bar";
import { AllMailboxesTable } from "@/components/health/all-mailboxes-table";
import { Button } from "@/components/ui/button";
import { IconArrowLeft, IconLoader2 } from "@tabler/icons-react";

interface AllMailboxesPageClientProps {
  readonly initialData: PaginatedMailboxHealth;
  readonly domainOptions: readonly HealthDomainOption[];
  readonly customerOptions: readonly HealthCustomerOption[];
  readonly profileOptions: readonly HealthProfileOption[];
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

export function AllMailboxesPageClient({
  initialData,
  domainOptions: initialDomainOptions,
  customerOptions,
  profileOptions: initialProfileOptions,
  initialStatus = "all",
}: AllMailboxesPageClientProps) {
  const [data, setData] = useState<PaginatedMailboxHealth>(initialData);
  const [search, setSearch] = useState("");
  const [customerId, setCustomerId] = useState<string | undefined>(undefined);
  const [profileId, setProfileId] = useState<string | undefined>(undefined);
  const [domainId, setDomainId] = useState<string | undefined>(undefined);
  const [provider, setProvider] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<MailboxHealthStatus>(initialStatus);
  const [warmupRange, setWarmupRange] = useState("any");
  const [isPending, startTransition] = useTransition();
  const [searchTimeout, setSearchTimeout] = useState<ReturnType<typeof setTimeout> | null>(null);

  const [profileOptions, setProfileOptions] = useState<readonly HealthProfileOption[]>(initialProfileOptions);
  const [domainOptions, setDomainOptions] = useState<readonly HealthDomainOption[]>(initialDomainOptions);

  const fetchPage = useCallback((page: number, overrides?: {
    search?: string; customerId?: string; profileId?: string; domainId?: string; provider?: string; status?: MailboxHealthStatus; warmupRange?: string;
  }) => {
    const s = overrides && overrides.search !== undefined ? overrides.search : search;
    const cId = overrides && overrides.customerId !== undefined ? overrides.customerId : customerId;
    const pId = overrides && overrides.profileId !== undefined ? overrides.profileId : profileId;
    const d = overrides && overrides.domainId !== undefined ? overrides.domainId : domainId;
    const p = overrides && overrides.provider !== undefined ? overrides.provider : provider;
    const st = overrides && overrides.status !== undefined ? overrides.status : status;
    const w = parseWarmupRange(overrides && overrides.warmupRange !== undefined ? overrides.warmupRange : warmupRange);

    startTransition(async () => {
      const result = await getMailboxesHealthPaginatedAction({
        page,
        search: s || undefined,
        customerId: cId,
        profileId: pId,
        domainId: d,
        provider: p,
        status: st,
        warmupDaysMin: w.min,
        warmupDaysMax: w.max,
      });
      if (result.success && result.data) setData(result.data);
    });
  }, [search, customerId, profileId, domainId, provider, status, warmupRange]);

  function handleCustomerChange(value: string) {
    const newCustomerId = value === "all" ? undefined : value;
    setCustomerId(newCustomerId);
    setProfileId(undefined);
    setDomainId(undefined);

    startTransition(async () => {
      const [profileResult, domainResult, dataResult] = await Promise.all([
        getProfileOptionsAction({ customerId: newCustomerId }),
        getDomainOptionsAction({ customerId: newCustomerId }),
        getMailboxesHealthPaginatedAction({
          page: 1,
          search: search || undefined,
          customerId: newCustomerId,
          profileId: undefined,
          domainId: undefined,
          provider,
          status,
          warmupDaysMin: parseWarmupRange(warmupRange).min,
          warmupDaysMax: parseWarmupRange(warmupRange).max,
        }),
      ]);
      if (profileResult.success && profileResult.data) setProfileOptions(profileResult.data);
      if (domainResult.success && domainResult.data) setDomainOptions(domainResult.data);
      if (dataResult.success && dataResult.data) setData(dataResult.data);
    });
  }

  function handleProfileChange(value: string) {
    const newProfileId = value === "all" ? undefined : value;
    setProfileId(newProfileId);
    fetchPage(1, { profileId: newProfileId });
  }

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
    setCustomerId(undefined);
    setProfileId(undefined);
    setDomainId(undefined);
    setProvider(undefined);
    setStatus("all");
    setWarmupRange("any");
    setProfileOptions(initialProfileOptions);
    setDomainOptions(initialDomainOptions);
    fetchPage(1, { search: "", customerId: undefined, profileId: undefined, domainId: undefined, provider: undefined, status: "all", warmupRange: "any" });
  }

  const hasActiveFilters = !!search || !!customerId || !!profileId || !!domainId || !!provider || status !== "all" || warmupRange !== "any";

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
          customerId={customerId}
          profileId={profileId}
          domainId={domainId}
          provider={provider}
          status={status}
          warmupRange={warmupRange}
          customerOptions={customerOptions}
          profileOptions={profileOptions}
          domainOptions={domainOptions}
          onSearchChange={handleSearchChange}
          onCustomerChange={handleCustomerChange}
          onProfileChange={handleProfileChange}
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
