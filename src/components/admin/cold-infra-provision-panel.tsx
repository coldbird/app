"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  IconCircleCheck,
  IconCircleX,
  IconLoader2,
  IconCircleDashed,
  IconAlertTriangle,
  IconBolt,
  IconMailbox,
  IconAt,
} from "@tabler/icons-react";
import { useServerAction } from "@/hooks/use-server-action";
import { startColdInfraProvisionAction, provisionColdInfraMailboxAction, createSenderUsernameForMailboxAction } from "@/actions/admin.actions";
import type { AdminMailboxRow } from "./admin-types";

// ─── Types ───────────────────────────────────────────────────────────────────

type StepLogEntry = {
  readonly step: string;
  readonly status: "ok" | "error" | "pending";
  readonly at: string;
  readonly error?: string;
};

export type ColdInfraProvisionStatus = {
  readonly id: string;
  readonly status: string;
  readonly stepLog: readonly StepLogEntry[] | unknown;
  readonly errorMessage: string | null;
  readonly verificationRecords: Record<string, unknown> | null;
};

interface ColdInfraProvisionPanelProps {
  readonly mailbox: AdminMailboxRow;
  readonly initialProvision: ColdInfraProvisionStatus | null;
}

// ─── Step metadata ────────────────────────────────────────────────────────────

const STEPS: { status: string; label: string }[] = [
  { status: "CREATING_RESOURCE_GROUP", label: "Create Resource Group" },
  { status: "CREATING_EMAIL_SERVICE", label: "Create Email Communication Service" },
  { status: "ADDING_DOMAIN", label: "Add Custom Domain" },
  { status: "VERIFYING_DOMAIN", label: "Verify Domain (DNS propagation)" },
  { status: "CREATING_ACS", label: "Create Communication Service" },
  { status: "LINKING_DOMAIN", label: "Link Email Domain" },
  { status: "ASSIGNING_ROLE", label: "Assign SMTP Role" },
  { status: "COMPLETED", label: "Provisioning Complete" },
];

const STATUS_ORDER = STEPS.map((s) => s.status);

function getStepState(
  stepStatus: string,
  currentStatus: string
): "done" | "active" | "pending" | "error" {
  if (currentStatus === "FAILED") return "pending";
  if (currentStatus === "COMPLETED") return "done";
  const stepIdx = STATUS_ORDER.indexOf(stepStatus);
  const currentIdx = STATUS_ORDER.indexOf(currentStatus);
  if (stepIdx < currentIdx) return "done";
  if (stepIdx === currentIdx) return "active";
  return "pending";
}

// ─── Component ───────────────────────────────────────────────────────────────

const TERMINAL_STATES = new Set(["COMPLETED"]); // FAILED auto-retries
const POLL_INTERVAL_MS = 4000;

export function ColdInfraProvisionPanel({
  mailbox,
  initialProvision,
}: ColdInfraProvisionPanelProps) {
  const domainId = mailbox.domain.id;
  const domainName = mailbox.domain.name;

  const [provision, setProvision] = useState<ColdInfraProvisionStatus | null>(initialProvision);
  const [isPolling, setIsPolling] = useState(
    initialProvision !== null &&
    initialProvision !== undefined &&
      !TERMINAL_STATES.has(initialProvision.status)
  );
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const { execute: startProvision, isPending: isStarting } = useServerAction({
    successMessage: "Provisioning started",
    onSuccess: () => {
      setProvision({ id: "", status: "PENDING", stepLog: [], errorMessage: null, verificationRecords: null });
      setIsPolling(true);
    },
  });

  const { execute: provisionMailbox, isPending: isProvisioningMailbox } = useServerAction({
    successMessage: "Mailbox provisioned on Azure",
  });

  const { execute: createFromAddress, isPending: isCreatingFromAddress } = useServerAction({
    successMessage: "FROM address registered on Azure",
  });

  const advanceStep = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/cold-infra/${domainId}/status`, {
        method: "POST",
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as ColdInfraProvisionStatus;
      setProvision(data);
      if (TERMINAL_STATES.has(data.status)) {
        setIsPolling(false);
      }
    } catch {
      // swallow — poll will retry
    }
  }, [domainId]);

  useEffect(() => {
    if (!isPolling) {
      if (pollingRef.current !== null && pollingRef.current !== undefined) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
      return;
    }
    pollingRef.current = setInterval(() => {
      void advanceStep();
    }, POLL_INTERVAL_MS);
    return () => {
      if (pollingRef.current !== null && pollingRef.current !== undefined) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    };
  }, [isPolling, advanceStep]);

  // ─── Render ─────────────────────────────────────────────────────────────

  // State 1: No provision record
  if (provision === null || provision === undefined) {
    return (
      <Card className="overflow-hidden p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="font-semibold text-sm">coldInfra Azure Infrastructure</h3>
            <p className="text-muted-foreground text-sm mt-1">
              Provision an Azure Communication Services stack for <span className="font-medium">{domainName}</span>.
            </p>
          </div>
          <Button
            size="sm"
            onClick={() => startProvision(() => startColdInfraProvisionAction(domainId, domainName))}
            disabled={isStarting}
          >
            {isStarting ? (
              <IconLoader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <IconBolt className="h-4 w-4 mr-2" />
            )}
            Provision Infrastructure
          </Button>
        </div>
      </Card>
    );
  }

  // State 6: Completed + mailbox already CREATED
  if (provision.status === "COMPLETED" && mailbox.status === "CREATED") {
    return (
      <Card className="overflow-hidden p-6 space-y-3">
        <div className="flex items-center gap-2">
          <IconCircleCheck className="h-5 w-5 text-green-500" />
          <h3 className="font-semibold text-sm">coldInfra Infrastructure — Active</h3>
        </div>
        <div className="text-sm text-muted-foreground space-y-1">
          <div><span className="font-medium">SMTP Host:</span> {mailbox.smtpHost ?? "smtp.azurecomm.net"}</div>
          <div><span className="font-medium">Username:</span> {mailbox.smtpUsername ?? "—"}</div>
          <div><span className="font-medium">Status:</span> <Badge variant="default">CREATED</Badge></div>
        </div>
        {mailbox.senderUsernameCreated ? (
          <div className="flex items-center gap-2 text-sm text-green-600">
            <IconCircleCheck className="h-4 w-4" />
            FROM address registered on Azure
          </div>
        ) : (
          <Button
            size="sm"
            variant="outline"
            onClick={() => createFromAddress(() => createSenderUsernameForMailboxAction(mailbox.id))}
            disabled={isCreatingFromAddress}
          >
            {isCreatingFromAddress ? (
              <IconLoader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <IconAt className="h-4 w-4 mr-2" />
            )}
            Create FROM Address on Azure
          </Button>
        )}
      </Card>
    );
  }

  // State 5: Completed + mailbox NOT yet CREATED
  if (provision.status === "COMPLETED") {
    return (
      <Card className="overflow-hidden p-6 space-y-4">
        <div className="flex items-center gap-2">
          <IconCircleCheck className="h-5 w-5 text-green-500" />
          <h3 className="font-semibold text-sm">Azure Infrastructure Ready</h3>
        </div>
        <p className="text-sm text-muted-foreground">
          The Azure Communication Services stack is provisioned. Create the mailbox on Azure to enable SMTP sending.
        </p>
        <Button
          size="sm"
          onClick={() => provisionMailbox(() => provisionColdInfraMailboxAction(mailbox.id))}
          disabled={isProvisioningMailbox}
        >
          {isProvisioningMailbox ? (
            <IconLoader2 className="h-4 w-4 animate-spin mr-2" />
          ) : (
            <IconMailbox className="h-4 w-4 mr-2" />
          )}
          Create Mailbox on Azure
        </Button>
      </Card>
    );
  }

  // States 2–4: In progress / verifying / failed
  const isFailed = provision.status === "FAILED";

  return (
    <Card className="overflow-hidden p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm">coldInfra Azure Infrastructure</h3>
        <Badge variant="secondary" className="flex items-center gap-1">
          <IconLoader2 className="h-3 w-3 animate-spin" />
          Provisioning…
        </Badge>
      </div>

      {provision.status === "VERIFYING_DOMAIN" && (
        <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
          <IconAlertTriangle className="h-4 w-4 shrink-0" />
          Waiting for Azure domain verification (5–20 min)
        </div>
      )}

      {isFailed && provision.errorMessage && (
        <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
          <IconLoader2 className="h-4 w-4 animate-spin shrink-0" />
          <span>Auto-retrying — {provision.errorMessage}</span>
        </div>
      )}

      {/* Step list */}
      <ol className="space-y-2">
        {STEPS.map(({ status: stepStatus, label }) => {
          const state = getStepState(stepStatus, provision.status);
          return (
            <li key={stepStatus} className="flex items-center gap-3 text-sm">
              {state === "done" && (
                <IconCircleCheck className="h-4 w-4 text-green-500 shrink-0" />
              )}
              {state === "active" && (
                <IconLoader2 className="h-4 w-4 animate-spin text-blue-500 shrink-0" />
              )}
              {state === "error" && (
                <IconCircleX className="h-4 w-4 text-destructive shrink-0" />
              )}
              {state === "pending" && (
                <IconCircleDashed className="h-4 w-4 text-muted-foreground shrink-0" />
              )}
              <span
                className={
                  state === "done"
                    ? "text-foreground"
                    : state === "active"
                    ? "text-foreground font-medium"
                    : "text-muted-foreground"
                }
              >
                {label}
              </span>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

