"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { IconPlugConnected, IconFlame } from "@tabler/icons-react";
import { SequencerListClient } from "./sequencer-list-client";
import { WarmupStrategyListClient } from "./warmup-strategy-list-client";
import type { SequencerRow, WarmupStrategyRow, CustomerOption, DomainOption } from "@/types";
import type { TagOption } from "@/components/shared";

interface SequencerPageClientProps {
  readonly sequencers: SequencerRow[];
  readonly strategies: WarmupStrategyRow[];
  readonly customers: CustomerOption[];
  readonly domains: DomainOption[];
  readonly tagOptions: readonly TagOption[];
}

export function SequencerPageClient({
  sequencers,
  strategies,
  customers,
  domains,
  tagOptions,
}: SequencerPageClientProps) {
  const [tab, setTab] = useState("sequencers");

  return (
    <Tabs value={tab} onValueChange={setTab} className="flex flex-col gap-4 px-4 lg:px-6">
      <TabsList className="w-fit">
        <TabsTrigger value="sequencers" className="gap-1.5">
          <IconPlugConnected className="size-4" />
          Sequencers
        </TabsTrigger>
        <TabsTrigger value="warmup" className="gap-1.5">
          <IconFlame className="size-4" />
          Warmup Strategies
        </TabsTrigger>
      </TabsList>

      <TabsContent value="sequencers" className="mt-0">
        <SequencerListClient sequencers={sequencers} customers={customers} domains={domains} />
      </TabsContent>

      <TabsContent value="warmup" className="mt-0">
        <WarmupStrategyListClient strategies={strategies} customers={customers} tagOptions={tagOptions} />
      </TabsContent>
    </Tabs>
  );
}
