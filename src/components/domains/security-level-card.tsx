"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { IconShieldBolt, IconAlertTriangle } from "@tabler/icons-react";
import { useServerAction } from "@/hooks/use-server-action";
import { getSecurityLevelAction, setSecurityLevelAction } from "@/actions/dns-record.actions";
import { SECURITY_LEVEL_CONFIG } from "@/lib/ui-constants";
import { SECURITY_LEVELS, type SecurityLevel } from "@/types/dns-record.types";

interface SecurityLevelSectionProps {
  readonly domainId: string;
  readonly editingEnabled: boolean;
}

export function SecurityLevelSection({ domainId, editingEnabled }: SecurityLevelSectionProps) {
  const [level, setLevel] = useState<SecurityLevel | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchLevel = useCallback(async () => {
    setLoading(true);
    const result = await getSecurityLevelAction(domainId);
    if (result.success && result.data) setLevel(result.data.level);
    setLoading(false);
  }, [domainId]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
  useEffect(() => { void fetchLevel(); }, [fetchLevel]);

  const { execute, isPending } = useServerAction({
    successMessage: "Security level updated.",
    onSuccess: () => void fetchLevel(),
  });

  function handleChange(newLevel: string) {
    execute(() => setSecurityLevelAction({ domainId, level: newLevel }));
  }

  function toggleUnderAttack() {
    const newLevel = level === "under_attack" ? "medium" : "under_attack";
    handleChange(newLevel);
  }

  const isUnderAttack = level === "under_attack";
  const cfg = level ? SECURITY_LEVEL_CONFIG[level] : null;

  if (loading && level === null) {
    return <p className="text-sm text-muted-foreground">Loading security settings…</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <IconShieldBolt className="size-4" />
        Security Settings
      </div>
      {/* Under Attack Mode */}
      <div className={`rounded-lg border p-3 ${isUnderAttack ? "border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/50" : "border-border"}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <IconAlertTriangle className={`size-4 ${isUnderAttack ? "text-red-600" : "text-muted-foreground"}`} />
            <div>
              <p className="text-sm font-medium">Under Attack Mode</p>
              <p className="text-xs text-muted-foreground">Adds a JS challenge to all visitors when under DDoS</p>
            </div>
          </div>
          <Button size="sm" variant={isUnderAttack ? "destructive" : "outline"} onClick={toggleUnderAttack} disabled={!editingEnabled || isPending}>
            {isUnderAttack ? "Disable" : "Enable"}
          </Button>
        </div>
      </div>
      {/* Security Level */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Security Level</span>
          {/* v8 ignore next */}
          {cfg && <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${cfg.bg}`}>{cfg.label}</Badge>}
        </div>
        <Select value={level ?? ""} onValueChange={handleChange} disabled={!editingEnabled || isPending}>
          <SelectTrigger>
            <SelectValue placeholder="Select level" />
          </SelectTrigger>
          <SelectContent>
            {SECURITY_LEVELS.map((lvl) => {
              const c = SECURITY_LEVEL_CONFIG[lvl];
              /* v8 ignore next */
              return <SelectItem key={lvl} value={lvl}>{c?.label ?? lvl}</SelectItem>;
            })}
          </SelectContent>
        </Select>
        {!editingEnabled && (
          <p className="text-xs text-muted-foreground">Enable DNS editing to modify security settings.</p>
        )}
      </div>
    </div>
  );
}
