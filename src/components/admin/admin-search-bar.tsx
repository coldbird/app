"use client";

import { Input } from "@/components/ui/input";
import { IconSearch } from "@tabler/icons-react";

interface AdminSearchBarProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly totalCount: number;
  readonly filteredCount: number;
}

export function AdminSearchBar({
  value,
  onChange,
  totalCount,
  filteredCount,
}: AdminSearchBarProps) {
  return (
    <div className="relative">
      <div className="pointer-events-none absolute left-3.5 top-1/2 flex size-5 -translate-y-1/2 items-center justify-center rounded bg-muted">
        <IconSearch className="size-3.5 text-muted-foreground" />
      </div>
      <Input
        placeholder={`Search ${totalCount} mailboxes by email, domain, or name...`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="pl-11 h-10"
      />
      {value && filteredCount !== totalCount && (
        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
          {filteredCount} of {totalCount}
        </span>
      )}
    </div>
  );
}
