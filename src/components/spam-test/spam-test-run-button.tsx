"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  IconPlayerPlay,
  IconLoader2,
  IconCheck,
  IconAlertCircle,
} from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import {
  startManualSpamTestAction,
  pollSpamTestResultsAction,
} from "@/actions/spam-test.actions";

const MAX_POLLS = 30; // 30 × 10s = 5 min timeout
const POLL_INTERVAL_MS = 10_000;

type RunPhase =
  | { phase: "idle" }
  | { phase: "sending" }
  | { phase: "waiting"; received: number; total: number }
  | { phase: "done"; inboxRate: number }
  | { phase: "error"; message: string };

interface PollState {
  readonly testId: string;
  readonly mailboxEmail: string;
  readonly count: number;
}

interface SpamTestRunButtonProps {
  readonly mailboxId: string;
  readonly seedCount: number;
}

export function SpamTestRunButton({ mailboxId, seedCount }: SpamTestRunButtonProps) {
  const [phase, setPhase] = useState<RunPhase>({ phase: "idle" });
  const [pollState, setPollState] = useState<PollState | null>(null);
  const router = useRouter();
  // Keep seedCount stable in the polling effect via ref
  const seedCountRef = useRef(seedCount);
  useEffect(() => { seedCountRef.current = seedCount; }, [seedCount]);

  // Polling effect — re-runs whenever pollState changes
  useEffect(() => {
    if (!pollState) return;

    if (pollState.count > MAX_POLLS) {
      queueMicrotask(() => {
        setPhase({ phase: "error", message: "Timed out waiting for results." });
        setPollState(null);
      });
      return;
    }

    const timer = setTimeout(async () => {
      const isFinalPoll = pollState.count >= MAX_POLLS - 1;
      const result = await pollSpamTestResultsAction(
        pollState.testId,
        pollState.mailboxEmail,
        seedCountRef.current,
        isFinalPoll,
      );

      if (!result.success) {
        setPhase({ phase: "error", message: result.error ?? "Poll failed." });
        setPollState(null);
        return;
      }

      const poll = result.data;
      if (!poll) {
        setPhase({ phase: "error", message: "No data returned from poll." });
        setPollState(null);
        return;
      }

      if (poll.status === "COMPLETED") {
        setPhase({ phase: "done", inboxRate: poll.inboxRate ?? 0 });
        setPollState(null);
        router.refresh();
      } else if (poll.status === "FAILED") {
        setPhase({ phase: "error", message: poll.error ?? "Test failed." });
        setPollState(null);
      } else {
        setPhase({ phase: "waiting", received: poll.received, total: poll.total });
        setPollState((prev) =>
          prev ? { ...prev, count: prev.count + 1 } : null,
        );
      }
    }, POLL_INTERVAL_MS);

    return () => clearTimeout(timer);
  }, [pollState, router]);

  async function handleRun(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    if (seedCount === 0) return;

    const currentPhase = phase.phase;
    if (
      currentPhase === "sending" ||
      currentPhase === "waiting"
    ) {
      return;
    }

    setPhase({ phase: "sending" });

    const result = await startManualSpamTestAction(mailboxId);
    if (!result.success || !result.data) {
      setPhase({ phase: "error", message: result.error ?? "Failed to start test." });
      return;
    }

    const { testId, mailboxEmail, seedCount: sc } = result.data;
    setPhase({ phase: "waiting", received: 0, total: sc });
    setPollState({ testId, mailboxEmail, count: 0 });
  }

  const disabled = seedCount === 0 || phase.phase === "sending" || phase.phase === "waiting";

  if (phase.phase === "done") {
    const pct = Math.round(phase.inboxRate * 100);
    return (
      <div
        className="flex items-center gap-1 text-xs text-green-600"
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
      >
        <IconCheck className="size-3.5" />
        <span>Done — {pct}% inbox</span>
      </div>
    );
  }

  if (phase.phase === "error") {
    return (
      <div
        className="flex items-center gap-1 text-xs text-destructive"
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
      >
        <IconAlertCircle className="size-3.5 shrink-0" />
        <span className="truncate">{phase.message}</span>
        <button
          className="ml-1 underline text-xs"
          onClick={handleRun}
        >
          Retry
        </button>
      </div>
    );
  }

  if (phase.phase === "waiting") {
    return (
      <div
        className="flex items-center gap-1 text-xs text-muted-foreground"
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
      >
        <IconLoader2 className="size-3.5 animate-spin" />
        <span>
          {phase.received}/{phase.total} received…
        </span>
      </div>
    );
  }

  return (
    <Button
      size="sm"
      variant="outline"
      className="h-7 px-2 text-xs"
      disabled={disabled}
      onClick={handleRun}
    >
      {phase.phase === "sending" ? (
        <>
          <IconLoader2 className="mr-1.5 size-3.5 animate-spin" />
          Sending…
        </>
      ) : (
        <>
          <IconPlayerPlay className="mr-1.5 size-3.5" />
          Run Test
        </>
      )}
    </Button>
  );
}
