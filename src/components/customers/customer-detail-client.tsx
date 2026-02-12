"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { IconArrowLeft, IconTrash } from "@tabler/icons-react";
import { toast } from "sonner";
import { updateCustomerAction, deleteCustomerAction } from "@/actions/customer.actions";
import { CustomerDomainsCard } from "@/components/customers/customer-domains-card";
import { CustomerProfilesCard } from "@/components/customers/customer-profiles-card";
import { MailboxListClient } from "@/components/mailboxes/mailbox-list-client";
import type { ActionResult } from "@/types";

interface Mailbox {
  id: string;
  emailAddress: string;
  password: string | null;
  provider: string;
  status: string;
  instantlyLinked: boolean;
  isAdmin: boolean;
  domainId: string;
  virtualProfileId: string;
  virtualProfile: { firstName: string; lastName: string; photoUrl: string | null };
}

interface Domain {
  id: string;
  name: string;
  dnsStatus: string;
  spfConfigured: boolean;
  dkimConfigured: boolean;
  dmarcConfigured: boolean;
  createdAt: string;
  _count: { mailboxes: number };
  mailboxes: Mailbox[];
}

interface VirtualProfile {
  id: string;
  firstName: string;
  lastName: string;
  photoUrl: string | null;
  gender: string | null;
  age: number | null;
  createdAt: string;
  _count: { mailboxes: number };
}

interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  primaryDomain: string | null;
  notes: string | null;
  status: string;
  createdAt: string;
  domains: Domain[];
  virtualProfiles: VirtualProfile[];
}

export function CustomerDetailClient({ customer }: { customer: Customer }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState(customer.status);

  const totalMailboxes = customer.domains.reduce(
    (sum, d) => sum + d._count.mailboxes,
    0,
  );

  // Flatten mailboxes from domains for MailboxListClient
  const flatMailboxes = customer.domains.flatMap((d) =>
    d.mailboxes.map((mb) => ({
      id: mb.id,
      emailAddress: mb.emailAddress,
      provider: mb.provider,
      status: mb.status,
      domainId: mb.domainId,
      virtualProfileId: mb.virtualProfileId,
      instantlyLinked: mb.instantlyLinked,
      smtpHost: null,
      smtpPort: null,
      smtpUsername: null,
      createdAt: "",
      domain: { id: d.id, name: d.name },
      virtualProfile: {
        id: mb.virtualProfileId,
        firstName: mb.virtualProfile.firstName,
        lastName: mb.virtualProfile.lastName,
      },
    })),
  );

  const customerOption = [{ id: customer.id, name: customer.name }];
  const domainOptions = customer.domains.map((d) => ({
    id: d.id,
    name: d.name,
    customerId: customer.id,
  }));
  const profileOptions = customer.virtualProfiles.map((p) => ({
    id: p.id,
    name: `${p.firstName} ${p.lastName}`,
    customerId: customer.id,
  }));

  function handleUpdate(formData: FormData) {
    formData.set("id", customer.id);
    formData.set("status", status);
    const initial: ActionResult = { success: false };
    startTransition(async () => {
      const result = await updateCustomerAction(initial, formData);
      if (result.success) {
        toast.success("Customer updated.");
        router.refresh();
      } else {
        toast.error(result.error ?? "Failed to update.");
      }
    });
  }

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteCustomerAction(customer.id);
      if (result.success) {
        toast.success("Customer deleted.");
        router.push("/dashboard/customers");
      } else {
        toast.error(result.error ?? "Failed to delete.");
      }
    });
  }

  return (
    <>
      {/* Header */}
      <div className="flex items-center gap-4 px-4 lg:px-6">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/customers">
            <IconArrowLeft className="size-4" />
          </Link>
        </Button>
        <div className="flex-1">
          <h2 className="text-2xl font-bold tracking-tight">{customer.name}</h2>
          <p className="text-muted-foreground text-sm">
            {customer.email}
            {customer.primaryDomain && (
              <span className="ml-2">· {customer.primaryDomain}</span>
            )}
            <span className="ml-2">
              · {customer.domains.length} domains · {customer.virtualProfiles.length} profiles · {totalMailboxes} mailboxes
            </span>
          </p>
        </div>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="sm">
              <IconTrash className="mr-2 size-4" />
              Delete
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete customer?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete {customer.name} and all associated domains,
                profiles, and mailboxes.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <div className="grid gap-6 px-4 lg:grid-cols-2 lg:px-6">
        {/* Edit Form */}
        <Card>
          <CardHeader>
            <CardTitle>Customer Details</CardTitle>
            <CardDescription>Update customer information.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={handleUpdate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" name="name" defaultValue={customer.name} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" defaultValue={customer.email} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" name="phone" defaultValue={customer.phone ?? ""} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="primaryDomain">Primary Domain</Label>
                <Input id="primaryDomain" name="primaryDomain" defaultValue={customer.primaryDomain ?? ""} placeholder="e.g. example.com" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea id="notes" name="notes" defaultValue={customer.notes ?? ""} rows={3} />
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="INACTIVE">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Saving..." : "Save Changes"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Domains */}
        <CustomerDomainsCard customerId={customer.id} domains={customer.domains} />

        {/* Virtual Profiles */}
        <CustomerProfilesCard customerId={customer.id} profiles={customer.virtualProfiles} />

        {/* Mailboxes — full width */}
        <div className="lg:col-span-2">
          <MailboxListClient
            mailboxes={flatMailboxes}
            customers={customerOption}
            domains={domainOptions}
            profiles={profileOptions}
          />
        </div>
      </div>
    </>
  );
}
