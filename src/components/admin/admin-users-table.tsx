"use client";

import { useState, useTransition } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { IconSearch, IconX, IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { ImpersonateButton } from "@/components/admin/impersonate-button";

export interface SerializedAdminUserRow {
  readonly id: string;
  readonly name: string | null;
  readonly email: string;
  readonly emailVerified: string | null;
  readonly createdAt: string;
  readonly onboardingCompletedAt: string | null;
  readonly phone: string | null;
  readonly phoneVerified: boolean;
  readonly whatsappConsent: boolean;
  readonly customerCount: number;
  readonly domainCount: number;
  readonly mailboxCount: number;
}

interface AdminUsersTableProps {
  readonly users: SerializedAdminUserRow[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
  readonly search: string;
}

function formatDate(date: Date | string | null): string {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function UserStatsCell({ label, count }: { readonly label: string; readonly count: number }) {
  return (
    <span className="text-sm">
      <span className="font-mono font-medium">{count}</span>
      <span className="ml-1 text-xs text-muted-foreground">{label}</span>
    </span>
  );
}

export function AdminUsersTable({
  users,
  total,
  page,
  pageSize,
  search,
}: AdminUsersTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [searchValue, setSearchValue] = useState(search);
  const [isPending, startTransition] = useTransition();

  const totalPages = Math.ceil(total / pageSize);

  function navigate(updates: Record<string, string | undefined>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value === undefined || value === "") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    }
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    navigate({ search: searchValue || undefined, page: "1" });
  }

  function handleClearSearch() {
    setSearchValue("");
    navigate({ search: undefined, page: "1" });
  }

  return (
    <div className="space-y-4">
      {/* Search bar */}
      <form onSubmit={handleSearch} className="flex items-center gap-2">
        <div className="relative flex-1 max-w-sm">
          <IconSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search by name or email…"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            className="pl-8 pr-8"
          />
          {searchValue && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <IconX className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <Button type="submit" variant="outline" size="sm">
          Search
        </Button>
      </form>

      {/* Table */}
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Email Verified</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>WhatsApp</TableHead>
              <TableHead>Onboarding</TableHead>
              <TableHead>Resources</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="py-12 text-center text-sm text-muted-foreground">
                  {search ? `No users matching "${search}".` : "No users found."}
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => (
                <TableRow key={user.id} className={isPending ? "opacity-60" : undefined}>
                  <TableCell>
                    <div className="font-medium">{user.name ?? "—"}</div>
                    <div className="text-xs text-muted-foreground">{user.email}</div>
                  </TableCell>
                  <TableCell>
                    {user.emailVerified ? (
                      <Badge variant="default" className="bg-emerald-600 hover:bg-emerald-700 text-xs">
                        Verified
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-amber-600 border-amber-400 text-xs">
                        Unverified
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {user.phone ? (
                      <div className="space-y-1">
                        <div className="text-sm font-mono">{user.phone}</div>
                        {user.phoneVerified ? (
                          <Badge variant="default" className="bg-emerald-600 hover:bg-emerald-700 text-xs">
                            Verified
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-amber-600 border-amber-400 text-xs">
                            Unverified
                          </Badge>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {user.phone ? (
                      <div className="space-y-1">
                        {user.whatsappConsent ? (
                          <Badge variant="default" className="bg-green-600 hover:bg-green-700 text-xs">
                            Opted in
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-muted-foreground text-xs">
                            Not opted in
                          </Badge>
                        )}
                        <div>
                          <a
                            href={`https://wa.me/${user.phone.replace(/\D/g, "")}`}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="text-xs text-emerald-600 hover:underline"
                          >
                            Open chat ↗
                          </a>
                        </div>
                      </div>
                    ) : (
                      <Badge variant="outline" className="text-muted-foreground text-xs">
                        Not opted in
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {user.onboardingCompletedAt ? (
                      <Badge variant="default" className="bg-blue-600 hover:bg-blue-700 text-xs">
                        Complete
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-muted-foreground text-xs">
                        Incomplete
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <UserStatsCell label="customers" count={user.customerCount} />
                      <UserStatsCell label="domains" count={user.domainCount} />
                      <UserStatsCell label="mailboxes" count={user.mailboxCount} />
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground whitespace-nowrap">
                    {formatDate(user.createdAt)}
                  </TableCell>
                  <TableCell>
                    <ImpersonateButton userId={user.id} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {total} user{total !== 1 ? "s" : ""} · page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={page <= 1}
              onClick={() => navigate({ page: String(page - 1) })}
            >
              <IconChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={page >= totalPages}
              onClick={() => navigate({ page: String(page + 1) })}
            >
              <IconChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
