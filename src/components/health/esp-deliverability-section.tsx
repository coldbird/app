"use client";

import type { EspDeliverabilityData, ProviderMetrics } from "@/types/health.types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EspPlacementMatrix } from "@/components/health/esp-placement-matrix";
import { ReceivingEspBreakdownChart } from "@/components/health/receiving-esp-breakdown";
import { MailboxProviderTrendChart } from "@/components/health/mailbox-provider-trend-chart";
import { ProviderComparisonTable } from "@/components/health/provider-comparison-card";
import { IconScale } from "@tabler/icons-react";

interface EspDeliverabilityProps {
  readonly deliverability: EspDeliverabilityData;
  readonly providerMetrics: readonly ProviderMetrics[];
}

export function EspDeliverabilitySection({ deliverability, providerMetrics }: EspDeliverabilityProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <IconScale className="size-4" />
          ESP & Deliverability Insights
          <span className="text-xs font-normal text-muted-foreground">(last 30 days)</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="matrix">
          <TabsList className="mb-4">
            <TabsTrigger value="matrix" className="text-xs">Placement Matrix</TabsTrigger>
            <TabsTrigger value="receiving" className="text-xs">By Receiving ESP</TabsTrigger>
            <TabsTrigger value="trends" className="text-xs">Provider Trends</TabsTrigger>
            <TabsTrigger value="sequencer" className="text-xs">Sequencer Comparison</TabsTrigger>
          </TabsList>

          <TabsContent value="matrix">
            <EspPlacementMatrix data={deliverability.placementMatrix} />
          </TabsContent>

          <TabsContent value="receiving">
            <ReceivingEspBreakdownChart data={deliverability.receivingBreakdown} />
          </TabsContent>

          <TabsContent value="trends">
            <MailboxProviderTrendChart data={deliverability.providerTrends} />
          </TabsContent>

          <TabsContent value="sequencer">
            <ProviderComparisonTable data={providerMetrics} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
