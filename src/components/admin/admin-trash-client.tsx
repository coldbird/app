"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  IconTrash,
  IconRestore,
  IconWorld,
  IconMail,
  IconAlertTriangle,
} from "@tabler/icons-react";
import { ConfirmDeleteDialog } from "@/components/shared";
import {
  hardDeleteDomainAction,
  hardDeleteMailboxAction,
  restoreDomainAction,
  restoreMailboxAction,
} from "@/actions/admin.actions";
import { toast } from "sonner";

interface DeletedDomain {
  id: string;
  name: string;
  dnsStatus: string;
  deletedAt: string | null;
  customer: { id: string; name: string };
  _count: { mailboxes: number };
}

interface DeletedMailbox {
  id: string;
  emailAddress: string;
  provider: string;
  status: string;
  deletedAt: string | null;
  domain: { id: string; name: string };
  virtualProfile: { id: string; firstName: string; lastName: string };
}

interface AdminTrashClientProps {
  domains: DeletedDomain[];
  mailboxes: DeletedMailbox[];
}

export function AdminTrashClient({ domains, mailboxes }: AdminTrashClientProps) {
  const router = useRouter();
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "domain" | "mailbox";
    id: string;
    label: string;
  } | null>(null);
  const [loading, setLoading] = useState<string | null>(null);

  async function handleRestore(type: "domain" | "mailbox", id: string) {
    setLoading(id);
    const action = type === "domain" ? restoreDomainAction : restoreMailboxAction;
    const result = await action(id);
    setLoading(null);
    if (result.success) {
      toast.success(`${type === "domain" ? "Domain" : "Mailbox"} restored.`);
      router.refresh();
    } else {
      toast.error(result.error ?? "Failed to restore.");
    }
  }

  async function handleHardDelete() {
    /* v8 ignore next */
    if (!deleteTarget) return;
    setLoading(deleteTarget.id);
    const action =
      deleteTarget.type === "domain"
        ? hardDeleteDomainAction
        : hardDeleteMailboxAction;
    const result = await action(deleteTarget.id);
    setLoading(null);
    setDeleteTarget(null);
    if (result.success) {
      toast.success("Permanently deleted.");
      router.refresh();
    } else {
      toast.error(result.error ?? "Failed to delete.");
    }
  }

  const totalItems = domains.length + mailboxes.length;

  return (
    <div className="space-y-6 px-4 lg:px-6">
      {/* Header */}
      <div className="space-y-1">
        <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <div className="flex size-8 items-center justify-center rounded-lg bg-destructive/10">
            <IconTrash className="size-4 text-destructive" />
          </div>
          Trash
        </h2>
        <p className="text-sm text-muted-foreground">
          Soft-deleted domains and mailboxes. Restore or permanently delete them
          one by one.
        </p>
      </div>

      {totalItems === 0 ? (
        <Card className="flex items-center justify-center py-16">
          <div className="text-center space-y-2">
            <IconTrash className="mx-auto size-10 text-muted-foreground/40" />
            <p className="text-lg font-medium text-muted-foreground">
              Trash is empty
            </p>
            <p className="text-sm text-muted-foreground/70">
              Soft-deleted domains and mailboxes will appear here.
            </p>
          </div>
        </Card>
      ) : (
        <>
          {/* Deleted Domains */}
          {domains.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <IconWorld className="size-4" />
                  Deleted Domains ({domains.length})
                </CardTitle>
                <CardDescription>
                  These domains have been soft-deleted and are hidden from users.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Domain</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>DNS Status</TableHead>
                      <TableHead className="text-center">Mailboxes</TableHead>
                      <TableHead>Deleted At</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {domains.map((d) => (
                      <TableRow key={d.id}>
                        <TableCell className="font-medium">{d.name}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {d.customer.name}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">{d.dnsStatus}</Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          {d._count.mailboxes}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {d.deletedAt ? new Date(d.deletedAt).toLocaleDateString() : "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Restore"
                              disabled={loading === d.id}
                              onClick={() => handleRestore("domain", d.id)}
                            >
                              <IconRestore className="size-4 text-green-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Permanently delete"
                              disabled={loading === d.id}
                              onClick={() =>
                                setDeleteTarget({
                                  type: "domain",
                                  id: d.id,
                                  label: d.name,
                                })
                              }
                            >
                              <IconTrash className="size-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}

          {/* Deleted Mailboxes */}
          {mailboxes.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <IconMail className="size-4" />
                  Deleted Mailboxes ({mailboxes.length})
                </CardTitle>
                <CardDescription>
                  These mailboxes have been soft-deleted and are hidden from
                  users.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Email</TableHead>
                      <TableHead>Domain</TableHead>
                      <TableHead>Profile</TableHead>
                      <TableHead>Provider</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Deleted At</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mailboxes.map((mb) => (
                      <TableRow key={mb.id}>
                        <TableCell className="font-medium">
                          {mb.emailAddress}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {mb.domain.name}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {mb.virtualProfile.firstName}{" "}
                          {mb.virtualProfile.lastName}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{mb.provider}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">{mb.status}</Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {mb.deletedAt ? new Date(mb.deletedAt).toLocaleDateString() : "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Restore"
                              disabled={loading === mb.id}
                              onClick={() => handleRestore("mailbox", mb.id)}
                            >
                              <IconRestore className="size-4 text-green-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Permanently delete"
                              disabled={loading === mb.id}
                              onClick={() =>
                                setDeleteTarget({
                                  type: "mailbox",
                                  id: mb.id,
                                  label: mb.emailAddress,
                                })
                              }
                            >
                              <IconTrash className="size-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Warning */}
      {totalItems > 0 && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/30">
          <IconAlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
          <p className="text-sm text-amber-800 dark:text-amber-200">
            Permanent deletion cannot be undone. Make sure the domain/mailbox is
            no longer needed before deleting.
          </p>
        </div>
      )}

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Permanently delete?"
        description={`This will permanently delete "${deleteTarget?.label ?? ""}". This action cannot be undone.`}
        onConfirm={handleHardDelete}
      />
    </div>
  );
}
