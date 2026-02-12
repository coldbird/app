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
  SelectValue,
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
import { StatusDot, StatusBadge, ProviderBadge } from "@/components/shared/status-badges";
import { MAILBOX_STATUS_CONFIG, MAILBOX_STATUS_OPTIONS } from "@/lib/ui-constants";
import {
  IconMail,
  IconCopy,
  IconLink,
  IconLinkOff,
  IconTrash,
  IconDotsVertical,
  IconWorld,
  IconUserCircle,
} from "@tabler/icons-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import type { MailboxRow } from "@/types";

interface MailboxTableProps {
  mailboxes: MailboxRow[];
  selected: Set<string>;
  onToggleSelect: (id: string) => void;
  onToggleAll: () => void;
  onStatusChange: (id: string, status: string) => void;
  onInstantlyToggle: (id: string, current: boolean) => void;
  onDelete: (mailbox: MailboxRow) => void;
}

/** Data table displaying mailbox rows with inline actions */
export function MailboxTable({
  mailboxes,
  selected,
  onToggleSelect,
  onToggleAll,
  onStatusChange,
  onInstantlyToggle,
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
              <TableHead className="w-32">Status</TableHead>
              <TableHead>Domain</TableHead>
              <TableHead className="w-24 text-center">Instantly</TableHead>
              <TableHead className="w-14 text-right pr-4" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {mailboxes.map((mb) => (
              <TableRow
                key={mb.id}
                data-state={selected.has(mb.id) ? "selected" : undefined}
                className="group"
              >
                <TableCell className="pl-4">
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
                              onClick={() => copyEmail(mb.emailAddress)}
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
                <TableCell>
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
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        onClick={() => onInstantlyToggle(mb.id, mb.instantlyLinked)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                          mb.instantlyLinked
                            ? "bg-green-500/15 text-green-700 dark:text-green-400 hover:bg-green-500/25"
                            : "bg-muted text-muted-foreground hover:bg-muted/80"
                        }`}
                      >
                        {mb.instantlyLinked ? <IconLink className="size-3.5" /> : <IconLinkOff className="size-3.5" />}
                        {mb.instantlyLinked ? "Linked" : "Unlinked"}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>
                      {mb.instantlyLinked ? "Click to unlink from Instantly" : "Click to link to Instantly"}
                    </TooltipContent>
                  </Tooltip>
                </TableCell>
                <TableCell className="pr-4">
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
                      <DropdownMenuItem onClick={() => onInstantlyToggle(mb.id, mb.instantlyLinked)}>
                        {mb.instantlyLinked ? (
                          <><IconLinkOff className="mr-2 size-4" />Unlink Instantly</>
                        ) : (
                          <><IconLink className="mr-2 size-4" />Link Instantly</>
                        )}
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
