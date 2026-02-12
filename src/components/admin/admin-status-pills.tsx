"use client";

import { Badge } from "@/components/ui/badge";
import { MAILBOX_STATUS_CONFIG } from "@/lib/ui-constants";

interface AdminStatusPillsProps {
  readonly statusCounts: Record<string, number>;
  readonly activeFilter: string;
  readonly onFilterChange: (status: string) => void;
}

export function AdminStatusPills({
  statusCounts,
  activeFilter,
  onFilterChange,
}: AdminStatusPillsProps) {
  const total = Object.values(statusCounts).reduce((a, b) => a + b, 0);

  return (
    <div className="flex flex-wrap gap-1.5">
      <button
        type="button"
        onClick={() => onFilterChange("ALL")}
        className="transition-transform active:scale-95"
      >
        <Badge
          variant={activeFilter === "ALL" ? "default" : "outline"}
          className="cursor-pointer px-3 py-1 text-xs font-medium"
        >
          All ({total})
        </Badge>
      </button>
      {Object.entries(statusCounts).map(([status, count]) => {
        const config = MAILBOX_STATUS_CONFIG[status];
        return (
          <button
            type="button"
            key={status}
            onClick={() => onFilterChange(status)}
            className="transition-transform active:scale-95"
          >
            <Badge
              variant={activeFilter === status ? "default" : "outline"}
              className={`cursor-pointer px-3 py-1 text-xs font-medium ${activeFilter !== status ? config?.bg ?? "" : ""}`}
            >
              {config?.label ?? status} ({count})
            </Badge>
          </button>
        );
      })}
    </div>
  );
}
