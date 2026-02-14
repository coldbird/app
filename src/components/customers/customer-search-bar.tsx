"use client";

import { Input } from "@/components/ui/input";
import { IconSearch, IconX } from "@tabler/icons-react";

interface CustomerSearchBarProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
}

/** Search input for customer list (name, domain, email) */
export function CustomerSearchBar({ value, onChange }: CustomerSearchBarProps) {
  return (
    <div className="relative max-w-sm">
      <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
      <Input
        placeholder="Search customers..."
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
  );
}
