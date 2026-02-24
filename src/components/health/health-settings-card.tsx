"use client";

import { useState } from "react";
import type { HealthSettingsData } from "@/types/health.types";
import { SettingsCard } from "@/components/shared";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useServerAction } from "@/hooks/use-server-action";
import { updateHealthSettingsAction } from "@/actions/health.actions";
import { IconSettings, IconLoader2 } from "@tabler/icons-react";

interface HealthSettingsCardProps {
  readonly settings: HealthSettingsData;
}

export function HealthSettingsCard({ settings }: HealthSettingsCardProps) {
  const [autoSuspend, setAutoSuspend] = useState(settings.autoSuspend);
  const [inboxThreshold, setInboxThreshold] = useState(
    Math.round(settings.inboxRateThreshold * 100),
  );
  const [domainRatio, setDomainRatio] = useState(
    Math.round(settings.domainDegradationRatio * 100),
  );

  const saveAction = useServerAction({ successMessage: "Settings saved." });

  const hasChanges =
    autoSuspend !== settings.autoSuspend ||
    inboxThreshold !== Math.round(settings.inboxRateThreshold * 100) ||
    domainRatio !== Math.round(settings.domainDegradationRatio * 100);

  function handleSave() {
    saveAction.execute(() =>
      updateHealthSettingsAction({
        autoSuspend,
        inboxRateThreshold: inboxThreshold / 100,
        domainDegradationRatio: domainRatio / 100,
      }),
    );
  }

  return (
    <SettingsCard
      icon={<IconSettings className="size-4" />}
      title="Health Settings"
      description="Configure how mailbox health is monitored and what happens when issues are detected."
    >
        {/* Auto-suspend toggle */}
        <div className="flex items-center justify-between rounded-lg border p-4">
          <div className="space-y-0.5">
            <Label htmlFor="auto-suspend" className="text-sm font-medium">
              Auto-suspend unhealthy mailboxes
            </Label>
            <p className="text-xs text-muted-foreground">
              Automatically suspend mailboxes that fall below the inbox rate threshold.
              When off, degraded mailboxes are flagged but require manual suspension.
            </p>
          </div>
          <Switch
            id="auto-suspend"
            checked={autoSuspend}
            onCheckedChange={setAutoSuspend}
          />
        </div>

        {/* Inbox rate threshold slider */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-medium">Inbox rate threshold</Label>
            <span className="text-sm font-mono text-muted-foreground">
              {inboxThreshold}%
            </span>
          </div>
          <Slider
            value={[inboxThreshold]}
            onValueChange={/* v8 ignore next */ (v) => setInboxThreshold(v[0] ?? 80)}
            min={50}
            max={100}
            step={1}
          />
          <p className="text-xs text-muted-foreground">
            Mailboxes with inbox placement rate below {inboxThreshold}% are flagged as degraded.
          </p>
        </div>

        {/* Domain degradation ratio slider */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-medium">Domain degradation ratio</Label>
            <span className="text-sm font-mono text-muted-foreground">
              {domainRatio}%
            </span>
          </div>
          <Slider
            value={[domainRatio]}
            onValueChange={/* v8 ignore next */ (v) => setDomainRatio(v[0] ?? 50)}
            min={10}
            max={100}
            step={5}
          />
          <p className="text-xs text-muted-foreground">
            A domain is flagged when more than {domainRatio}% of its active mailboxes are degraded.
          </p>
        </div>

        {/* Save button */}
        <div className="flex justify-end">
          <Button
            onClick={handleSave}
            disabled={!hasChanges || saveAction.isPending}
          >
            {saveAction.isPending && (
              <IconLoader2 className="size-4 mr-2 animate-spin" />
            )}
            Save Settings
          </Button>
        </div>
    </SettingsCard>
  );
}
