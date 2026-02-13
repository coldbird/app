"use client";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { IconSearch, IconX, IconWorld } from "@tabler/icons-react";

interface MailboxSearchBarProps {
  value: string;
  onChange: (value: string) => void;
  totalCount: number;
  filteredCount: number;
  domainFilter: string;
  onDomainFilterChange: (value: string) => void;
  domainOptions: { id: string; name: string }[];
}

/** Search input with domain filter and result count indicator */
export function MailboxSearchBar({
  value,
  onChange,
  totalCount,
  filteredCount,
  domainFilter,
  onDomainFilterChange,
  domainOptions,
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

      {/* Domain filter */}
      {domainOptions.length > 1 && (
        <Select value={domainFilter} onValueChange={onDomainFilterChange}>
          <SelectTrigger className="w-[200px]">
            <div className="flex items-center gap-2">
              <IconWorld className="size-3.5 text-muted-foreground shrink-0" />
              <SelectValue placeholder="All Domains" />
            </div>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Domains</SelectItem>
            {domainOptions.map((d) => (
              <SelectItem key={d.id} value={d.id}>
                {d.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {filteredCount !== totalCount && (
        <span className="text-xs text-muted-foreground">
          Showing {filteredCount} of {totalCount}
        </span>
      )}
    </div>
  );
}
