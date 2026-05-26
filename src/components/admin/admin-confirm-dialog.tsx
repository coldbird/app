"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  IconLoader2,
  IconRocket,
  IconAlertTriangle,
} from "@tabler/icons-react";
import { toast } from "sonner";
import { confirmMailboxAction, confirmMailboxOnlyAction } from "@/actions/admin.actions";
import { SEQUENCER_TYPE_CONFIG } from "@/lib/ui-constants";
import type { AdminSequencerOption } from "./admin-types";

interface AdminConfirmDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly mailboxId: string;
  readonly sequencers: AdminSequencerOption[];
  readonly onConfirmed: () => void;
}

export function AdminConfirmDialog({
  open,
  onOpenChange,
  mailboxId,
  sequencers,
  onConfirmed,
}: AdminConfirmDialogProps) {
  const [sequencerId, setSequencerId] = useState("");
  const [confirming, setConfirming] = useState(false);

  async function handleConfirm() {
    setConfirming(true);
    const result = sequencerId
      ? await confirmMailboxAction({ mailboxId, sequencerId })
      : await confirmMailboxOnlyAction({ mailboxId });
    setConfirming(false);
    if (result.success) {
      toast.success(sequencerId ? "Mailbox confirmed and warmup started!" : "Mailbox confirmed.");
      onConfirmed();
    } else {
      toast.error(result.error ?? "Failed to confirm.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-2xl bg-primary/10">
            <IconRocket className="size-6 text-primary" />
          </div>
          <DialogTitle className="text-center">Confirm & Start Warmup</DialogTitle>
          <DialogDescription className="text-center">
            This will mark the mailbox as confirmed. Optionally connect it to a
            sequencer to start warmup — or leave blank to confirm without warmup.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
            <div className="flex items-start gap-2 text-sm text-amber-700 dark:text-amber-400">
              <IconAlertTriangle className="mt-0.5 size-4 shrink-0" />
              <span>This action cannot be undone. Make sure all credentials and server details are configured correctly.</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Select Sequencer <span className="text-muted-foreground font-normal">(optional)</span></Label>
            <Select value={sequencerId} onValueChange={setSequencerId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Choose a sequencer..." />
              </SelectTrigger>
              <SelectContent>
                {sequencers.map((seq) => {
                  const config = SEQUENCER_TYPE_CONFIG[seq.type];
                  /* v8 ignore next 2 */
                  const seqIcon = config?.icon ?? "🔌";
                  const seqLabel = config?.label ?? seq.type;
                  return (
                    <SelectItem key={seq.id} value={seq.id}>
                      {seqIcon} {seq.name} ({seqLabel})
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={confirming}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={confirming}
            className="shadow-sm"
          >
            {confirming ? (
              <IconLoader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <IconRocket className="mr-2 size-4" />
            )}
            {sequencerId ? "Confirm & Start Warmup" : "Confirm Only"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
