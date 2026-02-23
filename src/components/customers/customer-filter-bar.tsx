"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconX } from "@tabler/icons-react";
import {
  CUSTOMER_STATUS_CONFIG,
  CUSTOMER_STATUS_VALUES,
} from "@/lib/ui-constants";

export interface CustomerFilters {
  readonly statuses: readonly string[];
}

interface CustomerFilterBarProps {
  readonly statusCounts: Record<string, number>;
  readonly filters: CustomerFilters;
  readonly onFiltersChange: (filters: CustomerFilters) => void;
}

function toggleInArray(arr: readonly string[], value: string): string[] {
  return arr.includes(value)
    ? arr.filter((v) => v !== value)
    : [...arr, value];
}

export function CustomerFilterBar({ statusCounts, filters, onFiltersChange }: CustomerFilterBarProps) {
  const totalAll = Object.values(statusCounts).reduce((a, b) => a + b, 0);

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-xs font-medium text-muted-foreground">Status</span>
      <button
        type="button"
        onClick={() => onFiltersChange({ statuses: [] })}
        className="transition-transform active:scale-95"
      >
        <Badge
          variant={filters.statuses.length === 0 ? "default" : "outline"}
          className="cursor-pointer px-3 py-1 text-xs font-medium"
        >
          All ({totalAll})
        </Badge>
      </button>
      {CUSTOMER_STATUS_VALUES.map((status) => {
        const config = CUSTOMER_STATUS_CONFIG[status];
        const count = statusCounts[status] ?? 0;
        const active = filters.statuses.includes(status);
        /* v8 ignore next 2 -- config always defined for static CUSTOMER_STATUS_VALUES entries */
        const bg = config?.bg ?? "";
        const label = config?.label ?? status;
        return (
          <button
            type="button"
            key={status}
            onClick={() =>
              onFiltersChange({ statuses: toggleInArray(filters.statuses, status) })
            }
            className="transition-transform active:scale-95"
          >
            <Badge
              variant={active ? "default" : "outline"}
              className={`cursor-pointer px-3 py-1 text-xs font-medium ${!active ? bg : ""}`}
            >
              {label} ({count})
            </Badge>
          </button>
        );
      })}

      {/* Clear all */}
      {filters.statuses.length > 0 && (
        <>
          <span className="mx-1 h-4 w-px bg-border" />
          <Button
            variant="ghost"
            size="sm"
            className="h-6 gap-1 px-2 text-xs text-muted-foreground"
            onClick={() => onFiltersChange({ statuses: [] })}
          >
            <IconX className="size-3" />
            Clear filters
          </Button>
        </>
      )}
    </div>
  );
}
