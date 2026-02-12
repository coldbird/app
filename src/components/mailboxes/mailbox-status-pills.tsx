"use client";

import { StatusDot } from "@/components/shared/status-badges";
import { MAILBOX_STATUS_CONFIG } from "@/lib/ui-constants";
import { IconX } from "@tabler/icons-react";

interface MailboxStatusPillsProps {
  statusCounts: Record<string, number>;
  activeFilter: string;
  onFilterChange: (status: string) => void;
}

/** Clickable status filter pills above the mailbox table */
export function MailboxStatusPills({
  statusCounts,
  activeFilter,
  onFilterChange,
}: MailboxStatusPillsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {Object.entries(statusCounts).map(([status, count]) => {
        const config = MAILBOX_STATUS_CONFIG[status];
        return (
          <button
            key={status}
            onClick={() => onFilterChange(activeFilter === status ? "ALL" : status)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
              activeFilter === status
                ? config?.bg ?? "bg-muted"
                : "bg-transparent text-muted-foreground hover:bg-muted/50"
            }`}
          >
            <StatusDot status={status} />
            {config?.label ?? status} ({count})
          </button>
        );
      })}
      {activeFilter !== "ALL" && (
        <button
          onClick={() => onFilterChange("ALL")}
          className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <IconX className="size-3" />
          Clear filter
        </button>
      )}
    </div>
  );
}
