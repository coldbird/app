"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { IconPlus, IconTrash } from "@tabler/icons-react";
import { useServerAction } from "@/hooks/use-server-action";
import { PageHeader, EmptyState, ConfirmDeleteDialog, SubmitButton } from "@/components/shared";
import { GENDER_OPTIONS } from "@/lib/ui-constants";
import { createVirtualProfileAction, deleteVirtualProfileAction } from "@/actions/virtual-profile.actions";
import type { ActionResult } from "@/types";
import type { ProfileRow, CustomerOption } from "@/types/ui.types";

export function ProfileListClient({
  profiles,
  customers,
}: {
  profiles: ProfileRow[];
  customers: CustomerOption[];
}) {
  const [open, setOpen] = useState(false);
  const [customerId, setCustomerId] = useState("");
  const [gender, setGender] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<ProfileRow | null>(null);

  const { execute: executeCreate, isPending: creating } = useServerAction({
    successMessage: "Profile created.",
    onSuccess: () => { setOpen(false); setCustomerId(""); setGender(""); },
  });

  const { execute: executeDelete } = useServerAction({
    successMessage: "Profile deleted.",
  });

  function handleCreate(formData: FormData) {
    formData.set("customerId", customerId);
    if (gender) formData.set("gender", gender);
    const initial: ActionResult = { success: false };
    executeCreate(() => createVirtualProfileAction(initial, formData));
  }

  return (
    <>
      <PageHeader title="Virtual Profiles" description="Manage personas used for mailbox identities.">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><IconPlus className="mr-2 size-4" />Add Profile</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Virtual Profile</DialogTitle></DialogHeader>
            <form action={handleCreate} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name</Label>
                  <Input id="firstName" name="firstName" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input id="lastName" name="lastName" required />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Customer</Label>
                <Select value={customerId} onValueChange={setCustomerId}>
                  <SelectTrigger><SelectValue placeholder="Select a customer" /></SelectTrigger>
                  <SelectContent>
                    {customers.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Gender</Label>
                  <Select value={gender} onValueChange={setGender}>
                    <SelectTrigger><SelectValue placeholder="Optional" /></SelectTrigger>
                    <SelectContent>
                      {GENDER_OPTIONS.map((g) => (
                        <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="age">Age</Label>
                  <Input id="age" name="age" type="number" min={18} max={99} />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="photoUrl">Photo URL</Label>
                <Input id="photoUrl" name="photoUrl" placeholder="https://..." />
              </div>
              <SubmitButton isPending={creating} disabled={!customerId} fullWidth>
                Create Profile
              </SubmitButton>
            </form>
          </DialogContent>
        </Dialog>
      </PageHeader>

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
                    <TableCell className="font-medium">{p.firstName} {p.lastName}</TableCell>
                    <TableCell className="text-muted-foreground">{p.customer.name}</TableCell>
                    <TableCell>
                      {p.gender ? <Badge variant="outline">{p.gender}</Badge> : <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{p.age ?? "—"}</TableCell>
                    <TableCell className="text-center">{p._count.mailboxes}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(p)}>
                        <IconTrash className="size-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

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
