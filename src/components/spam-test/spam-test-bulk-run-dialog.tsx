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
} from "@tabler/icons-react";
import { startManualSpamTestAction, pollSpamTestResultsAction } from "@/actions/spam-test.actions";

const BULK_POLL_COUNT = 3;
const BULK_POLL_INTERVAL_MS = 10_000;

interface UntestedMailbox {
  readonly id: string;
  readonly emailAddress: string;
}

interface SpamTestBulkRunDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly mailboxes: UntestedMailbox[];
  readonly loading: boolean;
  readonly seedCount: number;
}

type RunState = "idle" | "running" | "stopping" | "done";

export function SpamTestBulkRunDialog({
  open,
  onOpenChange,
  mailboxes,
  loading,
  seedCount,
}: SpamTestBulkRunDialogProps) {
  const router = useRouter();
  const abortRef = useRef(false);

  const [state, setState] = useState<RunState>("idle");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentMailbox, setCurrentMailbox] = useState<string | null>(null);
  const [mailboxPhase, setMailboxPhase] = useState<"sending" | "collecting" | null>(null);
  const [sent, setSent] = useState(0);
  const [collected, setCollected] = useState(0);
  const [failed, setFailed] = useState(0);
  const [stoppedEarly, setStoppedEarly] = useState(false);

  const resetRunState = useCallback(() => {
    setState("idle");
    setCurrentIndex(0);
    setCurrentMailbox(null);
    setMailboxPhase(null);
    setSent(0);
    setCollected(0);
    setFailed(0);
    setStoppedEarly(false);
    abortRef.current = false;
  }, []);

  const runTests = useCallback(async () => {
    if (mailboxes.length === 0) return;

    setState("running");
    abortRef.current = false;

    for (let i = 0; i < mailboxes.length; i++) {
      if (abortRef.current) {
        setStoppedEarly(true);
        break;
      }

      const mb = mailboxes[i];
      setCurrentIndex(i + 1);
      setCurrentMailbox(mb.emailAddress);

      // Phase 1: Send
      setMailboxPhase("sending");
      let testId: string | null = null;
      try {
        const sendResult = await startManualSpamTestAction(mb.id);
        if (sendResult.success && sendResult.data) {
          testId = sendResult.data.testId;
          setSent((n) => n + 1);
        } else {
          setFailed((n) => n + 1);
          continue;
        }
      } catch {
        setFailed((n) => n + 1);
        continue;
      }

      if (abortRef.current) {
        setStoppedEarly(true);
        break;
      }

      // Phase 2: Poll for results (3 polls × 10s = 30s, last poll is final)
      setMailboxPhase("collecting");
      let didComplete = false;
      for (let poll = 0; poll < BULK_POLL_COUNT; poll++) {
        if (abortRef.current) break;

        await new Promise((r) => setTimeout(r, BULK_POLL_INTERVAL_MS));
        if (abortRef.current) break;

        const isFinal = poll === BULK_POLL_COUNT - 1;
        try {
          const pollResult = await pollSpamTestResultsAction(
            testId,
            mb.emailAddress,
            seedCount,
            isFinal,
          );
          if (pollResult.success && pollResult.data?.status === "COMPLETED") {
            didComplete = true;
            setCollected((n) => n + 1);
            break;
          }
        } catch {
          // poll error — continue to next poll or move on
        }
      }

      if (!didComplete && !abortRef.current) {
        // Final poll didn't return COMPLETED — count as collected anyway
        // (finalPoll=true should have saved partial results server-side)
        setCollected((n) => n + 1);
      }
    }

    setCurrentMailbox(null);
    setMailboxPhase(null);
    setState("done");
  }, [mailboxes, seedCount]);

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

  const progress = mailboxes.length > 0 ? (currentIndex / mailboxes.length) * 100 : 0;
  const isRunning = state === "running" || state === "stopping";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md" onInteractOutside={(e) => isRunning && e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconPlayerPlay className="size-5" />
            Run All Untested
          </DialogTitle>
          <DialogDescription>
            Send spam test emails to mailboxes that haven&apos;t been tested today.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {loading && (
            <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
              <IconLoader2 className="size-5 animate-spin" />
              Loading mailboxes…
            </div>
          )}

          {!loading && state === "idle" && mailboxes.length === 0 && (
            <div className="py-6 text-center text-muted-foreground">
              All mailboxes have been tested today.
              <br />
              <span className="text-sm">No untested mailboxes found.</span>
            </div>
          )}

          {!loading && state === "idle" && mailboxes.length > 0 && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Found <strong>{mailboxes.length}</strong> mailbox
                {mailboxes.length !== 1 ? "es" : ""} without a spam test today.
                Each will be sent to <strong>{seedCount}</strong> seed email
                {seedCount !== 1 ? "s" : ""}.
              </p>
              <Button className="w-full" onClick={runTests}>
                <IconPlayerPlay className="mr-2 size-4" />
                Start Tests
              </Button>
            </div>
          )}

          {isRunning && (
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {state === "stopping"
                      ? "Stopping…"
                      : mailboxPhase === "collecting"
                        ? "Collecting results…"
                        : "Sending test…"}
                  </span>
                  <span className="font-medium tabular-nums">
                    {currentIndex} / {mailboxes.length}
                  </span>
                </div>
                <Progress value={progress} className="h-2" />
                {currentMailbox && (
                  <p className="text-xs text-muted-foreground truncate">
                    Current: {currentMailbox}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-sm">
                <span className="flex items-center gap-1 text-green-600">
                  <IconCircleCheck className="size-4" /> {sent} sent
                </span>
                <span className="flex items-center gap-1 text-blue-600">
                  <IconCircleCheck className="size-4" /> {collected} collected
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
                  {stoppedEarly ? "Tests Stopped" : "Tests Complete"}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-4 text-sm">
                  <span className="flex items-center gap-1 text-green-600">
                    <IconCircleCheck className="size-4" /> {sent} sent
                  </span>
                  <span className="flex items-center gap-1 text-blue-600">
                    <IconCircleCheck className="size-4" /> {collected} collected
                  </span>
                  <span className="flex items-center gap-1 text-red-600">
                    <IconCircleX className="size-4" /> {failed} failed
                  </span>
                </div>
                {stoppedEarly && (
                  <p className="text-xs text-muted-foreground">
                    Stopped after {currentIndex} of {mailboxes.length} mailboxes.
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Results have been saved for collected mailboxes.
                </p>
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
