"use client";

import { useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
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
import { toast } from "sonner";
import { useServerAction } from "@/hooks/use-server-action";
import { ConfirmDeleteDialog, EmptyState } from "@/components/shared";
import { MailboxStatusPills } from "./mailbox-status-pills";
import { MailboxSearchBar } from "./mailbox-search-bar";
import { MailboxBulkBar } from "./mailbox-bulk-bar";
import { MailboxTable } from "./mailbox-table";
import { CreateMailboxForm } from "./create-mailbox-form";
import { CreateMailboxSuccess } from "./create-mailbox-success";
import {
  createMailboxAction,
  deleteMailboxAction,
  updateMailboxStatusAction,
  bulkUpdateMailboxStatusAction,
} from "@/actions/mailbox.actions";
import type { ActionResult, MailboxRow, CustomerOption, DomainOption, ProfileOption } from "@/types";

export function MailboxListClient({
  mailboxes,
  customers,
  domains,
  profiles,
  defaultCustomerId,
}: {
  mailboxes: MailboxRow[];
  customers: CustomerOption[];
  domains: DomainOption[];
  profiles: ProfileOption[];
  /** When set, pre-selects and locks the customer (hides customer dropdown). */
  defaultCustomerId?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState("ACTIVE");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [domainFilter, setDomainFilter] = useState("ALL");
  const [deleteTarget, setDeleteTarget] = useState<MailboxRow | null>(null);
  const [createdEmail, setCreatedEmail] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);

  const { execute: executeAction, isPending } = useServerAction({ successMessage: "Done." });

  // ── Derived State ──────────────────────────────────────────────

  const filteredMailboxes = useMemo(() => {
    return mailboxes.filter((mb) => {
      const matchSearch =
        !searchQuery ||
        mb.emailAddress.toLowerCase().includes(searchQuery.toLowerCase()) ||
        mb.domain.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        `${mb.virtualProfile.firstName} ${mb.virtualProfile.lastName}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase());
      const matchStatus = statusFilter === "ALL" || mb.status === statusFilter;
      const matchDomain = domainFilter === "ALL" || mb.domainId === domainFilter;
      return matchSearch && matchStatus && matchDomain;
    });
  }, [mailboxes, searchQuery, statusFilter, domainFilter]);

  // Unique domains that actually have mailboxes
  const domainOptions = useMemo(() => {
    const seen = new Map<string, string>();
    mailboxes.forEach((mb) => {
      if (!seen.has(mb.domainId)) seen.set(mb.domainId, mb.domain.name);
    });
    return Array.from(seen.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [mailboxes]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    mailboxes.forEach((mb) => {
      counts[mb.status] = (counts[mb.status] || 0) + 1;
    });
    return counts;
  }, [mailboxes]);

  // ── Selection Helpers ──────────────────────────────────────────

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
      prev.size === filteredMailboxes.length
        ? new Set()
        : new Set(filteredMailboxes.map((m) => m.id)),
    );
  }, [filteredMailboxes]);

  // ── Action Handlers ────────────────────────────────────────────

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
      }
      return result;
    });
  }

  function handleStatusChange(id: string, status: string) {
    executeAction(() => updateMailboxStatusAction(id, status));
  }

  function handleDelete() {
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
      }
      return result;
    });
  }

  function handleBulkStatus() {
    const ids = Array.from(selected);
    executeAction(async () => {
      const result = await bulkUpdateMailboxStatusAction(ids, bulkStatus);
      if (result.success) setSelected(new Set());
      return result;
    });
  }

  // ── Dialog Reset Helpers ───────────────────────────────────────

  function resetAndClose() {
    setCreatedEmail(null);
    setOpen(false);
    setFormKey((k) => k + 1);
  }

  function resetForm() {
    setCreatedEmail(null);
    setFormKey((k) => k + 1);
  }

  // ── Render ─────────────────────────────────────────────────────

  return (
    <TooltipProvider>
      <div className="space-y-4">
        {/* Header Card */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle className="text-xl">Mailboxes</CardTitle>
              <CardDescription className="mt-1">
                Manage email accounts across all domains.
                {mailboxes.length > 0 && (
                  <span className="ml-1 text-foreground font-medium">{mailboxes.length} total</span>
                )}
              </CardDescription>
            </div>
            <CardAction>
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
                        isPending={isPending}
                        onSubmit={handleCreate}
                        defaultCustomerId={defaultCustomerId}
                      />
                    </>
                  )}
                </DialogContent>
              </Dialog>
            </CardAction>
          </CardHeader>

          {/* Status summary pills */}
          {mailboxes.length > 0 && (
            <CardContent className="pt-0">
              <MailboxStatusPills
                statusCounts={statusCounts}
                activeFilter={statusFilter}
                onFilterChange={setStatusFilter}
              />
            </CardContent>
          )}
        </Card>

        {/* Search + Domain Filter */}
        {mailboxes.length > 0 && (
          <MailboxSearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            totalCount={mailboxes.length}
            filteredCount={filteredMailboxes.length}
            domainFilter={domainFilter}
            onDomainFilterChange={setDomainFilter}
            domainOptions={domainOptions}
          />
        )}

        {/* Bulk Actions */}
        <MailboxBulkBar
          selectedCount={selected.size}
          bulkStatus={bulkStatus}
          onBulkStatusChange={setBulkStatus}
          onApply={handleBulkStatus}
          onClear={() => setSelected(new Set())}
          isPending={isPending}
        />

        {/* Table / Empty State */}
        {mailboxes.length === 0 ? (
          <EmptyState
            icon={<IconMailOff className="size-8 text-muted-foreground" />}
            title="No mailboxes yet"
            description="Create your first mailbox to start managing email accounts for your domains."
            actionLabel="Add your first mailbox"
            onAction={() => setOpen(true)}
          />
        ) : filteredMailboxes.length === 0 ? (
          <EmptyState
            icon={<IconSearch className="size-6 text-muted-foreground" />}
            title="No results found"
            description="Try adjusting your search or filter criteria."
            actionLabel="Clear all filters"
            onAction={() => { setSearchQuery(""); setStatusFilter("ALL"); setDomainFilter("ALL"); }}
          />
        ) : (
          <MailboxTable
            mailboxes={filteredMailboxes}
            selected={selected}
            onToggleSelect={toggleSelect}
            onToggleAll={toggleAll}
            onStatusChange={handleStatusChange}
            onDelete={setDeleteTarget}
          />
        )}
      </div>

      {/* Delete Confirmation */}
      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete mailbox?"
        description={`This will permanently delete ${deleteTarget?.emailAddress ?? "this mailbox"}. This action cannot be undone.`}
        onConfirm={handleDelete}
      />
    </TooltipProvider>
  );
}
