"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface PlacementBadgeProps {
  readonly placement: string;
}

const PLACEMENT_STYLES: Record<string, { label: string; className: string }> = {
  INBOX:      { label: "Inbox",      className: "bg-green-100 text-green-800 border-green-200" },
  SPAM:       { label: "Spam",       className: "bg-red-100 text-red-800 border-red-200" },
  PROMOTIONS: { label: "Promotions", className: "bg-yellow-100 text-yellow-800 border-yellow-200" },
  SOCIAL:     { label: "Social",     className: "bg-blue-100 text-blue-800 border-blue-200" },
  UPDATES:    { label: "Updates",    className: "bg-purple-100 text-purple-800 border-purple-200" },
  OTHER:      { label: "Other",      className: "bg-gray-100 text-gray-700 border-gray-200" },
};

export function PlacementBadge({ placement }: PlacementBadgeProps) {
  const style = PLACEMENT_STYLES[placement] ?? PLACEMENT_STYLES.OTHER;
  return (
    <Badge
      variant="outline"
      className={cn("text-xs font-medium border", style.className)}
    >
      {style.label}
    </Badge>
  );
}
