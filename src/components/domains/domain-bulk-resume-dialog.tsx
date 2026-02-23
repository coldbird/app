"use client";

import { useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  IconPlayerPlay,
  IconPlayerStop,
  IconCircleCheck,
  IconCircleX,
  IconLoader2,
  IconClockPause,
} from "@tabler/icons-react";
import {
  onboardingAutoUpdateNameserversAction,
  onboardingCheckNameserversAction,
  onboardingFinalizeAction,
} from "@/actions/domain-onboarding.actions";

type ResumableDomain = {
  readonly id: string;
  readonly name: string;
  readonly assignedNameservers: string[];
};

interface DomainBulkResumeDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly domains: ResumableDomain[];
  readonly loading: boolean;
}

type ResumeState = "idle" | "running" | "stopping" | "done";

export function DomainBulkResumeDialog({
  open,
  onOpenChange,
  domains,
  loading,
}: DomainBulkResumeDialogProps) {
  const router = useRouter();
  const abortRef = useRef(false);

  const [state, setState] = useState<ResumeState>("idle");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentDomain, setCurrentDomain] = useState<string | null>(null);
  const [activated, setActivated] = useState(0);
  const [notReady, setNotReady] = useState(0);
  const [errored, setErrored] = useState(0);
  const [autoUpdated, setAutoUpdated] = useState(0);
  const [stoppedEarly, setStoppedEarly] = useState(false);

  const resetRunState = useCallback(() => {
    setState("idle");
    setCurrentIndex(0);
    setCurrentDomain(null);
    setActivated(0);
    setNotReady(0);
    setErrored(0);
    setAutoUpdated(0);
    setStoppedEarly(false);
    abortRef.current = false;
  }, []);

  const runResume = useCallback(async () => {
    /* v8 ignore next */
    if (domains.length === 0) return;

    setState("running");
    abortRef.current = false;

    for (let i = 0; i < domains.length; i++) {
      if (abortRef.current) {
        setStoppedEarly(true);
        break;
      }

      const domain = domains[i];
      setCurrentIndex(i + 1);
      setCurrentDomain(domain.name);

      try {
        // Step 1: Try auto-update NS via provider (best-effort)
        const autoResult = await onboardingAutoUpdateNameserversAction(
          domain.name,
          domain.assignedNameservers,
        );
        if (autoResult.success) {
          setAutoUpdated((n) => n + 1);
        }

        if (abortRef.current) {
          setStoppedEarly(true);
          break;
        }

        // Step 2: Check NS propagation
        const checkResult = await onboardingCheckNameserversAction(
          domain.name,
          domain.assignedNameservers,
        );

        if (!checkResult.success || !checkResult.data) {
          setErrored((n) => n + 1);
          continue;
        }

        if (!checkResult.data.updated) {
          setNotReady((n) => n + 1);
          continue;
        }

        if (abortRef.current) {
          setStoppedEarly(true);
          break;
        }

        // Step 3: NS live → finalize (add to CF, SPF, DMARC, redirect → ACTIVE)
        const finalResult = await onboardingFinalizeAction(domain.id, domain.name);
        if (finalResult.success) {
          setActivated((n) => n + 1);
        } else {
          setErrored((n) => n + 1);
        }
      } catch {
        setErrored((n) => n + 1);
      }
    }

    setCurrentDomain(null);
    setState("done");
  }, [domains]);

  function handleStop() {
    abortRef.current = true;
    setState("stopping");
  }

  function handleClose() {
    resetRunState();
    onOpenChange(false);
    router.refresh();
  }

  function handleOpenChange(isOpen: boolean) {
    if (!isOpen && state !== "running" && state !== "stopping") {
      resetRunState();
    }
    onOpenChange(isOpen);
  }

  const progress = domains.length > 0 ? (currentIndex / domains.length) * 100 : 0;
  const isRunning = state === "running" || state === "stopping";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md" onInteractOutside={(e) => isRunning && e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconPlayerPlay className="size-5" />
            Bulk Resume Onboarding
          </DialogTitle>
          <DialogDescription>
            Check NS propagation and finalize domains sequentially.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {loading && (
            <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
              <IconLoader2 className="size-5 animate-spin" />
              Loading domains...
            </div>
          )}

          {!loading && state === "idle" && domains.length === 0 && (
            <div className="py-6 text-center text-muted-foreground">
              No resumable domains found.
              <br />
              <span className="text-sm">
                Only domains with NS_ASSIGNED status can be resumed.
              </span>
            </div>
          )}

          {!loading && state === "idle" && domains.length > 0 && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Ready to resume <strong>{domains.length}</strong> domain
                {domains.length !== 1 ? "s" : ""}. Each domain will be checked
                for NS propagation and finalized if ready.
              </p>
              <Button className="w-full" onClick={runResume}>
                <IconPlayerPlay className="mr-2 size-4" />
                Start Resume
              </Button>
            </div>
          )}

          {isRunning && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {state === "stopping" ? "Stopping…" : "Processing…"}
                  </span>
                  <span className="font-medium tabular-nums">
                    {currentIndex} / {domains.length}
                  </span>
                </div>
                <Progress value={progress} className="h-2" />
                {currentDomain && (
                  <p className="text-xs text-muted-foreground truncate">
                    Current: {currentDomain}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-sm">
                <span className="flex items-center gap-1 text-green-600">
                  <IconCircleCheck className="size-4" /> {activated} activated
                </span>
                <span className="flex items-center gap-1 text-yellow-600">
                  <IconClockPause className="size-4" /> {notReady} not ready
                </span>
                <span className="flex items-center gap-1 text-red-600">
                  <IconCircleX className="size-4" /> {errored} failed
                </span>
              </div>

              <Button
                variant="outline"
                className="w-full"
                onClick={handleStop}
                disabled={state === "stopping"}
              >
                <IconPlayerStop className="mr-2 size-4" />
                {state === "stopping" ? "Stopping…" : "Stop"}
              </Button>
            </div>
          )}

          {state === "done" && (
            <div className="space-y-4">
              <div className="rounded-lg border p-4 text-center space-y-3">
                <p className="font-medium">
                  {stoppedEarly ? "Resume Stopped" : "Resume Complete"}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-4 text-sm">
                  <span className="flex items-center gap-1 text-green-600">
                    <IconCircleCheck className="size-4" /> {activated} activated
                  </span>
                  <span className="flex items-center gap-1 text-yellow-600">
                    <IconClockPause className="size-4" /> {notReady} not ready
                  </span>
                  <span className="flex items-center gap-1 text-red-600">
                    <IconCircleX className="size-4" /> {errored} failed
                  </span>
                </div>
                {autoUpdated > 0 && (
                  <p className="text-xs text-muted-foreground">
                    Auto-updated NS via provider for {autoUpdated} domain
                    {autoUpdated !== 1 ? "s" : ""}.
                  </p>
                )}
                {stoppedEarly && (
                  <p className="text-xs text-muted-foreground">
                    Stopped after {currentIndex} of {domains.length} domains.
                  </p>
                )}
              </div>
              <Button className="w-full" onClick={handleClose}>
                Close &amp; Refresh
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
