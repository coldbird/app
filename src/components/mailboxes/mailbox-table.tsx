"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatusDot, StatusBadge, ProviderBadge } from "@/components/shared/status-badges";
import { MAILBOX_STATUS_CONFIG, MAILBOX_STATUS_OPTIONS, SEQUENCER_TYPE_CONFIG, WARMUP_STATUS_CONFIG } from "@/lib/ui-constants";
import {
  IconMail,
  IconCopy,
  IconTrash,
  IconDotsVertical,
  IconWorld,
  IconEye,
  IconEyeOff,
  IconShieldCheck,
} from "@tabler/icons-react";
import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import type { MailboxRow } from "@/types";

interface MailboxTableProps {
  mailboxes: MailboxRow[];
  selected: Set<string>;
  onToggleSelect: (id: string) => void;
  onToggleAll: () => void;
  onStatusChange: (id: string, status: string) => void;
  onDelete: (mailbox: MailboxRow) => void;
}

/** Inline password cell with show/hide toggle */
function PasswordCell({ password }: { password: string | null }) {
  const [visible, setVisible] = useState(false);

  if (!password) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }

  return (
    <div className="flex items-center gap-1">
      <code className="text-xs font-mono truncate max-w-[100px]">
        {visible ? password : "••••••••"}
      </code>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={() => setVisible(!visible)}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            {visible ? <IconEyeOff className="size-3.5" /> : <IconEye className="size-3.5" />}
          </button>
        </TooltipTrigger>
        <TooltipContent>{visible ? "Hide" : "Show"} password</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={() => {
              navigator.clipboard.writeText(password);
              toast.success("Password copied");
            }}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <IconCopy className="size-3.5" />
          </button>
        </TooltipTrigger>
        <TooltipContent>Copy password</TooltipContent>
      </Tooltip>
    </div>
  );
}

/** Data table displaying mailbox rows with inline actions */
export function MailboxTable({
  mailboxes,
  selected,
  onToggleSelect,
  onToggleAll,
  onStatusChange,
  onDelete,
}: MailboxTableProps) {
  const allSelected = mailboxes.length > 0 && selected.size === mailboxes.length;

  function copyEmail(email: string) {
    navigator.clipboard.writeText(email);
    toast.success("Copied to clipboard");
  }

  return (
    <Card className="overflow-hidden py-0">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead className="w-12 pl-4">
                <Checkbox checked={allSelected} onCheckedChange={onToggleAll} />
              </TableHead>
              <TableHead>Profile</TableHead>
              <TableHead className="min-w-[240px]">Email Address</TableHead>
              <TableHead className="w-20 text-center">Provider</TableHead>
              <TableHead className="w-28">Password</TableHead>
              <TableHead className="w-20 text-center">Admin</TableHead>
              <TableHead className="w-32">Status</TableHead>
              <TableHead>Domain</TableHead>
              <TableHead className="w-32 text-center">Sequencers</TableHead>
              <TableHead className="w-14 text-right pr-4" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {mailboxes.map((mb) => (
              <TableRow
                key={mb.id}
                data-state={selected.has(mb.id) ? "selected" : undefined}
                className="group cursor-pointer"
                onClick={() => window.location.href = `/dashboard/mailboxes/${mb.id}`}
              >
                <TableCell className="pl-4" onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    checked={selected.has(mb.id)}
                    onCheckedChange={() => onToggleSelect(mb.id)}
                  />
                </TableCell>
                 <TableCell>
                  <div className="flex items-center gap-2">
                    <Avatar className="size-7 shrink-0">
                      {mb.virtualProfile.photoUrl && (
                        <AvatarImage
                          src={mb.virtualProfile.photoUrl}
                          alt={`${mb.virtualProfile.firstName} ${mb.virtualProfile.lastName}`}
                        />
                      )}
                      <AvatarFallback className="text-[10px] bg-primary/10 text-primary">
                        {mb.virtualProfile.firstName[0]}{mb.virtualProfile.lastName[0]}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm text-muted-foreground truncate">
                      {mb.virtualProfile.firstName} {mb.virtualProfile.lastName}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <IconMail className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-medium text-sm">{mb.emailAddress}</span>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              onClick={(e) => { e.stopPropagation(); copyEmail(mb.emailAddress); }}
                              className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-foreground"
                            >
                              <IconCopy className="size-3.5" />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>Copy email</TooltipContent>
                        </Tooltip>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        Added {new Date(mb.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-center">
                  <ProviderBadge provider={mb.provider} />
                </TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <PasswordCell password={mb.password} />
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
                      {/* v8 ignore next */}
                      <TooltipContent>Admin account on {mb.provider === "GSUITE" ? "Google Workspace" : mb.provider === "MICROSOFT365" ? "Microsoft 365" : mb.provider}</TooltipContent>
                    </Tooltip>
                  ) : mb.isSystem ? (
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20">
                      System
                    </Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Select value={mb.status} onValueChange={(val) => onStatusChange(mb.id, val)}>
                    <SelectTrigger className="h-7 w-[110px] border-none shadow-none px-0 focus:ring-0">
                      <StatusBadge status={mb.status} />
                    </SelectTrigger>
                    <SelectContent>
                      {MAILBOX_STATUS_OPTIONS.map((s) => (
                        <SelectItem key={s} value={s}>
                          <div className="flex items-center gap-2">
                            <StatusDot status={s} />
                            {MAILBOX_STATUS_CONFIG[s]?.label ?? s}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5">
                    <IconWorld className="size-3.5 text-muted-foreground shrink-0" />
                    <span className="text-sm text-muted-foreground truncate">{mb.domain.name}</span>
                  </div>
                </TableCell>
                <TableCell className="text-center">
                  {mb.sequencerMailboxes.length === 0 ? (
                    <span className="text-xs text-muted-foreground">—</span>
                  ) : (
                    <div className="flex flex-wrap justify-center gap-1">
                      {mb.sequencerMailboxes.map((sm) => {
                        const cfg = SEQUENCER_TYPE_CONFIG[sm.sequencer.type];
                        const warmup = WARMUP_STATUS_CONFIG[sm.warmupStatus];
                        const isUnhealthy = (sm as { healthStatus?: string }).healthStatus === "UNHEALTHY";
                        const isChecking = (sm as { healthStatus?: string }).healthStatus === "CHECKING";

                        if (isUnhealthy || isChecking) {
                          return (
                            <Tooltip key={sm.id}>
                              <TooltipTrigger asChild>
                                <Badge
                                  variant="outline"
                                  className={`text-[10px] px-1.5 py-0 ${
                                    isUnhealthy
                                      ? "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20"
                                      : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
                                  }`}
                                >
                                  {isUnhealthy ? "⚠ Unhealthy" : "🔍 Checking"}
                                </Badge>
                              </TooltipTrigger>
                              <TooltipContent>
                                {isUnhealthy
                                  ? "Admin is investigating this mailbox"
                                  : "Admin is checking this mailbox"}
                              </TooltipContent>
                            </Tooltip>
                          );
                        }

                        return (
                          <Tooltip key={sm.id}>
                            <TooltipTrigger asChild>
                              <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${warmup?.bg ?? ""}`}>
                                {cfg?.icon ?? "?"} {warmup?.label ?? sm.warmupStatus}
                              </Badge>
                            </TooltipTrigger>
                            <TooltipContent>
                              {cfg?.label ?? sm.sequencer.type} — {warmup?.label ?? sm.warmupStatus}
                            </TooltipContent>
                          </Tooltip>
                        );
                      })}
                    </div>
                  )}
                </TableCell>
                <TableCell className="pr-4" onClick={(e) => e.stopPropagation()}>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 opacity-0 group-hover:opacity-100 data-[state=open]:opacity-100 transition-opacity"
                      >
                        <IconDotsVertical className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuItem onClick={() => copyEmail(mb.emailAddress)}>
                        <IconCopy className="mr-2 size-4" />
                        Copy email
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => onDelete(mb)} className="text-red-600 focus:text-red-600">
                        <IconTrash className="mr-2 size-4" />
                        Delete mailbox
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Card>
  );
}
