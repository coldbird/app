"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { IconPlus, IconTrash, IconShieldCheck, IconShieldX, IconClock } from "@tabler/icons-react";
import { useServerAction } from "@/hooks/use-server-action";
import { PageHeader, EmptyState, ConfirmDeleteDialog, SubmitButton } from "@/components/shared";
import { DNS_STATUS_VARIANT } from "@/lib/ui-constants";
import { createDomainAction, deleteDomainAction, verifyDomainDnsAction } from "@/actions/domain.actions";
import type { ActionResult, DomainRow, CustomerOption } from "@/types";

function DnsIcon({ status }: { status: string }) {
  if (status === "VERIFIED") return <IconShieldCheck className="text-green-600 size-4" />;
  if (status === "FAILED") return <IconShieldX className="text-red-600 size-4" />;
  return <IconClock className="text-yellow-600 size-4" />;
}

export function DomainListClient({ domains, customers }: { domains: DomainRow[]; customers: CustomerOption[] }) {
  const [open, setOpen] = useState(false);
  const [customerId, setCustomerId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<DomainRow | null>(null);

  const { execute: executeCreate, isPending: creating } = useServerAction({
    successMessage: "Domain added.",
    onSuccess: () => { setOpen(false); setCustomerId(""); },
  });

  const { execute: executeDelete, isPending: deleting } = useServerAction({
    successMessage: "Domain deleted.",
    onSuccess: () => setDeleteTarget(null),
  });

  const { execute: executeVerify, isPending: verifying } = useServerAction({
    successMessage: "DNS verification complete.",
  });

  function handleCreate(formData: FormData) {
    formData.set("customerId", customerId);
    const initial: ActionResult = { success: false };
    executeCreate(() => createDomainAction(initial, formData));
  }

  return (
    <>
      <PageHeader title="Domains" description="Manage domains and DNS verification.">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><IconPlus className="mr-2 size-4" />Add Domain</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Domain</DialogTitle></DialogHeader>
            <form action={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Domain Name</Label>
                <Input id="name" name="name" placeholder="example.com" required />
              </div>
              <div className="space-y-2">
                <Label>Customer</Label>
                <Select value={customerId} onValueChange={setCustomerId}>
                  <SelectTrigger><SelectValue placeholder="Select a customer" /></SelectTrigger>
                  <SelectContent>
                    {customers.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <SubmitButton isPending={creating} disabled={!customerId} fullWidth>Add Domain</SubmitButton>
            </form>
          </DialogContent>
        </Dialog>
      </PageHeader>

      <div className="px-4 lg:px-6">
        {domains.length === 0 ? (
          <EmptyState
            icon={<IconPlus className="size-8 text-muted-foreground" />}
            title="No domains yet"
            description="Add your first domain to get started."
            actionLabel="Add your first domain"
            onAction={() => setOpen(true)}
          />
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
                      <Link href={`/dashboard/domains/${domain.id}`} className="font-medium hover:underline">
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
                        <Badge variant={DNS_STATUS_VARIANT[domain.dnsStatus] ?? "secondary"}>
                          {domain.dnsStatus}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">{domain.spfConfigured ? "✓" : "—"}</TableCell>
                    <TableCell className="text-center">{domain.dkimConfigured ? "✓" : "—"}</TableCell>
                    <TableCell className="text-center">{domain.dmarcConfigured ? "✓" : "—"}</TableCell>
                    <TableCell className="text-center">{domain._count.mailboxes}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => executeVerify(() => verifyDomainDnsAction(domain.id))} disabled={verifying}>
                          Verify DNS
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(domain)}>
                          <IconTrash className="size-4" />
                        </Button>
                      </div>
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
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete domain?"
        description={`This will delete ${deleteTarget?.name ?? "this domain"} and all associated mailboxes.`}
        onConfirm={() => deleteTarget && executeDelete(() => deleteDomainAction(deleteTarget.id))}
      />
    </>
  );
}
