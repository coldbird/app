"use client";

import type { HealthDomainItem } from "@/types/health.types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HealthScoreBadge } from "@/components/health/health-score-badge";
import { IconWorld } from "@tabler/icons-react";

interface HealthDomainSummaryProps {
  readonly domains: readonly HealthDomainItem[];
}

export function HealthDomainSummary({ domains }: HealthDomainSummaryProps) {
  if (domains.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <IconWorld className="size-4" />
          Domain Health
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {domains.map((domain) => {
            const ratio = domain.totalActiveMailboxCount > 0
              ? (domain.totalActiveMailboxCount - domain.degradedMailboxCount) / domain.totalActiveMailboxCount
              : 1;

            return (
              <div
                key={domain.id}
                className="flex items-center justify-between rounded-lg border p-3"
              >
                <div className="space-y-1">
                  <p className="text-sm font-medium">{domain.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {domain.degradedMailboxCount} of {domain.totalActiveMailboxCount} degraded
                  </p>
                </div>
                <HealthScoreBadge score={ratio} showPercentage={false} />
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
