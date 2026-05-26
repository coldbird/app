"use client";

import { useState, useEffect, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  IconSearch,
  IconX,
  IconChevronLeft,
  IconChevronRight,
  IconFlame,
} from "@tabler/icons-react";
import { getEmails } from "@/actions/reply.actions";
import { searchMailboxEmails } from "@/actions/reply-mail.actions";
import type { EmailHeader } from "@/types/reply.types";
import { EmailListItem } from "./email-list-item";

interface Props {
  readonly mailboxId: string;
  readonly folder: string;
  readonly selectedMessageId: string | null;
  readonly onSelectEmail: (uid: number, messageId: string) => void;
  readonly searchQuery: string;
  readonly onSearchChange: (query: string) => void;
  readonly refreshKey: number;
  readonly hideWarmup: boolean;
  readonly onHideWarmupChange: (hidden: boolean) => void;
}

export function EmailList({
  mailboxId,
  folder,
  selectedMessageId,
  onSelectEmail,
  searchQuery,
  onSearchChange,
  refreshKey,
  hideWarmup,
  onHideWarmupChange,
}: Props) {
  const [emails, setEmails] = useState<EmailHeader[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isSearching, setIsSearching] = useState(!!searchQuery);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const pageSize = 25;

  // Reset page when folder or hideWarmup changes (React recommended "previous value" pattern)
  const [prevFolder, setPrevFolder] = useState(folder);
  const [prevHideWarmup, setPrevHideWarmup] = useState(hideWarmup);
  if (prevFolder !== folder) {
    setPrevFolder(folder);
    setPage(1);
    setIsSearching(false);
  }
  if (prevHideWarmup !== hideWarmup) {
    setPrevHideWarmup(hideWarmup);
    setPage(1);
  }

  // Fetch emails when folder, page, hideWarmup, or refreshKey changes
  useEffect(() => {
    if (isSearching) return;
    let active = true;
    const fetchKey = `${mailboxId}:${folder}:${page}:${hideWarmup}`;
    const isBackground = loadedKey === fetchKey;
    async function fetchData() {
      if (!isBackground) setLoading(true);
      const result = await getEmails({ mailboxId, folder, page, pageSize, hideWarmup });
      if (!active) return;
      if (result.success && result.data) {
        setEmails([...result.data.emails]);
        setTotal(result.data.filteredTotal !== null && result.data.filteredTotal !== undefined ? result.data.filteredTotal : result.data.total);
        setTotalPages(result.data.totalPages);
      }
      setLoadedKey(fetchKey);
      setLoading(false);
    }
    void fetchData();
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- loadedKey is read-only here; including it would cause infinite loops
  }, [mailboxId, folder, page, isSearching, refreshKey, hideWarmup]);

  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim()) {
      setIsSearching(false);
      return;
    }
    setLoading(true);
    setIsSearching(true);
    const result = await searchMailboxEmails({
      mailboxId,
      folder,
      query: searchQuery.trim(),
    });
    if (result.success && result.data) {
      setEmails([...result.data]);
      setTotal(result.data.length);
      setTotalPages(1);
    }
    setLoading(false);
  }, [mailboxId, folder, searchQuery]);

  function clearSearch() {
    onSearchChange("");
    setIsSearching(false);
    setPage(1);
  }

  return (
    <div className="flex h-full flex-col">
      {/* Search bar */}
      <div className="flex gap-2 border-b p-2">
        <div className="relative flex-1">
          <IconSearch className="text-muted-foreground absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2" />
          <Input
            placeholder="Search emails..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="h-8 pl-8 text-sm"
          />
        </div>
        {isSearching && (
          <Button variant="ghost" size="sm" onClick={clearSearch} className="h-8 px-2">
            <IconX className="size-3.5" />
          </Button>
        )}
      </div>

      {/* Warmup filter toggle */}
      <div className="flex items-center justify-between border-b px-3 py-1.5">
        <div className="flex items-center gap-1.5">
          <IconFlame className="text-muted-foreground size-3.5" />
          <Label htmlFor="warmup-toggle" className="text-muted-foreground cursor-pointer text-xs">
            Hide warmup
          </Label>
        </div>
        <Switch
          id="warmup-toggle"
          checked={hideWarmup}
          onCheckedChange={onHideWarmupChange}
          className="scale-75"
        />
      </div>

      {/* Email list */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex flex-col">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex gap-3 border-b p-3">
                <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
                <div className="flex flex-1 flex-col gap-1">
                  <Skeleton className="h-3.5 w-2/3" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-2.5 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : emails.length === 0 ? (
          <div className="text-muted-foreground flex flex-col items-center justify-center gap-2 py-12 text-sm">
            <p>No emails found.</p>
          </div>
        ) : (
          emails.map((email) => (
            <EmailListItem
              key={email.messageId || email.uid}
              email={email}
              isSelected={selectedMessageId === email.messageId}
              onSelect={() => onSelectEmail(email.uid, email.messageId)}
            />
          ))
        )}
      </div>

      {/* Pagination */}
      {!isSearching && totalPages > 1 && (
        <div className="flex items-center justify-between border-t px-3 py-2">
          <span className="text-muted-foreground text-xs">{total} emails</span>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="h-7 px-2"
            >
              <IconChevronLeft className="size-3.5" />
            </Button>
            <span className="text-xs">
              {page} / {totalPages}
            </span>
            <Button
              variant="ghost"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="h-7 px-2"
            >
              <IconChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
