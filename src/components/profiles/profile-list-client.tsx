"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { IconPlus, IconTrash, IconEye, IconEdit } from "@tabler/icons-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useServerAction } from "@/hooks/use-server-action";
import { PageHeader, EmptyState, ConfirmDeleteDialog } from "@/components/shared";
import { deleteVirtualProfileAction } from "@/actions/virtual-profile.actions";
import { getInitials } from "@/lib/utils";
import { CreateProfileDialog } from "./create-profile-dialog";
import { EditProfileDialog } from "./edit-profile-dialog";
import type { ProfileRow, CustomerOption } from "@/types/ui.types";

export function ProfileListClient({
  profiles,
  customers,
}: {
  profiles: ProfileRow[];
  customers: CustomerOption[];
}) {
  const [open, setOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<ProfileRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProfileRow | null>(null);

  const { execute: executeDelete } = useServerAction({
    successMessage: "Profile deleted.",
  });

  return (
    <>
      <PageHeader title="Virtual Profiles" description="Manage personas used for mailbox identities.">
        <Button onClick={() => setOpen(true)}>
          <IconPlus className="mr-2 size-4" />Add Profile
        </Button>
      </PageHeader>

      <CreateProfileDialog
        open={open}
        onOpenChange={setOpen}
        customers={customers}
      />

      <div className="px-4 lg:px-6">
        {profiles.length === 0 ? (
          <EmptyState title="No virtual profiles yet" description="Create your first profile to assign to mailboxes." actionLabel="Add your first profile" onAction={() => setOpen(true)} />
        ) : (
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Gender</TableHead>
                  <TableHead>Age</TableHead>
                  <TableHead className="text-center">Mailboxes</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {profiles.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="size-8">
                          <AvatarImage src={p.photoUrl ?? undefined} />
                          <AvatarFallback className="text-xs">
                            {getInitials(`${p.firstName} ${p.lastName}`)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{p.firstName} {p.lastName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{p.customer.name}</TableCell>
                    <TableCell>
                      {p.gender ? <Badge variant="outline">{p.gender}</Badge> : <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{p.age ?? "—"}</TableCell>
                    <TableCell className="text-center">{p._count.mailboxes}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => setEditTarget(p)}>
                          <IconEdit className="size-4" />
                        </Button>
                        {p._count.mailboxes > 0 ? (
                          <Button variant="ghost" size="icon" asChild>
                            <Link href={`/dashboard/customers/${p.customerId}`}>
                              <IconEye className="size-4" />
                            </Link>
                          </Button>
                        ) : (
                          <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(p)}>
                            <IconTrash className="size-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      {editTarget && (
        <EditProfileDialog
          open={!!editTarget}
          onOpenChange={(o) => { if (!o) setEditTarget(null); }}
          profile={editTarget}
        />
      )}

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(o) => { if (!o) setDeleteTarget(null); }}
        title="Delete profile?"
        description={deleteTarget ? `This will delete ${deleteTarget.firstName} ${deleteTarget.lastName}. Mailboxes using this profile will be affected.` : ""}
        onConfirm={() => { if (deleteTarget) executeDelete(() => deleteVirtualProfileAction(deleteTarget.id)); }}
      />
    </>
  );
}
