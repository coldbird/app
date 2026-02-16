"use client";

import type { HealthDashboardData } from "@/types/health.types";
import { PageHeader } from "@/components/shared";
import { HealthOverviewCards } from "@/components/health/health-overview-cards";
import { HealthMailboxTable } from "@/components/health/health-mailbox-table";
import { HealthDomainSummary } from "@/components/health/health-domain-summary";
import { HealthEmptyState } from "@/components/health/health-empty-state";
import { HealthCheckButton } from "@/components/health/health-check-button";

interface HealthDashboardClientProps {
  readonly dashboard: HealthDashboardData;
}

export function HealthDashboardClient({ dashboard }: HealthDashboardClientProps) {
  const { summary, degradedMailboxes, degradedDomains } = dashboard;
  const hasData = summary.totalActive > 0;

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <PageHeader
        title="Mailbox Health"
        description="Monitor inbox placement rates and identify degraded mailboxes. A mailbox is considered degraded when its inbox placement rate falls below your configured threshold (default 90%). You can adjust thresholds in Settings."
      >
        <HealthCheckButton />
      </PageHeader>

      {!hasData ? (
        <HealthEmptyState />
      ) : (
        <>
          <HealthOverviewCards
            totalActive={summary.totalActive}
            totalHealthy={summary.totalHealthy}
            totalDegraded={summary.totalDegraded}
          />

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <HealthMailboxTable mailboxes={degradedMailboxes} />
            </div>
            <div>
              <HealthDomainSummary domains={degradedDomains} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
