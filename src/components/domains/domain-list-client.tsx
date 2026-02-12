"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import {
  IconPlus,
  IconTrash,
  IconShieldCheck,
  IconShieldX,
  IconClock,
} from "@tabler/icons-react";
import { toast } from "sonner";
import { createDomainAction, deleteDomainAction, verifyDomainDnsAction } from "@/actions/domain.actions";
import type { ActionResult } from "@/types";

interface Domain {
  id: string;
  name: string;
  customerId: string;
  dnsStatus: string;
  spfConfigured: boolean;
  dkimConfigured: boolean;
  dmarcConfigured: boolean;
  cloudflareZoneId: string | null;
  createdAt: string;
  customer: { id: string; name: string };
  _count: { mailboxes: number };
}

interface CustomerOption {
  id: string;
  name: string;
}

function DnsIcon({ status }: { status: string }) {
  if (status === "VERIFIED") return <IconShieldCheck className="text-green-600 size-4" />;
  if (status === "FAILED") return <IconShieldX className="text-red-600 size-4" />;
  return <IconClock className="text-yellow-600 size-4" />;
}

export function DomainListClient({
  domains,
  customers,
}: {
  domains: Domain[];
  customers: CustomerOption[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [customerId, setCustomerId] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleCreate(formData: FormData) {
    formData.set("customerId", customerId);
    const initial: ActionResult = { success: false };
    startTransition(async () => {
      const result = await createDomainAction(initial, formData);
      if (result.success) {
        toast.success("Domain added.");
        setOpen(false);
        setCustomerId("");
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

  function handleVerify(id: string) {
    startTransition(async () => {
      const result = await verifyDomainDnsAction(id);
      if (result.success) {
        toast.success("DNS verification complete.");
        router.refresh();
      } else {
        toast.error(result.error ?? "DNS verification failed.");
      }
    });
  }

  return (
    <>
      <div className="flex items-center justify-between px-4 lg:px-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Domains</h2>
          <p className="text-muted-foreground mt-1">
            Manage domains and DNS verification.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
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
                <Label htmlFor="name">Domain Name</Label>
                <Input id="name" name="name" placeholder="example.com" required />
              </div>
              <div className="space-y-2">
                <Label>Customer</Label>
                <Select value={customerId} onValueChange={setCustomerId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a customer" />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full" disabled={isPending || !customerId}>
                {isPending ? "Adding..." : "Add Domain"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="px-4 lg:px-6">
        {domains.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-12">
            <p className="text-muted-foreground mb-4">No domains yet.</p>
            <Button variant="outline" onClick={() => setOpen(true)}>
              <IconPlus className="mr-2 size-4" />
              Add your first domain
            </Button>
          </div>
        ) : (
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Domain</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>DNS Status</TableHead>
                  <TableHead className="text-center">SPF</TableHead>
                  <TableHead className="text-center">DKIM</TableHead>
                  <TableHead className="text-center">DMARC</TableHead>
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
                    <TableCell className="text-muted-foreground">
                      <Link href={`/dashboard/customers/${domain.customer.id}`} className="hover:underline">
                        {domain.customer.name}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <DnsIcon status={domain.dnsStatus} />
                        <Badge
                          variant={
                            domain.dnsStatus === "VERIFIED"
                              ? "default"
                              : domain.dnsStatus === "FAILED"
                                ? "destructive"
                                : "secondary"
                          }
                        >
                          {domain.dnsStatus}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      {domain.spfConfigured ? "✓" : "—"}
                    </TableCell>
                    <TableCell className="text-center">
                      {domain.dkimConfigured ? "✓" : "—"}
                    </TableCell>
                    <TableCell className="text-center">
                      {domain.dmarcConfigured ? "✓" : "—"}
                    </TableCell>
                    <TableCell className="text-center">{domain._count.mailboxes}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleVerify(domain.id)}
                          disabled={isPending}
                        >
                          Verify DNS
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
                                This will delete {domain.name} and all associated mailboxes.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDelete(domain.id)}>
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
          </div>
        )}
      </div>
    </>
  );
}
