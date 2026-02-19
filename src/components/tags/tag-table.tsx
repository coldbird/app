"use client";

import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { IconDotsVertical, IconEdit, IconTrash } from "@tabler/icons-react";
import { formatSequencerType } from "@/lib/ui-constants";
import type { TagRow } from "@/types";

interface TagTableProps {
  readonly tags: TagRow[];
  readonly onEdit: (tag: TagRow) => void;
  readonly onDelete: (tag: TagRow) => void;
}

export function TagTable({ tags, onEdit, onDelete }: TagTableProps) {
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30 hover:bg-muted/30">
            <TableHead className="min-w-[180px]">Label</TableHead>
            <TableHead className="min-w-[200px]">Description</TableHead>
            <TableHead className="w-48">Providers</TableHead>
            <TableHead className="w-36">Created</TableHead>
            <TableHead className="w-14 text-right pr-4" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {tags.map((tag) => (
            <TableRow key={tag.id} className="group">
              <TableCell>
                <span className="font-medium text-sm">{tag.label}</span>
              </TableCell>
              <TableCell>
                <span className="text-sm text-muted-foreground truncate block max-w-[300px]">
                  {tag.description || "—"}
                </span>
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-1">
                  {tag.providerIds.length === 0 ? (
                    <span className="text-xs text-muted-foreground">None</span>
                  ) : (
                    tag.providerIds.map((p) => (
                      <Badge key={p.sequencerId} variant="secondary" className="text-[10px]">
                        {formatSequencerType(p.providerName)}
                      </Badge>
                    ))
                  )}
                </div>
              </TableCell>
              <TableCell>
                <span className="text-sm text-muted-foreground">
                  {new Date(tag.createdAt).toLocaleDateString()}
                </span>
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
                    <DropdownMenuItem onClick={() => onEdit(tag)}>
                      <IconEdit className="mr-2 size-4" /> Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onDelete(tag)}
                      className="text-red-600 focus:text-red-600"
                    >
                      <IconTrash className="mr-2 size-4" /> Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
