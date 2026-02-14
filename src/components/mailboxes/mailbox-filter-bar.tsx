"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconX } from "@tabler/icons-react";
import {
  MAILBOX_STATUS_CONFIG,
  MAILBOX_STATUS_OPTIONS,
  MAILBOX_PROVIDER_CONFIG,
} from "@/lib/ui-constants";

export interface MailboxFilters {
  readonly statuses: readonly string[];
  readonly providers: readonly string[];
  readonly isAdmin: boolean | null;
}

interface MailboxFilterBarProps {
  readonly statusCounts: Record<string, number>;
  readonly filters: MailboxFilters;
  readonly onFiltersChange: (filters: MailboxFilters) => void;
}

function toggleInArray(arr: readonly string[], value: string): string[] {
  return arr.includes(value)
    ? arr.filter((v) => v !== value)
    : [...arr, value];
}

const hasAnyFilter = (f: MailboxFilters): boolean =>
  f.statuses.length > 0 || f.providers.length > 0 || f.isAdmin !== null;

export function MailboxFilterBar({ statusCounts, filters, onFiltersChange }: MailboxFilterBarProps) {
  const totalAll = Object.values(statusCounts).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-3">
      {/* Status row */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs font-medium text-muted-foreground">Status</span>
        <button
          type="button"
          onClick={() => onFiltersChange({ ...filters, statuses: [] })}
          className="transition-transform active:scale-95"
        >
          <Badge
            variant={filters.statuses.length === 0 ? "default" : "outline"}
            className="cursor-pointer px-3 py-1 text-xs font-medium"
          >
            All ({totalAll})
          </Badge>
        </button>
        {MAILBOX_STATUS_OPTIONS.map((status) => {
          const config = MAILBOX_STATUS_CONFIG[status];
          const count = statusCounts[status] ?? 0;
          const active = filters.statuses.includes(status);
          return (
            <button
              type="button"
              key={status}
              onClick={() =>
                onFiltersChange({ ...filters, statuses: toggleInArray(filters.statuses, status) })
              }
              className="transition-transform active:scale-95"
            >
              <Badge
                variant={active ? "default" : "outline"}
                className={`cursor-pointer px-3 py-1 text-xs font-medium ${!active ? config?.bg ?? "" : ""}`}
              >
                {config?.label ?? status} ({count})
              </Badge>
            </button>
          );
        })}
      </div>

      {/* Provider row */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs font-medium text-muted-foreground">Provider</span>
        {Object.entries(MAILBOX_PROVIDER_CONFIG).map(([key, config]) => {
          const active = filters.providers.includes(key);
          return (
            <button
              type="button"
              key={key}
              onClick={() =>
                onFiltersChange({ ...filters, providers: toggleInArray(filters.providers, key) })
              }
              className="transition-transform active:scale-95"
            >
              <Badge
                variant={active ? "default" : "outline"}
                className="cursor-pointer px-3 py-1 text-xs font-medium"
              >
                {config.icon} {config.label}
              </Badge>
            </button>
          );
        })}

        {/* Admin filter */}
        <span className="mx-1 h-4 w-px bg-border" />
        <span className="mr-1 text-xs font-medium text-muted-foreground">Admin</span>
        <button
          type="button"
          onClick={() =>
            onFiltersChange({
              ...filters,
              isAdmin: filters.isAdmin === true ? null : true,
            })
          }
          className="transition-transform active:scale-95"
        >
          <Badge
            variant={filters.isAdmin === true ? "default" : "outline"}
            className="cursor-pointer px-3 py-1 text-xs font-medium"
          >
            Yes
          </Badge>
        </button>
        <button
          type="button"
          onClick={() =>
            onFiltersChange({
              ...filters,
              isAdmin: filters.isAdmin === false ? null : false,
            })
          }
          className="transition-transform active:scale-95"
        >
          <Badge
            variant={filters.isAdmin === false ? "default" : "outline"}
            className="cursor-pointer px-3 py-1 text-xs font-medium"
          >
            No
          </Badge>
        </button>

        {/* Clear all */}
        {hasAnyFilter(filters) && (
          <>
            <span className="mx-1 h-4 w-px bg-border" />
            <Button
              variant="ghost"
              size="sm"
              className="h-6 gap-1 px-2 text-xs text-muted-foreground"
              onClick={() => onFiltersChange({ statuses: [], providers: [], isAdmin: null })}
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
