"use client";

import { useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardAction,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { IconPlus, IconPlugConnectedX } from "@tabler/icons-react";
import { toast } from "sonner";
import { useServerAction } from "@/hooks/use-server-action";
import { ConfirmDeleteDialog, EmptyState } from "@/components/shared";
import { SequencerTable } from "./sequencer-table";
import { CreateSequencerForm } from "./create-sequencer-form";
import {
  deleteSequencerAction,
  revalidateSequencerAction,
} from "@/actions/sequencer.actions";
import type { SequencerRow, CustomerOption, DomainOption } from "@/types";

interface SequencerListClientProps {
  readonly sequencers: SequencerRow[];
  readonly customers: CustomerOption[];
  readonly domains: DomainOption[];
}

export function SequencerListClient({ sequencers, customers, domains }: SequencerListClientProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SequencerRow | null>(null);
  const { execute: executeAction, isPending } = useServerAction({ successMessage: "Done." });

  const handleCreate = useCallback(() => {
    setOpen(false);
    router.refresh();
    toast.success("Sequencer created.");
  }, [router]);

  const handleDelete = useCallback(
    (seq: SequencerRow) => {
      executeAction(() => deleteSequencerAction(seq.id));
      setDeleteTarget(null);
    },
    [executeAction],
  );

  const handleRevalidate = useCallback(
    (id: string) => {
      executeAction(() => revalidateSequencerAction(id));
    },
    [executeAction],
  );

  if (sequencers.length === 0 && !open) {
    return (
      <EmptyState
        icon={<IconPlugConnectedX className="size-8 text-muted-foreground" />}
        title="No sequencers yet"
        description="Add a sequencer to start connecting mailboxes to email warming providers."
        actionLabel="Add Sequencer"
        onAction={() => setOpen(true)}
      />
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Sequencers</CardTitle>
          <CardDescription>
            Manage your email sequencer integrations ({sequencers.length} total)
          </CardDescription>
          <CardAction>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <IconPlus className="mr-1.5 size-4" />
                  Add Sequencer
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle>Add Sequencer</DialogTitle>
                  <DialogDescription>
                    Connect an email sequencer by providing your API key.
                  </DialogDescription>
                </DialogHeader>
                <CreateSequencerForm customers={customers} domains={domains} onSuccess={handleCreate} />
              </DialogContent>
            </Dialog>
          </CardAction>
        </CardHeader>
        <CardContent className="p-0">
          <SequencerTable
            sequencers={sequencers}
            onRevalidate={handleRevalidate}
            onDelete={setDeleteTarget}
            isPending={isPending}
          />
        </CardContent>
      </Card>

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete sequencer?"
        description={`This will remove "${deleteTarget?.name}" and disconnect all linked mailboxes from the provider.`}
        onConfirm={() => deleteTarget && handleDelete(deleteTarget)}
      />
    </>
  );
}
