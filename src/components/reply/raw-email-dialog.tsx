"use client";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { IconCopy } from "@tabler/icons-react";
import { toast } from "sonner";

interface Props {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly rawSource: string | null;
  readonly loading: boolean;
}

export function RawEmailDialog({
  open,
  onOpenChange,
  rawSource,
  loading,
}: Props) {
  function handleCopy() {
    if (!rawSource) return;
    void navigator.clipboard.writeText(rawSource);
    toast.success("Raw email copied to clipboard.");
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[80vh] max-w-4xl overflow-hidden p-0">
        <DialogHeader className="flex flex-row items-center justify-between gap-4 border-b px-6 py-4">
          <DialogTitle>Raw Email Source</DialogTitle>
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopy}
            disabled={!rawSource}
            className="gap-1.5 text-xs"
          >
            <IconCopy className="size-3.5" />
            Copy
          </Button>
        </DialogHeader>
        <div className="max-h-[calc(80vh-5rem)] overflow-auto px-6 pb-6">
          {loading ? (
            <div className="flex flex-col gap-2 py-8">
              {Array.from({ length: 12 }).map((_, i) => (
                <Skeleton key={i} className="h-4 w-full" />
              ))}
            </div>
          ) : rawSource ? (
            <pre className="bg-muted whitespace-pre-wrap rounded-md p-4 font-mono text-xs leading-relaxed break-all">
              {rawSource}
            </pre>
          ) : (
            <p className="text-muted-foreground py-8 text-center text-sm">
              Failed to load raw email.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
