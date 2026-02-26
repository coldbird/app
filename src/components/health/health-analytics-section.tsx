"use client";

import { useState, useTransition } from "react";
import type { HealthAnalyticsData, AnalyticsGranularity, HealthDomainOption, HealthMailboxOption } from "@/types/health.types";
import { getHealthAnalyticsAction, getMailboxOptionsAction } from "@/actions/health.actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { HealthAnalyticsChart } from "@/components/health/health-analytics-chart";
import { HealthAnalyticsMetrics } from "@/components/health/health-analytics-metrics";
import { DomainFilterCombobox } from "@/components/health/domain-filter-combobox";
import { MailboxFilterCombobox } from "@/components/health/mailbox-filter-combobox";
import { IconLoader2 } from "@tabler/icons-react";

const RANGE_OPTIONS = [
  { label: "7D", days: 7 },
  { label: "30D", days: 30 },
  { label: "90D", days: 90 },
] as const;

interface HealthAnalyticsSectionProps {
  readonly initialData: HealthAnalyticsData;
  readonly domainOptions: readonly HealthDomainOption[];
  readonly initialMailboxOptions: readonly HealthMailboxOption[];
}

export function HealthAnalyticsSection({
  initialData,
  domainOptions,
  initialMailboxOptions,
}: HealthAnalyticsSectionProps) {
  const [data, setData] = useState<HealthAnalyticsData>(initialData);
  const [granularity, setGranularity] = useState<AnalyticsGranularity>(initialData.granularity);
  const [rangeDays, setRangeDays] = useState(30);
  const [domainId, setDomainId] = useState<string | undefined>(undefined);
  const [mailboxId, setMailboxId] = useState<string | undefined>(undefined);
  const [mailboxOptions, setMailboxOptions] = useState<readonly HealthMailboxOption[]>(initialMailboxOptions);
  const [isPending, startTransition] = useTransition();

  function fetchAnalytics(g: AnalyticsGranularity, days: number, domain?: string, mailbox?: string) {
    /* v8 ignore next 2 -- split("T")[0] always returns a string */
    const to = new Date().toISOString().split("T")[0] ?? "";
    const from = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().split("T")[0] ?? "";

    startTransition(async () => {
      const result = await getHealthAnalyticsAction({ granularity: g, from, to, domainId: domain, mailboxId: mailbox });
      if (result.success && result.data) setData(result.data);
    });
  }

  function handleGranularityChange(value: string) {
    const g = value as AnalyticsGranularity;
    setGranularity(g);
    fetchAnalytics(g, rangeDays, domainId, mailboxId);
  }

  function handleRangeChange(days: number) {
    setRangeDays(days);
    fetchAnalytics(granularity, days, domainId, mailboxId);
  }

  function handleDomainChange(value: string) {
    /* v8 ignore next */
    const newDomainId = value === "all" ? undefined : value;
    setDomainId(newDomainId);
    setMailboxId(undefined);
    fetchAnalytics(granularity, rangeDays, newDomainId, undefined);

    // Refresh mailbox options for selected domain
    startTransition(async () => {
      const result = await getMailboxOptionsAction({ domainId: newDomainId });
      if (result.success && result.data) setMailboxOptions(result.data);
    });
  }

  function handleMailboxChange(value: string) {
    /* v8 ignore next */
    const newMailboxId = value === "all" ? undefined : value;
    setMailboxId(newMailboxId);
    fetchAnalytics(granularity, rangeDays, domainId, newMailboxId);
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="text-sm font-medium">Email Health Analytics</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <DomainFilterCombobox options={domainOptions} value={domainId} onChange={handleDomainChange} />
            <MailboxFilterCombobox options={mailboxOptions} value={mailboxId} onChange={handleMailboxChange} disabled={isPending} />
            <Tabs value={granularity} onValueChange={handleGranularityChange}>
              <TabsList className="h-8">
                <TabsTrigger value="day" className="text-xs px-2.5">Day</TabsTrigger>
                <TabsTrigger value="week" className="text-xs px-2.5">Week</TabsTrigger>
                <TabsTrigger value="month" className="text-xs px-2.5">Month</TabsTrigger>
              </TabsList>
            </Tabs>
            <ToggleGroup
              type="single"
              value={String(rangeDays)}
              onValueChange={(v) => { if (v) handleRangeChange(Number(v)); }}
              size="sm"
              variant="outline"
            >
              {RANGE_OPTIONS.map((opt) => (
                <ToggleGroupItem key={opt.days} value={String(opt.days)} className="text-xs px-2.5">
                  {opt.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            {isPending && <IconLoader2 className="size-4 animate-spin text-muted-foreground" />}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <HealthAnalyticsMetrics points={data.points} trends={data.trends} />
        <HealthAnalyticsChart points={data.points} />
      </CardContent>
    </Card>
  );
}
