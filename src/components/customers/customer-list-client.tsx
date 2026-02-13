"use client";

import { useState, useEffect, useRef } from "react";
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
import { IconPlus, IconTrash, IconCircleCheck, IconLoader2, IconEye } from "@tabler/icons-react";
import { useServerAction } from "@/hooks/use-server-action";
import { PageHeader, EmptyState, ConfirmDeleteDialog, SubmitButton } from "@/components/shared";
import { createCustomerAction, deleteCustomerAction } from "@/actions/customer.actions";
import { validateDomainExistsAction } from "@/actions/domain-validation.actions";
import type { ActionResult, CustomerRow } from "@/types";

type DomainStatus = "idle" | "checking" | "valid" | "invalid";

export function CustomerListClient({ customers }: { customers: CustomerRow[] }) {
  const [open, setOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CustomerRow | null>(null);
  const [domain, setDomain] = useState("");
  const [domainStatus, setDomainStatus] = useState<DomainStatus>("idle");
  const [domainError, setDomainError] = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { execute: executeCreate, isPending: creating } = useServerAction({
    successMessage: "Customer created successfully.",
    onSuccess: () => { setOpen(false); setDomain(""); setDomainStatus("idle"); setDomainError(""); },
  });

  const { execute: executeDelete, isPending: deleting } = useServerAction({
    successMessage: "Customer deleted.",
    onSuccess: () => setDeleteTarget(null),
  });

  // Debounced domain validation
  useEffect(() => {
    if (!domain.trim()) {
      setDomainStatus("idle");
      setDomainError("");
      return;
    }

    setDomainStatus("checking");
    setDomainError("");

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      const result = await validateDomainExistsAction(domain);
      if (result.success && result.data?.valid) {
        setDomainStatus("valid");
        setDomainError("");
      } else {
        setDomainStatus("invalid");
        setDomainError(result.error ?? "Domain not found.");
      }
    }, 600);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [domain]);

  // Reset domain state when dialog closes
  function handleDialogChange(isOpen: boolean) {
    setOpen(isOpen);
    if (!isOpen) {
      setDomain("");
      setDomainStatus("idle");
      setDomainError("");
    }
  }

  function handleCreate(formData: FormData) {
    const initial: ActionResult = { success: false };
    executeCreate(() => createCustomerAction(initial, formData));
  }

  return (
    <>
      <PageHeader title="Customers" description="Manage your cold email marketing customers.">
        <Dialog open={open} onOpenChange={handleDialogChange}>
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
                <Label htmlFor="primaryDomain">Primary Domain <span className="text-destructive">*</span></Label>
                <div className="relative">
                  <Input
                    id="primaryDomain"
                    name="primaryDomain"
                    placeholder="e.g. example.com"
                    required
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    className={domainStatus === "invalid" ? "border-destructive pr-9" : domainStatus === "valid" ? "border-green-500 pr-9" : ""}
                  />
                  {domainStatus === "checking" && (
                    <IconLoader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
                  )}
                  {domainStatus === "valid" && (
                    <IconCircleCheck className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-green-500" />
                  )}
                </div>
                {domainStatus === "invalid" && (
                  <p className="text-sm text-destructive">{domainError}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea id="notes" name="notes" rows={3} />
              </div>
              <SubmitButton isPending={creating} disabled={domainStatus !== "valid"} fullWidth>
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
                      {customer._count.domains > 0 || customer.domains.reduce((sum, d) => sum + d._count.mailboxes, 0) > 0 || customer._count.virtualProfiles > 0 ? (
                        <Button variant="ghost" size="icon" asChild>
                          <Link href={`/dashboard/customers/${customer.id}`}>
                            <IconEye className="size-4" />
                          </Link>
                        </Button>
                      ) : (
                        <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(customer)}>
                          <IconTrash className="size-4" />
                        </Button>
                      )}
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
