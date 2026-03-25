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
  IconShieldCheck,
  IconCircleCheck,
  IconCircleX,
  IconRefresh,
} from "@tabler/icons-react";
import { toast } from "sonner";
import { verifyCredentialsAction } from "@/actions/admin.actions";
import { PROVIDER_MAIL_CONFIG } from "@/lib/mail-server-config";

interface AdminStepVerifyProps {
  readonly mailboxId: string;
  readonly provider: string;
  readonly emailAddress: string;
  readonly onVerified: () => void;
  /** Step number varies by provider (2 for MS365/SMTP, 3 for GSUITE) */
  readonly stepNumber: number;
}

export function AdminStepVerify({
  mailboxId,
  provider,
  emailAddress,
  onVerified,
  stepNumber,
}: AdminStepVerifyProps) {
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const config = PROVIDER_MAIL_CONFIG[provider];

  async function handleVerify() {
    setVerifying(true);
    setError(null);
    const result = await verifyCredentialsAction({ mailboxId });
    setVerifying(false);

    if (result.success) {
      toast.success("Credentials verified successfully!");
      setVerified(true);
      onVerified();
    } else {
      setError(result.error ?? "Verification failed.");
      toast.error(result.error ?? "Verification failed.");
    }
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b bg-muted/30">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-blue-500/10">
            <IconShieldCheck className="size-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <CardTitle className="text-base">
              Step {stepNumber} — Verify Credentials
            </CardTitle>
            <CardDescription>
              Test the IMAP connection to make sure the credentials work.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 p-6">
        {/* Server details preview */}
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
                <span className="text-muted-foreground">
                  {provider === "MICROSOFT365" ? "Auth" : "Password"}
                </span>
                <p className="font-mono font-medium text-muted-foreground">
                  {provider === "GSUITE"
                    ? "App Password"
                    : provider === "MICROSOFT365"
                      ? "OAuth 2.0 Token"
                      : "Mailbox Password"}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Result */}
        {verified && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-400">
            <IconCircleCheck className="size-5 shrink-0" />
            <span>
              IMAP credentials verified successfully. You can now confirm and
              start warmup.
            </span>
          </div>
        )}
        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-sm text-red-700 dark:text-red-400">
            <IconCircleX className="mt-0.5 size-5 shrink-0" />
            <div>
              <p className="font-medium">Verification Failed</p>
              <p className="text-xs">{error}</p>
            </div>
          </div>
        )}

        {/* Action */}
        <div className="flex items-center gap-2">
          <Button
            onClick={handleVerify}
            disabled={verifying}
            variant={verified ? "outline" : "default"}
            className="shadow-sm"
          >
            {verifying ? (
              <IconLoader2 className="mr-1.5 size-4 animate-spin" />
            ) : verified ? (
              <IconRefresh className="mr-1.5 size-4" />
            ) : (
              <IconShieldCheck className="mr-1.5 size-4" />
            )}
            {verifying
              ? "Verifying..."
              : verified
                ? "Re-verify"
                : "Verify Connection"}
          </Button>
          {/* v8 ignore start -- config always defined for known providers */}
          {verifying && (
            <span className="text-xs text-muted-foreground">
              Connecting to {config?.imapHost}...
            </span>
          )}
          {/* v8 ignore stop */}
        </div>
      </CardContent>
    </Card>
  );
}
