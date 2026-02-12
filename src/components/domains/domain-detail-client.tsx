"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { IconArrowLeft, IconTrash, IconRefresh } from "@tabler/icons-react";
import { toast } from "sonner";
import { updateDomainAction, deleteDomainAction, verifyDomainDnsAction } from "@/actions/domain.actions";
import type { ActionResult } from "@/types";

interface Mailbox {
  id: string;
  emailAddress: string;
  provider: string;
  status: string;
  instantlyLinked: boolean;
  virtualProfile: { id: string; firstName: string; lastName: string };
}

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
  mailboxes: Mailbox[];
}

function DnsCheckItem({ label, passed }: { label: string; passed: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-lg border p-3">
      <span className="font-medium">{label}</span>
      <Badge variant={passed ? "default" : "secondary"}>
        {passed ? "Configured" : "Not Found"}
      </Badge>
    </div>
  );
}

export function DomainDetailClient({ domain }: { domain: Domain }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleUpdate(formData: FormData) {
    formData.set("id", domain.id);
    const initial: ActionResult = { success: false };
    startTransition(async () => {
      const result = await updateDomainAction(initial, formData);
      if (result.success) {
        toast.success("Domain updated.");
        router.refresh();
      } else {
        toast.error(result.error ?? "Failed to update.");
      }
    });
  }

  function handleVerify() {
    startTransition(async () => {
      const result = await verifyDomainDnsAction(domain.id);
      if (result.success) {
        toast.success("DNS verification complete.");
        router.refresh();
      } else {
        toast.error(result.error ?? "DNS verification failed.");
      }
    });
  }

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteDomainAction(domain.id);
      if (result.success) {
        toast.success("Domain deleted.");
        router.push("/dashboard/domains");
      } else {
        toast.error(result.error ?? "Failed to delete.");
      }
    });
  }

  return (
    <>
      <div className="flex items-center gap-4 px-4 lg:px-6">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/domains">
            <IconArrowLeft className="size-4" />
          </Link>
        </Button>
        <div className="flex-1">
          <h2 className="text-2xl font-bold tracking-tight">{domain.name}</h2>
          <p className="text-muted-foreground text-sm">
            Owned by{" "}
            <Link href={`/dashboard/customers/${domain.customer.id}`} className="hover:underline">
              {domain.customer.name}
            </Link>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleVerify} disabled={isPending}>
            <IconRefresh className="mr-2 size-4" />
            {isPending ? "Verifying..." : "Verify DNS"}
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="sm">
                <IconTrash className="mr-2 size-4" />
                Delete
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
                <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <div className="grid gap-6 px-4 lg:grid-cols-2 lg:px-6">
        {/* DNS Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              DNS Verification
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
            </CardTitle>
            <CardDescription>SPF, DKIM, and DMARC configuration status.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <DnsCheckItem label="SPF Record" passed={domain.spfConfigured} />
            <DnsCheckItem label="DKIM Record" passed={domain.dkimConfigured} />
            <DnsCheckItem label="DMARC Record" passed={domain.dmarcConfigured} />
          </CardContent>
        </Card>

        {/* Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Domain Settings</CardTitle>
            <CardDescription>Cloudflare zone configuration.</CardDescription>
          </CardHeader>
          <CardContent>
            <form action={handleUpdate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="cloudflareZoneId">Cloudflare Zone ID</Label>
                <Input
                  id="cloudflareZoneId"
                  name="cloudflareZoneId"
                  defaultValue={domain.cloudflareZoneId ?? ""}
                  placeholder="Enter zone ID for auto-verification"
                />
              </div>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Saving..." : "Save"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Mailboxes */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Mailboxes ({domain.mailboxes.length})</CardTitle>
            <CardDescription>Mailboxes using this domain.</CardDescription>
          </CardHeader>
          <CardContent>
            {domain.mailboxes.length === 0 ? (
              <p className="text-muted-foreground text-sm">No mailboxes on this domain yet.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead>Provider</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Profile</TableHead>
                    <TableHead className="text-center">Instantly</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {domain.mailboxes.map((mb) => (
                    <TableRow key={mb.id}>
                      <TableCell className="font-medium">{mb.emailAddress}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{mb.provider}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={mb.status === "ACTIVE" ? "default" : "secondary"}>
                          {mb.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {mb.virtualProfile.firstName} {mb.virtualProfile.lastName}
                      </TableCell>
                      <TableCell className="text-center">
                        {mb.instantlyLinked ? "✓" : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
