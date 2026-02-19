"use client";

import { useState, useCallback } from "react";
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
import { IconPlus, IconFlameOff } from "@tabler/icons-react";
import { toast } from "sonner";
import { useServerAction } from "@/hooks/use-server-action";
import { ConfirmDeleteDialog, EmptyState, type TagOption } from "@/components/shared";
import { WarmupStrategyTable } from "./warmup-strategy-table";
import { CreateWarmupStrategyForm } from "./create-warmup-strategy-form";
import { EditWarmupStrategyForm } from "./edit-warmup-strategy-form";
import { ApplyToAllDialog } from "./apply-to-all-dialog";
import { deleteWarmupStrategyAction } from "@/actions/warmup-strategy.actions";
import type { WarmupStrategyRow, CustomerOption } from "@/types";

interface WarmupStrategyListClientProps {
  readonly strategies: WarmupStrategyRow[];
  readonly customers: CustomerOption[];
  readonly tagOptions: readonly TagOption[];
}

export function WarmupStrategyListClient({ strategies, customers, tagOptions }: WarmupStrategyListClientProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<WarmupStrategyRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WarmupStrategyRow | null>(null);
  const [applyTarget, setApplyTarget] = useState<WarmupStrategyRow | null>(null);
  const { execute: executeAction } = useServerAction({ successMessage: "Done." });

  const handleCreate = useCallback(() => {
    setOpen(false);
    router.refresh();
    toast.success("Warmup strategy created.");
  }, [router]);

  const handleEditSuccess = useCallback(() => {
    setEditTarget(null);
    router.refresh();
    toast.success("Warmup strategy updated.");
  }, [router]);

  const handleApplyToAll = useCallback(
    (strategy: WarmupStrategyRow) => {
      setApplyTarget(strategy);
    },
    [],
  );

  const handleDelete = useCallback(
    (strategy: WarmupStrategyRow) => {
      executeAction(() => deleteWarmupStrategyAction(strategy.id));
      setDeleteTarget(null);
    },
    [executeAction],
  );

  if (strategies.length === 0 && !open) {
    return (
      <EmptyState
        icon={<IconFlameOff className="size-8 text-muted-foreground" />}
        title="No warmup strategies yet"
        description="Create a warmup strategy to define how new mailboxes should be warmed up."
        actionLabel="Create Strategy"
        onAction={() => setOpen(true)}
      />
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Warmup Strategies</CardTitle>
          <CardDescription>
            Define warmup configurations for your mailboxes ({strategies.length} total)
          </CardDescription>
          <CardAction>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <IconPlus className="mr-1.5 size-4" />
                  Create Strategy
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create Warmup Strategy</DialogTitle>
                  <DialogDescription>
                    Define how mailboxes should be warmed up over time.
                  </DialogDescription>
                </DialogHeader>
                <CreateWarmupStrategyForm customers={customers} tagOptions={tagOptions} onSuccess={handleCreate} />
              </DialogContent>
            </Dialog>
          </CardAction>
        </CardHeader>
        <CardContent className="p-0">
          <WarmupStrategyTable
            strategies={strategies}
            onEdit={setEditTarget}
            onApplyToAll={handleApplyToAll}
            onDelete={setDeleteTarget}
          />
        </CardContent>
      </Card>

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete warmup strategy?"
        description={`This will permanently remove "${deleteTarget?.name}".`}
        onConfirm={() => deleteTarget && handleDelete(deleteTarget)}
      />

      <Dialog open={!!editTarget} onOpenChange={(open) => !open && setEditTarget(null)}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Warmup Strategy</DialogTitle>
            <DialogDescription>
              Update the warmup configuration for this strategy.
            </DialogDescription>
          </DialogHeader>
          {editTarget && (
            <EditWarmupStrategyForm
              strategy={editTarget}
              customers={customers}
              tagOptions={tagOptions}
              onSuccess={handleEditSuccess}
            />
          )}
        </DialogContent>
      </Dialog>

      {applyTarget && (
        <ApplyToAllDialog
          strategyId={applyTarget.id}
          strategyName={applyTarget.name}
          open={!!applyTarget}
          onOpenChange={(open) => !open && setApplyTarget(null)}
        />
      )}
    </>
  );
}
