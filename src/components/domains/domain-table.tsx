"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { IconTrash, IconShieldCheck, IconShieldX, IconClock, IconCircleCheck, IconPlayerPlay, IconLoader2 } from "@tabler/icons-react";
import { DNS_STATUS_VARIANT } from "@/lib/ui-constants";
import type { DomainRow } from "@/types";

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

interface DomainTableProps {
  readonly domains: DomainRow[];
  readonly verifyingId: string | null;
  readonly onVerify: (domainId: string) => void;
  readonly onResume: (domain: DomainRow) => void;
  readonly onDelete: (domain: DomainRow) => void;
}

export function DomainTable({
  domains,
  verifyingId,
  onVerify,
  onResume,
  onDelete,
}: DomainTableProps) {
  return (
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
                  {/* v8 ignore next */}
                  <Badge variant={NS_STATUS_VARIANT[domain.nameserverStatus] ?? "secondary"}>
                    {domain.nameserverStatus.replace("_", " ")}
                  </Badge>
                </div>
              </TableCell>
              <TableCell>
                {/* v8 ignore next */}
                <Badge variant={DNS_STATUS_VARIANT[domain.dnsStatus] ?? "secondary"}>
                  {domain.dnsStatus}
                </Badge>
              </TableCell>
              <TableCell className="text-center">{domain.spfConfigured ? "✓" : "—"}</TableCell>
              <TableCell className="text-center">{domain.dkimConfigured ? "✓" : "—"}</TableCell>
              <TableCell className="text-center">{domain.dmarcConfigured ? "✓" : "—"}</TableCell>
              <TableCell className="text-center">{domain._count.mailboxes}</TableCell>
              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-1">
                  {["PENDING", "NS_ASSIGNED", "FAILED"].includes(domain.nameserverStatus) ? (
                    <Button variant="ghost" size="sm" onClick={() => onResume(domain)}>
                      <IconPlayerPlay className="mr-1 size-4" />
                      Resume
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onVerify(domain.id)}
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
                  <Button variant="ghost" size="icon" onClick={() => onDelete(domain)}>
                    <IconTrash className="size-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
