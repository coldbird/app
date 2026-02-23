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
  IconShieldCheck,
  IconPlayerStop,
  IconCircleCheck,
  IconCircleX,
  IconLoader2,
} from "@tabler/icons-react";
import { verifyDomainDnsAction } from "@/actions/domain.actions";

type DomainEntry = { readonly id: string; readonly name: string };

interface DomainBulkVerifyDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly domains: DomainEntry[];
  readonly loading: boolean;
}

type VerifyState = "idle" | "running" | "stopping" | "done";

export function DomainBulkVerifyDialog({
  open,
  onOpenChange,
  domains,
  loading,
}: DomainBulkVerifyDialogProps) {
  const router = useRouter();
  const abortRef = useRef(false);

  const [state, setState] = useState<VerifyState>("idle");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentDomain, setCurrentDomain] = useState<string | null>(null);
  const [passed, setPassed] = useState(0);
  const [failed, setFailed] = useState(0);
  const [stoppedEarly, setStoppedEarly] = useState(false);

  const resetRunState = useCallback(() => {
    setState("idle");
    setCurrentIndex(0);
    setCurrentDomain(null);
    setPassed(0);
    setFailed(0);
    setStoppedEarly(false);
    abortRef.current = false;
  }, []);

  const runVerification = useCallback(async () => {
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
        const result = await verifyDomainDnsAction(domain.id);
        if (result.success) {
          setPassed((p) => p + 1);
        } else {
          setFailed((f) => f + 1);
        }
      } catch {
        setFailed((f) => f + 1);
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
            <IconShieldCheck className="size-5" />
            Bulk Verify DNS
          </DialogTitle>
          <DialogDescription>
            Verify DNS records for all domains sequentially.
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
              No domains found.
              <br />
              <span className="text-sm">Add domains first before verifying.</span>
            </div>
          )}

          {!loading && state === "idle" && domains.length > 0 && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Ready to verify <strong>{domains.length}</strong> domain
                {domains.length !== 1 ? "s" : ""}. This will check DNS records
                one by one.
              </p>
              <Button className="w-full" onClick={runVerification}>
                <IconShieldCheck className="mr-2 size-4" />
                Start Verification
              </Button>
            </div>
          )}

          {isRunning && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {state === "stopping" ? "Stopping…" : "Verifying…"}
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

              <div className="flex items-center gap-4 text-sm">
                <span className="flex items-center gap-1 text-green-600">
                  <IconCircleCheck className="size-4" /> {passed} passed
                </span>
                <span className="flex items-center gap-1 text-red-600">
                  <IconCircleX className="size-4" /> {failed} failed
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
                  {stoppedEarly ? "Verification Stopped" : "Verification Complete"}
                </p>
                <div className="flex items-center justify-center gap-6 text-sm">
                  <span className="flex items-center gap-1 text-green-600">
                    <IconCircleCheck className="size-4" /> {passed} passed
                  </span>
                  <span className="flex items-center gap-1 text-red-600">
                    <IconCircleX className="size-4" /> {failed} failed
                  </span>
                </div>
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
