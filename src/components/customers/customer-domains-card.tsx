"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { IconWorldWww, IconTrash } from "@tabler/icons-react";
import { useServerAction } from "@/hooks/use-server-action";
import { ConfirmDeleteDialog } from "@/components/shared";
import { DNS_STATUS_VARIANT } from "@/lib/ui-constants";
import { deleteDomainAction } from "@/actions/domain.actions";
import { DomainOnboardingWizard } from "@/components/domains/domain-onboarding-wizard";

interface Domain {
  id: string;
  name: string;
  dnsStatus: string;
  spfConfigured: boolean;
  dkimConfigured: boolean;
  dmarcConfigured: boolean;
  _count: { mailboxes: number };
}

interface CustomerDomainsCardProps {
  customerId: string;
  customerName: string;
  domains: Domain[];
}

export function CustomerDomainsCard({ customerId, customerName, domains }: CustomerDomainsCardProps) {
  const router = useRouter();
  const [wizardOpen, setWizardOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Domain | null>(null);

  const { execute: executeDelete } = useServerAction({
    successMessage: "Domain deleted.",
    onSuccess: () => setDeleteTarget(null),
  });

  function handleWizardClose(open: boolean) {
    setWizardOpen(open);
    if (!open) {
      router.refresh();
    }
  }

  const customerOption = [{ id: customerId, name: customerName }];

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Domains ({domains.length})</CardTitle>
            <CardDescription>Domains associated with this customer.</CardDescription>
          </div>
          <Button size="sm" onClick={() => setWizardOpen(true)}>
            <IconWorldWww className="mr-2 size-4" />
            Onboard Domain
          </Button>
        </CardHeader>
        <CardContent>
          {domains.length === 0 ? (
            <p className="text-muted-foreground text-sm">No domains yet. Onboard one to get started.</p>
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
                      <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(domain)}>
                        <IconTrash className="size-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <DomainOnboardingWizard
        open={wizardOpen}
        onOpenChange={handleWizardClose}
        customers={customerOption}
        defaultCustomerId={customerId}
      />

      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete domain?"
        description={`This will permanently delete ${deleteTarget?.name ?? "this domain"} and all its mailboxes.`}
        onConfirm={() => deleteTarget && executeDelete(() => deleteDomainAction(deleteTarget.id))}
      />
    </>
  );
}
