"use client";

import { IconHeartRateMonitor } from "@tabler/icons-react";
import { EmptyState } from "@/components/shared";

export function HealthEmptyState() {
  return (
    <EmptyState
      icon={<IconHeartRateMonitor className="size-8 text-muted-foreground" />}
      title="No health data yet"
      description="Health monitoring runs automatically every 6 hours. Once your mailboxes have warmup data, health scores will appear here."
    />
  );
}
