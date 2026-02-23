"use client";

import { useState, useCallback, useTransition, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardAction,
} from "@/components/ui/card";
import { IconPlus, IconWorldWww, IconRefresh, IconSearch, IconShieldCheck, IconPlayerPlay } from "@tabler/icons-react";
import { useServerAction } from "@/hooks/use-server-action";
import { toast } from "sonner";
import { EmptyState, ConfirmDeleteDialog, Pagination } from "@/components/shared";
import { deleteDomainAction, verifyDomainDnsAction, getVerifiableDomainsAction, getResumableDomainsAction } from "@/actions/domain.actions";
import { DomainOnboardingWizard, type ResumeDomain } from "@/components/domains/domain-onboarding-wizard";
import { DomainFilterBar, type DomainFilters } from "./domain-filter-bar";
import { DomainSearchBar } from "./domain-search-bar";
import { DomainCustomerCombobox } from "./domain-customer-combobox";
import { DomainTable } from "./domain-table";
import { DomainBulkVerifyDialog } from "./domain-bulk-verify-dialog";
import { DomainBulkResumeDialog } from "./domain-bulk-resume-dialog";
import type { DomainRow, CustomerOption } from "@/types";

interface DomainListClientProps {
  readonly domains: DomainRow[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
  readonly nsStatusCounts: Record<string, number>;
  readonly dnsStatusCounts: Record<string, number>;
  readonly filters: {
    readonly nsStatuses: readonly string[];
    readonly dnsStatuses: readonly string[];
    readonly search: string;
    readonly customerId: string;
  };
  readonly customers: CustomerOption[];
}

export function DomainListClient({
  domains,
  total,
  page,
  pageSize,
  nsStatusCounts,
  dnsStatusCounts,
  filters,
  customers,
}: DomainListClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [refreshing, startRefresh] = useTransition();
  
  const [wizardOpen, setWizardOpen] = useState(false);
  const [resumeTarget, setResumeTarget] = useState<ResumeDomain | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DomainRow | null>(null);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [bulkVerifyOpen, setBulkVerifyOpen] = useState(false);
  const [bulkDomains, setBulkDomains] = useState<{ id: string; name: string }[]>([]);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [bulkResumeOpen, setBulkResumeOpen] = useState(false);
  const [bulkResumeDomains, setBulkResumeDomains] = useState<{ id: string; name: string; assignedNameservers: string[] }[]>([]);
  const [bulkResumeLoading, setBulkResumeLoading] = useState(false);

  const [searchKey, setSearchKey] = useState(filters.search);
  const [localSearch, setLocalSearch] = useState(filters.search);
  if (searchKey !== filters.search) {
    setSearchKey(filters.search);
    setLocalSearch(filters.search);
  }
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { execute: executeDelete } = useServerAction({
    successMessage: "Domain deleted.",
    onSuccess: () => setDeleteTarget(null),
  });

  const pushParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, val] of Object.entries(updates)) {
        if (val === null || val === "") params.delete(key);
        else params.set(key, val);
      }
      startTransition(() => router.push(`/dashboard/domains?${params.toString()}`));
    },
    [router, searchParams, startTransition],
  );

  function handleSearchChange(value: string) {
    setLocalSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => pushParams({ search: value ? value : null, page: "1" }), 300);
  }

  function handleFiltersChange(next: Pick<DomainFilters, "nsStatuses" | "dnsStatuses">) {
    pushParams({
      nsStatus: next.nsStatuses.length > 0 ? next.nsStatuses.join(",") : null,
      dnsStatus: next.dnsStatuses.length > 0 ? next.dnsStatuses.join(",") : null,
      page: "1",
    });
  }

  async function handleVerify(domainId: string) {
    setVerifyingId(domainId);
    try {
      const result = await verifyDomainDnsAction(domainId);
      if (result.success) toast.success("DNS verification complete.");
      else toast.error(result.error ?? "DNS verification failed.");
    } catch {
      toast.error("DNS verification failed.");
    } finally {
      setVerifyingId(null);
      router.refresh();
    }
  }

  async function handleBulkVerifyOpen() {
    setBulkVerifyOpen(true);
    setBulkLoading(true);
    setBulkDomains([]);
    const result = await getVerifiableDomainsAction();
    if (result.success && result.data) {
      setBulkDomains(result.data);
    }
    setBulkLoading(false);
  }

  async function handleBulkResumeOpen() {
    setBulkResumeOpen(true);
    setBulkResumeLoading(true);
    setBulkResumeDomains([]);
    const result = await getResumableDomainsAction();
    if (result.success && result.data) {
      setBulkResumeDomains(result.data);
    }
    setBulkResumeLoading(false);
  }

  function handleResume(domain: DomainRow) {
    setResumeTarget({
      id: domain.id,
      name: domain.name,
      customerId: domain.customerId,
      nameserverStatus: domain.nameserverStatus,
      assignedNameservers: domain.assignedNameservers,
    });
    setWizardOpen(true);
  }

  const totalAll = Object.values(nsStatusCounts).reduce((a, b) => a + b, 0);

  return (
    <>
      <DomainOnboardingWizard
        open={wizardOpen}
        onOpenChange={(open) => { setWizardOpen(open); if (!open) { setResumeTarget(null); router.refresh(); } }}
        customers={customers}
        resumeDomain={resumeTarget}
      />

      <div className={`space-y-4 ${isPending ? "opacity-70 pointer-events-none" : ""}`}>
        <Card>
          <CardHeader>
            <div>
              <CardTitle className="text-xl">Domains</CardTitle>
              <CardDescription className="mt-1">
                Manage domains and DNS verification.
                {totalAll > 0 && <span className="ml-1 text-foreground font-medium">{totalAll} total</span>}
              </CardDescription>
            </div>
            <CardAction>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="icon" onClick={() => startRefresh(() => router.refresh())} disabled={refreshing}>
                  <IconRefresh className={`size-4 ${refreshing ? "animate-spin" : ""}`} />
                </Button>
                <Button variant="outline" onClick={handleBulkVerifyOpen}>
                  <IconShieldCheck className="mr-2 size-4" />
                  Verify All
                </Button>
                <Button variant="outline" onClick={handleBulkResumeOpen}>
                  <IconPlayerPlay className="mr-2 size-4" />
                  Resume All
                </Button>
                <Button onClick={() => setWizardOpen(true)}>
                  <IconWorldWww className="mr-2 size-4" />
                  Onboard Domain
                </Button>
              </div>
            </CardAction>
          </CardHeader>
          {totalAll > 0 && (
            <CardContent className="pt-0">
              <DomainFilterBar
                nsStatusCounts={nsStatusCounts}
                dnsStatusCounts={dnsStatusCounts}
                filters={{ nsStatuses: filters.nsStatuses, dnsStatuses: filters.dnsStatuses }}
                onFiltersChange={handleFiltersChange}
              />
            </CardContent>
          )}
        </Card>

        {totalAll > 0 && (
          <div className="flex flex-wrap items-center gap-3 px-4 lg:px-6">
            <div className="flex-1 min-w-[200px]">
              <DomainSearchBar value={localSearch} onChange={handleSearchChange} />
            </div>
            <DomainCustomerCombobox
              customers={customers}
              value={filters.customerId || null}
              onChange={(id) => pushParams({ customer: id, page: "1" })}
            />
          </div>
        )}

        <div className="px-4 lg:px-6">
          {totalAll === 0 && !filters.search && !filters.customerId ? (
            <EmptyState
              icon={<IconPlus className="size-8 text-muted-foreground" />}
              title="No domains yet"
              description="Onboard your first domain to get started."
              actionLabel="Onboard your first domain"
              onAction={() => setWizardOpen(true)}
            />
          ) : total === 0 ? (
            <EmptyState
              icon={<IconSearch className="size-6 text-muted-foreground" />}
              title="No results found"
              description="Try adjusting your search or filter criteria."
              actionLabel="Clear all filters"
              onAction={() => { setLocalSearch(""); pushParams({ search: null, nsStatus: null, dnsStatus: null, customer: null, page: "1" }); }}
            />
          ) : (
            <>
              <DomainTable
                domains={domains}
                verifyingId={verifyingId}
                onVerify={handleVerify}
                onResume={handleResume}
                onDelete={setDeleteTarget}
              />
              {total > pageSize && (
                <div className="mt-4">
                  <Pagination page={page} pageSize={pageSize} total={total} onPageChange={(p) => pushParams({ page: String(p) })} />
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete domain?"
        description={`This will delete ${deleteTarget?.name ?? "this domain"} and all associated mailboxes.`}
        onConfirm={() => deleteTarget && executeDelete(() => deleteDomainAction(deleteTarget.id))}
      />

      <DomainBulkVerifyDialog
        open={bulkVerifyOpen}
        onOpenChange={setBulkVerifyOpen}
        domains={bulkDomains}
        loading={bulkLoading}
      />

      <DomainBulkResumeDialog
        open={bulkResumeOpen}
        onOpenChange={setBulkResumeOpen}
        domains={bulkResumeDomains}
        loading={bulkResumeLoading}
      />
    </>
  );
}
