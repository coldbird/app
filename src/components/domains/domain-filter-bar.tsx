"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconX } from "@tabler/icons-react";
import {
  NS_STATUS_CONFIG,
  NS_STATUS_OPTIONS,
  DNS_STATUS_CONFIG,
  DNS_STATUS_OPTIONS,
} from "@/lib/ui-constants";

export interface DomainFilters {
  readonly nsStatuses: readonly string[];
  readonly dnsStatuses: readonly string[];
  readonly spfConfigured?: boolean;
  readonly dkimConfigured?: boolean;
  readonly dmarcConfigured?: boolean;
}

interface DomainFilterBarProps {
  readonly nsStatusCounts: Record<string, number>;
  readonly dnsStatusCounts: Record<string, number>;
  readonly filters: Pick<DomainFilters, "nsStatuses" | "dnsStatuses">;
  readonly onFiltersChange: (filters: Pick<DomainFilters, "nsStatuses" | "dnsStatuses">) => void;
}

function toggleInArray(arr: readonly string[], value: string): string[] {
  return arr.includes(value)
    ? arr.filter((v) => v !== value)
    : [...arr, value];
}

const hasAnyFilter = (f: Pick<DomainFilters, "nsStatuses" | "dnsStatuses">): boolean =>
  f.nsStatuses.length > 0 || f.dnsStatuses.length > 0;

export function DomainFilterBar({ nsStatusCounts, dnsStatusCounts, filters, onFiltersChange }: DomainFilterBarProps) {
  const totalNs = Object.values(nsStatusCounts).reduce((a, b) => a + b, 0);
  const totalDns = Object.values(dnsStatusCounts).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-3">
      {/* NS Status row */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs font-medium text-muted-foreground">NS Status</span>
        <button
          type="button"
          onClick={() => onFiltersChange({ ...filters, nsStatuses: [] })}
          className="transition-transform active:scale-95"
        >
          <Badge
            variant={filters.nsStatuses.length === 0 ? "default" : "outline"}
            className="cursor-pointer px-3 py-1 text-xs font-medium"
          >
            All ({totalNs})
          </Badge>
        </button>
        {NS_STATUS_OPTIONS.map((status) => {
          const config = NS_STATUS_CONFIG[status];
          const count = nsStatusCounts[status] ?? 0;
          const active = filters.nsStatuses.includes(status);
          return (
            <button
              type="button"
              key={status}
              onClick={() =>
                onFiltersChange({ ...filters, nsStatuses: toggleInArray(filters.nsStatuses, status) })
              }
              className="transition-transform active:scale-95"
            >
              <Badge
                variant={active ? "default" : "outline"}
                className={`cursor-pointer px-3 py-1 text-xs font-medium ${!active ? /* v8 ignore next */ config?.bg ?? "" : ""}`}
              >
                {/* v8 ignore next */}
                {config?.label ?? status} ({count})
              </Badge>
            </button>
          );
        })}
      </div>

      {/* DNS Status row */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs font-medium text-muted-foreground">DNS Status</span>
        <button
          type="button"
          onClick={() => onFiltersChange({ ...filters, dnsStatuses: [] })}
          className="transition-transform active:scale-95"
        >
          <Badge
            variant={filters.dnsStatuses.length === 0 ? "default" : "outline"}
            className="cursor-pointer px-3 py-1 text-xs font-medium"
          >
            All ({totalDns})
          </Badge>
        </button>
        {DNS_STATUS_OPTIONS.map((status) => {
          const config = DNS_STATUS_CONFIG[status];
          const count = dnsStatusCounts[status] ?? 0;
          const active = filters.dnsStatuses.includes(status);
          return (
            <button
              type="button"
              key={status}
              onClick={() =>
                onFiltersChange({ ...filters, dnsStatuses: toggleInArray(filters.dnsStatuses, status) })
              }
              className="transition-transform active:scale-95"
            >
              <Badge
                variant={active ? "default" : "outline"}
                className={`cursor-pointer px-3 py-1 text-xs font-medium ${!active ? /* v8 ignore next */ config?.bg ?? "" : ""}`}
              >
                {/* v8 ignore next */}
                {config?.label ?? status} ({count})
              </Badge>
            </button>
          );
        })}

        {/* Clear all */}
        {hasAnyFilter(filters) && (
          <>
            <span className="mx-1 h-4 w-px bg-border" />
            <Button
              variant="ghost"
              size="sm"
              className="h-6 gap-1 px-2 text-xs text-muted-foreground"
              onClick={() => onFiltersChange({ nsStatuses: [], dnsStatuses: [] })}
            >
              <IconX className="size-3" />
              Clear filters
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
