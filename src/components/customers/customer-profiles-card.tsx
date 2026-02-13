"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { IconPlus, IconTrash } from "@tabler/icons-react";
import { useServerAction } from "@/hooks/use-server-action";
import { ConfirmDeleteDialog } from "@/components/shared";
import { getInitials } from "@/lib/utils";
import { deleteVirtualProfileAction } from "@/actions/virtual-profile.actions";
import { CreateProfileDialog } from "@/components/profiles/create-profile-dialog";

interface VirtualProfile {
  id: string;
  firstName: string;
  lastName: string;
  photoUrl: string | null;
  gender: string | null;
  age: number | null;
  _count: { mailboxes: number };
}

interface CustomerProfilesCardProps {
  customerId: string;
  customerName: string;
  profiles: VirtualProfile[];
}

export function CustomerProfilesCard({ customerId, customerName, profiles }: CustomerProfilesCardProps) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<VirtualProfile | null>(null);

  const { execute: executeDelete } = useServerAction({
    successMessage: "Profile deleted.",
    onSuccess: () => setDeleteTarget(null),
  });

  function handleDialogClose(open: boolean) {
    setDialogOpen(open);
    if (!open) {
      router.refresh();
    }
  }

  const customerOption = [{ id: customerId, name: customerName }];

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Virtual Profiles ({profiles.length})</CardTitle>
            <CardDescription>Personas used for mailboxes.</CardDescription>
          </div>
          <Button size="sm" onClick={() => setDialogOpen(true)}>
            <IconPlus className="mr-2 size-4" />
            Add Profile
          </Button>
        </CardHeader>
        <CardContent>
          {profiles.length === 0 ? (
            <p className="text-muted-foreground text-sm">No profiles yet. Add one to get started.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Gender</TableHead>
                  <TableHead>Age</TableHead>
                  <TableHead className="text-center">Mailboxes</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {profiles.map((profile) => (
                  <TableRow key={profile.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="size-8">
                          <AvatarImage src={profile.photoUrl ?? undefined} />
                          <AvatarFallback className="text-xs">
                            {getInitials(`${profile.firstName} ${profile.lastName}`)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{profile.firstName} {profile.lastName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{profile.gender ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{profile.age ?? "—"}</TableCell>
                    <TableCell className="text-center">{profile._count.mailboxes}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteTarget(profile)}
                        disabled={profile._count.mailboxes > 0}
                      >
                        <IconTrash className="size-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <CreateProfileDialog
        open={dialogOpen}
        onOpenChange={handleDialogClose}
        customers={customerOption}
        defaultCustomerId={customerId}
      />

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete profile?"
        description={`This will permanently delete ${deleteTarget?.firstName ?? ""} ${deleteTarget?.lastName ?? ""} and all their mailboxes.`}
        onConfirm={() => deleteTarget && executeDelete(() => deleteVirtualProfileAction(deleteTarget.id))}
      />
    </>
  );
}
