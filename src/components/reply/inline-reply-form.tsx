"use client";

import { useState, useRef, useMemo } from "react";
import { boolText, errorFallback } from "@/lib/utils";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  IconSend,
  IconChevronUp,
  IconChevronDown,
  IconPaperclip,
} from "@tabler/icons-react";
import { sendEmail } from "@/actions/reply-mail.actions";
import { useServerAction } from "@/hooks/use-server-action";
import { EmailTagInput } from "./email-tag-input";
import { ReplyAttachmentList } from "./reply-attachment-list";
import { toast } from "sonner";
import "react-quill-new/dist/quill.snow.css";

const ReactQuill = dynamic(() => import("react-quill-new"), { ssr: false });

const MAX_ATTACHMENT_SIZE = 5 * 1024 * 1024; // 5 MB
const MAX_TOTAL_SIZE = 10 * 1024 * 1024; // 10 MB total

interface AttachmentFile {
  readonly filename: string;
  readonly contentType: string;
  readonly content: string; // base64
  readonly size: number;
}

interface Props {
  readonly mailboxId: string;
  readonly mailboxEmail: string;
  readonly replyTo: string;
  readonly subject: string;
  readonly messageId: string;
  readonly references?: string;
  readonly originalCc?: string[];
}

export function InlineReplyForm({
  mailboxId,
  mailboxEmail,
  replyTo,
  subject,
  messageId,
  references,
  originalCc = [],
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const [htmlBody, setHtmlBody] = useState("");
  const [toEmails, setToEmails] = useState<string[]>([replyTo]);
  const [ccEmails, setCcEmails] = useState<string[]>(
    originalCc.filter((addr) => addr !== mailboxEmail),
  );
  const [attachments, setAttachments] = useState<AttachmentFile[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const replySubject = subject.startsWith("Re:") ? subject : `Re: ${subject}`;
  const replyReferences = references ? `${references} ${messageId}` : messageId;

  const totalAttachmentSize = useMemo(
    () => attachments.reduce((sum, a) => sum + a.size, 0),
    [attachments],
  );

  const quillModules = useMemo(
    () => ({
      toolbar: [
        [{ header: [1, 2, 3, false] }],
        ["bold", "italic", "underline", "strike"],
        [{ list: "ordered" }, { list: "bullet" }],
        ["blockquote", "link"],
        ["clean"],
      ],
    }),
    [],
  );

  const { execute: executeSend, isPending: sending } = useServerAction({
    successMessage: "Reply sent successfully.",
    refresh: false,
    onSuccess: () => {
      setHtmlBody("");
      setAttachments([]);
      setExpanded(false);
    },
  });

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file) => {
      if (file.size > MAX_ATTACHMENT_SIZE) {
        toast.error(`"${file.name}" exceeds 5 MB limit.`);
        return;
      }
      if (totalAttachmentSize + file.size > MAX_TOTAL_SIZE) {
        toast.error("Total attachments exceed 10 MB limit.");
        return;
      }
      if (attachments.some((a) => a.filename === file.name)) {
        toast.error(`"${file.name}" is already attached.`);
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const base64 = (reader.result as string).split(",")[1];
        setAttachments((prev) => [
          ...prev,
          {
            filename: file.name,
            contentType: errorFallback(file.type, "application/octet-stream"),
            content: base64,
            size: file.size,
          },
        ]);
      };
      reader.readAsDataURL(file);
    });

    e.target.value = "";
  }

  function hasContent(): boolean {
    const stripped = htmlBody.replace(/<[^>]*>/g, "").trim();
    return stripped.length > 0;
  }

  function handleSend() {
    if (!hasContent()) {
      toast.error("Please write a reply before sending.");
      return;
    }
    if (toEmails.length === 0) {
      toast.error("Please add at least one recipient.");
      return;
    }

    executeSend(() =>
      sendEmail({
        mailboxId,
        to: toEmails.join(", "),
        cc: ccEmails.length > 0 ? ccEmails.join(", ") : undefined,
        subject: replySubject,
        htmlBody,
        inReplyTo: messageId,
        references: replyReferences,
        attachments:
          attachments.length > 0
            ? attachments.map(({ filename, contentType, content }) => ({
                filename,
                contentType,
                content,
              }))
            : undefined,
      }),
    );
  }

  return (
    <div className="border-t">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="hover:bg-accent/50 flex w-full items-center gap-2 px-4 py-2.5 text-left transition-colors"
      >
        <IconSend className="text-muted-foreground size-4" />
        <span className="text-muted-foreground text-sm">
          Reply to {replyTo}
        </span>
        {expanded ? (
          <IconChevronDown className="text-muted-foreground ml-auto size-4" />
        ) : (
          <IconChevronUp className="text-muted-foreground ml-auto size-4" />
        )}
      </button>

      {expanded && (
        <div className="flex flex-col gap-3 px-4 pb-4">
          <Separator />

          <div className="text-muted-foreground text-xs">
            From: {mailboxEmail}
          </div>

          <EmailTagInput
            label="To"
            emails={toEmails}
            onAdd={(email) => setToEmails((prev) => [...prev, email])}
            onRemove={(i) =>
              setToEmails((prev) => prev.filter((_, idx) => idx !== i))
            }
          />

          <EmailTagInput
            label="Cc"
            emails={ccEmails}
            onAdd={(email) => setCcEmails((prev) => [...prev, email])}
            onRemove={(i) =>
              setCcEmails((prev) => prev.filter((_, idx) => idx !== i))
            }
          />

          <div className="reply-editor [&_.ql-container]:min-h-[200px] [&_.ql-container]:text-sm [&_.ql-editor]:min-h-[200px]">
            <ReactQuill
              theme="snow"
              value={htmlBody}
              onChange={setHtmlBody}
              modules={quillModules}
              placeholder="Write your reply..."
            />
          </div>

          <ReplyAttachmentList
            attachments={attachments}
            totalSize={totalAttachmentSize}
            onRemove={(i) =>
              setAttachments((prev) => prev.filter((_, idx) => idx !== i))
            }
          />

          <div className="flex items-center justify-between">
            <div className="flex gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                /* v8 ignore next -- ref is always attached to the input element */
                onClick={() => fileInputRef.current?.click()}
                className="h-8 gap-1.5 text-xs"
              >
                <IconPaperclip className="size-3.5" />
                Attach
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
            <Button
              size="sm"
              onClick={handleSend}
              disabled={sending || !hasContent() || toEmails.length === 0}
            >
              <IconSend className="mr-1.5 size-3.5" />
              {boolText(sending, "Sending...", "Send Reply")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
