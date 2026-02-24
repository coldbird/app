"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  IconPlugConnected,
  IconCircleCheck,
  IconCircleX,
  IconLoader2,
  IconRefresh,
} from "@tabler/icons-react";
import { verifyCredentialsAction } from "@/actions/admin.actions";
import { PROVIDER_MAIL_CONFIG } from "@/lib/mail-server-config";

// ─── Types ──────────────────────────────────────────────────────────────────

interface ConnectionResult {
  readonly success: boolean;
  readonly error?: string;
}

interface AdminConnectionTestCardProps {
  readonly mailboxId: string;
  readonly provider: string;
  readonly emailAddress: string;
  /** Called after a test run with the IMAP/SMTP results */
  readonly onTestComplete?: (result: { imap: boolean; smtp: boolean }) => void;
}

// ─── Component ──────────────────────────────────────────────────────────────

export function AdminConnectionTestCard({
  mailboxId,
  provider,
  emailAddress,
  onTestComplete,
}: AdminConnectionTestCardProps) {
  const [verifying, setVerifying] = useState(false);
  const [imapResult, setImapResult] = useState<ConnectionResult | null>(null);
  const [smtpResult, setSmtpResult] = useState<ConnectionResult | null>(null);

  const config = PROVIDER_MAIL_CONFIG[provider];

  async function handleVerify() {
    setVerifying(true);
    setImapResult(null);
    setSmtpResult(null);
    const result = await verifyCredentialsAction({ mailboxId });
    setVerifying(false);

    if (result.data) {
      setImapResult(result.data.imap);
      setSmtpResult(result.data.smtp);
      onTestComplete?.({
        imap: result.data.imap.success,
        smtp: result.data.smtp.success,
      });
    } else {
      const err: ConnectionResult = { success: false, error: result.error };
      setImapResult(err);
      setSmtpResult(err);
      onTestComplete?.({ imap: false, smtp: false });
    }
  }

  const hasResults = imapResult !== null || smtpResult !== null;
  const allPassed = imapResult && imapResult.success && smtpResult && smtpResult.success;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b bg-muted/30">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-blue-500/10">
            <IconPlugConnected className="size-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <CardTitle className="text-base">Connection Test</CardTitle>
            <CardDescription>
              Test IMAP and SMTP connectivity to verify credentials are working.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 p-6">
        {config && (
          <div className="rounded-lg border bg-muted/20 p-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-muted-foreground">IMAP Server</span>
                <p className="font-mono font-medium">
                  {config.imapHost}:{config.imapPort}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">SMTP Server</span>
                <p className="font-mono font-medium">
                  {config.smtpHost}:{config.smtpPort}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Username</span>
                <p className="font-mono font-medium">{emailAddress}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Password</span>
                <p className="font-mono font-medium text-muted-foreground">
                  {provider === "GSUITE" ? "App Password" : "Mailbox Password"}
                </p>
              </div>
            </div>
          </div>
        )}

        {hasResults && (
          <div className="space-y-2">
            <ConnectionResultRow label="IMAP" result={imapResult} />
            <ConnectionResultRow label="SMTP" result={smtpResult} />
          </div>
        )}

        <div className="flex items-center gap-2">
          <Button
            onClick={handleVerify}
            disabled={verifying}
            variant={allPassed ? "outline" : "default"}
            size="sm"
            className="shadow-sm"
          >
            {verifying ? (
              <IconLoader2 className="mr-1.5 size-4 animate-spin" />
            ) : hasResults ? (
              <IconRefresh className="mr-1.5 size-4" />
            ) : (
              <IconPlugConnected className="mr-1.5 size-4" />
            )}
            {verifying
              ? "Verifying..."
              : hasResults
                ? "Re-verify"
                : "Test Connection"}
          </Button>
          {verifying && (
            <span className="text-xs text-muted-foreground">
              Testing IMAP & SMTP...
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function ConnectionResultRow({
  label,
  result,
}: {
  readonly label: string;
  readonly result: ConnectionResult | null;
}) {
  /* v8 ignore next */
  if (!result) return null;
  return result.success ? (
    <div className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-400">
      <IconCircleCheck className="size-4 shrink-0" />
      <span className="font-medium">{label}</span>
      <span className="text-xs">— connected successfully</span>
    </div>
  ) : (
    <div className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2 text-sm text-red-700 dark:text-red-400">
      <IconCircleX className="mt-0.5 size-4 shrink-0" />
      <div>
        <span className="font-medium">{label}</span>
        {result.error && <p className="text-xs">{result.error}</p>}
      </div>
    </div>
  );
}
