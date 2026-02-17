"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { IconTrash, IconLoader2 } from "@tabler/icons-react";

interface ConfirmDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description: string;
  onConfirm: () => void;
  /** Show destructive styling (default: true) */
  destructive?: boolean;
  /** Show loading spinner on confirm button */
  isPending?: boolean;
  /** Custom confirm button label */
  confirmLabel?: string;
}

/**
 * Reusable delete confirmation dialog.
 * Eliminates 9+ duplicated AlertDialog patterns across the codebase.
 */
export function ConfirmDeleteDialog({
  open,
  onOpenChange,
  title = "Are you sure?",
  description,
  onConfirm,
  destructive = true,
  isPending = false,
  confirmLabel,
}: ConfirmDeleteDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={isPending}
            className={destructive ? "bg-red-600 hover:bg-red-700 focus:ring-red-600" : undefined}
          >
            {isPending ? (
              <IconLoader2 className="mr-2 size-4 animate-spin" />
            ) : (
              destructive && <IconTrash className="mr-2 size-4" />
            )}
            {confirmLabel ?? (isPending ? "Processing..." : "Delete")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
