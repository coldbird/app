"use client";

import { useState } from "react";
import { errorFallback, boolText } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { IconDeviceFloppy, IconX } from "@tabler/icons-react";
import { useServerAction } from "@/hooks/use-server-action";
import { createDnsRecordAction, updateDnsRecordAction } from "@/actions/dns-record.actions";
import {
  EDITABLE_DNS_RECORD_TYPES,
  PROXYABLE_TYPES,
  PRIORITY_TYPES,
  TTL_OPTIONS,
  RECORD_TYPE_PLACEHOLDERS,
  type DnsRecord,
} from "@/types/dns-record.types";

interface DnsRecordFormProps {
  readonly domainId: string;
  readonly domainName: string;
  readonly record?: DnsRecord;
  readonly onClose: () => void;
  readonly onSaved: () => void;
}

export function DnsRecordForm({ domainId, domainName, record, onClose, onSaved }: DnsRecordFormProps) {
  const isEdit = !!record;
  const [type, setType] = useState(record ? record.type : "A");
  const [name, setName] = useState(record ? record.name : "");
  const [content, setContent] = useState(record ? record.content : "");
  const [ttl, setTtl] = useState(String(record ? record.ttl : 1));
  const [proxied, setProxied] = useState(record ? record.proxied : false);
  const [priority, setPriority] = useState(String(record ? record.priority : 10));

  const isProxyable = (PROXYABLE_TYPES as readonly string[]).includes(type);
  const hasPriority = (PRIORITY_TYPES as readonly string[]).includes(type);

  const { execute, isPending } = useServerAction({
    successMessage: boolText(isEdit, "DNS record updated.", "DNS record created."),
    onSuccess: onSaved,
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const resolvedName = errorFallback(name, domainName);
    const resolvedPriority = hasPriority ? Number(priority) : undefined;
    const payload = {
      domainId,
      type,
      name: resolvedName,
      content,
      ttl: Number(ttl),
      proxied: isProxyable ? proxied : false,
      priority: resolvedPriority,
      ...(isEdit && record ? { recordId: record.id } : {}),
    };

    execute(() => (isEdit ? updateDnsRecordAction(payload) : createDnsRecordAction(payload)));
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-lg border bg-muted/30 p-4 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Type */}
        <div className="space-y-1.5">
          <Label htmlFor="dns-type">Type</Label>
          <Select value={type} onValueChange={setType} disabled={isEdit}>
            <SelectTrigger id="dns-type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {EDITABLE_DNS_RECORD_TYPES.map((t) => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Name */}
        <div className="space-y-1.5">
          <Label htmlFor="dns-name">Name</Label>
          <Input
            id="dns-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={`@ or subdomain.${domainName}`}
          />
        </div>

        {/* Content */}
        <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
          <Label htmlFor="dns-content">Content</Label>
          <Input
            id="dns-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={errorFallback(RECORD_TYPE_PLACEHOLDERS[type], "Record value")}
          />
        </div>

        {/* TTL */}
        <div className="space-y-1.5">
          <Label htmlFor="dns-ttl">TTL</Label>
          <Select value={ttl} onValueChange={setTtl}>
            <SelectTrigger id="dns-ttl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TTL_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={String(opt.value)}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {hasPriority && (
        <div className="max-w-[200px] space-y-1.5">
          <Label htmlFor="dns-priority">Priority</Label>
          <Input id="dns-priority" type="number" min={0} max={65535} value={priority} onChange={(e) => setPriority(e.target.value)} />
        </div>
      )}
      {isProxyable && (
        <div className="flex items-center gap-3">
          <Switch id="dns-proxied" checked={proxied} onCheckedChange={setProxied} />
          <Label htmlFor="dns-proxied" className="flex items-center gap-2 cursor-pointer">
            <span className={`text-sm font-medium ${boolText(proxied, "text-orange-600", "text-muted-foreground")}`}>
              {boolText(proxied, "☁️ Proxied", "☁️ DNS only")}
            </span>
            <span className="text-xs text-muted-foreground">
              {boolText(proxied, "Traffic routed through Cloudflare", "DNS resolution only")}
            </span>
          </Label>
        </div>
      )}
      <div className="flex items-center gap-2">
        <Button type="submit" size="sm" disabled={isPending || !content}>
          <IconDeviceFloppy className="mr-1.5 size-4" />
          {boolText(isPending, "Saving...", boolText(isEdit, "Update", "Create"))}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onClose}>
          <IconX className="mr-1.5 size-4" /> Cancel
        </Button>
      </div>
    </form>
  );
}
