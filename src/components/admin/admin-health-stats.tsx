"use client";

import {
  IconMailCheck,
  IconMailOff,
  IconMail,
  IconWorld,
} from "@tabler/icons-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface AdminHealthStatsProps {
  readonly totalActive: number;
  readonly totalHealthy: number;
  readonly totalDegraded: number;
  readonly degradedDomains: number;
}

export function AdminHealthStats({
  totalActive,
  totalHealthy,
  totalDegraded,
  degradedDomains,
}: AdminHealthStatsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Total Active
          </CardTitle>
          <IconMail className="size-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalActive}</div>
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
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Flagged Domains
          </CardTitle>
          <IconWorld className="size-4 text-amber-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-amber-600">{degradedDomains}</div>
        </CardContent>
      </Card>
    </div>
  );
}
