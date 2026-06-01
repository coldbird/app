"use client";

import { useState, useCallback, useMemo, useRef, useTransition } from "react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  TooltipProvider,
} from "@/components/ui/tooltip";
import { IconPlus, IconMailOff, IconSearch } from "@tabler/icons-react";
import { useServerAction } from "@/hooks/use-server-action";
import { ConfirmDeleteDialog, EmptyState, Pagination } from "@/components/shared";
import { MailboxFilterBar, type MailboxFilters } from "./mailbox-filter-bar";
import { MailboxSearchBar } from "./mailbox-search-bar";
import { MailboxDomainCombobox } from "./mailbox-domain-combobox";
import { MailboxCustomerCombobox } from "./mailbox-customer-combobox";
import { MailboxProfileCombobox } from "./mailbox-profile-combobox";
import { MailboxBulkBar } from "./mailbox-bulk-bar";
import { MailboxTable } from "./mailbox-table";
import { CreateMailboxForm } from "./create-mailbox-form";
import { CreateMailboxSuccess } from "./create-mailbox-success";
import { ExportMenu } from "./export/export-menu";
import {
  createMailboxAction,
  deleteMailboxAction,
  updateMailboxStatusAction,
  bulkUpdateMailboxStatusAction,
} from "@/actions/mailbox.actions";
import type { ActionResult, MailboxRow, CustomerOption, DomainOption, ProfileOption } from "@/types";
import type { PresetSummary } from "@/repositories/mailbox-export-preset.repository";

interface MailboxListClientProps {
  readonly mailboxes: MailboxRow[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
  readonly statusCounts: Record<string, number>;
  readonly filters: {
    readonly statuses: readonly string[];
    readonly providers: readonly string[];
    readonly search: string;
    readonly domainId: string;
    readonly customerId: string;
    readonly profileId: string;
    readonly isAdmin: boolean | null;
  };
  readonly customers: CustomerOption[];
  readonly domains: DomainOption[];
  readonly profiles: ProfileOption[];
  readonly presets?: readonly PresetSummary[];
  /** When set, pre-selects and locks the customer (hides customer dropdown). */
  readonly defaultCustomerId?: string;
}

export function MailboxListClient({
  mailboxes,
  total,
  page,
  pageSize,
  statusCounts,
  filters,
  customers,
  domains,
  profiles,
  presets = [],
  defaultCustomerId,
}: MailboxListClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // ── Local state ──────────────────────────────────────────────
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState("ACTIVE");
  const [deleteTarget, setDeleteTarget] = useState<MailboxRow | null>(null);
  const [createdEmail, setCreatedEmail] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);

  // Debounced search
  const [searchKey, setSearchKey] = useState(filters.search);
  const [localSearch, setLocalSearch] = useState(filters.search);
  if (searchKey !== filters.search) {
    setSearchKey(filters.search);
    setLocalSearch(filters.search);
  }
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { execute: executeAction, isPending: isActionPending } = useServerAction({ successMessage: "Done." });

  // ── Cascading filter lists ─────────────────────────────────────

  const filteredDomains = useMemo(() => {
    if (!filters.customerId) return domains;
    return domains.filter((d) => d.customerId === filters.customerId);
  }, [domains, filters.customerId]);

  const filteredProfiles = useMemo(() => {
    if (!filters.customerId) return profiles;
    return profiles.filter((p) => p.customerId === filters.customerId);
  }, [profiles, filters.customerId]);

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
        router.push(`/dashboard/mailboxes?${params.toString()}`);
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

  function handleFiltersChange(next: MailboxFilters) {
    pushParams({
      status: next.statuses.length > 0 ? next.statuses.join(",") : null,
      provider: next.providers.length > 0 ? next.providers.join(",") : null,
      admin: next.isAdmin === true ? "true" : next.isAdmin === false ? "false" : null,
      page: "1",
    });
  }

  function handleDomainChange(domainId: string | null) {
    pushParams({ domain: domainId, page: "1" });
  }

  function handleCustomerChange(customerId: string | null) {
    // Clear domain/profile if they don't belong to the new customer
    const updates: Record<string, string | null> = { customer: customerId, page: "1" };
    if (customerId) {
      const domainBelongs = domains.some((d) => d.id === filters.domainId && d.customerId === customerId);
      if (filters.domainId && !domainBelongs) updates.domain = null;
      const profileBelongs = profiles.some((p) => p.id === filters.profileId && p.customerId === customerId);
      if (filters.profileId && !profileBelongs) updates.profile = null;
    }
    pushParams(updates);
  }

  function handleProfileChange(profileId: string | null) {
    pushParams({ profile: profileId, page: "1" });
  }

  function handlePageChange(newPage: number) {
    pushParams({ page: String(newPage) });
  }

  // ── Selection helpers ──────────────────────────────────────────

  const toggleSelect = useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleAll = useCallback(() => {
    setSelected((prev) =>
      prev.size === mailboxes.length
        ? new Set()
        : new Set(mailboxes.map((m) => m.id)),
    );
  }, [mailboxes]);

  // ── Action handlers ────────────────────────────────────────────

  function handleCreate(data: {
    emailAddress: string;
    password: string;
    provider: string;
    domainId: string;
    virtualProfileId: string;
  }) {
    const formData = new FormData();
    formData.set("emailAddress", data.emailAddress);
    formData.set("password", data.password);
    formData.set("provider", data.provider);
    formData.set("domainId", data.domainId);
    formData.set("virtualProfileId", data.virtualProfileId);
    const initial: ActionResult = { success: false };
    executeAction(async () => {
      const result = await createMailboxAction(initial, formData);
      if (result.success) {
        setCreatedEmail(data.emailAddress);
        router.refresh();
      }
      return result;
    });
  }

  function handleStatusChange(id: string, status: string) {
    executeAction(async () => {
      const result = await updateMailboxStatusAction(id, status);
      if (result.success) router.refresh();
      return result;
    });
  }

  function handleDelete() {
    /* v8 ignore next */
    if (!deleteTarget) return;
    executeAction(async () => {
      const result = await deleteMailboxAction(deleteTarget.id);
      if (result.success) {
        setSelected((prev) => {
          const next = new Set(prev);
          next.delete(deleteTarget.id);
          return next;
        });
        setDeleteTarget(null);
        router.refresh();
      }
      return result;
    });
  }

  function handleBulkStatus() {
    const ids = Array.from(selected);
    executeAction(async () => {
      const result = await bulkUpdateMailboxStatusAction(ids, bulkStatus);
      if (result.success) {
        setSelected(new Set());
        router.refresh();
      }
      return result;
    });
  }

  // ── Dialog reset helpers ───────────────────────────────────────

  function resetAndClose() {
    setCreatedEmail(null);
    setOpen(false);
    setFormKey((k) => k + 1);
  }

  function resetForm() {
    setCreatedEmail(null);
    setFormKey((k) => k + 1);
  }

  const totalAll = Object.values(statusCounts).reduce((a, b) => a + b, 0);

  // ── Render ─────────────────────────────────────────────────────

  return (
    <TooltipProvider>
      <div className={`space-y-4 ${isPending ? "opacity-70 pointer-events-none" : ""}`}>
        {/* Header Card */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle className="text-xl">Mailboxes</CardTitle>
              <CardDescription className="mt-1">
                Manage email accounts across all domains.
                {totalAll > 0 && (
                  <span className="ml-1 text-foreground font-medium">{totalAll} total</span>
                )}
              </CardDescription>
            </div>
            <CardAction>
              <div className="flex items-center gap-2">
                {totalAll > 0 && (
                  <ExportMenu
                    presets={presets}
                    selectedIds={Array.from(selected)}
                    filters={filters}
                    totalCount={total}
                    onAfterExport={() => setSelected(new Set())}
                  />
                )}
              <Dialog open={open} onOpenChange={(isOpen) => { setOpen(isOpen); if (!isOpen) resetForm(); }}>
                <DialogTrigger asChild>
                  <Button size="sm">
                    <IconPlus className="mr-1.5 size-4" />
                    Add Mailbox
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-lg">
                  {createdEmail ? (
                    <CreateMailboxSuccess
                      createdEmail={createdEmail}
                      onDifferentCustomer={resetForm}
                      onDifferentDomain={() => { setCreatedEmail(null); setFormKey((k) => k + 1); }}
                      onDifferentProfile={() => { setCreatedEmail(null); setFormKey((k) => k + 1); }}
                      onSameProfile={() => { setCreatedEmail(null); setFormKey((k) => k + 1); }}
                      onClose={resetAndClose}
                      hideCustomerAction={!!defaultCustomerId}
                    />
                  ) : (
                    <>
                      <DialogHeader>
                        <DialogTitle>Create New Mailbox</DialogTitle>
                        <DialogDescription>
                          Set up a new email account for outreach or communication.
                        </DialogDescription>
                      </DialogHeader>
                      <CreateMailboxForm
                        key={formKey}
                        customers={customers}
                        domains={domains}
                        profiles={profiles}
                        isPending={isActionPending}
                        onSubmit={handleCreate}
                        defaultCustomerId={defaultCustomerId}
                      />
                    </>
                  )}
                </DialogContent>
              </Dialog>
              </div>
            </CardAction>
          </CardHeader>

          {/* Filter bar */}
          {totalAll > 0 && (
            <CardContent className="pt-0">
              <MailboxFilterBar
                statusCounts={statusCounts}
                filters={{
                  statuses: filters.statuses,
                  providers: filters.providers,
                  isAdmin: filters.isAdmin,
                }}
                onFiltersChange={handleFiltersChange}
              />
            </CardContent>
          )}
        </Card>

        {/* Search + filters row */}
        {totalAll > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[200px]">
              <MailboxSearchBar
                value={localSearch}
                onChange={handleSearchChange}
              />
            </div>
            <MailboxCustomerCombobox
              customers={customers}
              value={filters.customerId || null}
              onChange={handleCustomerChange}
            />
            <MailboxDomainCombobox
              domains={filteredDomains}
              value={filters.domainId || null}
              onChange={handleDomainChange}
            />
            <MailboxProfileCombobox
              profiles={filteredProfiles.map((p) => ({ id: p.id, name: p.name }))}
              value={filters.profileId || null}
              onChange={handleProfileChange}
            />
          </div>
        )}

        {/* Bulk actions */}
        <MailboxBulkBar
          selectedCount={selected.size}
          bulkStatus={bulkStatus}
          onBulkStatusChange={setBulkStatus}
          onApply={handleBulkStatus}
          onClear={() => setSelected(new Set())}
          isPending={isActionPending}
        />

        {/* Table / Empty State */}
        {totalAll === 0 && !filters.search && !filters.domainId ? (
          <EmptyState
            icon={<IconMailOff className="size-8 text-muted-foreground" />}
            title="No mailboxes yet"
            description="Create your first mailbox to start managing email accounts for your domains."
            actionLabel="Add your first mailbox"
            onAction={() => setOpen(true)}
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
                status: null,
                provider: null,
                domain: null,
                customer: null,
                profile: null,
                page: "1",
              });
            }}
          />
        ) : (
          <>
            <MailboxTable
              mailboxes={mailboxes}
              selected={selected}
              onToggleSelect={toggleSelect}
              onToggleAll={toggleAll}
              onStatusChange={handleStatusChange}
              onDelete={setDeleteTarget}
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

      {/* Delete Confirmation */}
      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete mailbox?"
        description={`This will permanently delete ${deleteTarget?.emailAddress ?? "this mailbox"}. This action cannot be undone.`}
        onConfirm={handleDelete}
      />
    </TooltipProvider>
  );
}
