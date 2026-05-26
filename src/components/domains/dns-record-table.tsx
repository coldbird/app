"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import { IconEdit, IconLock, IconCloud, IconCloudOff, IconTrash } from "@tabler/icons-react";
import { DNS_RECORD_TYPE_CONFIG } from "@/lib/ui-constants";
import { TTL_OPTIONS, type DnsRecord } from "@/types/dns-record.types";
import { DnsRecordForm } from "@/components/domains/dns-record-form";
import { ConfirmDeleteDialog } from "@/components/shared";
import { deleteDnsRecordAction } from "@/actions/dns-record.actions";

interface DnsRecordTableProps {
  readonly records: readonly DnsRecord[];
  readonly domainId: string;
  readonly domainName: string;
  readonly editingEnabled: boolean;
  readonly onRecordSaved: () => void;
}

function getTtlLabel(ttl: number): string {
  const found = TTL_OPTIONS.find((opt) => opt.value === ttl);
  /* v8 ignore next */
  return found?.label ?? `${ttl}s`;
}

function truncateContent(content: string, max = 50): string {
  return content.length > max ? `${content.slice(0, max)}…` : content;
}

export function DnsRecordTable({ records, domainId, domainName, editingEnabled, onRecordSaved }: DnsRecordTableProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DnsRecord | null>(null);
  const [isDeleting, startDeleteTransition] = useTransition();

  function handleSaved() {
    setEditingId(null);
    onRecordSaved();
  }

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    startDeleteTransition(async () => {
      const result = await deleteDnsRecordAction({ domainId, recordId: id });
      if (result.success) {
        toast.success("DNS record deleted.");
        setDeleteTarget(null);
        onRecordSaved();
      } else {
        toast.error(result.error ?? "Failed to delete DNS record.");
      }
    });
  }

  if (records.length === 0) {
    return <p className="text-sm text-muted-foreground py-4">No DNS records found.</p>;
  }

  return (
    <TooltipProvider>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[80px]">Type</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Content</TableHead>
            <TableHead className="w-[70px] text-center">Proxy</TableHead>
            <TableHead className="w-[80px]">TTL</TableHead>
            <TableHead className="w-[100px]" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {records.map((record) => {
            const isNs = record.type === "NS";
            const cfg = DNS_RECORD_TYPE_CONFIG[record.type];
            const isEditing = editingId === record.id;

            if (isEditing) {
              return (
                <TableRow key={record.id}>
                  <TableCell colSpan={6} className="p-2">
                    <DnsRecordForm
                      domainId={domainId}
                      domainName={domainName}
                      record={record}
                      onClose={() => setEditingId(null)}
                      onSaved={handleSaved}
                    />
                  </TableCell>
                </TableRow>
              );
            }

            return (
              <TableRow key={record.id} className={isNs ? "opacity-50" : ""}>
                <TableCell>
                  <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${/* v8 ignore next */ cfg?.bg ?? ""}`}>
                    {record.type}
                  </Badge>
                </TableCell>
                <TableCell className="font-mono text-sm max-w-[200px] truncate">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span>{record.name}</span>
                    </TooltipTrigger>
                    <TooltipContent side="top">{record.name}</TooltipContent>
                  </Tooltip>
                </TableCell>
                <TableCell className="font-mono text-sm max-w-[300px]">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="truncate block">{truncateContent(record.content)}</span>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="max-w-sm break-all">{record.content}</TooltipContent>
                  </Tooltip>
                </TableCell>
                <TableCell className="text-center">
                  {["A", "AAAA", "CNAME"].includes(record.type) ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        {record.proxied
                          ? <IconCloud className="size-4 text-orange-500 mx-auto" />
                          : <IconCloudOff className="size-4 text-muted-foreground mx-auto" />}
                      </TooltipTrigger>
                      <TooltipContent>{record.proxied ? "Proxied — traffic routes through Cloudflare" : "DNS only — no Cloudflare proxy"}</TooltipContent>
                    </Tooltip>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{getTtlLabel(record.ttl)}</TableCell>
                <TableCell>
                  {isNs ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <IconLock className="size-4 text-muted-foreground" />
                      </TooltipTrigger>
                      <TooltipContent>NS records cannot be edited</TooltipContent>
                    </Tooltip>
                  ) : (
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7"
                        disabled={!editingEnabled}
                        onClick={() => setEditingId(record.id)}
                      >
                        <IconEdit className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 text-destructive hover:text-destructive"
                        disabled={!editingEnabled}
                        onClick={() => setDeleteTarget(record)}
                      >
                        <IconTrash className="size-3.5" />
                      </Button>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <ConfirmDeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}
        title="Delete DNS record?"
        description={deleteTarget ? `This will permanently delete the ${deleteTarget.type} record "${deleteTarget.name}". This cannot be undone.` : ""}
        onConfirm={handleConfirmDelete}
        isPending={isDeleting}
      />
    </TooltipProvider>
  );
}
