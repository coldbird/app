"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  IconArrowLeft,
  IconTrash,
  IconRefresh,
  IconShieldCheck,
  IconEye,
  IconEyeOff,
  IconCopy,
} from "@tabler/icons-react";
import { useServerAction } from "@/hooks/use-server-action";
import { ConfirmDeleteDialog, SubmitButton, StatusBadge, ProviderBadge } from "@/components/shared";
import { DnsRecordsCard } from "@/components/domains/dns-records-card";
import { DNS_STATUS_VARIANT, WARMUP_STATUS_CONFIG, SEQUENCER_TYPE_CONFIG } from "@/lib/ui-constants";
import { updateDomainAction, deleteDomainAction, verifyDomainDnsAction } from "@/actions/domain.actions";
import { toast } from "sonner";
import type { ActionResult } from "@/types";

interface Mailbox {
  id: string;
  emailAddress: string;
  password: string | null;
  provider: string;
  status: string;
  isAdmin: boolean;
  createdAt: string;
  virtualProfile: { id: string; firstName: string; lastName: string; photoUrl: string | null };
  sequencerMailboxes: { id: string; warmupStatus: string; sequencer: { id: string; name: string; type: string } }[];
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

function PasswordInlineCell({ password }: { password: string | null }) {
  const [visible, setVisible] = useState(false);
  if (!password) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <div className="flex items-center gap-1">
      <code className="text-xs font-mono truncate max-w-[100px]">
        {visible ? password : "••••••••"}
      </code>
      <Tooltip>
        <TooltipTrigger asChild>
          <button onClick={(e) => { e.stopPropagation(); setVisible(!visible); }} className="text-muted-foreground hover:text-foreground">
            {visible ? <IconEyeOff className="size-3.5" /> : <IconEye className="size-3.5" />}
          </button>
        </TooltipTrigger>
        <TooltipContent>{visible ? "Hide" : "Show"} password</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <button onClick={(e) => { e.stopPropagation(); navigator.clipboard.writeText(password); toast.success("Password copied"); }} className="text-muted-foreground hover:text-foreground">
            <IconCopy className="size-3.5" />
          </button>
        </TooltipTrigger>
        <TooltipContent>Copy password</TooltipContent>
      </Tooltip>
    </div>
  );
}

export function DomainDetailClient({ domain }: { domain: Domain }) {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const { execute: executeUpdate, isPending: updating } = useServerAction({
    successMessage: "Domain updated.",
  });

  const { execute: executeVerify, isPending: verifying } = useServerAction({
    successMessage: "DNS verification complete.",
  });

  const { execute: executeDelete } = useServerAction({
    successMessage: "Domain deleted.",
    redirectTo: "/dashboard/domains",
  });

  function handleUpdate(formData: FormData) {
    formData.set("id", domain.id);
    const initial: ActionResult = { success: false };
    executeUpdate(() => updateDomainAction(initial, formData));
  }

  return (
    <>
      {/* Header */}
      <div className="flex items-center gap-4 px-4 lg:px-6">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/domains"><IconArrowLeft className="size-4" /></Link>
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
          <Button variant="outline" size="sm" onClick={() => executeVerify(() => verifyDomainDnsAction(domain.id))} disabled={verifying}>
            <IconRefresh className="mr-2 size-4" />
            {verifying ? "Verifying..." : "Verify DNS"}
          </Button>
          <Button variant="destructive" size="sm" onClick={() => setShowDeleteDialog(true)}>
            <IconTrash className="mr-2 size-4" />
            Delete
          </Button>
        </div>
      </div>

      <div className="grid gap-6 px-4 lg:grid-cols-2 lg:px-6">
        {/* DNS Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              DNS Verification
              <Badge variant={DNS_STATUS_VARIANT[domain.dnsStatus] ?? "secondary"}>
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
                <Input id="cloudflareZoneId" name="cloudflareZoneId" defaultValue={domain.cloudflareZoneId ?? ""} placeholder="Enter zone ID for auto-verification" />
              </div>
              <SubmitButton isPending={updating}>Save</SubmitButton>
            </form>
          </CardContent>
        </Card>

        {/* DNS Records & Security */}
        <DnsRecordsCard domainId={domain.id} domainName={domain.name} />

        {/* Mailboxes */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Mailboxes ({domain.mailboxes.length})</CardTitle>
            <CardDescription>Mailboxes using this domain. Click to view details.</CardDescription>
          </CardHeader>
          <CardContent>
            {domain.mailboxes.length === 0 ? (
              <p className="text-muted-foreground text-sm">No mailboxes on this domain yet.</p>
            ) : (
              <TooltipProvider>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Profile</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Provider</TableHead>
                      <TableHead>Password</TableHead>
                      <TableHead className="text-center">Admin</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Sequencers</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {domain.mailboxes.map((mb) => (
                      <TableRow
                        key={mb.id}
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => window.location.href = `/dashboard/mailboxes/${mb.id}`}
                      >
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Avatar className="size-7">
                              {mb.virtualProfile.photoUrl && (
                                <AvatarImage src={mb.virtualProfile.photoUrl} />
                              )}
                              <AvatarFallback className="text-[10px] bg-primary/10 text-primary">
                                {mb.virtualProfile.firstName[0]}{mb.virtualProfile.lastName[0]}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-sm">
                              {mb.virtualProfile.firstName} {mb.virtualProfile.lastName}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="font-medium font-mono text-sm">{mb.emailAddress}</TableCell>
                        <TableCell><ProviderBadge provider={mb.provider} /></TableCell>
                        <TableCell>
                          <PasswordInlineCell password={mb.password} />
                        </TableCell>
                        <TableCell className="text-center">
                          {mb.isAdmin ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20">
                                  <IconShieldCheck className="mr-0.5 size-3" />
                                  Admin
                                </Badge>
                              </TooltipTrigger>
                              <TooltipContent>Admin account on {mb.provider === "GSUITE" ? "Google Workspace" : mb.provider === "MICROSOFT365" ? "Microsoft 365" : mb.provider}</TooltipContent>
                            </Tooltip>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell><StatusBadge status={mb.status} /></TableCell>
                        <TableCell>
                          {mb.sequencerMailboxes.length === 0 ? (
                            <span className="text-xs text-muted-foreground">—</span>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {mb.sequencerMailboxes.map((sm) => {
                                const cfg = SEQUENCER_TYPE_CONFIG[sm.sequencer.type];
                                const warmup = WARMUP_STATUS_CONFIG[sm.warmupStatus];
                                return (
                                  <Tooltip key={sm.id}>
                                    <TooltipTrigger asChild>
                                      <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${warmup?.bg ?? ""}`}>
                                        {cfg?.icon ?? "?"} {sm.sequencer.name}
                                      </Badge>
                                    </TooltipTrigger>
                                    <TooltipContent>{cfg?.label ?? sm.sequencer.type} — {warmup?.label ?? sm.warmupStatus}</TooltipContent>
                                  </Tooltip>
                                );
                              })}
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TooltipProvider>
            )}
          </CardContent>
        </Card>
      </div>

      <ConfirmDeleteDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        title="Delete domain?"
        description={`This will delete ${domain.name} and all associated mailboxes.`}
        onConfirm={() => executeDelete(() => deleteDomainAction(domain.id))}
      />
    </>
  );
}
