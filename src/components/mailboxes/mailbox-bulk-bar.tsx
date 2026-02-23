"use client";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusDot } from "@/components/shared/status-badges";
import { MAILBOX_STATUS_CONFIG, MAILBOX_STATUS_OPTIONS } from "@/lib/ui-constants";
import { IconBolt, IconX } from "@tabler/icons-react";

interface MailboxBulkBarProps {
  selectedCount: number;
  bulkStatus: string;
  onBulkStatusChange: (status: string) => void;
  onApply: () => void;
  onClear: () => void;
  isPending: boolean;
}

/** Animated banner with bulk status update actions */
export function MailboxBulkBar({
  selectedCount,
  bulkStatus,
  onBulkStatusChange,
  onApply,
  onClear,
  isPending,
}: MailboxBulkBarProps) {
  if (selectedCount === 0) return null;

  return (
    <div className="flex items-center gap-3 rounded-lg border bg-primary/5 px-4 py-2.5 animate-in slide-in-from-top-1 duration-200">
      <div className="flex items-center gap-2">
        <div className="flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">
          {selectedCount}
        </div>
        <span className="text-sm font-medium">selected</span>
      </div>
      <Separator orientation="vertical" className="h-5" />
      <div className="flex items-center gap-2">
        <Select value={bulkStatus} onValueChange={onBulkStatusChange}>
          <SelectTrigger className="h-8 w-36 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MAILBOX_STATUS_OPTIONS.map((s) => {
              /* v8 ignore next */
              const statusLabel = MAILBOX_STATUS_CONFIG[s]?.label ?? s;
              return (
              <SelectItem key={s} value={s}>
                <div className="flex items-center gap-2">
                  <StatusDot status={s} />
                  {statusLabel}
                </div>
              </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
        <Button size="sm" variant="default" onClick={onApply} disabled={isPending} className="h-8 text-xs">
          <IconBolt className="mr-1.5 size-3.5" />
          Apply
        </Button>
      </div>
      <Separator orientation="vertical" className="h-5" />
      <Button size="sm" variant="ghost" onClick={onClear} className="h-8 text-xs text-muted-foreground">
        <IconX className="mr-1 size-3.5" />
        Clear
      </Button>
    </div>
  );
}
