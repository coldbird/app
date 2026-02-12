"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { IconPlus, IconTrash } from "@tabler/icons-react";
import { useServerAction } from "@/hooks/use-server-action";
import { ConfirmDeleteDialog, SubmitButton } from "@/components/shared";
import { GENDER_OPTIONS } from "@/lib/ui-constants";
import { getInitials } from "@/lib/utils";
import { createVirtualProfileAction, deleteVirtualProfileAction } from "@/actions/virtual-profile.actions";
import type { ActionResult } from "@/types";

interface VirtualProfile {
  id: string;
  firstName: string;
  lastName: string;
  photoUrl: string | null;
  gender: string | null;
  age: number | null;
  _count: { mailboxes: number };
}

export function CustomerProfilesCard({ customerId, profiles }: { customerId: string; profiles: VirtualProfile[] }) {
  const [open, setOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<VirtualProfile | null>(null);

  const { execute: executeCreate, isPending: creating } = useServerAction({
    successMessage: "Profile created.",
    onSuccess: () => setOpen(false),
  });

  const { execute: executeDelete, isPending: deleting } = useServerAction({
    successMessage: "Profile deleted.",
    onSuccess: () => setDeleteTarget(null),
  });

  function handleCreate(formData: FormData) {
    formData.set("customerId", customerId);
    const initial: ActionResult = { success: false };
    executeCreate(() => createVirtualProfileAction(initial, formData));
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Virtual Profiles ({profiles.length})</CardTitle>
          <CardDescription>Personas used for mailboxes.</CardDescription>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><IconPlus className="mr-2 size-4" />Add Profile</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Virtual Profile</DialogTitle></DialogHeader>
            <form action={handleCreate} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="profile-firstName">First Name</Label>
                  <Input id="profile-firstName" name="firstName" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="profile-lastName">Last Name</Label>
                  <Input id="profile-lastName" name="lastName" required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="profile-gender">Gender</Label>
                  <Select name="gender">
                    <SelectTrigger id="profile-gender"><SelectValue placeholder="Select" /></SelectTrigger>
                    <SelectContent>
                      {GENDER_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="profile-age">Age</Label>
                  <Input id="profile-age" name="age" type="number" min={18} max={99} />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="profile-photoUrl">Photo URL</Label>
                <Input id="profile-photoUrl" name="photoUrl" type="url" placeholder="https://..." />
              </div>
              <SubmitButton isPending={creating} fullWidth>Create Profile</SubmitButton>
            </form>
          </DialogContent>
        </Dialog>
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
                    <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(profile)}>
                      <IconTrash className="size-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete profile?"
        description={`This will permanently delete ${deleteTarget?.firstName ?? ""} ${deleteTarget?.lastName ?? ""} and all their mailboxes.`}
        onConfirm={() => deleteTarget && executeDelete(() => deleteVirtualProfileAction(deleteTarget.id))}
      />
    </Card>
  );
}
