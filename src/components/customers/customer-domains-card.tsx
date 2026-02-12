"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { IconPlus, IconTrash, IconShieldCheck } from "@tabler/icons-react";
import { useServerAction } from "@/hooks/use-server-action";
import { ConfirmDeleteDialog, SubmitButton } from "@/components/shared";
import { DNS_STATUS_VARIANT } from "@/lib/ui-constants";
import { createDomainAction, deleteDomainAction, verifyDomainDnsAction } from "@/actions/domain.actions";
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

export function CustomerDomainsCard({ customerId, domains }: { customerId: string; domains: Domain[] }) {
  const [open, setOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Domain | null>(null);

  const { execute: executeCreate, isPending: creating } = useServerAction({
    successMessage: "Domain added.",
    onSuccess: () => setOpen(false),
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
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Domains ({domains.length})</CardTitle>
          <CardDescription>Domains associated with this customer.</CardDescription>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><IconPlus className="mr-2 size-4" />Add Domain</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add Domain</DialogTitle></DialogHeader>
            <form action={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="domain-name">Domain Name</Label>
                <Input id="domain-name" name="name" placeholder="e.g. example.com" required />
              </div>
              <SubmitButton isPending={creating} fullWidth>Add Domain</SubmitButton>
            </form>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {domains.length === 0 ? (
          <p className="text-muted-foreground text-sm">No domains yet. Add one to get started.</p>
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
                    <Link href={`/dashboard/domains/${domain.id}`} className="font-medium hover:underline">
                      {domain.name}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Badge variant={DNS_STATUS_VARIANT[domain.dnsStatus] ?? "secondary"}>
                      {domain.dnsStatus}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">{domain._count.mailboxes}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => executeVerify(() => verifyDomainDnsAction(domain.id))} disabled={verifying} title="Verify DNS">
                        <IconShieldCheck className="size-4" />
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
        )}
      </CardContent>

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete domain?"
        description={`This will permanently delete ${deleteTarget?.name ?? "this domain"} and all its mailboxes.`}
        onConfirm={() => deleteTarget && executeDelete(() => deleteDomainAction(deleteTarget.id))}
      />
    </Card>
  );
}
