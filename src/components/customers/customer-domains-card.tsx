"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { IconPlus, IconTrash, IconShieldCheck } from "@tabler/icons-react";
import { toast } from "sonner";
import {
  createDomainAction,
  deleteDomainAction,
  verifyDomainDnsAction,
} from "@/actions/domain.actions";
import type { ActionResult } from "@/types";

interface Domain {
  id: string;
  name: string;
  dnsStatus: string;
  spfConfigured: boolean;
  dkimConfigured: boolean;
  dmarcConfigured: boolean;
  _count: { mailboxes: number };
}

export function CustomerDomainsCard({
  customerId,
  domains,
}: {
  customerId: string;
  domains: Domain[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleCreate(formData: FormData) {
    formData.set("customerId", customerId);
    const initial: ActionResult = { success: false };
    startTransition(async () => {
      const result = await createDomainAction(initial, formData);
      if (result.success) {
        toast.success("Domain added.");
        setOpen(false);
        router.refresh();
      } else {
        toast.error(result.error ?? "Failed to add domain.");
      }
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      const result = await deleteDomainAction(id);
      if (result.success) {
        toast.success("Domain deleted.");
        router.refresh();
      } else {
        toast.error(result.error ?? "Failed to delete domain.");
      }
    });
  }

  function handleVerifyDns(domainId: string) {
    startTransition(async () => {
      const result = await verifyDomainDnsAction(domainId);
      if (result.success) {
        toast.success("DNS verification complete.");
        router.refresh();
      } else {
        toast.error(result.error ?? "DNS verification failed.");
      }
    });
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Domains ({domains.length})</CardTitle>
          <CardDescription>Domains associated with this customer.</CardDescription>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <IconPlus className="mr-2 size-4" />
              Add Domain
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Domain</DialogTitle>
            </DialogHeader>
            <form action={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="domain-name">Domain Name</Label>
                <Input
                  id="domain-name"
                  name="name"
                  placeholder="e.g. example.com"
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={isPending}>
                {isPending ? "Adding..." : "Add Domain"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {domains.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No domains yet. Add one to get started.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Domain</TableHead>
                <TableHead>DNS</TableHead>
                <TableHead className="text-center">Mailboxes</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {domains.map((domain) => (
                <TableRow key={domain.id}>
                  <TableCell>
                    <Link
                      href={`/dashboard/domains/${domain.id}`}
                      className="font-medium hover:underline"
                    >
                      {domain.name}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        domain.dnsStatus === "VERIFIED" ? "default" : "secondary"
                      }
                    >
                      {domain.dnsStatus}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    {domain._count.mailboxes}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleVerifyDns(domain.id)}
                        disabled={isPending}
                        title="Verify DNS"
                      >
                        <IconShieldCheck className="size-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <IconTrash className="size-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete domain?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will permanently delete {domain.name} and all its
                              mailboxes.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDelete(domain.id)}
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
