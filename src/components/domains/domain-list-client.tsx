"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { IconPlus, IconTrash, IconShieldCheck, IconShieldX, IconClock, IconWorldWww, IconCircleCheck, IconPlayerPlay, IconRefresh, IconLoader2 } from "@tabler/icons-react";
import { useServerAction } from "@/hooks/use-server-action";
import { toast } from "sonner";
import { PageHeader, EmptyState, ConfirmDeleteDialog } from "@/components/shared";
import { DNS_STATUS_VARIANT } from "@/lib/ui-constants";
import { deleteDomainAction, verifyDomainDnsAction } from "@/actions/domain.actions";
import { DomainOnboardingWizard, type ResumeDomain } from "@/components/domains/domain-onboarding-wizard";
import type { DomainRow, CustomerOption } from "@/types";

// ─── Nameserver Status Badge ────────────────────────────────────────────────

const NS_STATUS_VARIANT: Record<string, "default" | "destructive" | "secondary" | "outline"> = {
  ACTIVE: "default",
  NS_VERIFIED: "default",
  NS_ASSIGNED: "outline",
  PENDING: "secondary",
  FAILED: "destructive",
};

function NsStatusIcon({ status }: { status: string }) {
  if (status === "ACTIVE") return <IconCircleCheck className="size-4 text-green-600" />;
  if (status === "NS_VERIFIED") return <IconCircleCheck className="size-4 text-green-600" />;
  if (status === "FAILED") return <IconShieldX className="size-4 text-red-600" />;
  return <IconClock className="size-4 text-yellow-600" />;
}

function DnsIcon({ status }: { status: string }) {
  if (status === "VERIFIED") return <IconShieldCheck className="text-green-600 size-4" />;
  if (status === "FAILED") return <IconShieldX className="text-red-600 size-4" />;
  return <IconClock className="text-yellow-600 size-4" />;
}

export function DomainListClient({ domains, customers }: { domains: DomainRow[]; customers: CustomerOption[] }) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [wizardOpen, setWizardOpen] = useState(false);
  const [resumeTarget, setResumeTarget] = useState<ResumeDomain | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DomainRow | null>(null);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  const { execute: executeDelete } = useServerAction({
    successMessage: "Domain deleted.",
    onSuccess: () => setDeleteTarget(null),
  });

  async function handleVerify(domainId: string) {
    setVerifyingId(domainId);
    try {
      const result = await verifyDomainDnsAction(domainId);
      if (result.success) {
        toast.success("DNS verification complete.");
      } else {
        toast.error(result.error ?? "DNS verification failed.");
      }
    } catch {
      toast.error("DNS verification failed.");
    } finally {
      setVerifyingId(null);
      router.refresh();
    }
  }

  function handleResume(domain: DomainRow) {
    setResumeTarget({
      id: domain.id,
      name: domain.name,
      customerId: domain.customerId,
      nameserverStatus: domain.nameserverStatus,
      assignedNameservers: domain.assignedNameservers,
    });
    setWizardOpen(true);
  }

  function handleWizardClose(open: boolean) {
    setWizardOpen(open);
    if (!open) {
      setResumeTarget(null);
      router.refresh();
    }
  }

  function handleRefresh() {
    startRefresh(() => router.refresh());
  }

  return (
    <>
      <PageHeader title="Domains" description="Manage domains and DNS verification.">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={handleRefresh} disabled={refreshing}>
            <IconRefresh className={`size-4 ${refreshing ? "animate-spin" : ""}`} />
          </Button>
          <Button onClick={() => setWizardOpen(true)}>
            <IconWorldWww className="mr-2 size-4" />
            Onboard Domain
          </Button>
        </div>
      </PageHeader>

      <DomainOnboardingWizard
        open={wizardOpen}
        onOpenChange={handleWizardClose}
        customers={customers}
        resumeDomain={resumeTarget}
      />

      <div className="px-4 lg:px-6">
        {domains.length === 0 ? (
          <EmptyState
            icon={<IconPlus className="size-8 text-muted-foreground" />}
            title="No domains yet"
            description="Onboard your first domain to get started."
            actionLabel="Onboard your first domain"
            onAction={() => setWizardOpen(true)}
          />
        ) : (
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Domain</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>NS Status</TableHead>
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
                        <NsStatusIcon status={domain.nameserverStatus} />
                        <Badge variant={NS_STATUS_VARIANT[domain.nameserverStatus] ?? "secondary"}>
                          {domain.nameserverStatus.replace("_", " ")}
                        </Badge>
                      </div>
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
                        {["PENDING", "NS_ASSIGNED", "FAILED"].includes(domain.nameserverStatus) ? (
                          <Button variant="ghost" size="sm" onClick={() => handleResume(domain)}>
                            <IconPlayerPlay className="mr-1 size-4" />
                            Resume
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleVerify(domain.id)}
                            disabled={verifyingId === domain.id}
                          >
                            {verifyingId === domain.id ? (
                              <>
                                <IconLoader2 className="mr-1 size-4 animate-spin" />
                                Verifying...
                              </>
                            ) : (
                              <>
                                <IconShieldCheck className="mr-1 size-4" />
                                Verify DNS
                              </>
                            )}
                          </Button>
                        )}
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
