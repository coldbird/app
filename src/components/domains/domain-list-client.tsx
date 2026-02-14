"use client";

import { useState, useCallback, useTransition, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardAction,
} from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { IconPlus, IconTrash, IconShieldCheck, IconShieldX, IconClock, IconWorldWww, IconCircleCheck, IconPlayerPlay, IconRefresh, IconLoader2, IconSearch } from "@tabler/icons-react";
import { useServerAction } from "@/hooks/use-server-action";
import { toast } from "sonner";
import { EmptyState, ConfirmDeleteDialog, Pagination } from "@/components/shared";
import { DNS_STATUS_VARIANT } from "@/lib/ui-constants";
import { deleteDomainAction, verifyDomainDnsAction } from "@/actions/domain.actions";
import { DomainOnboardingWizard, type ResumeDomain } from "@/components/domains/domain-onboarding-wizard";
import { DomainFilterBar, type DomainFilters } from "./domain-filter-bar";
import { DomainSearchBar } from "./domain-search-bar";
import { DomainCustomerCombobox } from "./domain-customer-combobox";
import type { DomainRow, CustomerOption } from "@/types";

// ─── Nameserver Status Badge ────────────────────────────────────────────────

const NS_STATUS_VARIANT: Record<string, "default" | "destructive" | "secondary" | "outline"> = {
  ACTIVE: "default",
  NS_VERIFIED: "default",
  NS_ASSIGNED: "outline",
  PENDING: "secondary",
  FAILED: "destructive",
};

function NsStatusIcon({ status }: { status: string }) {
  if (status === "ACTIVE") return <IconCircleCheck className="size-4 text-green-600" />;
  if (status === "NS_VERIFIED") return <IconCircleCheck className="size-4 text-green-600" />;
  if (status === "FAILED") return <IconShieldX className="size-4 text-red-600" />;
  return <IconClock className="size-4 text-yellow-600" />;
}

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
  
  // ── Local state ──────────────────────────────────────────────
  const [wizardOpen, setWizardOpen] = useState(false);
  const [resumeTarget, setResumeTarget] = useState<ResumeDomain | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DomainRow | null>(null);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  // Debounced search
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

  // ── URL param sync ─────────────────────────────────────────────

  const pushParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, val] of Object.entries(updates)) {
        if (val === null || val === "") {
          params.delete(key);
        } else {
          params.set(key, val);
        }
      }
      startTransition(() => {
        router.push(`/dashboard/domains?${params.toString()}`);
      });
    },
    [router, searchParams, startTransition],
  );

  function handleSearchChange(value: string) {
    setLocalSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      pushParams({ search: value || null, page: "1" });
    }, 300);
  }

  function handleFiltersChange(next: Pick<DomainFilters, "nsStatuses" | "dnsStatuses">) {
    pushParams({
      nsStatus: next.nsStatuses.length > 0 ? next.nsStatuses.join(",") : null,
      dnsStatus: next.dnsStatuses.length > 0 ? next.dnsStatuses.join(",") : null,
      page: "1",
    });
  }

  function handleCustomerChange(customerId: string | null) {
    pushParams({ customer: customerId, page: "1" });
  }

  function handlePageChange(newPage: number) {
    pushParams({ page: String(newPage) });
  }

  // ── Action handlers ────────────────────────────────────────────

  async function handleVerify(domainId: string) {
    setVerifyingId(domainId);
    try {
      const result = await verifyDomainDnsAction(domainId);
      if (result.success) {
        toast.success("DNS verification complete.");
      } else {
        toast.error(result.error ?? "DNS verification failed.");
      }
    } catch {
      toast.error("DNS verification failed.");
    } finally {
      setVerifyingId(null);
      router.refresh();
    }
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

  function handleWizardClose(open: boolean) {
    setWizardOpen(open);
    if (!open) {
      setResumeTarget(null);
      router.refresh();
    }
  }

  function handleRefresh() {
    startRefresh(() => router.refresh());
  }

  const totalAll = Object.values(nsStatusCounts).reduce((a, b) => a + b, 0);

  return (
    <>
      <DomainOnboardingWizard
        open={wizardOpen}
        onOpenChange={handleWizardClose}
        customers={customers}
        resumeDomain={resumeTarget}
      />

      <div className={`space-y-4 ${isPending ? "opacity-70 pointer-events-none" : ""}`}>
        {/* Header Card */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle className="text-xl">Domains</CardTitle>
              <CardDescription className="mt-1">
                Manage domains and DNS verification.
                {totalAll > 0 && (
                  <span className="ml-1 text-foreground font-medium">{totalAll} total</span>
                )}
              </CardDescription>
            </div>
            <CardAction>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="icon" onClick={handleRefresh} disabled={refreshing}>
                  <IconRefresh className={`size-4 ${refreshing ? "animate-spin" : ""}`} />
                </Button>
                <Button onClick={() => setWizardOpen(true)}>
                  <IconWorldWww className="mr-2 size-4" />
                  Onboard Domain
                </Button>
              </div>
            </CardAction>
          </CardHeader>

          {/* Filter bar */}
          {totalAll > 0 && (
            <CardContent className="pt-0">
              <DomainFilterBar
                nsStatusCounts={nsStatusCounts}
                dnsStatusCounts={dnsStatusCounts}
                filters={{
                  nsStatuses: filters.nsStatuses,
                  dnsStatuses: filters.dnsStatuses,
                }}
                onFiltersChange={handleFiltersChange}
              />
            </CardContent>
          )}
        </Card>

        {/* Search + filters row */}
        {totalAll > 0 && (
          <div className="flex flex-wrap items-center gap-3 px-4 lg:px-6">
            <div className="flex-1 min-w-[200px]">
              <DomainSearchBar
                value={localSearch}
                onChange={handleSearchChange}
              />
            </div>
            <DomainCustomerCombobox
              customers={customers}
              value={filters.customerId || null}
              onChange={handleCustomerChange}
            />
          </div>
        )}

        {/* Table / Empty State */}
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
              onAction={() => {
                setLocalSearch("");
                pushParams({
                  search: null,
                  nsStatus: null,
                  dnsStatus: null,
                  customer: null,
                  page: "1",
                });
              }}
            />
          ) : (
            <>
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Domain</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>NS Status</TableHead>
                      <TableHead>DNS Status</TableHead>
                      <TableHead className="text-center">SPF</TableHead>
                      <TableHead className="text-center">DKIM</TableHead>
                      <TableHead className="text-center">DMARC</TableHead>
                      <TableHead className="text-center">Mailboxes</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {domains.map((domain) => (
                      <TableRow key={domain.id}>
                        <TableCell>
                          <Link href={`/dashboard/domains/${domain.id}`} className="font-medium hover:underline">
                            {domain.name}
                          </Link>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          <Link href={`/dashboard/customers/${domain.customer.id}`} className="hover:underline">
                            {domain.customer.name}
                          </Link>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <NsStatusIcon status={domain.nameserverStatus} />
                            <Badge variant={NS_STATUS_VARIANT[domain.nameserverStatus] ?? "secondary"}>
                              {domain.nameserverStatus.replace("_", " ")}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={DNS_STATUS_VARIANT[domain.dnsStatus] ?? "secondary"}>
                            {domain.dnsStatus}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">{domain.spfConfigured ? "✓" : "—"}</TableCell>
                        <TableCell className="text-center">{domain.dkimConfigured ? "✓" : "—"}</TableCell>
                        <TableCell className="text-center">{domain.dmarcConfigured ? "✓" : "—"}</TableCell>
                        <TableCell className="text-center">{domain._count.mailboxes}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            {["PENDING", "NS_ASSIGNED", "FAILED"].includes(domain.nameserverStatus) ? (
                              <Button variant="ghost" size="sm" onClick={() => handleResume(domain)}>
                                <IconPlayerPlay className="mr-1 size-4" />
                                Resume
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleVerify(domain.id)}
                                disabled={verifyingId === domain.id}
                              >
                                {verifyingId === domain.id ? (
                                  <>
                                    <IconLoader2 className="mr-1 size-4 animate-spin" />
                                    Verifying...
                                  </>
                                ) : (
                                  <>
                                    <IconShieldCheck className="mr-1 size-4" />
                                    Verify DNS
                                  </>
                                )}
                              </Button>
                            )}
                            <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(domain)}>
                              <IconTrash className="size-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {total > pageSize && (
                <div className="mt-4">
                  <Pagination
                    page={page}
                    pageSize={pageSize}
                    total={total}
                    onPageChange={handlePageChange}
                  />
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
    </>
  );
}
