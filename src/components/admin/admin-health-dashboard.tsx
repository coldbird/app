"use client";

import type { HealthDashboardData } from "@/types/health.types";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared";
import { AdminHealthStats } from "@/components/admin/admin-health-stats";
import { AdminDegradedTable } from "@/components/admin/admin-degraded-table";
import { AdminDomainHealthTable } from "@/components/admin/admin-domain-health-table";
import { HealthEmptyState } from "@/components/health/health-empty-state";
import { useServerAction } from "@/hooks/use-server-action";
import { runManualHealthCheckAction } from "@/actions/health.actions";
import { IconRefresh, IconLoader2 } from "@tabler/icons-react";

interface AdminHealthDashboardProps {
  readonly dashboard: HealthDashboardData;
}

export function AdminHealthDashboard({ dashboard }: AdminHealthDashboardProps) {
  const { summary, degradedMailboxes, degradedDomains } = dashboard;
  const hasData = summary.totalActive > 0;
  const checkAllAction = useServerAction({ successMessage: "Health check completed." });

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <PageHeader
        title="Health Monitor"
        description="System-wide mailbox health monitoring and suspension controls."
      >
        <Button
          variant="outline"
          disabled={checkAllAction.isPending}
          onClick={() =>
            checkAllAction.execute(() => runManualHealthCheckAction({}))
          }
        >
          {checkAllAction.isPending ? (
            <IconLoader2 className="size-4 mr-2 animate-spin" />
          ) : (
            <IconRefresh className="size-4 mr-2" />
          )}
          Run Health Check
        </Button>
      </PageHeader>

      {!hasData ? (
        <HealthEmptyState />
      ) : (
        <>
          <AdminHealthStats
            totalActive={summary.totalActive}
            totalHealthy={summary.totalHealthy}
            totalDegraded={summary.totalDegraded}
            degradedDomains={summary.degradedDomains}
          />

          <AdminDegradedTable mailboxes={degradedMailboxes} />

          <AdminDomainHealthTable domains={degradedDomains} />
        </>
      )}
    </div>
  );
}
