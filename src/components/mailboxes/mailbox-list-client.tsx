"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { IconPlus, IconTrash } from "@tabler/icons-react";
import { toast } from "sonner";
import {
  createMailboxAction,
  deleteMailboxAction,
  updateMailboxStatusAction,
  toggleMailboxInstantlyAction,
  bulkUpdateMailboxStatusAction,
} from "@/actions/mailbox.actions";
import type { ActionResult } from "@/types";

interface Mailbox {
  id: string;
  emailAddress: string;
  provider: string;
  status: string;
  domainId: string;
  virtualProfileId: string;
  instantlyLinked: boolean;
  smtpHost: string | null;
  smtpPort: number | null;
  smtpUsername: string | null;
  createdAt: string;
  domain: { id: string; name: string };
  virtualProfile: { id: string; firstName: string; lastName: string };
}

interface Option {
  id: string;
  name: string;
}

const STATUS_OPTIONS = ["PENDING", "CREATED", "ACTIVE", "WARMING", "PAUSED", "DISABLED"];
const PROVIDER_OPTIONS = ["GSUITE", "MICROSOFT365", "SMTP"];

function statusVariant(status: string) {
  switch (status) {
    case "ACTIVE": return "default" as const;
    case "WARMING": return "secondary" as const;
    case "PAUSED": return "outline" as const;
    case "DISABLED": return "destructive" as const;
    default: return "secondary" as const;
  }
}

export function MailboxListClient({
  mailboxes,
  domains,
  profiles,
}: {
  mailboxes: Mailbox[];
  domains: Option[];
  profiles: Option[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [provider, setProvider] = useState("GSUITE");
  const [domainId, setDomainId] = useState("");
  const [profileId, setProfileId] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState("ACTIVE");
  const [isPending, startTransition] = useTransition();

  const allSelected = mailboxes.length > 0 && selected.size === mailboxes.length;

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (allSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(mailboxes.map((m) => m.id)));
    }
  }

  function handleCreate(formData: FormData) {
    formData.set("provider", provider);
    formData.set("domainId", domainId);
    formData.set("virtualProfileId", profileId);
    const initial: ActionResult = { success: false };
    startTransition(async () => {
      const result = await createMailboxAction(initial, formData);
      if (result.success) {
        toast.success("Mailbox created.");
        setOpen(false);
        setProvider("GSUITE");
        setDomainId("");
        setProfileId("");
        router.refresh();
      } else {
        toast.error(result.error ?? "Failed to create mailbox.");
      }
    });
  }

  function handleStatusChange(id: string, status: string) {
    startTransition(async () => {
      const result = await updateMailboxStatusAction(id, status);
      if (result.success) {
        toast.success("Status updated.");
        router.refresh();
      } else {
        toast.error(result.error ?? "Failed to update status.");
      }
    });
  }

  function handleInstantlyToggle(id: string, current: boolean) {
    startTransition(async () => {
      const result = await toggleMailboxInstantlyAction(id, !current);
      if (result.success) {
        toast.success(current ? "Unlinked from Instantly." : "Linked to Instantly.");
        router.refresh();
      } else {
        toast.error(result.error ?? "Failed to toggle.");
      }
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      const result = await deleteMailboxAction(id);
      if (result.success) {
        toast.success("Mailbox deleted.");
        setSelected((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
        router.refresh();
      } else {
        toast.error(result.error ?? "Failed to delete.");
      }
    });
  }

  function handleBulkStatus() {
    const ids = Array.from(selected);
    startTransition(async () => {
      const result = await bulkUpdateMailboxStatusAction(ids, bulkStatus);
      if (result.success) {
        toast.success(`Updated ${ids.length} mailboxes to ${bulkStatus}.`);
        setSelected(new Set());
        router.refresh();
      } else {
        toast.error(result.error ?? "Bulk update failed.");
      }
    });
  }

  return (
    <>
      <div className="flex items-center justify-between px-4 lg:px-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Mailboxes</h2>
          <p className="text-muted-foreground mt-1">
            Manage email accounts across all domains.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <IconPlus className="mr-2 size-4" />
              Add Mailbox
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Add Mailbox</DialogTitle>
            </DialogHeader>
            <form action={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="emailAddress">Email Address</Label>
                <Input id="emailAddress" name="emailAddress" type="email" required />
              </div>
              <div className="space-y-2">
                <Label>Provider</Label>
                <Select value={provider} onValueChange={setProvider}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PROVIDER_OPTIONS.map((p) => (
                      <SelectItem key={p} value={p}>{p}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Domain</Label>
                  <Select value={domainId} onValueChange={setDomainId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select domain" />
                    </SelectTrigger>
                    <SelectContent>
                      {domains.map((d) => (
                        <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Virtual Profile</Label>
                  <Select value={profileId} onValueChange={setProfileId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select profile" />
                    </SelectTrigger>
                    <SelectContent>
                      {profiles.map((p) => (
                        <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {provider === "SMTP" && (
                <div className="space-y-4 rounded-lg border p-4">
                  <p className="text-sm font-medium">SMTP Configuration</p>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="smtpHost">SMTP Host</Label>
                      <Input id="smtpHost" name="smtpHost" required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="smtpPort">SMTP Port</Label>
                      <Input id="smtpPort" name="smtpPort" type="number" required />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="smtpUsername">Username</Label>
                      <Input id="smtpUsername" name="smtpUsername" required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="smtpPassword">Password</Label>
                      <Input id="smtpPassword" name="smtpPassword" type="password" required />
                    </div>
                  </div>
                </div>
              )}
              <Button
                type="submit"
                className="w-full"
                disabled={isPending || !domainId || !profileId}
              >
                {isPending ? "Creating..." : "Create Mailbox"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Bulk Actions */}
      {selected.size > 0 && (
        <div className="flex items-center gap-3 rounded-lg border bg-muted/50 px-4 py-2 mx-4 lg:mx-6">
          <span className="text-sm font-medium">{selected.size} selected</span>
          <Select value={bulkStatus} onValueChange={setBulkStatus}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" onClick={handleBulkStatus} disabled={isPending}>
            Apply Status
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
            Clear
          </Button>
        </div>
      )}

      <div className="px-4 lg:px-6">
        {mailboxes.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-12">
            <p className="text-muted-foreground mb-4">No mailboxes yet.</p>
            <Button variant="outline" onClick={() => setOpen(true)}>
              <IconPlus className="mr-2 size-4" />
              Add your first mailbox
            </Button>
          </div>
        ) : (
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <Checkbox checked={allSelected} onCheckedChange={toggleAll} />
                  </TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Provider</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Domain</TableHead>
                  <TableHead>Profile</TableHead>
                  <TableHead className="text-center">Instantly</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mailboxes.map((mb) => (
                  <TableRow key={mb.id} data-state={selected.has(mb.id) ? "selected" : undefined}>
                    <TableCell>
                      <Checkbox
                        checked={selected.has(mb.id)}
                        onCheckedChange={() => toggleSelect(mb.id)}
                      />
                    </TableCell>
                    <TableCell className="font-medium">{mb.emailAddress}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{mb.provider}</Badge>
                    </TableCell>
                    <TableCell>
                      <Select
                        value={mb.status}
                        onValueChange={(val) => handleStatusChange(mb.id, val)}
                      >
                        <SelectTrigger className="h-7 w-28">
                          <Badge variant={statusVariant(mb.status)} className="text-xs">
                            {mb.status}
                          </Badge>
                        </SelectTrigger>
                        <SelectContent>
                          {STATUS_OPTIONS.map((s) => (
                            <SelectItem key={s} value={s}>{s}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {mb.domain.name}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {mb.virtualProfile.firstName} {mb.virtualProfile.lastName}
                    </TableCell>
                    <TableCell className="text-center">
                      <Checkbox
                        checked={mb.instantlyLinked}
                        onCheckedChange={() => handleInstantlyToggle(mb.id, mb.instantlyLinked)}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <IconTrash className="size-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete mailbox?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will permanently delete {mb.emailAddress}.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDelete(mb.id)}>
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </>
  );
}
