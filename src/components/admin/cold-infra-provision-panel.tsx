"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  IconCircleCheck,
  IconCircleX,
  IconLoader2,
  IconCircleDashed,
  IconAlertTriangle,
  IconClock,
  IconInfoCircle,
  IconChevronDown,
  IconChevronRight,
} from "@tabler/icons-react";
import type { AdminMailboxRow } from "./admin-types";

// ─── Types ────────────────────────────────────────────────────────────────────

type StepLogEntry = {
  readonly step: string;
  readonly status: "ok" | "error" | "pending";
  readonly at: string;
  readonly error?: string;
};

export type ColdInfraProvisionStatus = {
  readonly id: string;
  readonly status: string;
  readonly failedStep: string | null;
  readonly stepLog: readonly StepLogEntry[] | unknown;
  readonly errorMessage: string | null;
  readonly verificationRecords: Record<string, unknown> | null;
  readonly systemMailboxesCreated: boolean;
};

interface ColdInfraProvisionPanelProps {
  readonly mailbox: AdminMailboxRow;
  readonly initialProvision: ColdInfraProvisionStatus | null;
}

// ─── Step metadata ────────────────────────────────────────────────────────────

const STEPS: { status: string; label: string }[] = [
  { status: "CREATING_RESOURCE_GROUP", label: "Create Resource Group" },
  { status: "CREATING_EMAIL_SERVICE",  label: "Create Email Service" },
  { status: "ADDING_DOMAIN",           label: "Add Custom Domain" },
  { status: "VERIFYING_DOMAIN",        label: "Verify Domain DNS" },
  { status: "CREATING_ACS",            label: "Create Communication Service" },
  { status: "LINKING_DOMAIN",          label: "Link Email Domain" },
  { status: "ASSIGNING_ROLE",          label: "Assign SMTP Role" },
  { status: "COMPLETED",               label: "Complete" },
];

const STATUS_ORDER = STEPS.map((s) => s.status);

const STEP_LABEL_MAP: Record<string, string> = {
  PENDING:                 "Checking prerequisites",
  CREATING_RESOURCE_GROUP: "Creating Azure Resource Group",
  CREATING_EMAIL_SERVICE:  "Creating Email Communication Service",
  ADDING_DOMAIN:           "Adding custom domain",
  VERIFYING_DOMAIN:        "Verifying domain DNS records",
  CREATING_ACS:            "Creating Azure Communication Service",
  LINKING_DOMAIN:          "Linking email domain to ACS",
  ASSIGNING_ROLE:          "Assigning SMTP Entra role",
  COMPLETED:               "Provisioning complete",
};

const TERMINAL_STATES = new Set(["COMPLETED"]);
const POLL_INTERVAL_MS = 4_000;

// ─── Error humanization ───────────────────────────────────────────────────────

export function humanizeError(raw: string): string {
  if (/AuthorizationFailed|does not have authorization|authorization/i.test(raw))
    return "Azure RBAC permissions not yet propagated — the queue will retry automatically.";
  if (/username is not available/i.test(raw))
    return "SMTP username conflict in Azure — trying an alternate name on next attempt.";
  if (/alreadyExists|primaryKeyViolation/i.test(raw))
    return "Resource already exists in Azure — continuing idempotently.";
  if (/DeploymentActive|isStillProvisioning|is in provisioning state/i.test(raw))
    return "Azure is still creating the previous resource — waiting for it to finish.";
  if (/DomainVerification|DNS propagat|nameserver/i.test(raw))
    return "Waiting for DNS records to propagate across the internet (can take up to 24 h).";
  if (/Stalwart/i.test(raw))
    return "Could not register the mailbox on the mail server — will retry.";
  return "Unexpected error — see technical details below.";
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getStepState(
  stepStatus: string,
  currentStatus: string,
  failedStep: string | null,
): "done" | "active" | "pending" | "error" {
  if (currentStatus === "FAILED") {
    if (stepStatus === failedStep) return "error";
    const si = STATUS_ORDER.indexOf(stepStatus);
    const fi = STATUS_ORDER.indexOf(failedStep ?? "");
    return fi >= 0 && si < fi ? "done" : "pending";
  }
  if (currentStatus === "COMPLETED") return "done";
  const si = STATUS_ORDER.indexOf(stepStatus);
  const ci = STATUS_ORDER.indexOf(currentStatus);
  if (si < ci) return "done";
  if (si === ci) return "active";
  return "pending";
}

function safeStepLog(raw: unknown): StepLogEntry[] {
  return Array.isArray(raw) ? (raw as StepLogEntry[]) : [];
}

function relativeTime(isoAt: string): string {
  const diffMs = Date.now() - new Date(isoAt).getTime();
  const s = Math.round(diffMs / 1_000);
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return `${h}h ago`;
}

// ─── StepProgress ─────────────────────────────────────────────────────────────

function StepProgress({
  status,
  failedStep,
}: {
  status: string;
  failedStep: string | null;
}) {
  return (
    <ol className="space-y-1.5">
      {STEPS.map(({ status: stepStatus, label }) => {
        const state = getStepState(stepStatus, status, failedStep);
        return (
          <li key={stepStatus} className="flex items-center gap-2.5 text-sm">
            {state === "done"    && <IconCircleCheck  className="h-4 w-4 text-green-500 shrink-0" />}
            {state === "active"  && <IconLoader2      className="h-4 w-4 animate-spin text-blue-500 shrink-0" />}
            {state === "error"   && <IconCircleX      className="h-4 w-4 text-destructive shrink-0" />}
            {state === "pending" && <IconCircleDashed className="h-4 w-4 text-muted-foreground shrink-0" />}
            <span
              className={
                state === "done"   ? "text-foreground" :
                state === "active" ? "font-medium text-foreground" :
                                     "text-muted-foreground"
              }
            >
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

// ─── LogEntry ─────────────────────────────────────────────────────────────────

function LogEntry({ entry }: { entry: StepLogEntry }) {
  const [techOpen, setTechOpen] = useState(false);
  const label    = STEP_LABEL_MAP[entry.step] ?? entry.step;
  const hasError = entry.status === "error" && !!entry.error;

  return (
    <li className="flex gap-3">
      <div className="mt-0.5 shrink-0">
        {entry.status === "ok"      && <IconCircleCheck className="h-4 w-4 text-green-500" />}
        {entry.status === "error"   && <IconCircleX     className="h-4 w-4 text-destructive" />}
        {entry.status === "pending" && <IconClock       className="h-4 w-4 text-amber-500" />}
      </div>
      <div className="flex-1 min-w-0 space-y-0.5">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-sm font-medium">{label}</span>
          <span className="text-xs text-muted-foreground whitespace-nowrap shrink-0">
            {relativeTime(entry.at)}
          </span>
        </div>
        {hasError && (
          <p className="text-sm text-muted-foreground">{humanizeError(entry.error ?? "")}</p>
        )}
        {hasError && (
          <button
            type="button"
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            onClick={() => setTechOpen((o) => !o)}
            aria-expanded={techOpen}
            aria-label="Toggle technical details"
          >
            {techOpen
              ? <IconChevronDown  className="h-3 w-3" />
              : <IconChevronRight className="h-3 w-3" />}
            Technical details
          </button>
        )}
        {hasError && techOpen && (
          <pre className="mt-1 rounded border bg-muted px-2 py-1.5 text-xs text-muted-foreground whitespace-pre-wrap break-all">
            {entry.error}
          </pre>
        )}
      </div>
    </li>
  );
}

// ─── LogTimeline ──────────────────────────────────────────────────────────────

function LogTimeline({ entries }: { entries: StepLogEntry[] }) {
  const [open, setOpen] = useState(false);
  if (entries.length === 0) return null;
  return (
    <div className="border-t pt-4">
      <button
        type="button"
        className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground transition-colors"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Toggle queue log"
      >
        {open
          ? <IconChevronDown  className="h-3.5 w-3.5" />
          : <IconChevronRight className="h-3.5 w-3.5" />}
        Queue log ({entries.length})
      </button>
      {open && (
        <ul className="mt-3 space-y-3">
          {[...entries].reverse().map((e, i) => (
            <LogEntry key={i} entry={e} />
          ))}
        </ul>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function ColdInfraProvisionPanel({
  mailbox,
  initialProvision,
}: ColdInfraProvisionPanelProps) {
  const domainId = mailbox.domain.id;

  const [provision, setProvision] = useState<ColdInfraProvisionStatus | null>(initialProvision);
  const [isPolling, setIsPolling] = useState(
    initialProvision !== null &&
    initialProvision !== undefined &&
      !TERMINAL_STATES.has(initialProvision.status),
  );
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const pollStatus = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/cold-infra/${domainId}/status`, { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as ColdInfraProvisionStatus;
      setProvision(data);
      if (TERMINAL_STATES.has(data.status)) setIsPolling(false);
    } catch {
      // swallow — next interval will retry
    }
  }, [domainId]);

  useEffect(() => {
    if (!isPolling) {
      if (pollingRef.current) { clearInterval(pollingRef.current); pollingRef.current = null; }
      return;
    }
    pollingRef.current = setInterval(() => { void pollStatus(); }, POLL_INTERVAL_MS);
    return () => {
      if (pollingRef.current) { clearInterval(pollingRef.current); pollingRef.current = null; }
    };
  }, [isPolling, pollStatus]);

  const entries = safeStepLog(provision?.stepLog);

  // ── No provision record yet ───────────────────────────────────────────────
  if (!provision) {
    return (
      <Card className="overflow-hidden p-6">
        <div className="flex items-start gap-3">
          <IconInfoCircle className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
          <div>
            <h3 className="font-semibold text-sm">coldInfra — Awaiting Auto-Provisioning</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              No infrastructure record yet for{" "}
              <span className="font-medium">{mailbox.domain.name}</span>. The queue will start
              provisioning automatically once nameservers are active (runs every 15 minutes).
            </p>
          </div>
        </div>
      </Card>
    );
  }

  const isFailed    = provision.status === "FAILED";
  const isVerifying = provision.status === "VERIFYING_DOMAIN";
  const isCompleted = provision.status === "COMPLETED";

  // ── Completed + mailbox fully provisioned ────────────────────────────────
  if (isCompleted && mailbox.senderUsernameCreated) {
    return (
      <Card className="overflow-hidden p-6 space-y-4">
        <div className="flex items-center gap-2">
          <IconCircleCheck className="h-5 w-5 text-green-500" />
          <h3 className="font-semibold text-sm">coldInfra Infrastructure — Active</h3>
          <Badge
            variant="outline"
            className="ml-auto text-green-700 border-green-300 bg-green-50 dark:bg-green-950/30 dark:text-green-400"
          >
            Operational
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-lg border bg-muted/30 p-3 space-y-1">
            <p className="font-medium text-xs uppercase tracking-wide text-muted-foreground">
              SMTP (outbound)
            </p>
            <p className="font-mono text-xs">{mailbox.smtpHost ?? "mail.coldbirds.com"}:587</p>
            <p className="font-mono text-xs text-muted-foreground">{mailbox.smtpUsername ?? "—"}</p>
          </div>
          <div className="rounded-lg border bg-muted/30 p-3 space-y-1">
            <p className="font-medium text-xs uppercase tracking-wide text-muted-foreground">
              IMAP — Stalwart (inbound)
            </p>
            <p className="font-mono text-xs">{mailbox.imapHost ?? "mail.coldbirds.com"}:993</p>
            <p className="font-mono text-xs text-muted-foreground">{mailbox.imapUsername ?? "—"}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-sm">
          {provision.systemMailboxesCreated ? (
            <>
              <IconCircleCheck className="h-4 w-4 text-green-500" />
              <span className="text-muted-foreground">System mailboxes created</span>
              <span className="text-xs text-muted-foreground">(bounce, postmaster, noreply-dmarc)</span>
            </>
          ) : (
            <>
              <IconCircleDashed className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">System mailboxes not created</span>
            </>
          )}
        </div>

        <LogTimeline entries={entries} />
      </Card>
    );
  }

  // ── Completed but mailboxes not yet provisioned ───────────────────────────
  if (isCompleted) {
    return (
      <Card className="overflow-hidden p-6 space-y-4">
        <div className="flex items-center gap-2">
          <IconLoader2 className="h-5 w-5 animate-spin text-blue-500" />
          <h3 className="font-semibold text-sm">
            Infrastructure Ready — Queue Provisioning Mailboxes
          </h3>
        </div>
        <p className="text-sm text-muted-foreground">
          Azure infrastructure is complete. The queue is now creating the mailbox accounts on
          Azure and the mail server.
        </p>
        <StepProgress status={provision.status} failedStep={provision.failedStep ?? null} />
        <LogTimeline entries={entries} />
      </Card>
    );
  }

  // ── In progress / verifying / failed ─────────────────────────────────────
  return (
    <Card className="overflow-hidden p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-sm">coldInfra Azure Infrastructure</h3>
        <Badge
          variant="secondary"
          className={isFailed ? "text-destructive border-destructive/30" : "flex items-center gap-1"}
        >
          {!isFailed && <IconLoader2 className="h-3 w-3 animate-spin" />}
          {isFailed ? "Retrying…" : "Provisioning…"}
        </Badge>
      </div>

      {isVerifying && (
        <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 dark:bg-amber-950/30 px-3 py-2.5 text-sm text-amber-700 dark:text-amber-400">
          <IconAlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            Waiting for Azure domain verification (5–20 min). DNS records must propagate across the
            internet before Azure can verify ownership.
          </span>
        </div>
      )}

      {isFailed && provision.errorMessage && (
        <div className="rounded-md border border-red-200 bg-red-50 dark:bg-red-950/30 px-3 py-2.5 space-y-1">
          <div className="flex items-start gap-2 text-sm text-red-700 dark:text-red-400">
            <IconCircleX className="h-4 w-4 shrink-0 mt-0.5" />
            <p>{humanizeError(provision.errorMessage)}</p>
          </div>
          <p className="text-xs text-muted-foreground pl-6">
            The queue will retry automatically on the next 15-minute cycle.
          </p>
        </div>
      )}

      <StepProgress status={provision.status} failedStep={provision.failedStep ?? null} />
      <LogTimeline entries={entries} />
    </Card>
  );
}
