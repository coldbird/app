"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle, CardAction,
} from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { IconPlus, IconTagOff } from "@tabler/icons-react";
import { toast } from "sonner";
import { useServerAction } from "@/hooks/use-server-action";
import { ConfirmDeleteDialog, EmptyState } from "@/components/shared";
import { TagTable } from "./tag-table";
import { CreateTagForm } from "./create-tag-form";
import { EditTagForm } from "./edit-tag-form";
import { deleteTagAction } from "@/actions/tag.actions";
import type { TagRow, SequencerOption } from "@/types";

interface TagListClientProps {
  readonly tags: TagRow[];
  readonly sequencers: SequencerOption[];
}

export function TagListClient({ tags, sequencers }: TagListClientProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<TagRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TagRow | null>(null);
  const { execute: executeAction } = useServerAction({ successMessage: "Done." });

  const handleCreate = useCallback(() => {
    setOpen(false);
    router.refresh();
    toast.success("Tag created.");
  }, [router]);

  const handleEditSuccess = useCallback(() => {
    setEditTarget(null);
    router.refresh();
    toast.success("Tag updated.");
  }, [router]);

  const handleDelete = useCallback(
    (tag: TagRow) => {
      executeAction(() => deleteTagAction(tag.id));
      setDeleteTarget(null);
    },
    [executeAction],
  );

  if (tags.length === 0 && !open) {
    return (
      <EmptyState
        icon={<IconTagOff className="size-8 text-muted-foreground" />}
        title="No tags yet"
        description="Create a custom tag to organize your accounts and campaigns."
        actionLabel="Create Tag"
        onAction={() => setOpen(true)}
      />
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Tags</CardTitle>
          <CardDescription>
            Manage custom tags synced to your providers ({tags.length} total)
          </CardDescription>
          <CardAction>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <IconPlus className="mr-1.5 size-4" />
                  Create Tag
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create Tag</DialogTitle>
                  <DialogDescription>
                    Tags will be synced to your selected providers.
                  </DialogDescription>
                </DialogHeader>
                <CreateTagForm sequencers={sequencers} onSuccess={handleCreate} />
              </DialogContent>
            </Dialog>
          </CardAction>
        </CardHeader>
        <CardContent className="p-0">
          <TagTable
            tags={tags}
            onEdit={setEditTarget}
            onDelete={setDeleteTarget}
          />
        </CardContent>
      </Card>

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(isOpen) => !isOpen && setDeleteTarget(null)}
        title="Delete tag?"
        description={`This will permanently remove "${deleteTarget?.label}" from all synced providers.`}
        onConfirm={() => deleteTarget && handleDelete(deleteTarget)}
      />

      <Dialog open={!!editTarget} onOpenChange={(isOpen) => !isOpen && setEditTarget(null)}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Tag</DialogTitle>
            <DialogDescription>
              Update label or description. Changes will sync to providers.
            </DialogDescription>
          </DialogHeader>
          {editTarget && (
            <EditTagForm tag={editTarget} onSuccess={handleEditSuccess} />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
