import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { IconPlus } from "@tabler/icons-react";
import type { ReactNode } from "react";

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

/**
 * Consistent empty state card used across all list views.
 * Eliminates 6+ inconsistent empty state implementations.
 */
export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center py-16">
        {icon && (
          <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-muted">
            {icon}
          </div>
        )}
        <h3 className="text-lg font-semibold">{title}</h3>
        {description && (
          <p className="text-muted-foreground mt-1 mb-6 max-w-sm text-center text-sm">
            {description}
          </p>
        )}
        {actionLabel && onAction && (
          <Button onClick={onAction}>
            <IconPlus className="mr-2 size-4" />
            {actionLabel}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
