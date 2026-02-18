"use client";

import { Badge } from "@/components/ui/badge";
import { IconPaperclip, IconX } from "@tabler/icons-react";

interface AttachmentFile {
  readonly filename: string;
  readonly contentType: string;
  readonly content: string;
  readonly size: number;
}

interface Props {
  readonly attachments: readonly AttachmentFile[];
  readonly totalSize: number;
  readonly onRemove: (index: number) => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ReplyAttachmentList({
  attachments,
  totalSize,
  onRemove,
}: Props) {
  if (attachments.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {attachments.map((att, i) => (
        <Badge key={att.filename} variant="secondary" className="gap-1.5 py-1">
          <IconPaperclip className="size-3" />
          <span className="max-w-[150px] truncate text-xs">
            {att.filename}
          </span>
          <span className="text-muted-foreground text-xs">
            ({formatFileSize(att.size)})
          </span>
          <button
            type="button"
            onClick={() => onRemove(i)}
            className="hover:text-destructive ml-0.5"
          >
            <IconX className="size-3" />
          </button>
        </Badge>
      ))}
      <span className="text-muted-foreground self-center text-xs">
        Total: {formatFileSize(totalSize)}
      </span>
    </div>
  );
}
