"use client";

import { useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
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
  IconMail,
  IconCircleCheck,
  IconFlame,
} from "@tabler/icons-react";
import { EmptyState } from "@/components/shared";
import { AdminMailboxTable } from "./admin-mailbox-table";
import { AdminMailboxDetail } from "./admin-mailbox-detail";
import { AdminSearchBar } from "./admin-search-bar";
import { AdminStatusPills } from "./admin-status-pills";
import { toggleMailboxIsAdminAction } from "@/actions/admin.actions";
import { toast } from "sonner";
import type { AdminMailboxRow, AdminSequencerOption } from "./admin-types";

interface AdminPageClientProps {
  readonly mailboxes: AdminMailboxRow[];
  readonly sequencers: AdminSequencerOption[];
}

export function AdminPageClient({ mailboxes, sequencers }: AdminPageClientProps) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("PENDING");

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

  const selectedMailbox = useMemo(
    () => mailboxes.find((mb) => mb.id === selectedId) ?? null,
    [mailboxes, selectedId],
  );

  const handleToggleAdmin = useCallback(async (id: string, isAdmin: boolean) => {
    const result = await toggleMailboxIsAdminAction(id, isAdmin);
    if (result.success) {
      toast.success(isAdmin ? "Marked as admin" : "Removed admin status");
      router.refresh();
    } else {
      toast.error(result.error ?? "Failed to update");
    }
  }, [router]);

  // Quick stats
  const totalConfirmed = mailboxes.filter((m) => m.adminConfirmed).length;
  const totalWarming = mailboxes.filter((m) => m.status === "WARMING").length;

  if (selectedMailbox) {
    return (
      <AdminMailboxDetail
        mailbox={selectedMailbox}
        sequencers={sequencers}
        onBack={() => setSelectedId(null)}
      />
    );
  }

  return (
    <div className="space-y-6 px-4 lg:px-6">
      {/* Header card with stats strip */}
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
            {mailboxes.length > 0 && (
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <IconMail className="size-4" />
                  <span className="font-semibold text-foreground">{mailboxes.length}</span> total
                </div>
                <div className="h-4 w-px bg-border" />
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <IconCircleCheck className="size-4 text-emerald-500" />
                  <span className="font-semibold text-foreground">{totalConfirmed}</span> confirmed
                </div>
                <div className="h-4 w-px bg-border" />
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <IconFlame className="size-4 text-orange-500" />
                  <span className="font-semibold text-foreground">{totalWarming}</span> warming
                </div>
              </div>
            )}
          </div>
        </CardHeader>
        {mailboxes.length > 0 && (
          <CardContent className="py-3">
            <AdminStatusPills
              statusCounts={statusCounts}
              activeFilter={statusFilter}
              onFilterChange={setStatusFilter}
            />
          </CardContent>
        )}
      </Card>

      {/* Search */}
      {mailboxes.length > 0 && (
        <AdminSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          totalCount={mailboxes.length}
          filteredCount={filteredMailboxes.length}
        />
      )}

      {/* Content */}
      {mailboxes.length === 0 ? (
        <Card className="flex items-center justify-center py-16">
          <EmptyState
            icon={<IconMailOff className="size-10 text-muted-foreground/50" />}
            title="No mailboxes with active NS"
            description="No mailboxes found with active nameserver domains. Mailboxes will appear here once their domain nameservers are verified."
          />
        </Card>
      ) : filteredMailboxes.length === 0 ? (
        <Card className="flex items-center justify-center py-16">
          <EmptyState
            icon={<IconSearch className="size-8 text-muted-foreground/50" />}
            title="No results found"
            description="Try adjusting your search or filter criteria."
            actionLabel="Clear all filters"
            onAction={() => {
              setSearchQuery("");
              setStatusFilter("ALL");
            }}
          />
        </Card>
      ) : (
        <AdminMailboxTable
          mailboxes={filteredMailboxes}
          onSelect={setSelectedId}
          onToggleAdmin={handleToggleAdmin}
        />
      )}
    </div>
  );
}
