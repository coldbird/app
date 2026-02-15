"use client";

import { Button } from "@/components/ui/button";
import { IconCopy } from "@tabler/icons-react";

interface InfoRowProps {
  readonly label: string;
  readonly value: string | number | null;
  readonly mono?: boolean;
  readonly copyable?: boolean;
  readonly onCopy?: (text: string, label: string) => void;
}

export function InfoRow({
  label,
  value,
  mono,
  copyable,
  onCopy,
}: InfoRowProps) {
  const displayValue = value ?? "—";
  const isEmpty = value === null || value === undefined;

  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className="flex items-center gap-1.5">
        <span
          className={`text-sm font-medium ${mono ? "font-mono" : ""} ${isEmpty ? "text-muted-foreground/50" : ""}`}
        >
          {isEmpty ? "—" : String(displayValue)}
        </span>
        {copyable && !isEmpty && onCopy && (
          <Button
            variant="ghost"
            size="icon"
            className="size-6"
            onClick={() => onCopy(String(value), label)}
          >
            <IconCopy className="size-3 text-muted-foreground" />
          </Button>
        )}
      </div>
    </div>
  );
}
