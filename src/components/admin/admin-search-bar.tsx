"use client";

import { Input } from "@/components/ui/input";
import { IconSearch } from "@tabler/icons-react";

interface AdminSearchBarProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
}

export function AdminSearchBar({
  value,
  onChange,
}: AdminSearchBarProps) {
  return (
    <div className="relative">
      <div className="pointer-events-none absolute left-3.5 top-1/2 flex size-5 -translate-y-1/2 items-center justify-center rounded bg-muted">
        <IconSearch className="size-3.5 text-muted-foreground" />
      </div>
      <Input
        placeholder="Search mailboxes by email, domain, or name..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="pl-11 h-10"
      />
    </div>
  );
}
