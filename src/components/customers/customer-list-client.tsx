"use client";

import { useState, useCallback, useRef, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { errorFallback } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { IconPlus, IconTrash, IconCircleCheck, IconLoader2, IconEye } from "@tabler/icons-react";
import { useServerAction } from "@/hooks/use-server-action";
import { PageHeader, EmptyState, ConfirmDeleteDialog, SubmitButton, Pagination } from "@/components/shared";
import { CustomerFilterBar, type CustomerFilters } from "./customer-filter-bar";
import { CustomerSearchBar } from "./customer-search-bar";
import { createCustomerAction, deleteCustomerAction } from "@/actions/customer.actions";
import { validateDomainExistsAction } from "@/actions/domain-validation.actions";
import { CUSTOMER_STATUS_CONFIG } from "@/lib/ui-constants";
import type { ActionResult, CustomerRow } from "@/types";

type DomainStatus = "idle" | "checking" | "valid" | "invalid";

interface CustomerListClientProps {
  readonly customers: CustomerRow[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
  readonly statusCounts: Record<string, number>;
  readonly filters: {
    readonly statuses: readonly string[];
    readonly search: string;
  };
}

export function CustomerListClient({
  customers,
  total,
  page,
  pageSize,
  statusCounts,
  filters,
}: CustomerListClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // ── Dialog & domain validation state ─────────────────────────
  const [open, setOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CustomerRow | null>(null);
  const [domain, setDomain] = useState("");
  const [domainStatus, setDomainStatus] = useState<DomainStatus>("idle");
  const [domainError, setDomainError] = useState("");
  const domainDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Debounced search ─────────────────────────────────────────
  const [searchKey, setSearchKey] = useState(filters.search);
  const [localSearch, setLocalSearch] = useState(filters.search);
  if (searchKey !== filters.search) {
    setSearchKey(filters.search);
    setLocalSearch(filters.search);
  }
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { execute: executeCreate, isPending: creating } = useServerAction({
    successMessage: "Customer created successfully.",
    onSuccess: () => { setOpen(false); setDomain(""); setDomainStatus("idle"); setDomainError(""); },
  });

  const { execute: executeDelete } = useServerAction({
    successMessage: "Customer deleted.",
    onSuccess: () => setDeleteTarget(null),
  });

  // ── Domain validation (debounced) ───────────────────────────
  function handleDomainInputChange(value: string) {
    setDomain(value);
    if (!value.trim()) {
      setDomainStatus("idle");
      setDomainError("");
      return;
    }
    setDomainStatus("checking");
    setDomainError("");
    /* v8 ignore next -- clearTimeout only runs when pending debounce exists */
    if (domainDebounceRef.current) clearTimeout(domainDebounceRef.current);
    domainDebounceRef.current = setTimeout(async () => {
      const result = await validateDomainExistsAction(value);
      /* v8 ignore next -- false branch only when action returns no data */
      const isValid = result.success && result.data ? result.data.valid : false;
      if (isValid) {
        setDomainStatus("valid");
        setDomainError("");
      } else {
        setDomainStatus("invalid");
        setDomainError(errorFallback(result.error, "Domain not found."));
      }
    }, 600);
  }

  function handleDialogChange(isOpen: boolean) {
    setOpen(isOpen);
    if (!isOpen) { setDomain(""); setDomainStatus("idle"); setDomainError(""); }
  }

  function handleCreate(formData: FormData) {
    const initial: ActionResult = { success: false };
    executeCreate(() => createCustomerAction(initial, formData));
  }

  // ── URL param sync ─────────────────────────────────────────────
  const pushParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, val] of Object.entries(updates)) {
        if (val === null || val === "") params.delete(key);
        else params.set(key, val);
      }
      startTransition(() => {
        router.push(`/dashboard/customers?${params.toString()}`);
      });
    },
    [router, searchParams, startTransition],
  );

  function handleSearchChange(value: string) {
    setLocalSearch(value);
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      pushParams({ search: value ? value : null, page: "1" });
    }, 300);
  }

  function handleFiltersChange(next: CustomerFilters) {
    pushParams({
      status: next.statuses.length > 0 ? next.statuses.join(",") : null,
      page: "1",
    });
  }

  function handlePageChange(newPage: number) {
    pushParams({ page: String(newPage) });
  }

  // ── Derived state ──────────────────────────────────────────────
  const hasFilters = filters.statuses.length > 0 || filters.search.length > 0;
  const showEmpty = customers.length === 0 && !hasFilters;
  const showNoResults = customers.length === 0 && hasFilters;

  return (
    <>
      <PageHeader title="Customers" description="Manage your cold email marketing customers.">
        <Dialog open={open} onOpenChange={handleDialogChange}>
          <DialogTrigger asChild>
            <Button><IconPlus className="mr-2 size-4" />Add Customer</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Customer</DialogTitle></DialogHeader>
            <form action={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" name="name" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="primaryDomain">Primary Domain <span className="text-destructive">*</span></Label>
                <div className="relative">
                  <Input
                    id="primaryDomain"
                    name="primaryDomain"
                    placeholder="e.g. example.com"
                    required
                    value={domain}
                    onChange={(e) => handleDomainInputChange(e.target.value)}
                    className={domainStatus === "invalid" ? "border-destructive pr-9" : domainStatus === "valid" ? "border-green-500 pr-9" : ""}
                  />
                  {domainStatus === "checking" && (
                    <IconLoader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
                  )}
                  {domainStatus === "valid" && (
                    <IconCircleCheck className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-green-500" />
                  )}
                </div>
                {domainStatus === "invalid" && <p className="text-sm text-destructive">{domainError}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea id="notes" name="notes" rows={3} />
              </div>
              <SubmitButton isPending={creating} disabled={domainStatus !== "valid"} fullWidth>
                Create Customer
              </SubmitButton>
            </form>
          </DialogContent>
        </Dialog>
      </PageHeader>

      <div className="px-4 lg:px-6">
        {showEmpty ? (
          <EmptyState
            icon={<IconPlus className="size-8 text-muted-foreground" />}
            title="No customers yet"
            description="Add your first customer to get started."
            actionLabel="Add your first customer"
            onAction={() => setOpen(true)}
          />
        ) : (
          <div className={`space-y-4 ${isPending ? "opacity-70 pointer-events-none" : ""}`}>
            {/* Filter bar + search */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <CustomerFilterBar
                statusCounts={statusCounts}
                filters={{ statuses: filters.statuses }}
                onFiltersChange={handleFiltersChange}
              />
              <CustomerSearchBar value={localSearch} onChange={handleSearchChange} />
            </div>

            {showNoResults ? (
              <div className="py-12 text-center text-muted-foreground">
                No customers match your filters.
              </div>
            ) : (
              <>
                <CustomerTable
                  customers={customers}
                  onDelete={setDeleteTarget}
                />
                <Pagination
                  page={page}
                  pageSize={pageSize}
                  total={total}
                  onPageChange={handlePageChange}
                />
              </>
            )}
          </div>
        )}
      </div>

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(isOpen) => !isOpen && setDeleteTarget(null)}
        title="Delete customer?"
        description={`This will permanently delete ${deleteTarget && deleteTarget.name ? deleteTarget.name : "this customer"} and all associated data. This action cannot be undone.`}
        onConfirm={() => deleteTarget && executeDelete(() => deleteCustomerAction(deleteTarget.id))}
      />
    </>
  );
}

// ── Extracted table component (keeps list-client under 150 lines when split) ────

function CustomerTable({
  customers,
  onDelete,
}: {
  readonly customers: CustomerRow[];
  readonly onDelete: (c: CustomerRow) => void;
}) {
  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Primary Domain</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-center">Domains</TableHead>
            <TableHead className="text-center">Mailboxes</TableHead>
            <TableHead className="text-center">Profiles</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {customers.map((customer) => {
            const mailboxCount = customer.domains.reduce((sum, d) => sum + d._count.mailboxes, 0);
            const hasChildren = customer._count.domains > 0 || mailboxCount > 0 || customer._count.virtualProfiles > 0;
            const statusConfig = CUSTOMER_STATUS_CONFIG[customer.status];
            /* v8 ignore next 2 -- statusConfig always defined for known status values */
            const statusBg = statusConfig ? statusConfig.bg : "";
            const statusLabel = statusConfig ? statusConfig.label : customer.status;
            return (
              <TableRow key={customer.id}>
                <TableCell>
                  <Link href={`/dashboard/customers/${customer.id}`} className="font-medium hover:underline">
                    {customer.name}
                  </Link>
                </TableCell>
                <TableCell className="text-muted-foreground">{customer.primaryDomain ? customer.primaryDomain : "—"}</TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={statusBg}
                  >
                    {statusLabel}
                  </Badge>
                </TableCell>
                <TableCell className="text-center">{customer._count.domains}</TableCell>
                <TableCell className="text-center">{mailboxCount}</TableCell>
                <TableCell className="text-center">{customer._count.virtualProfiles}</TableCell>
                <TableCell className="text-right">
                  {hasChildren ? (
                    <Button variant="ghost" size="icon" asChild>
                      <Link href={`/dashboard/customers/${customer.id}`}><IconEye className="size-4" /></Link>
                    </Button>
                  ) : (
                    <Button variant="ghost" size="icon" onClick={() => onDelete(customer)}>
                      <IconTrash className="size-4" />
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
