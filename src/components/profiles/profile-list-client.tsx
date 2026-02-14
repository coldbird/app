"use client";

import { useState, useCallback, useTransition, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardAction,
} from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { IconPlus, IconTrash, IconEye, IconEdit, IconSearch } from "@tabler/icons-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useServerAction } from "@/hooks/use-server-action";
import { EmptyState, ConfirmDeleteDialog, Pagination } from "@/components/shared";
import { deleteVirtualProfileAction } from "@/actions/virtual-profile.actions";
import { getInitials } from "@/lib/utils";
import { CreateProfileDialog } from "./create-profile-dialog";
import { EditProfileDialog } from "./edit-profile-dialog";
import { ProfileFilterBar, type ProfileFilters } from "./profile-filter-bar";
import { ProfileSearchBar } from "./profile-search-bar";
import { ProfileCustomerCombobox } from "./profile-customer-combobox";
import type { ProfileRow, CustomerOption } from "@/types/ui.types";

interface ProfileListClientProps {
  readonly profiles: ProfileRow[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
  readonly genderCounts: Record<string, number>;
  readonly filters: {
    readonly genders: readonly string[];
    readonly search: string;
    readonly customerId: string;
  };
  readonly customers: CustomerOption[];
}

export function ProfileListClient({
  profiles,
  total,
  page,
  pageSize,
  genderCounts,
  filters,
  customers,
}: ProfileListClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // ── Local state ──────────────────────────────────────────────
  const [open, setOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<ProfileRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProfileRow | null>(null);

  // Debounced search
  const [searchKey, setSearchKey] = useState(filters.search);
  const [localSearch, setLocalSearch] = useState(filters.search);
  if (searchKey !== filters.search) {
    setSearchKey(filters.search);
    setLocalSearch(filters.search);
  }
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { execute: executeDelete } = useServerAction({
    successMessage: "Profile deleted.",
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
        router.push(`/dashboard/profiles?${params.toString()}`);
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

  function handleFiltersChange(next: ProfileFilters) {
    pushParams({
      gender: next.genders.length > 0 ? next.genders.join(",") : null,
      page: "1",
    });
  }

  function handleCustomerChange(customerId: string | null) {
    pushParams({ customer: customerId, page: "1" });
  }

  function handlePageChange(newPage: number) {
    pushParams({ page: String(newPage) });
  }

  const totalAll = Object.values(genderCounts).reduce((a, b) => a + b, 0);

  return (
    <>
      <CreateProfileDialog
        open={open}
        onOpenChange={setOpen}
        customers={customers}
      />

      <div className={`space-y-4 ${isPending ? "opacity-70 pointer-events-none" : ""}`}>
        {/* Header Card */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle className="text-xl">Virtual Profiles</CardTitle>
              <CardDescription className="mt-1">
                Manage personas used for mailbox identities.
                {totalAll > 0 && (
                  <span className="ml-1 text-foreground font-medium">{totalAll} total</span>
                )}
              </CardDescription>
            </div>
            <CardAction>
              <Button onClick={() => setOpen(true)}>
                <IconPlus className="mr-2 size-4" />
                Add Profile
              </Button>
            </CardAction>
          </CardHeader>

          {/* Filter bar */}
          {totalAll > 0 && (
            <CardContent className="pt-0">
              <ProfileFilterBar
                genderCounts={genderCounts}
                filters={{ genders: filters.genders }}
                onFiltersChange={handleFiltersChange}
              />
            </CardContent>
          )}
        </Card>

        {/* Search + filters row */}
        {totalAll > 0 && (
          <div className="flex flex-wrap items-center gap-3 px-4 lg:px-6">
            <div className="flex-1 min-w-[200px]">
              <ProfileSearchBar
                value={localSearch}
                onChange={handleSearchChange}
              />
            </div>
            <ProfileCustomerCombobox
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
              title="No virtual profiles yet"
              description="Create your first profile to assign to mailboxes."
              actionLabel="Add your first profile"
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
                  gender: null,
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
                      <TableHead>Name</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Gender</TableHead>
                      <TableHead>Age</TableHead>
                      <TableHead className="text-center">Mailboxes</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {profiles.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="size-8">
                              <AvatarImage src={p.photoUrl ?? undefined} />
                              <AvatarFallback className="text-xs">
                                {getInitials(`${p.firstName} ${p.lastName}`)}
                              </AvatarFallback>
                            </Avatar>
                            <span className="font-medium">{p.firstName} {p.lastName}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          <Link href={`/dashboard/customers/${p.customer.id}`} className="hover:underline">
                            {p.customer.name}
                          </Link>
                        </TableCell>
                        <TableCell>
                          {p.gender ? <Badge variant="outline">{p.gender}</Badge> : <span className="text-muted-foreground">—</span>}
                        </TableCell>
                        <TableCell className="text-muted-foreground">{p.age ?? "—"}</TableCell>
                        <TableCell className="text-center">{p._count.mailboxes}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="icon" onClick={() => setEditTarget(p)}>
                              <IconEdit className="size-4" />
                            </Button>
                            {p._count.mailboxes > 0 ? (
                              <Button variant="ghost" size="icon" asChild>
                                <Link href={`/dashboard/customers/${p.customerId}`}>
                                  <IconEye className="size-4" />
                                </Link>
                              </Button>
                            ) : (
                              <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(p)}>
                                <IconTrash className="size-4" />
                              </Button>
                            )}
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

      {editTarget && (
        <EditProfileDialog
          open={!!editTarget}
          onOpenChange={(o) => { if (!o) setEditTarget(null); }}
          profile={editTarget}
        />
      )}

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(o) => { if (!o) setDeleteTarget(null); }}
        title="Delete profile?"
        description={deleteTarget ? `This will delete ${deleteTarget.firstName} ${deleteTarget.lastName}. Mailboxes using this profile will be affected.` : ""}
        onConfirm={() => { if (deleteTarget) executeDelete(() => deleteVirtualProfileAction(deleteTarget.id)); }}
      />
    </>
  );
}
