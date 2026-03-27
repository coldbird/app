"use client";

import type {
  HealthDashboardData,
  HealthAnalyticsData,
  HealthCustomerOption,
  HealthProfileOption,
  HealthDomainOption,
  HealthMailboxOption,
  SparklinePoint,
  ProviderMetrics,
  HeatmapCell,
} from "@/types/health.types";
import { PageHeader } from "@/components/shared";
import { HealthOverviewCards } from "@/components/health/health-overview-cards";
import { HealthMailboxTable } from "@/components/health/health-mailbox-table";
import { HealthDomainSummary } from "@/components/health/health-domain-summary";
import { HealthEmptyState } from "@/components/health/health-empty-state";
import { HealthCheckButton } from "@/components/health/health-check-button";
import { HealthAnalyticsSection } from "@/components/health/health-analytics-section";
import { HealthDiagnosisCard } from "@/components/health/health-diagnosis-card";
import { ProviderComparisonCard } from "@/components/health/provider-comparison-card";

interface HealthDashboardClientProps {
  readonly dashboard: HealthDashboardData;
  readonly analytics: HealthAnalyticsData;
  readonly customerOptions: readonly HealthCustomerOption[];
  readonly profileOptions: readonly HealthProfileOption[];
  readonly domainOptions: readonly HealthDomainOption[];
  readonly mailboxOptions: readonly HealthMailboxOption[];
  readonly sparklines: Record<string, readonly SparklinePoint[]>;
  readonly providerMetrics: readonly ProviderMetrics[];
  readonly heatmapCells: readonly HeatmapCell[];
}

export function HealthDashboardClient({
  dashboard,
  analytics,
  customerOptions,
  profileOptions,
  domainOptions,
  mailboxOptions,
  sparklines,
  providerMetrics,
  heatmapCells: _heatmapCells,
}: HealthDashboardClientProps) {
  const { summary, degradedMailboxes, degradedDomains } = dashboard;
  const hasData = summary.totalActive > 0;

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <PageHeader
        title="Analytics"
        description="Monitor inbox placement rates and identify degraded mailboxes. A mailbox is considered degraded when its inbox placement rate falls below your configured threshold (default 90%). You can adjust thresholds in Settings."
      >
        <HealthCheckButton />
      </PageHeader>

      <HealthAnalyticsSection
        initialData={analytics}
        customerOptions={customerOptions}
        initialProfileOptions={profileOptions}
        initialDomainOptions={domainOptions}
        initialMailboxOptions={mailboxOptions}
      />

      {!hasData ? (
        <HealthEmptyState />
      ) : (
        <>
          <HealthOverviewCards
            totalActive={summary.totalActive}
            totalHealthy={summary.totalHealthy}
            totalDegraded={summary.totalDegraded}
          />

          <div className="grid gap-6 lg:grid-cols-2">
            <HealthDiagnosisCard />
            <ProviderComparisonCard data={providerMetrics} />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <HealthMailboxTable mailboxes={degradedMailboxes} sparklines={sparklines} />
            </div>
            <div>
              <HealthDomainSummary domains={degradedDomains} />
            </div>
          </div>

          {/* <HealthHeatmapCard cells={heatmapCells} /> */}
        </>
      )}
    </div>
  );
}
