"use client";

import { useState, useEffect } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  IconMailOpened,
  IconPaperclip,
  IconUser,
  IconCode,
} from "@tabler/icons-react";
import { getEmailDetail } from "@/actions/reply.actions";
import { getRawEmailSource } from "@/actions/reply-mail.actions";
import type { EmailMessage } from "@/types/reply.types";
import { InlineReplyForm } from "./inline-reply-form";
import { RawEmailDialog } from "./raw-email-dialog";
import { toast } from "sonner";

interface Props {
  readonly mailboxId: string;
  readonly mailboxEmail: string;
  readonly folder: string;
  readonly messageId: string | null;
  readonly uid: number | null;
}

function formatFullDate(dateStr: string): string {
  return new Date(dateStr).toLocaleString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function EmailReader({
  mailboxId,
  mailboxEmail,
  folder,
  messageId,
  uid,
}: Props) {
  const [email, setEmail] = useState<EmailMessage | null>(null);
  const [loading, setLoading] = useState(false);
  const [rawSource, setRawSource] = useState<string | null>(null);
  const [rawDialogOpen, setRawDialogOpen] = useState(false);
  const [rawLoading, setRawLoading] = useState(false);

  // Reset state when switching emails (React "previous value" pattern)
  const [prevMessageId, setPrevMessageId] = useState(messageId);
  if (prevMessageId !== messageId) {
    setPrevMessageId(messageId);
    setRawSource(null);
    if (!messageId) {
      setEmail(null);
    }
  }

  // Load email when messageId/folder changes (includes mount)
  useEffect(() => {
    if (!messageId) return;
    let active = true;
    async function fetchEmail() {
      setLoading(true);
      const result = await getEmailDetail({ mailboxId, folder, messageId, uid: uid ?? undefined });
      if (!active) return;
      if (result.success && result.data) {
        setEmail(result.data);
      } else {
        setEmail(null);
      }
      setLoading(false);
    }
    void fetchEmail();
    return () => { active = false; };
  }, [mailboxId, folder, messageId, uid]);

  async function handleViewRaw() {
    /* v8 ignore next */
    if (!messageId) return;
    setRawDialogOpen(true);
    if (rawSource) return;
    setRawLoading(true);
    const result = await getRawEmailSource({ mailboxId, folder, messageId });
    if (result.success && result.data) {
      setRawSource(result.data);
    } else {
      const readerErr = result.error;
      toast.error(readerErr ? readerErr : "Failed to fetch raw email.");
    }
    setRawLoading(false);
  }

  if (!messageId) {
    return (
      <div className="text-muted-foreground flex h-full flex-col items-center justify-center gap-3">
        <IconMailOpened className="size-12 opacity-30" />
        <p className="text-sm">Select an email to read</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-4 p-6">
        <Skeleton className="h-7 w-3/4" />
        <div className="flex gap-3">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="flex flex-col gap-1">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-28" />
          </div>
        </div>
        <Skeleton className="h-px w-full" />
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-4 w-full" />
        ))}
      </div>
    );
  }

  if (!email) {
    return (
      <div className="text-muted-foreground flex h-full items-center justify-center text-sm">
        Email not found.
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-lg font-semibold">{email.subject}</h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleViewRaw}
            className="shrink-0 gap-1.5 text-xs"
          >
            <IconCode className="size-3.5" />
            Raw
          </Button>
        </div>

        <div className="mt-4 flex items-start gap-3">
          <div className="bg-primary/10 text-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
            <IconUser className="size-5" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">
                {email.from.name || email.from.address}
              </span>
              <span className="text-muted-foreground text-xs">
                &lt;{email.from.address}&gt;
              </span>
            </div>
            <div className="text-muted-foreground mt-0.5 text-xs">
              To: {email.to.map((t) => t.address).join(", ")}
              {email.cc.length > 0 && (
                <span> | Cc: {email.cc.map((c) => c.address).join(", ")}</span>
              )}
            </div>
            <div className="text-muted-foreground mt-0.5 text-xs">
              {formatFullDate(email.date)}
            </div>
          </div>
        </div>

        {email.attachments.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {email.attachments.map((att) => (
              <Badge key={att.partId} variant="secondary" className="gap-1.5">
                <IconPaperclip className="size-3" />
                <span className="max-w-[150px] truncate">{att.filename}</span>
                <span className="text-muted-foreground">
                  ({Math.round(att.size / 1024)}KB)
                </span>
              </Badge>
            ))}
          </div>
        )}

        <Separator className="my-4" />

        {email.htmlBody ? (
          <iframe
            srcDoc={email.htmlBody}
            sandbox=""
            className="w-full border-0"
            style={{ minHeight: "300px" }}
            title="Email content"
            onLoad={(e) => {
              const iframe = e.currentTarget;
              try {
                const height =
                  iframe.contentDocument && iframe.contentDocument.documentElement
                    ? iframe.contentDocument.documentElement.scrollHeight
                    : undefined;
                if (height) iframe.style.height = `${height + 20}px`;
              } catch {
                // Cross-origin restriction
              }
            }}
          />
        ) : (
          <div className="whitespace-pre-wrap text-sm leading-relaxed">
            {email.textBody}
          </div>
        )}
      </div>

      <InlineReplyForm
        mailboxId={mailboxId}
        mailboxEmail={mailboxEmail}
        replyTo={email.from.address}
        subject={email.subject}
        messageId={email.messageId}
        references={email.references}
        originalCc={email.cc.map((c) => c.address).filter(Boolean)}
      />

      <RawEmailDialog
        open={rawDialogOpen}
        onOpenChange={setRawDialogOpen}
        rawSource={rawSource}
        loading={rawLoading}
      />
    </div>
  );
}
