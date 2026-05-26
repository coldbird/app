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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  IconBolt,
  IconCircleCheck,
  IconCircleDashed,
  IconCircleX,
  IconLoader2,
  IconRefresh,
  IconCircleOff,
} from "@tabler/icons-react";
import { toast } from "sonner";
import {
  verifyCredentialsAction,
  updateAdminMailboxAction,
  confirmMailboxAction,
  adminUpdateMailboxWarmupConfigAction,
  adminEnableMailboxWarmupAction,
} from "@/actions/admin.actions";
import { SEQUENCER_TYPE_CONFIG } from "@/lib/ui-constants";
import type { AdminMailboxRow, AdminSequencerOption } from "./admin-types";

// ─── Constants ──────────────────────────────────────────────────────────────

const DEFAULT_WARMUP_CONFIG = {
  dailyWarmupLimit: 20,
  incrementPerDay: 2,
  disableSlowRamp: true,
  openRate: 87,
  replyRate: 87,
  spamProtection: 100,
  markImportant: 36,
  weekdaysOnly: false,
  readEmulation: true,
  warmCustomTrackingDomain: false,
  tagIds: [] as string[],
};

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

type StepStatus = "pending" | "running" | "success" | "failed" | "waiting" | "skipped";

interface StepState {
  readonly status: StepStatus;
  readonly error?: string;
}

const STEP_KEYS = [
  "testConnection",
  "saveNotes",
  "selectSequencer",
  "confirmConnect",
  "pushConfig",
  "enableWarmup",
] as const;

type StepKey = (typeof STEP_KEYS)[number];

const STEP_LABELS: Record<StepKey, string> = {
  testConnection: "Test Connection",
  saveNotes: "Save Admin Notes",
  selectSequencer: "Select Sequencer",
  confirmConnect: "Confirm & Connect",
  pushConfig: "Push Warmup Config",
  enableWarmup: "Enable Warmup",
};


// ─── Types ──────────────────────────────────────────────────────────────────

interface AdminQuickActivateProps {
  readonly mailbox: AdminMailboxRow;
  readonly sequencers: ReadonlyArray<AdminSequencerOption>;
}

// ─── Component ──────────────────────────────────────────────────────────────

export function AdminQuickActivate({
  mailbox,
  sequencers,
}: AdminQuickActivateProps) {
  const router = useRouter();
  const [isRunning, setIsRunning] = useState(false);
  const [steps, setSteps] = useState<Record<StepKey, StepState>>(() =>
    Object.fromEntries(STEP_KEYS.map((k) => [k, { status: "pending" as StepStatus }])) as Record<StepKey, StepState>,
  );
  const [failedAtStep, setFailedAtStep] = useState<StepKey | null>(null);
  const [selectedSequencerId, setSelectedSequencerId] = useState<string>(
    sequencers.length === 1 ? sequencers[0].id : "",
  );
  const [waitingForSequencer, setWaitingForSequencer] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);

  // Gate: credentials must be present
  const isGsuite = mailbox.provider === "GSUITE";
  const isM365 = mailbox.provider === "MICROSOFT365";
  const credentialsReady = isGsuite
    ? !!mailbox.totpSecret && !!mailbox.appPassword
    : isM365
      ? !!mailbox.oauthAccessToken
      : !!mailbox.password;

  function updateStep(key: StepKey, state: StepState) {
    setSteps((prev) => ({ ...prev, [key]: state }));
  }

  async function runActivation(startFrom?: StepKey) {
    setIsRunning(true);
    setFailedAtStep(null);
    setHasStarted(true);

    const startIdx = startFrom ? STEP_KEYS.indexOf(startFrom) : 0;

    // Reset steps from startIdx onward
    const resetSteps = { ...steps };
    for (let i = startIdx; i < STEP_KEYS.length; i++) {
      resetSteps[STEP_KEYS[i]] = { status: "pending" };
    }
    setSteps(resetSteps);

    // Step 1: Test Connection
    if (startIdx <= 0) {
      updateStep("testConnection", { status: "running" });
      const testResult = await verifyCredentialsAction({ mailboxId: mailbox.id });

      if (!testResult.data || !testResult.data.imap.success || !testResult.data.smtp.success) {
        const errors: string[] = [];
        if (testResult.data) {
          if (!testResult.data.imap.success) errors.push(`IMAP: ${testResult.data.imap.error ? testResult.data.imap.error : "failed"}`);
          /* v8 ignore next */
          if (!testResult.data.smtp.success) errors.push(`SMTP: ${testResult.data.smtp.error ? testResult.data.smtp.error : "failed"}`);
        } else {
          /* v8 ignore next */
          errors.push(testResult.error ? testResult.error : "Connection test failed");
        }
        updateStep("testConnection", { status: "failed", error: errors.join("; ") });
        setFailedAtStep("testConnection");
        setIsRunning(false);
        return;
      }
      updateStep("testConnection", { status: "success" });
    }

    // Step 2: Save Admin Notes
    if (startIdx <= 1) {
      updateStep("saveNotes", { status: "running" });
      const noteText = `Activate on ${formatDate(new Date())}`;
      const notesResult = await updateAdminMailboxAction({
        id: mailbox.id,
        adminNotes: noteText,
      });
      if (!notesResult.success) {
        updateStep("saveNotes", { status: "failed", error: notesResult.error ? notesResult.error : "Failed to save notes" });
        setFailedAtStep("saveNotes");
        setIsRunning(false);
        return;
      }
      updateStep("saveNotes", { status: "success" });
    }

    // Step 3: Select Sequencer
    if (startIdx <= 2) {
      if (sequencers.length === 0) {
        // No sequencers available — skip sequencer + downstream steps gracefully
        updateStep("selectSequencer", { status: "skipped" });
        updateStep("confirmConnect", { status: "skipped" });
        updateStep("pushConfig", { status: "skipped" });
        updateStep("enableWarmup", { status: "skipped" });
        setIsRunning(false);
        toast.info("Connection tested and notes saved. No sequencer available — connect one later.");
        router.refresh();
        return;
      }

      if (sequencers.length === 1) {
        /* v8 ignore next -- sequencers[0] guaranteed by length === 1 */
        setSelectedSequencerId(sequencers[0]?.id ?? "");
      } else if (!selectedSequencerId) {
        // Multiple sequencers — pause and ask admin
        updateStep("selectSequencer", { status: "waiting" });
        setWaitingForSequencer(true);
        setIsRunning(false);
        return;
      }
      updateStep("selectSequencer", { status: "success" });
    }

    // Use whichever sequencer is selected
    const seqId = sequencers.length === 1 ? sequencers[0].id : selectedSequencerId;

    // Step 4: Confirm & Connect
    if (startIdx <= 3) {
      updateStep("confirmConnect", { status: "running" });
      const confirmResult = await confirmMailboxAction({ mailboxId: mailbox.id, sequencerId: seqId });
      if (!confirmResult.success) {
        updateStep("confirmConnect", { status: "failed", error: confirmResult.error ? confirmResult.error : "Failed to confirm" });
        setFailedAtStep("confirmConnect");
        setIsRunning(false);
        return;
      }
      updateStep("confirmConnect", { status: "success" });
    }

    // Step 5: Push Warmup Config
    if (startIdx <= 4) {
      updateStep("pushConfig", { status: "running" });
      const configResult = await adminUpdateMailboxWarmupConfigAction({
        mailboxId: mailbox.id,
        ...DEFAULT_WARMUP_CONFIG,
      });
      if (!configResult.success) {
        updateStep("pushConfig", { status: "failed", error: configResult.error ? configResult.error : "Failed to push config" });
        setFailedAtStep("pushConfig");
        setIsRunning(false);
        return;
      }
      updateStep("pushConfig", { status: "success" });
    }

    // Step 6: Enable Warmup
    if (startIdx <= 5) {
      updateStep("enableWarmup", { status: "running" });
      const enableResult = await adminEnableMailboxWarmupAction(mailbox.id);
      if (!enableResult.success) {
        updateStep("enableWarmup", { status: "failed", error: enableResult.error ? enableResult.error : "Failed to enable warmup" });
        setFailedAtStep("enableWarmup");
        setIsRunning(false);
        return;
      }
      updateStep("enableWarmup", { status: "success" });
    }

    // All done!
    setIsRunning(false);
    toast.success("Mailbox activated and warmup started!");
    router.refresh();
  }

  function handleContinueAfterSequencerSelect() {
    /* v8 ignore start -- button disabled when !selectedSequencerId */
    if (!selectedSequencerId) {
      toast.error("Please select a sequencer.");
      return;
    }
    /* v8 ignore stop */
    setWaitingForSequencer(false);
    updateStep("selectSequencer", { status: "success" });
    runActivation("confirmConnect");
  }

  function handleSkipSequencer() {
    setWaitingForSequencer(false);
    updateStep("selectSequencer", { status: "skipped" });
    updateStep("confirmConnect", { status: "skipped" });
    updateStep("pushConfig", { status: "skipped" });
    updateStep("enableWarmup", { status: "skipped" });
    setIsRunning(false);
    toast.info("Connection tested and notes saved. Sequencer skipped — connect one later.");
    router.refresh();
  }

  const allComplete = STEP_KEYS.every(
    (k) => steps[k].status === "success" || steps[k].status === "skipped",
  );

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b bg-muted/30">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-orange-500/10">
              <IconBolt className="size-4 text-orange-600 dark:text-orange-400" />
            </div>
            <div>
              <CardTitle className="text-base">Quick Activate</CardTitle>
              <CardDescription>
                One-click activation: test → notes → sequencer → confirm → warmup config → enable. Sequencer step can be skipped.
              </CardDescription>
            </div>
          </div>
          {!hasStarted && (
            <Button
              onClick={() => runActivation()}
              disabled={!credentialsReady || isRunning}
              size="sm"
              className="shadow-sm"
              title={!credentialsReady ? "Enter credentials above first" : undefined}
            >
              <IconBolt className="mr-1.5 size-4" />
              Quick Activate
            </Button>
          )}
        </div>
      </CardHeader>

      {!credentialsReady && !hasStarted && (
        <CardContent className="p-6">
          <p className="text-sm text-muted-foreground">
            {isGsuite
              ? "Set both TOTP secret and App Password in the Credentials card above to enable Quick Activate."
              : isM365
                ? "Connect Microsoft OAuth in the Credentials card above to enable Quick Activate."
                : "Ensure the mailbox password is set in the Credentials card above to enable Quick Activate."}
          </p>
        </CardContent>
      )}

      {hasStarted && (
        <CardContent className="space-y-3 p-6">
          {STEP_KEYS.map((key) => {
            const step = steps[key];
            return (
              <div key={key}>
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">
                    <StepIcon status={step.status} />
                  </div>
                  <div className="flex-1">
                    <span
                      className={`text-sm font-medium ${
                        step.status === "pending"
                          ? "text-muted-foreground/50"
                          : step.status === "failed"
                            ? "text-red-700 dark:text-red-400"
                            : step.status === "success"
                              ? "text-emerald-700 dark:text-emerald-400"
                              : step.status === "skipped"
                                ? "text-muted-foreground line-through"
                                : ""
                      }`}
                    >
                      {STEP_LABELS[key]}
                    </span>
                    {step.error && (
                      <p className="mt-0.5 text-xs text-red-600 dark:text-red-400">{step.error}</p>
                    )}
                  </div>
                </div>

                {/* Sequencer selector — shown when waiting */}
                {key === "selectSequencer" && waitingForSequencer && (
                  <div className="ml-8 mt-2 space-y-2">
                    <Select value={selectedSequencerId} onValueChange={setSelectedSequencerId}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Choose a sequencer..." />
                      </SelectTrigger>
                      <SelectContent>
                        {sequencers.map((seq) => {
                          const config = SEQUENCER_TYPE_CONFIG[seq.type];
                          /* v8 ignore next 2 */
                          const seqIcon = config ? config.icon : "🔌";
                          const seqLabel = config ? config.label : seq.type;
                          return (
                            <SelectItem key={seq.id} value={seq.id}>
                              {seqIcon} {seq.name} ({seqLabel})
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        onClick={handleContinueAfterSequencerSelect}
                        disabled={!selectedSequencerId}
                      >
                        Continue
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={handleSkipSequencer}
                      >
                        Skip
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Retry / Completed */}
          <div className="flex items-center gap-2 pt-2">
            {failedAtStep && !isRunning && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => runActivation(failedAtStep)}
              >
                <IconRefresh className="mr-1.5 size-3.5" />
                Retry from failed step
              </Button>
            )}
            {allComplete && (
              <div className="flex items-center gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                <IconCircleCheck className="size-4" />
                All steps completed — mailbox is active!
              </div>
            )}
          </div>
        </CardContent>
      )}
    </Card>
  );
}

// ─── Step Icon ──────────────────────────────────────────────────────────────

function StepIcon({ status }: { readonly status: StepStatus }) {
  switch (status) {
    case "pending":
      return <IconCircleDashed className="size-4 text-muted-foreground/40" />;
    case "running":
      return <IconLoader2 className="size-4 animate-spin text-primary" />;
    case "success":
      return <IconCircleCheck className="size-4 text-emerald-600 dark:text-emerald-400" />;
    case "failed":
      return <IconCircleX className="size-4 text-red-600 dark:text-red-400" />;
    case "waiting":
      return <IconCircleDashed className="size-4 text-amber-500" />;
    case "skipped":
      return <IconCircleOff className="size-4 text-muted-foreground/50" />;
  }
}
