"use client";

import Link from "next/link";
import {
  IconMailCheck,
  IconMailOff,
  IconMail,
  IconArrowRight,
} from "@tabler/icons-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface HealthOverviewCardsProps {
  readonly totalActive: number;
  readonly totalHealthy: number;
  readonly totalDegraded: number;
}

export function HealthOverviewCards({
  totalActive,
  totalHealthy,
  totalDegraded,
}: HealthOverviewCardsProps) {
  const healthyPct = totalActive > 0 ? Math.round((totalHealthy / totalActive) * 100) : 0;
  const degradedPct = totalActive > 0 ? Math.round((totalDegraded / totalActive) * 100) : 0;

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Total Active
          </CardTitle>
          <IconMail className="size-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalActive}</div>
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">Mailboxes being monitored</p>
            <Link
              href="/dashboard/analytics/all"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              See all
              <IconArrowRight className="size-3" />
            </Link>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Healthy
          </CardTitle>
          <IconMailCheck className="size-4 text-emerald-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-emerald-600">{totalHealthy}</div>
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">{healthyPct}% of active mailboxes</p>
            <Link
              href="/dashboard/analytics/all?status=healthy"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              See all
              <IconArrowRight className="size-3" />
            </Link>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Degraded
          </CardTitle>
          <IconMailOff className="size-4 text-red-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-red-600">{totalDegraded}</div>
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">{degradedPct}% of active mailboxes</p>
            <Link
              href="/dashboard/analytics/all?status=degraded"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              See all
              <IconArrowRight className="size-3" />
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
