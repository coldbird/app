"use client";

import { Input } from "@/components/ui/input";
import { IconSearch, IconX } from "@tabler/icons-react";

interface MailboxSearchBarProps {
  value: string;
  onChange: (value: string) => void;
  totalCount: number;
  filteredCount: number;
}

/** Search input with result count indicator */
export function MailboxSearchBar({
  value,
  onChange,
  totalCount,
  filteredCount,
}: MailboxSearchBarProps) {
  return (
    <div className="flex items-center gap-3">
      <div className="relative flex-1 max-w-sm">
        <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          placeholder="Search mailboxes..."
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="pl-9"
        />
        {value && (
          <button
            onClick={() => onChange("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <IconX className="size-3.5" />
          </button>
        )}
      </div>
      {filteredCount !== totalCount && (
        <span className="text-xs text-muted-foreground">
          Showing {filteredCount} of {totalCount}
        </span>
      )}
    </div>
  );
}
