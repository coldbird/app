"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { IconPlus, IconTrash } from "@tabler/icons-react";
import { useServerAction } from "@/hooks/use-server-action";
import { PageHeader, EmptyState, ConfirmDeleteDialog, SubmitButton } from "@/components/shared";
import { createCustomerAction, deleteCustomerAction } from "@/actions/customer.actions";
import type { ActionResult, CustomerRow } from "@/types";

export function CustomerListClient({ customers }: { customers: CustomerRow[] }) {
  const [open, setOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CustomerRow | null>(null);

  const { execute: executeCreate, isPending: creating } = useServerAction({
    successMessage: "Customer created successfully.",
    onSuccess: () => setOpen(false),
  });

  const { execute: executeDelete, isPending: deleting } = useServerAction({
    successMessage: "Customer deleted.",
    onSuccess: () => setDeleteTarget(null),
  });

  function handleCreate(formData: FormData) {
    const initial: ActionResult = { success: false };
    executeCreate(() => createCustomerAction(initial, formData));
  }

  return (
    <>
      <PageHeader title="Customers" description="Manage your cold email marketing customers.">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <IconPlus className="mr-2 size-4" />
              Add Customer
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Customer</DialogTitle>
            </DialogHeader>
            <form action={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" name="name" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" name="phone" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="primaryDomain">Primary Domain</Label>
                <Input id="primaryDomain" name="primaryDomain" placeholder="e.g. example.com" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea id="notes" name="notes" rows={3} />
              </div>
              <SubmitButton isPending={creating} fullWidth>
                Create Customer
              </SubmitButton>
            </form>
          </DialogContent>
        </Dialog>
      </PageHeader>

      <div className="px-4 lg:px-6">
        {customers.length === 0 ? (
          <EmptyState
            icon={<IconPlus className="size-8 text-muted-foreground" />}
            title="No customers yet"
            description="Add your first customer to get started."
            actionLabel="Add your first customer"
            onAction={() => setOpen(true)}
          />
        ) : (
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Primary Domain</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-center">Domains</TableHead>
                  <TableHead className="text-center">Mailboxes</TableHead>
                  <TableHead className="text-center">Profiles</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customers.map((customer) => (
                  <TableRow key={customer.id}>
                    <TableCell>
                      <Link href={`/dashboard/customers/${customer.id}`} className="font-medium hover:underline">
                        {customer.name}
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{customer.email}</TableCell>
                    <TableCell className="text-muted-foreground">{customer.primaryDomain ?? "—"}</TableCell>
                    <TableCell>
                      <Badge variant={customer.status === "ACTIVE" ? "default" : "secondary"}>
                        {customer.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">{customer._count.domains}</TableCell>
                    <TableCell className="text-center">
                      {customer.domains.reduce((sum, d) => sum + d._count.mailboxes, 0)}
                    </TableCell>
                    <TableCell className="text-center">{customer._count.virtualProfiles}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(customer)}>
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
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete customer?"
        description={`This will permanently delete ${deleteTarget?.name ?? "this customer"} and all associated data. This action cannot be undone.`}
        onConfirm={() => deleteTarget && executeDelete(() => deleteCustomerAction(deleteTarget.id))}
      />
    </>
  );
}
