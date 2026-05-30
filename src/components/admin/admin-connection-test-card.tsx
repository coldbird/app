"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  IconPlugConnected,
  IconPlugConnectedX,
  IconCircleCheck,
  IconCircleX,
  IconLoader2,
  IconRefresh,
  IconBrandWindows,
} from "@tabler/icons-react";
import { toast } from "sonner";
import { verifyCredentialsAction, initiateM365OAuthAction, disconnectM365OAuthAction } from "@/actions/admin.actions";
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
  /** Whether a valid OAuth token is stored (M365 only) */
  readonly oauthConnected?: boolean;
  /** ISO string of when the OAuth token expires (M365 only) */
  readonly oauthTokenExpiresAt?: string | null;
  /** Called after a test run with the IMAP/SMTP results */
  readonly onTestComplete?: (result: { imap: boolean; smtp: boolean }) => void;
}

const IS_M365 = (provider: string) => provider === "MICROSOFT365";

// ─── Component ──────────────────────────────────────────────────────────────

export function AdminConnectionTestCard({
  mailboxId,
  provider,
  emailAddress,
  oauthConnected = false,
  oauthTokenExpiresAt,
  onTestComplete,
}: AdminConnectionTestCardProps) {
  const router = useRouter();
  const [verifying, setVerifying] = useState(false);
  const [connectingOAuth, setConnectingOAuth] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [imapResult, setImapResult] = useState<ConnectionResult | null>(null);
  const [smtpResult, setSmtpResult] = useState<ConnectionResult | null>(null);

  const config = PROVIDER_MAIL_CONFIG[provider];
  const isM365 = IS_M365(provider);
  const canTest = !isM365 || oauthConnected;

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
      if (result.data.autoActivated) {
        toast.success("Mailbox automatically confirmed and activated.");
        router.refresh();
      }
    } else {
      const err: ConnectionResult = { success: false, error: result.error };
      setImapResult(err);
      setSmtpResult(err);
      onTestComplete?.({ imap: false, smtp: false });
    }
  }

  async function handleConnectOAuth() {
    setConnectingOAuth(true);
    const result = await initiateM365OAuthAction(mailboxId);
    setConnectingOAuth(false);
    if (!result.success || !result.data) {
      toast.error(result.error ?? "Failed to start Microsoft login.");
      return;
    }
    window.location.href = result.data.url;
  }

  async function handleDisconnectOAuth() {
    setDisconnecting(true);
    const result = await disconnectM365OAuthAction(mailboxId);
    setDisconnecting(false);
    if (!result.success) {
      toast.error(result.error ?? "Failed to disconnect OAuth.");
      return;
    }
    toast.success("Microsoft OAuth disconnected.");
    router.refresh();
  }

  const hasResults = imapResult !== null || smtpResult !== null;
  /* v8 ignore next -- smtpResult is always set alongside imapResult in handleVerify */
  const allPassed = imapResult?.success && smtpResult?.success;

  const expiryLabel = oauthTokenExpiresAt
    ? new Date(oauthTokenExpiresAt).toLocaleString(undefined, {
        dateStyle: "short",
        timeStyle: "short",
      })
    : null;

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
              {isM365
                ? "Verify IMAP and SMTP connectivity via Microsoft OAuth 2.0."
                : "Test IMAP and SMTP connectivity to verify credentials are working."}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 p-6">

        {/* ── M365 OAuth section ─────────────────────────────────────────── */}
        {isM365 && (
          <div className="rounded-lg border bg-muted/20 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-medium">
                <IconBrandWindows className="size-4" />
                Microsoft OAuth 2.0
              </div>
              {oauthConnected ? (
                <Badge variant="outline" className="gap-1 border-emerald-500/40 text-emerald-700 dark:text-emerald-400">
                  <IconCircleCheck className="size-3" />
                  Connected
                </Badge>
              ) : (
                <Badge variant="outline" className="gap-1 border-orange-500/40 text-orange-700 dark:text-orange-400">
                  <IconPlugConnectedX className="size-3" />
                  Not Connected
                </Badge>
              )}
            </div>

            {oauthConnected && expiryLabel && (
              <p className="text-xs text-muted-foreground">
                Token expires: {expiryLabel}
              </p>
            )}

            <div className="flex gap-2">
              {!oauthConnected ? (
                <Button
                  size="sm"
                  variant="default"
                  onClick={handleConnectOAuth}
                  disabled={connectingOAuth}
                  className="shadow-sm"
                >
                  {connectingOAuth ? (
                    <IconLoader2 className="mr-1.5 size-4 animate-spin" />
                  ) : (
                    <IconBrandWindows className="mr-1.5 size-4" />
                  )}
                  {connectingOAuth ? "Redirecting…" : "Connect Microsoft Account"}
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleDisconnectOAuth}
                  disabled={disconnecting}
                  className="text-destructive hover:text-destructive"
                >
                  {disconnecting ? (
                    <IconLoader2 className="mr-1.5 size-4 animate-spin" />
                  ) : (
                    <IconPlugConnectedX className="mr-1.5 size-4" />
                  )}
                  {disconnecting ? "Disconnecting…" : "Disconnect"}
                </Button>
              )}
            </div>
          </div>
        )}

        {/* ── Server info (non-M365) ──────────────────────────────────────── */}
        {!isM365 && config && (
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

        {/* ── Test results ───────────────────────────────────────────────── */}
        {hasResults && (
          <div className="space-y-2">
            <ConnectionResultRow label="IMAP" result={imapResult} />
            <ConnectionResultRow label="SMTP" result={smtpResult} />
          </div>
        )}

        {/* ── Test button ─────────────────────────────────────────────────── */}
        <div className="flex items-center gap-2">
          <Button
            onClick={handleVerify}
            disabled={verifying || !canTest}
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
              {isM365 ? "Testing IMAP & SMTP via OAuth…" : "Testing IMAP & SMTP..."}
            </span>
          )}
          {isM365 && !oauthConnected && (
            <span className="text-xs text-muted-foreground">
              Connect Microsoft Account first to enable testing.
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

