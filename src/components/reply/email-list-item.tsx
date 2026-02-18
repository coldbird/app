"use client";

import { cn } from "@/lib/utils";
import type { EmailHeader } from "@/types/reply.types";

interface Props {
  readonly email: EmailHeader;
  readonly isSelected: boolean;
  readonly onSelect: () => void;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  if (isToday) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  const isThisYear = date.getFullYear() === now.getFullYear();
  if (isThisYear) {
    return date.toLocaleDateString([], { month: "short", day: "numeric" });
  }
  return date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "2-digit",
  });
}

function getInitials(name: string, address: string): string {
  const source = name || address;
  return source
    .split(/[\s@.]+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("");
}

export function EmailListItem({ email, isSelected, onSelect }: Props) {
  return (
    <button
      key={email.messageId || email.uid}
      type="button"
      onClick={onSelect}
      className={cn(
        "flex w-full gap-3 border-b p-3 text-left transition-colors",
        isSelected ? "bg-accent" : "hover:bg-accent/50",
        !email.isRead && "bg-primary/5",
      )}
    >
      {/* Avatar */}
      <div
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-medium",
          email.isRead
            ? "bg-muted text-muted-foreground"
            : "bg-primary/10 text-primary",
        )}
      >
        {getInitials(email.from.name, email.from.address)}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-center justify-between gap-2">
          <span
            className={cn(
              "truncate text-sm",
              !email.isRead && "font-semibold",
            )}
          >
            {email.from.name || email.from.address}
          </span>
          <span className="text-muted-foreground shrink-0 text-xs">
            {formatDate(email.date)}
          </span>
        </div>
        <span
          className={cn(
            "truncate text-sm",
            !email.isRead
              ? "text-foreground font-medium"
              : "text-muted-foreground",
          )}
        >
          {email.subject}
        </span>
        <span className="text-muted-foreground truncate text-xs">
          {email.snippet}
        </span>
      </div>
    </button>
  );
}
