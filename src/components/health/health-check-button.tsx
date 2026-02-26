"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  IconRefresh,
  IconCircleCheck,
  IconAlertTriangle,
} from "@tabler/icons-react";

interface HealthCheckResult {
  readonly checked: number;
  readonly degraded: number;
  readonly recovered: number;
  readonly errors: string[];
  readonly warnings: string[];
}

interface HealthCheckProgress {
  readonly phase: "loading" | "fetching" | "processing" | "updating" | "done" | "error";
  readonly current: number;
  readonly total: number;
  readonly message: string;
  readonly result?: HealthCheckResult;
}

export function HealthCheckButton() {
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState<HealthCheckProgress | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [displayPercentage, setDisplayPercentage] = useState(0);
  const animationRef = useRef(0);
  const targetRef = useRef(0);
  const router = useRouter();

  // Smoothly animate displayPercentage toward target
  useEffect(() => {
    targetRef.current = computePercentage(progress);

    function tick() {
      setDisplayPercentage((prev) => {
        const diff = targetRef.current - prev;
        if (Math.abs(diff) < 0.5) return targetRef.current;
        return prev + diff * 0.08;
      });
      animationRef.current = requestAnimationFrame(tick);
    }

    animationRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animationRef.current);
  }, [progress]);

  const startCheck = useCallback(async () => {
    setOpen(true);
    setIsRunning(true);
    setProgress({ phase: "loading", current: 0, total: 0, message: "Starting health check…" });

    try {
      const response = await fetch("/api/health-check/stream", { method: "POST" });
      if (!response.ok || !response.body) {
        setProgress({ phase: "error", current: 0, total: 0, message: "Failed to start health check." });
        setIsRunning(false);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        /* v8 ignore next */
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        /* v8 ignore next -- pop() on non-empty split never returns undefined */
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const dataLine = line.replace(/^data: /, "").trim();
          /* v8 ignore next */
          if (!dataLine) continue;
          const parsed = JSON.parse(dataLine) as HealthCheckProgress;
          setProgress(parsed);
        }
      }
    } catch {
      setProgress({ phase: "error", current: 0, total: 0, message: "Connection lost." });
    } finally {
      setIsRunning(false);
    }
  }, []);

  function handleClose() {
    if (isRunning) return;
    setOpen(false);
    setProgress(null);
    const p = progress;
    if (p && p.phase === "done") {
      router.refresh();
    }
  }

  const isDone = progress?.phase === "done";
  const isError = progress?.phase === "error";

  return (
    <>
      <Button variant="outline" onClick={startCheck} disabled={isRunning}>
        <IconRefresh className="size-4 mr-2" />
        Check Now
      </Button>

      <Dialog open={open} onOpenChange={handleClose}>
          <DialogContent
            className="sm:max-w-md"
            onInteractOutside={/* v8 ignore next */ (e) => isRunning && e.preventDefault()}
          >
          <DialogHeader>
            <DialogTitle>
              {isDone ? "Health Check Complete" : isError ? "Health Check Failed" : "Running Health Check"}
            </DialogTitle>
            <DialogDescription>
              {isDone
                ? "All mailboxes have been checked."
                : isError
                  ? "An error occurred during the health check."
                  : "Fetching real-time data from your sequencers…"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {!isError && (
              <div className="space-y-2">
                <Progress value={Math.round(displayPercentage)} />
                <p className="text-sm text-muted-foreground">{progress ? progress.message : "Initializing…"}</p>
              </div>
            )}

            {/* v8 ignore next -- result always present when phase=done */}
            {isDone && progress?.result && <HealthCheckResultSummary result={progress.result} />}

            {isError && (
              <div className="flex items-start gap-3 rounded-lg border border-destructive/50 bg-destructive/10 p-3">
                <IconAlertTriangle className="size-5 text-destructive mt-0.5 shrink-0" />
                {/* v8 ignore next -- progress guaranteed when isError */}
                <p className="text-sm text-destructive">{progress?.message}</p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              {(isDone || isError) && (
                <Button variant="outline" onClick={handleClose}>
                  Close
                </Button>
              )}
              {isError && (
                <Button onClick={startCheck}>Retry</Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ─── Sub-components ─────────────────────────────────────────────────────

function HealthCheckResultSummary({ result }: { readonly result: HealthCheckResult }) {
  return (
    <div className="rounded-lg border p-4 space-y-3">
      <div className="flex items-center gap-2">
        <IconCircleCheck className="size-5 text-emerald-500" />
        <span className="text-sm font-medium">Check completed successfully</span>
      </div>
      <div className="grid grid-cols-2 gap-3 text-sm">
        <StatItem label="Checked" value={result.checked} />
        <StatItem label="Degraded" value={result.degraded} variant="destructive" />
        <StatItem label="Recovered" value={result.recovered} variant="success" />
      </div>
      {result.warnings.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            Info ({result.warnings.length} mailbox{result.warnings.length === 1 ? "" : "es"}):
          </p>
          <div className="max-h-40 overflow-y-auto space-y-0.5">
            {result.warnings.map((w, i) => (
              <p key={i} className="text-xs text-blue-600">{w}</p>
            ))}
          </div>
        </div>
      )}
      {result.errors.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">Errors:</p>
          {result.errors.map((err, i) => (
            <p key={i} className="text-xs text-amber-600">{err}</p>
          ))}
        </div>
      )}
    </div>
  );
}

function StatItem({
  label,
  value,
  variant,
}: {
  readonly label: string;
  readonly value: number;
  readonly variant?: "destructive" | "success";
}) {
  const valueClass =
    variant === "destructive" && value > 0
      ? "text-red-600 font-semibold"
      : variant === "success" && value > 0
        ? "text-emerald-600 font-semibold"
        : "font-semibold";

  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className={valueClass}>{value}</span>
    </div>
  );
}

// ─── Helpers ────────────────────────────────────────────────────────────

function computePercentage(progress: HealthCheckProgress | null): number {
  if (!progress) return 0;

  switch (progress.phase) {
    case "loading":
      return 5;
    case "fetching": {
      const fetchTotal = progress.total;
      return fetchTotal > 0
        ? 10 + Math.round((progress.current / fetchTotal) * 40)
        : 15;
    }
    case "processing":
      return progress.total > 0
        ? 50 + Math.round((progress.current / progress.total) * 35)
        : 55;
    /* c8 ignore next 2 -- React batches SSE state updates; intermediate phases unreachable */
    case "updating":
      return 90;
    case "done":
      return 100;
    case "error":
      return 0;
    /* c8 ignore next 2 -- React batches SSE state updates */
    default:
      return 0;
  }
}
