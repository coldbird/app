"use client";

import { useState, useTransition } from "react";
import { boolText } from "@/lib/utils";
import type { MailboxDiagnosis, DiagnosisSeverity } from "@/types/health.types";
import { getDiagnosisAction } from "@/actions/health.actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  IconStethoscope,
  IconLoader2,
  IconAlertTriangle,
  IconAlertCircle,
  IconInfoCircle,
  IconChevronDown,
  IconCircleCheck,
} from "@tabler/icons-react";

const SEVERITY_CONFIG: Record<DiagnosisSeverity, { icon: typeof IconAlertTriangle; color: string; badgeVariant: "destructive" | "secondary" | "outline" }> = {
  critical: { icon: IconAlertCircle, color: "text-red-600", badgeVariant: "destructive" },
  warning: { icon: IconAlertTriangle, color: "text-amber-600", badgeVariant: "secondary" },
  info: { icon: IconInfoCircle, color: "text-blue-600", badgeVariant: "outline" },
};

export function HealthDiagnosisCard() {
  const [diagnoses, setDiagnoses] = useState<readonly MailboxDiagnosis[] | null>(null);
  const [isPending, startTransition] = useTransition();

  function runDiagnosis() {
    startTransition(async () => {
      const result = await getDiagnosisAction();
      if (result.success && result.data) {
        setDiagnoses(result.data);
      }
    });
  }

  const totalIssues = diagnoses ? diagnoses.reduce((sum, d) => sum + d.diagnoses.length, 0) : 0;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <IconStethoscope className="size-4" />
            Mailbox Diagnosis
          </CardTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={runDiagnosis}
            disabled={isPending}
          >
            {isPending ? (
              <IconLoader2 className="size-3.5 mr-1 animate-spin" />
            ) : (
              <IconStethoscope className="size-3.5 mr-1" />
            )}
            {diagnoses ? "Re-scan" : "Run Diagnosis"}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {!diagnoses ? (
          <p className="text-sm text-muted-foreground">
            Analyzes degraded mailboxes and identifies root causes with actionable recommendations.
          </p>
        ) : diagnoses.length === 0 ? (
          <div className="flex items-center gap-2 text-sm text-emerald-600">
            <IconCircleCheck className="size-4" />
            No degraded mailboxes found — all mailboxes are healthy.
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Found {totalIssues} issue{boolText(totalIssues !== 1, "s", "")} across {diagnoses.length} mailbox{boolText(diagnoses.length !== 1, "es", "")}.
            </p>
            {diagnoses.map((d) => (
              <MailboxDiagnosisItem key={d.mailboxId} diagnosis={d} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function MailboxDiagnosisItem({ diagnosis }: { readonly diagnosis: MailboxDiagnosis }) {
  const [open, setOpen] = useState(true);
  const hasCritical = diagnosis.diagnoses.some((d) => d.severity === "critical");

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger className="flex w-full items-center justify-between rounded-lg border px-3 py-2 hover:bg-muted/50 transition-colors">
        <div className="flex items-center gap-2 text-sm">
          {hasCritical && <IconAlertCircle className="size-3.5 text-red-600" />}
          <span className="font-medium">{diagnosis.emailAddress}</span>
          <span className="text-muted-foreground">({diagnosis.domainName})</span>
          <Badge variant="outline" className="text-xs ml-1">
            {diagnosis.diagnoses.length} issue{diagnosis.diagnoses.length !== 1 ? "s" : ""}
          </Badge>
        </div>
        {/* v8 ignore next -- CSS-only toggle */}
        <IconChevronDown className={`size-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </CollapsibleTrigger>
      <CollapsibleContent className="px-3 pt-2 space-y-2">
        {diagnosis.diagnoses.map((item) => {
          const config = SEVERITY_CONFIG[item.severity];
          const SeverityIcon = config.icon;
          return (
            <div key={item.ruleId} className="rounded-md border p-3 space-y-1.5">
              <div className="flex items-center gap-2">
                <SeverityIcon className={`size-3.5 ${config.color}`} />
                <span className="text-sm font-medium">{item.title}</span>
                <Badge variant={config.badgeVariant} className="text-[10px] px-1.5 py-0">
                  {item.severity}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">{item.description}</p>
              <p className="text-xs text-foreground/80">
                <span className="font-medium">Recommendation:</span> {item.recommendation}
              </p>
            </div>
          );
        })}
      </CollapsibleContent>
    </Collapsible>
  );
}
