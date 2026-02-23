"use client";

import { useState, useMemo, useCallback } from "react";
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
import { TooltipProvider } from "@/components/ui/tooltip";
import { Input } from "@/components/ui/input";
import { IconPlus, IconMailOff, IconSearch, IconX } from "@tabler/icons-react";
import { useServerAction } from "@/hooks/use-server-action";
import { ConfirmDeleteDialog, EmptyState } from "@/components/shared";
import { MailboxStatusPills } from "./mailbox-status-pills";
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

interface MailboxListEmbeddedProps {
  readonly mailboxes: MailboxRow[];
  readonly customers: CustomerOption[];
  readonly domains: DomainOption[];
  readonly profiles: ProfileOption[];
  readonly defaultCustomerId?: string;
}

/**
 * Embedded mailbox list with client-side filtering.
 * Used in customer detail and other contexts where URL-synced pagination is not needed.
 */
export function MailboxListEmbedded({
  mailboxes,
  customers,
  domains,
  profiles,
  defaultCustomerId,
}: MailboxListEmbeddedProps) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState("ACTIVE");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [deleteTarget, setDeleteTarget] = useState<MailboxRow | null>(null);
  const [createdEmail, setCreatedEmail] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);

  const { execute: executeAction, isPending } = useServerAction({ successMessage: "Done." });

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
      return matchSearch && matchStatus;
    });
  }, [mailboxes, searchQuery, statusFilter]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    mailboxes.forEach((mb) => {
      counts[mb.status] = (counts[mb.status] || 0) + 1;
    });
    return counts;
  }, [mailboxes]);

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
      if (result.success) setCreatedEmail(data.emailAddress);
      return result;
    });
  }

  function handleStatusChange(id: string, status: string) {
    executeAction(() => updateMailboxStatusAction(id, status));
  }

  function handleDelete() {
    /* v8 ignore next */
    if (!deleteTarget) return;
    executeAction(async () => {
      const result = await deleteMailboxAction(deleteTarget.id);
      /* v8 ignore next */
      if (result.success) {
        setSelected((prev) => { const next = new Set(prev); next.delete(deleteTarget.id); return next; });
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

  function resetAndClose() { setCreatedEmail(null); setOpen(false); setFormKey((k) => k + 1); }
  function resetForm() { setCreatedEmail(null); setFormKey((k) => k + 1); }

  return (
    <TooltipProvider>
      <div className="space-y-4">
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

        {mailboxes.length > 0 && (
          <div className="relative max-w-sm">
            <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Search mailboxes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <IconX className="size-3.5" />
              </button>
            )}
          </div>
        )}

        <MailboxBulkBar
          selectedCount={selected.size}
          bulkStatus={bulkStatus}
          onBulkStatusChange={setBulkStatus}
          onApply={handleBulkStatus}
          onClear={() => setSelected(new Set())}
          isPending={isPending}
        />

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
            onAction={() => { setSearchQuery(""); setStatusFilter("ALL"); }}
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
