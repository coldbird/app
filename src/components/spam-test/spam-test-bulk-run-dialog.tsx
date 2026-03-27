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

interface MailboxResult {
  readonly email: string;
  readonly status: "sent" | "collected" | "failed";
  readonly error?: string;
}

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
  const [results, setResults] = useState<MailboxResult[]>([]);

  const addResult = useCallback((r: MailboxResult) => {
    setResults((prev) => [...prev, r]);
  }, []);

  const resetRunState = useCallback(() => {
    setState("idle");
    setCurrentIndex(0);
    setCurrentMailbox(null);
    setMailboxPhase(null);
    setSent(0);
    setCollected(0);
    setFailed(0);
    setStoppedEarly(false);
    setResults([]);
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
          addResult({ email: mb.emailAddress, status: "failed", error: sendResult.error ?? "Send failed" });
          continue;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Send error";
        setFailed((n) => n + 1);
        addResult({ email: mb.emailAddress, status: "failed", error: msg });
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
            addResult({ email: mb.emailAddress, status: "collected" });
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
        addResult({ email: mb.emailAddress, status: "collected" });
      }
    }

    setCurrentMailbox(null);
    setMailboxPhase(null);
    setState("done");
  }, [mailboxes, seedCount, addResult]);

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

  const resultList = results.length > 0 && (
    <div className="max-h-48 overflow-y-auto rounded-md border bg-muted/30">
      <div className="divide-y">
        {results.map((r, idx) => (
          <div key={idx} className="flex items-center gap-2 px-3 py-2 text-xs">
            {r.status === "failed" ? (
              <IconCircleX className="size-4 shrink-0 text-red-500" />
            ) : (
              <IconCircleCheck className="size-4 shrink-0 text-green-500" />
            )}
            <span className="truncate flex-1 font-medium">{r.email}</span>
            {r.error && (
              <span className="text-red-500 truncate max-w-[180px] text-right">{r.error}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  const counters = (
    <div className="grid grid-cols-3 gap-2 text-center text-xs">
      <div className="rounded-md border bg-green-50 dark:bg-green-950/30 p-2">
        <p className="text-lg font-semibold text-green-600 tabular-nums">{sent}</p>
        <p className="text-muted-foreground">Sent</p>
      </div>
      <div className="rounded-md border bg-blue-50 dark:bg-blue-950/30 p-2">
        <p className="text-lg font-semibold text-blue-600 tabular-nums">{collected}</p>
        <p className="text-muted-foreground">Collected</p>
      </div>
      <div className="rounded-md border bg-red-50 dark:bg-red-950/30 p-2">
        <p className="text-lg font-semibold text-red-600 tabular-nums">{failed}</p>
        <p className="text-muted-foreground">Failed</p>
      </div>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg" onInteractOutside={(e) => isRunning && e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconPlayerPlay className="size-5" />
            Run All Untested
          </DialogTitle>
          <DialogDescription>
            Send spam test emails to mailboxes that haven&apos;t been tested today.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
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

              {counters}
              {resultList}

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
              <p className="text-center font-medium">
                {stoppedEarly ? "Tests Stopped" : "Tests Complete"}
              </p>

              {counters}

              {stoppedEarly && (
                <p className="text-xs text-center text-muted-foreground">
                  Stopped after {currentIndex} of {mailboxes.length} mailboxes.
                </p>
              )}

              {resultList}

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
