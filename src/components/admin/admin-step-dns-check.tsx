"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  IconLoader2,
  IconFileCheck,
  IconCircleCheck,
  IconCircleX,
  IconRefresh,
} from "@tabler/icons-react";
import { toast } from "sonner";
import { checkDomainDnsRecordsAction } from "@/actions/admin.actions";

interface AdminStepDnsCheckProps {
  readonly domainName: string;
  readonly cloudflareZoneId: string | null;
  /** Step number displayed in the card header */
  readonly stepNumber: number;
  readonly onVerified: () => void;
}

export function AdminStepDnsCheck({
  domainName,
  cloudflareZoneId,
  stepNumber,
  onVerified,
}: AdminStepDnsCheckProps) {
  const [checking, setChecking] = useState(false);
  const [checked, setChecked] = useState(false);
  const [dkim, setDkim] = useState<boolean | null>(null);
  const [mx, setMx] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  const allPassed = dkim === true && mx === true;

  async function handleCheck() {
    /* v8 ignore start -- button disabled when !cloudflareZoneId */
    if (!cloudflareZoneId) {
      setError("This domain does not have a Cloudflare zone configured. Please verify domain DNS first.");
      return;
    }
    /* v8 ignore stop */

    setChecking(true);
    setError(null);

    const result = await checkDomainDnsRecordsAction(cloudflareZoneId);
    setChecking(false);

    if (!result.success || !result.data) {
      setError(result.error ?? "Failed to check DNS records.");
      toast.error(result.error ?? "Failed to check DNS records.");
      return;
    }

    setDkim(result.data.dkim);
    setMx(result.data.mx);
    setChecked(true);

    if (result.data.dkim && result.data.mx) {
      toast.success("DNS records verified — DKIM and MX are configured.");
      onVerified();
    } else {
      const missing: string[] = [];
      if (!result.data.dkim) missing.push("DKIM");
      if (!result.data.mx) missing.push("MX");
      toast.error(`Missing DNS records: ${missing.join(", ")}`);
    }
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b bg-muted/30">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-amber-500/10">
            <IconFileCheck className="size-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <CardTitle className="text-base">
              Step {stepNumber} — DNS Record Check
            </CardTitle>
            <CardDescription>
              Verify that DKIM and MX records are configured for{" "}
              <span className="font-mono font-medium">{domainName}</span>.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 p-6">
        {/* No zone ID warning */}
        {!cloudflareZoneId && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-sm text-amber-700 dark:text-amber-400">
            <IconCircleX className="mt-0.5 size-5 shrink-0" />
            <div>
              <p className="font-medium">Cloudflare zone not configured</p>
              <p className="text-xs">
                This domain has not been finalized in Cloudflare yet. Complete domain onboarding first.
              </p>
            </div>
          </div>
        )}

        {/* Results */}
        {checked && (
          <div className="space-y-2">
            <DnsRecordRow label="DKIM Record" sublabel="._domainkey TXT or CNAME" passed={dkim} />
            <DnsRecordRow label="MX Record" sublabel="Mail exchange record" passed={mx} />
          </div>
        )}

        {/* All passed */}
        {checked && allPassed && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-400">
            <IconCircleCheck className="size-5 shrink-0" />
            <span>
              DNS records verified. DKIM and MX are properly configured.
            </span>
          </div>
        )}

        {/* Partial failure */}
        {checked && !allPassed && (
          <div className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-700 dark:text-red-400">
            <IconCircleX className="mt-0.5 size-5 shrink-0" />
            <div>
              <p className="font-medium">Missing DNS Records</p>
              <p className="text-xs">
                Ensure the email provider (Google Workspace, Microsoft 365, etc.) has configured
                the required records for this domain, then re-check.
              </p>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-700 dark:text-red-400">
            <IconCircleX className="mt-0.5 size-5 shrink-0" />
            <div>
              <p className="font-medium">Error</p>
              <p className="text-xs">{error}</p>
            </div>
          </div>
        )}

        {/* Action */}
        <div className="flex items-center gap-2">
          <Button
            onClick={handleCheck}
            disabled={checking || !cloudflareZoneId}
            variant={allPassed ? "outline" : "default"}
            className="shadow-sm"
          >
            {checking ? (
              <IconLoader2 className="mr-1.5 size-4 animate-spin" />
            ) : allPassed ? (
              <IconRefresh className="mr-1.5 size-4" />
            ) : (
              <IconFileCheck className="mr-1.5 size-4" />
            )}
            {checking
              ? "Checking..."
              : allPassed
                ? "Re-check"
                : "Check DNS Records"}
          </Button>
          {checking && (
            <span className="text-xs text-muted-foreground">
              Querying Cloudflare DNS records...
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── DNS Record Row ─────────────────────────────────────────────────────────

function DnsRecordRow({
  label,
  sublabel,
  passed,
}: {
  readonly label: string;
  readonly sublabel: string;
  readonly passed: boolean | null;
}) {
  /* v8 ignore next */
  if (passed === null) return null;

  return (
    <div
      className={`flex items-center justify-between rounded-lg border p-3 ${
        passed
          ? "border-emerald-500/20 bg-emerald-500/5"
          : "border-red-500/20 bg-red-500/5"
      }`}
    >
      <div>
        <p className={`text-sm font-medium ${passed ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400"}`}>
          {label}
        </p>
        <p className="text-xs text-muted-foreground">{sublabel}</p>
      </div>
      {passed ? (
        <IconCircleCheck className="size-5 text-emerald-600" />
      ) : (
        <IconCircleX className="size-5 text-red-600" />
      )}
    </div>
  );
}
