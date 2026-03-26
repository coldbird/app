"use client";

import { useRef } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { SpamTestEmailEditor } from "@/components/spam-test/spam-test-email-editor";
import { IconPaperclip, IconX, IconUpload } from "@tabler/icons-react";
import { toast } from "sonner";
import { getSpamTestAttachmentUploadUrlAction } from "@/actions/upload.actions";
import type { SpamTestAttachment } from "@/types";

interface SpamTestEmailCardFields {
  readonly fromName: string;
  readonly subjectLine: string;
  readonly bodyHtml: string;
  readonly attachments: SpamTestAttachment[];
}

interface SpamTestEmailCardProps {
  readonly value: SpamTestEmailCardFields;
  readonly onChange: (updated: SpamTestEmailCardFields) => void;
}

export function SpamTestEmailCard({ value, onChange }: SpamTestEmailCardProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  function set<K extends keyof SpamTestEmailCardFields>(key: K, val: SpamTestEmailCardFields[K]) {
    onChange({ ...value, [key]: val });
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!fileRef.current) fileRef.current = e.target;
    e.target.value = "";
    if (!file) return;

    const toastId = toast.loading(`Uploading ${file.name}…`);
    const result = await getSpamTestAttachmentUploadUrlAction(file.name, file.type, file.size);
    if (!result.success || !result.data) {
      toast.dismiss(toastId);
      toast.error(result.error ?? "Upload failed.");
      return;
    }

    const { uploadUrl, publicUrl } = result.data;
    try {
      const res = await fetch(uploadUrl, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": file.type },
      });
      if (!res.ok) throw new Error("S3 upload failed.");
      toast.dismiss(toastId);
      toast.success(`${file.name} uploaded.`);
      const attachment: SpamTestAttachment = {
        name: file.name,
        url: publicUrl,
        key: new URL(publicUrl).pathname.slice(1),
        mimeType: file.type,
        sizeBytes: file.size,
      };
      set("attachments", [...value.attachments, attachment]);
    } catch {
      toast.dismiss(toastId);
      toast.error("Failed to upload file to storage.");
    }
  }

  function removeAttachment(key: string) {
    set("attachments", value.attachments.filter((a) => a.key !== key));
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="fromName">From Name</Label>
          <Input
            id="fromName"
            value={value.fromName}
            onChange={(e) => set("fromName", e.target.value)}
            placeholder="e.g. John at Acme"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="subjectLine">Subject Line</Label>
          <Input
            id="subjectLine"
            value={value.subjectLine}
            onChange={(e) => set("subjectLine", e.target.value)}
            placeholder="e.g. Quick question about your workflow"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>Email Body</Label>
        <SpamTestEmailEditor
          value={value.bodyHtml}
          onChange={(html) => set("bodyHtml", html)}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label>Attachments (optional)</Label>
        {value.attachments.length > 0 && (
          <ul className="flex flex-col gap-1">
            {value.attachments.map((a) => (
              <li key={a.key} className="flex items-center gap-2 text-sm">
                <IconPaperclip className="size-3.5 text-muted-foreground shrink-0" />
                <span className="truncate flex-1">{a.name}</span>
                <span className="text-muted-foreground text-xs">
                  {(a.sizeBytes / 1024).toFixed(0)} KB
                </span>
                <button
                  type="button"
                  onClick={() => removeAttachment(a.key)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  <IconX className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <input
          ref={fileRef}
          type="file"
          className="hidden"
          onChange={handleFileSelect}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => fileRef.current?.click()}
        >
          <IconUpload className="mr-2 size-4" />
          Add Attachment
        </Button>
      </div>
    </div>
  );
}
