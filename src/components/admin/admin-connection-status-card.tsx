"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  IconPlugConnected,
  IconPlugConnectedX,
  IconClockHour4,
  IconRefresh,
} from "@tabler/icons-react";
import { formatRelativeDate } from "@/lib/format";
import { useServerAction } from "@/hooks/use-server-action";
import { triggerMailboxConnectionCheckAction } from "@/actions/admin.actions";

interface AdminConnectionStatusCardProps {
  readonly mailboxId?: string;
  readonly status: string;
  readonly connectionError: string | null;
  readonly lastConnectionCheck: string | null;
}

export function AdminConnectionStatusCard({
  mailboxId,
  status,
  connectionError,
  lastConnectionCheck,
}: AdminConnectionStatusCardProps) {
  const isDisconnected = status === "DISCONNECTED";
  const neverChecked = lastConnectionCheck === null;

  const { execute, isPending } = useServerAction({
    successMessage: "Re-check enqueued. Result will appear within ~30 seconds.",
    refresh: true,
  });

  const handleRecheck = () => {
    if (!mailboxId) return;
    execute(() => triggerMailboxConnectionCheckAction(mailboxId));
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {isDisconnected ? (
              <IconPlugConnectedX className="size-4 text-red-600" />
            ) : (
              <IconPlugConnected className="size-4 text-green-600" />
            )}
            <CardTitle className="text-sm">Connection Status</CardTitle>
          </div>
          {isDisconnected ? (
            <Badge variant="destructive" className="text-xs">
              Disconnected
            </Badge>
          ) : neverChecked ? (
            <Badge variant="secondary" className="text-xs">
              Never checked
            </Badge>
          ) : (
            <Badge
              variant="default"
              className="bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/20 text-xs"
            >
              Connected
            </Badge>
          )}
        </div>
        <CardDescription className="text-xs">
          Result of the latest automated SMTP/IMAP connection check.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3">
        {isDisconnected && (
          <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-3">
            <p className="mb-1 text-xs font-semibold text-red-700 dark:text-red-400">
              Last error
            </p>
            <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words text-xs font-mono text-red-700 dark:text-red-400">
              {connectionError ?? "No error details recorded."}
            </pre>
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          {neverChecked ? (
            <p className="text-xs text-muted-foreground">
              This mailbox has not been checked yet. Checks run automatically
              twice daily (6 AM and 6 PM UTC).
            </p>
          ) : (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <IconClockHour4 className="size-3.5" />
              <span>Last checked {formatRelativeDate(lastConnectionCheck)}</span>
            </div>
          )}

          {mailboxId && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleRecheck}
              disabled={isPending}
              className="shrink-0"
            >
              <IconRefresh
                className={`size-3.5 ${isPending ? "animate-spin" : ""}`}
              />
              {isPending ? "Enqueuing…" : "Re-check now"}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
