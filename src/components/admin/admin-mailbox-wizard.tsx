"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import {
  IconCircleCheck,
  IconCircleDashed,
  IconCircleDot,
} from "@tabler/icons-react";
import { AdminStepTotp } from "./admin-step-totp";
import { AdminStepAppPassword } from "./admin-step-app-password";
import { AdminStepVerify } from "./admin-step-verify";
import { AdminStepDnsCheck } from "./admin-step-dns-check";
import type { AdminMailboxRow } from "./admin-types";

// ─── Types ──────────────────────────────────────────────────────────────────

type StepKey = "totp" | "appPassword" | "verify" | "dnsCheck";

interface StepDef {
  readonly key: StepKey;
  readonly label: string;
}

// ─── Step definitions per provider ──────────────────────────────────────────

const GSUITE_STEPS: StepDef[] = [
  { key: "totp", label: "TOTP Setup" },
  { key: "appPassword", label: "App Password" },
  { key: "verify", label: "Verify Credentials" },
  { key: "dnsCheck", label: "DNS Check" },
];

const DEFAULT_STEPS: StepDef[] = [
  { key: "verify", label: "Verify Credentials" },
  { key: "dnsCheck", label: "DNS Check" },
];

function getSteps(provider: string): StepDef[] {
  return provider === "GSUITE" ? GSUITE_STEPS : DEFAULT_STEPS;
}

// ─── Component ──────────────────────────────────────────────────────────────

interface AdminMailboxWizardProps {
  readonly mailbox: AdminMailboxRow;
  /** Called when all wizard steps are complete (credentials verified) */
  readonly onAllStepsComplete: () => void;
}

export function AdminMailboxWizard({
  mailbox,
  onAllStepsComplete,
}: AdminMailboxWizardProps) {
  const steps = getSteps(mailbox.provider);

  // Derive initial completion state from existing saved data
  const [completed, setCompleted] = useState<Record<StepKey, boolean>>(() => ({
    totp: !!mailbox.totpSecret,
    appPassword: !!mailbox.appPassword,
    verify: false, // always require fresh verification
    dnsCheck: false, // always require fresh DNS check
  }));

  // Track locally saved values so children can reflect updates
  const [totpSecret, setTotpSecret] = useState(mailbox.totpSecret);
  const [appPassword, setAppPassword] = useState(mailbox.appPassword);

  function markComplete(key: StepKey) {
    setCompleted((prev) => {
      const next = { ...prev, [key]: true };
      // Check if all required steps for this provider are now complete
      const allDone = steps.every((s) => next[s.key]);
      if (allDone) onAllStepsComplete();
      return next;
    });
  }

  /** Which step index is the current active one? */
  function activeStepIndex(): number {
    for (let i = 0; i < steps.length; i++) {
      if (!completed[steps[i].key]) return i;
    }
    return steps.length; // all done
  }

  const activeIdx = activeStepIndex();

  return (
    <div className="space-y-6">
      {/* Step indicator bar */}
      <div className="flex items-center gap-2 overflow-x-auto rounded-xl border bg-muted/20 p-3">
        {steps.map((step, idx) => {
          const isDone = completed[step.key];
          const isActive = idx === activeIdx;
          return (
            <div key={step.key} className="flex items-center gap-2">
              {idx > 0 && (
                <div
                  className={`h-px w-6 ${isDone ? "bg-emerald-500/50" : "bg-border"}`}
                />
              )}
              <Badge
                variant={isDone ? "default" : isActive ? "secondary" : "outline"}
                className={`gap-1.5 text-xs font-medium transition-all ${
                  isDone
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                    : isActive
                      ? "ring-2 ring-primary/20"
                      : "opacity-50"
                }`}
              >
                {isDone ? (
                  <IconCircleCheck className="size-3.5" />
                ) : isActive ? (
                  <IconCircleDot className="size-3.5" />
                ) : (
                  <IconCircleDashed className="size-3.5" />
                )}
                {step.label}
              </Badge>
            </div>
          );
        })}
        {steps.every((s) => completed[s.key]) && (
          <>
            <div className="h-px w-6 bg-emerald-500/50" />
            <Badge
              variant="default"
              className="gap-1.5 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/20 text-xs font-medium"
            >
              <IconCircleCheck className="size-3.5" />
              Ready to Confirm
            </Badge>
          </>
        )}
      </div>

      {/* Step content — render the active step */}
      {steps.map((step, idx) => {
        const isDone = completed[step.key];
        const isActive = idx === activeIdx;

        // Show completed steps in a collapsed state, active step expanded,
        // future steps hidden
        if (!isDone && !isActive) return null;

        return (
          <div
            key={step.key}
            className={isDone && !isActive ? "opacity-60 transition-opacity" : ""}
          >
            {step.key === "totp" && (
              <AdminStepTotp
                mailboxId={mailbox.id}
                savedSecret={totpSecret}
                onSaved={(secret) => {
                  setTotpSecret(secret);
                  markComplete("totp");
                }}
              />
            )}
            {step.key === "appPassword" && (
              <AdminStepAppPassword
                mailboxId={mailbox.id}
                savedAppPassword={appPassword}
                onSaved={(pw) => {
                  setAppPassword(pw);
                  markComplete("appPassword");
                }}
              />
            )}
            {step.key === "verify" && (
              <AdminStepVerify
                mailboxId={mailbox.id}
                provider={mailbox.provider}
                emailAddress={mailbox.emailAddress}
                stepNumber={idx + 1}
                onVerified={() => markComplete("verify")}
              />
            )}
            {step.key === "dnsCheck" && (
              <AdminStepDnsCheck
                domainName={mailbox.domain.name}
                cloudflareZoneId={mailbox.domain.cloudflareZoneId}
                stepNumber={idx + 1}
                onVerified={() => markComplete("dnsCheck")}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
