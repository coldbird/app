"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { IconAlertTriangle, IconShieldLock } from "@tabler/icons-react";
import { useServerAction } from "@/hooks/use-server-action";
import { requestDnsEditOtpAction, verifyDnsEditOtpAction } from "@/actions/dns-record.actions";
import type { DnsEditSession } from "@/types/dns-record.types";

interface DnsEditUnlockDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly domainId: string;
  readonly domainName: string;
  readonly onUnlocked: (session: DnsEditSession) => void;
}

export function DnsEditUnlockDialog({
  open,
  onOpenChange,
  domainId,
  domainName,
  onUnlocked,
}: DnsEditUnlockDialogProps) {
  const [step, setStep] = useState<"warning" | "otp">("warning");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  const { execute: executeSend, isPending: sending } = useServerAction({
    successMessage: "Verification code sent to your email.",
    onSuccess: () => setStep("otp"),
  });

  const { execute: executeVerify, isPending: verifying } = useServerAction({
    successMessage: "DNS editing unlocked.",
    onSuccess: () => {
      // handled in manual callback below
    },
  });

  function handleSendCode() {
    setError("");
    executeSend(() => requestDnsEditOtpAction(domainId));
  }

  function handleVerifyCode() {
    setError("");
    executeVerify(async () => {
      const result = await verifyDnsEditOtpAction({ domainId, code });
      if (result.success && result.data) {
        onUnlocked(result.data);
        onOpenChange(false);
        resetState();
      }
      return result;
    });
  }

  function resetState() {
    setStep("warning");
    setCode("");
    setError("");
  }

  function handleOpenChange(open: boolean) {
    if (!open) resetState();
    onOpenChange(open);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconShieldLock className="size-5 text-amber-500" />
            Enable DNS Editing
          </DialogTitle>
          <DialogDescription>
            {step === "warning"
              ? `Verify your identity to edit DNS records for ${domainName}.`
              : "Enter the 6-digit code sent to your email."}
          </DialogDescription>
        </DialogHeader>

        {step === "warning" ? (
          <>
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-950/50">
              <div className="flex gap-3">
                <IconAlertTriangle className="size-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <div className="text-sm text-red-800 dark:text-red-300 space-y-2">
                  <p className="font-semibold">Proceed with extreme caution</p>
                  <p>Editing DNS records can break email delivery, website routing, and other critical services for <strong>{domainName}</strong>.</p>
                  <p>Only modify records if you fully understand the impact. NS records cannot be edited.</p>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => handleOpenChange(false)}>Cancel</Button>
              <Button variant="destructive" onClick={handleSendCode} disabled={sending}>
                {sending ? "Sending..." : "I understand, send code"}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <div className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="dns-otp-code">Verification Code</Label>
                <Input
                  id="dns-otp-code"
                  placeholder="000000"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="text-center text-lg tracking-widest font-mono"
                  autoFocus
                />
              </div>
              {/* v8 ignore next */}
              {error && <p className="text-sm text-destructive">{error}</p>}
              <button
                type="button"
                onClick={handleSendCode}
                disabled={sending}
                className="text-sm text-muted-foreground hover:text-foreground underline"
              >
                {/* v8 ignore next */}
                {sending ? "Resending..." : "Resend code"}
              </button>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setStep("warning")}>Back</Button>
              <Button onClick={handleVerifyCode} disabled={verifying || code.length !== 6}>
                {/* v8 ignore next */}
                {verifying ? "Verifying..." : "Verify & Unlock"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
