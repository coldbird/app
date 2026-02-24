"use client";

import { useState, useCallback, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  IconCheck,
  IconX,
  IconLoader2,
  IconMail,
  IconCircleDashed,
} from "@tabler/icons-react";
import {
  getStrategyMailboxLinksAction,
  applyStrategyToSingleMailboxAction,
} from "@/actions/warmup-strategy.actions";

interface MailboxLinkItem {
  readonly linkId: string;
  readonly emailAddress: string;
  readonly sequencerType: string;
}

type LinkStatus = "pending" | "in-progress" | "success" | "error";

interface LinkResult {
  readonly status: LinkStatus;
  readonly error?: string;
  readonly message?: string;
}

interface ApplyToAllDialogProps {
  readonly strategyId: string;
  readonly strategyName: string;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

export function ApplyToAllDialog({
  strategyId,
  strategyName,
  open,
  onOpenChange,
}: ApplyToAllDialogProps) {
  const [phase, setPhase] = useState<"idle" | "loading" | "running" | "done">("idle");
  const [links, setLinks] = useState<MailboxLinkItem[]>([]);
  const [results, setResults] = useState<Map<string, LinkResult>>(new Map());
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showAbortConfirm, setShowAbortConfirm] = useState(false);
  const abortRef = useRef(false);

  const completedCount = Array.from(results.values()).filter(
    (r) => r.status === "success" || r.status === "error",
  ).length;
  const successCount = Array.from(results.values()).filter((r) => r.status === "success").length;
  const failedCount = Array.from(results.values()).filter((r) => r.status === "error").length;
  const progressPct = links.length > 0 ? Math.round((completedCount / links.length) * 100) : 0;

  const reset = useCallback(() => {
    setPhase("idle");
    setLinks([]);
    setResults(new Map());
    setLoadError(null);
    setShowAbortConfirm(false);
    abortRef.current = false;
  }, []);

  const handleStart = useCallback(async () => {
    abortRef.current = false;
    setLoadError(null);
    setPhase("loading");

    // Step 1: Fetch links
    const linksResult = await getStrategyMailboxLinksAction(strategyId);
    if (!linksResult.success || !linksResult.data) {
      setLoadError(linksResult.error ? linksResult.error : "Failed to fetch mailbox list.");
      setPhase("idle");
      return;
    }

    const fetchedLinks = linksResult.data;
    setLinks(fetchedLinks);

    // Initialize all as pending
    const initialResults = new Map<string, LinkResult>();
    for (const link of fetchedLinks) {
      initialResults.set(link.linkId, { status: "pending" });
    }
    setResults(new Map(initialResults));
    setPhase("running");

    // Step 2: Iterate one by one
    for (const link of fetchedLinks) {
      if (abortRef.current) {
        // Mark remaining links as skipped so user sees what was not processed
        setResults((prev) => {
          const next = new Map(prev);
          for (const remaining of fetchedLinks) {
            const current = next.get(remaining.linkId);
            /* c8 ignore next 3 -- handleConfirmAbort always marks pending links first */
            if (current?.status === "pending") {
              next.set(remaining.linkId, { status: "error", error: "Cancelled" });
            }
          }
          return next;
        });
        break;
      }

      // Mark in-progress
      setResults((prev) => {
        const next = new Map(prev);
        next.set(link.linkId, { status: "in-progress" });
        return next;
      });

      const result = await applyStrategyToSingleMailboxAction(strategyId, link.linkId);

      // Mark result
      setResults((prev) => {
        const next = new Map(prev);
        next.set(link.linkId, result.success
          ? { status: "success", message: result.message }
          : { status: "error", error: result.error ? result.error : "Unknown error" },
        );
        return next;
      });
    }

    setPhase("done");
  }, [strategyId]);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen && phase === "running") {
        // Show confirmation before aborting a running operation
        setShowAbortConfirm(true);
        return;
      }
      if (!nextOpen) {
        abortRef.current = true;
        reset();
      }
      onOpenChange(nextOpen);
    },
    [onOpenChange, reset, phase],
  );

  const handleConfirmAbort = useCallback(() => {
    abortRef.current = true;
    setShowAbortConfirm(false);
    setPhase("done");
    // Mark all pending/in-progress as cancelled
    setResults((prev) => {
      const next = new Map(prev);
      for (const [id, r] of next) {
        if (r.status === "pending" || r.status === "in-progress") {
          next.set(id, { status: "error", error: "Cancelled" });
        }
      }
      return next;
    });
  }, []);

  // Auto-start when opened
  const handleDialogOpen = useCallback(() => {
    if (phase === "idle") {
      handleStart();
    }
  }, [phase, handleStart]);

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
    >
      <DialogContent
        className="sm:max-w-lg max-h-[85vh] flex flex-col"
        onOpenAutoFocus={handleDialogOpen}
      >
        <DialogHeader>
          <DialogTitle>Apply to All Mailboxes</DialogTitle>
          <DialogDescription>
            Pushing &ldquo;{strategyName}&rdquo; config to all active mailboxes.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4 py-2">
          {/* Loading state */}
          {phase === "loading" && (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
              <IconLoader2 className="size-4 animate-spin" />
              Loading mailbox list…
            </div>
          )}

          {/* Error loading links */}
          {loadError && (
            <div className="text-sm text-destructive text-center py-4">
              {loadError}
            </div>
          )}

          {/* Progress bar */}
          {(phase === "running" || phase === "done") && links.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {completedCount} / {links.length} mailboxes
                </span>
                <span>{progressPct}%</span>
              </div>
              <Progress value={progressPct} />
              {phase === "done" && (
                <div className="flex items-center gap-3 text-xs pt-1">
                  <span className="text-green-600 dark:text-green-400">
                    {successCount} succeeded
                  </span>
                  {failedCount > 0 && (
                    <span className="text-destructive">
                      {failedCount} failed
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Mailbox list */}
          {links.length > 0 && (
            <div className="border rounded-md divide-y max-h-[45vh] overflow-y-auto">
              {links.map((link) => {
                const r = results.get(link.linkId);
                return (
                  <div
                    key={link.linkId}
                    className="flex items-start gap-3 px-3 py-2.5 text-sm"
                  >
                    <div className="mt-0.5 shrink-0">
                      {/* v8 ignore next */}
                      <StatusIcon status={r ? r.status : "pending"} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <IconMail className="size-3.5 text-muted-foreground shrink-0" />
                        <span className="truncate font-medium">{link.emailAddress}</span>
                        <Badge variant="outline" className="text-[10px] shrink-0">
                          {link.sequencerType}
                        </Badge>
                      </div>
                      {r && r.status === "in-progress" && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Applying settings… (CTD verification may take up to 30s)
                        </p>
                      )}
                      {r && r.status === "success" && r.message && (
                        <p className="text-xs text-muted-foreground mt-1">
                          {r.message}
                        </p>
                      )}
                      {r && r.status === "error" && r.error && (
                        <p className="text-xs text-destructive mt-1 break-words">
                          {r.error}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant={phase === "done" ? "default" : "outline"}
            onClick={() => handleOpenChange(false)}
          >
            {phase === "done" ? "Done" : "Cancel"}
          </Button>
        </DialogFooter>
      </DialogContent>

      {/* Abort confirmation */}
      <AlertDialog open={showAbortConfirm} onOpenChange={setShowAbortConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Stop update?</AlertDialogTitle>
            <AlertDialogDescription>
              This will stop applying settings to the remaining mailboxes.
              Mailboxes already updated will keep their new settings.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Continue updating</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmAbort}>
              Stop update
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}

function StatusIcon({ status }: { readonly status: LinkStatus }) {
  switch (status) {
    case "pending":
      return <IconCircleDashed className="size-4 text-muted-foreground/50" />;
    case "in-progress":
      return <IconLoader2 className="size-4 text-blue-500 animate-spin" />;
    case "success":
      return <IconCheck className="size-4 text-green-500" />;
    case "error":
      return <IconX className="size-4 text-destructive" />;
  }
}
