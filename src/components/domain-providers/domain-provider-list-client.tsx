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
import { IconPlus, IconCloudOff } from "@tabler/icons-react";
import { toast } from "sonner";
import { useServerAction } from "@/hooks/use-server-action";
import { ConfirmDeleteDialog, EmptyState } from "@/components/shared";
import { DomainProviderTable } from "./domain-provider-table";
import { CreateDomainProviderForm } from "./create-domain-provider-form";
import {
  deleteDomainProviderAction,
  revalidateDomainProviderAction,
} from "@/actions/domain-provider.actions";
import type { DomainProviderRow } from "@/types";

interface DomainProviderListClientProps {
  readonly providers: DomainProviderRow[];
}

export function DomainProviderListClient({ providers }: DomainProviderListClientProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DomainProviderRow | null>(null);
  const { execute: executeAction } = useServerAction({ successMessage: "Done." });

  const handleCreate = useCallback(() => {
    setOpen(false);
    router.refresh();
    toast.success("Domain provider added.");
  }, [router]);

  const handleDelete = useCallback(
    (dp: DomainProviderRow) => {
      executeAction(() => deleteDomainProviderAction(dp.id));
      setDeleteTarget(null);
    },
    [executeAction],
  );

  const handleRevalidate = useCallback(
    (id: string) => {
      executeAction(() => revalidateDomainProviderAction(id));
    },
    [executeAction],
  );

  if (providers.length === 0 && !open) {
    return (
      <EmptyState
        icon={<IconCloudOff className="size-8 text-muted-foreground" />}
        title="No domain providers yet"
        description="Add a domain provider to enable automatic nameserver updates during domain onboarding."
        actionLabel="Add Provider"
        onAction={() => setOpen(true)}
      />
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Domain Providers</CardTitle>
          <CardDescription>
            Manage your domain registrar integrations ({providers.length} total)
          </CardDescription>
          <CardAction>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <IconPlus className="mr-1.5 size-4" />
                  Add Provider
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle>Add Domain Provider</DialogTitle>
                  <DialogDescription>
                    Connect a domain registrar by providing your API credentials. We&apos;ll validate them before saving.
                  </DialogDescription>
                </DialogHeader>
                <CreateDomainProviderForm onSuccess={handleCreate} />
              </DialogContent>
            </Dialog>
          </CardAction>
        </CardHeader>
        <CardContent className="p-0">
          <DomainProviderTable
            providers={providers}
            onRevalidate={handleRevalidate}
            onDelete={setDeleteTarget}
          />
        </CardContent>
      </Card>

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(isOpen) => !isOpen && setDeleteTarget(null)}
        title="Delete domain provider?"
        description={`This will remove "${deleteTarget?.name}" and its stored API credentials. Existing domains will not be affected.`}
        onConfirm={() => deleteTarget && handleDelete(deleteTarget)}
      />
    </>
  );
}
