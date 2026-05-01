"use client";

import { useCallback, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { errorFallback, boolText } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  IconShieldCheck,
  IconSearch,
  IconMailOff,
} from "@tabler/icons-react";
import { EmptyState, Pagination } from "@/components/shared";
import { AdminMailboxTable } from "./admin-mailbox-table";
import { AdminSearchBar } from "./admin-search-bar";
import { AdminFilterBar, type AdminFilters } from "./admin-filter-bar";
import { AdminDomainCombobox } from "./admin-domain-combobox";
import { toggleMailboxIsAdminAction } from "@/actions/admin.actions";
import { toast } from "sonner";
import type { AdminMailboxRow } from "./admin-types";

interface AdminDomain {
  readonly id: string;
  readonly name: string;
}

interface AdminPageClientProps {
  readonly mailboxes: AdminMailboxRow[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
  readonly statusCounts: Record<string, number>;
  readonly domains: AdminDomain[];
  readonly filters: {
    readonly statuses: readonly string[];
    readonly providers: readonly string[];
    readonly confirmed: boolean | undefined;
    readonly isAdmin: boolean | undefined;
    readonly search: string;
    readonly domainId: string;
  };
}

export function AdminPageClient({
  mailboxes,
  total,
  page,
  pageSize,
  statusCounts,
  domains,
  filters,
}: AdminPageClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // Local search state for debouncing
  // Use filters.search as key to reset when server state changes (back/forward nav)
  const [searchKey, setSearchKey] = useState(filters.search);
  const [localSearch, setLocalSearch] = useState(filters.search);

  if (searchKey !== filters.search) {
    setSearchKey(filters.search);
    setLocalSearch(filters.search);
  }

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
      const qs = params.toString();
      const href = qs ? `/admin/mailboxes?${qs}` : "/admin/mailboxes";
      // Update the URL bar synchronously, then mark the server-component
      // re-fetch as a transition so the page can keep showing stale content
      // (with the opacity fade) while the new data loads.
      router.push(href);
      startTransition(() => {
        router.refresh();
      });
    },
    [router, searchParams, startTransition],
  );

  function handleSearchChange(value: string) {
    setLocalSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      pushParams({ search: value ? value : null, page: "1" });
    }, 300);
  }

  function handleFiltersChange(next: AdminFilters) {
    pushParams({
      status: next.statuses.length > 0 ? next.statuses.join(",") : null,
      provider: next.providers.length > 0 ? next.providers.join(",") : null,
      confirmed: next.confirmed !== undefined ? String(next.confirmed) : null,
      isAdmin: next.isAdmin !== undefined ? String(next.isAdmin) : null,
      page: "1",
    });
  }

  function handleDomainChange(domainId: string | null) {
    pushParams({ domain: domainId, page: "1" });
  }

  function handlePageChange(newPage: number) {
    pushParams({ page: String(newPage) });
  }

  const handleToggleAdmin = useCallback(
    async (id: string, isAdmin: boolean) => {
      const result = await toggleMailboxIsAdminAction(id, isAdmin);
      if (result.success) {
        toast.success(boolText(isAdmin, "Marked as admin", "Removed admin status"));
        router.refresh();
      } else {
        toast.error(errorFallback(result.error, "Failed to update"));
      }
    },
    [router],
  );

  function handleSelect(id: string) {
    router.push(`/admin/mailboxes/${id}`);
  }

  const totalAll = Object.values(statusCounts).reduce((a, b) => a + b, 0);

  return (
    <div className={`space-y-6 px-4 lg:px-6 ${isPending ? "opacity-70 pointer-events-none" : ""}`}>
      {/* Header card */}
      <Card className="overflow-hidden">
        <CardHeader className="border-b bg-muted/30 pb-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-xl">
                <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10">
                  <IconShieldCheck className="size-4 text-primary" />
                </div>
                Mailbox Setup
              </CardTitle>
              <CardDescription>
                Configure credentials, TOTP, and connect to sequencers for warmup.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        {totalAll > 0 && (
          <CardContent className="py-3">
            <AdminFilterBar
              statusCounts={statusCounts}
              filters={{
                statuses: filters.statuses,
                providers: filters.providers,
                confirmed: filters.confirmed,
                isAdmin: filters.isAdmin,
              }}
              onFiltersChange={handleFiltersChange}
            />
          </CardContent>
        )}
      </Card>

      {/* Search + Domain filter */}
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <AdminSearchBar
            value={localSearch}
            onChange={handleSearchChange}
          />
        </div>
        <AdminDomainCombobox
          domains={domains}
          value={filters.domainId || null}
          onChange={handleDomainChange}
        />
      </div>

      {/* Content */}
      {total === 0 && totalAll === 0 && !filters.search && !filters.domainId ? (
        <Card className="flex items-center justify-center py-16">
          <EmptyState
            icon={<IconMailOff className="size-10 text-muted-foreground/50" />}
            title="No mailboxes with active NS"
            description="No mailboxes found with active nameserver domains. Mailboxes will appear here once their domain nameservers are verified."
          />
        </Card>
      ) : total === 0 ? (
        <Card className="flex items-center justify-center py-16">
          <EmptyState
            icon={<IconSearch className="size-8 text-muted-foreground/50" />}
            title="No results found"
            description="Try adjusting your search or filter criteria."
            actionLabel="Clear all filters"
            onAction={() => {
              setLocalSearch("");
              pushParams({
                search: null,
                status: null,
                provider: null,
                confirmed: null,
                isAdmin: null,
                domain: null,
                page: "1",
              });
            }}
          />
        </Card>
      ) : (
        <>
          <AdminMailboxTable
            mailboxes={mailboxes}
            onSelect={handleSelect}
            onToggleAdmin={handleToggleAdmin}
          />
          {total > pageSize && (
            <Pagination
              page={page}
              pageSize={pageSize}
              total={total}
              onPageChange={handlePageChange}
            />
          )}
        </>
      )}
    </div>
  );
}
