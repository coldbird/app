"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PlacementBadge } from "@/components/spam-test/placement-badge";
import type { SpamTestResultRow } from "@/types";

interface SpamTestResultsTableProps {
  readonly results: readonly SpamTestResultRow[];
  readonly seedEspMap?: Record<string, string>;
}

export function SpamTestResultsTable({ results, seedEspMap }: SpamTestResultsTableProps) {
  if (results.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-4 text-center">
        No results recorded for this test.
      </p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Seed Email</TableHead>
          <TableHead>Placement</TableHead>
          <TableHead>ESP</TableHead>
          <TableHead>Received</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {results.map((r) => (
          <TableRow key={r.id}>
            <TableCell className="font-mono text-sm">{r.emailAddress}</TableCell>
            <TableCell>
              <PlacementBadge placement={r.placement} />
            </TableCell>
            <TableCell className="text-sm text-muted-foreground">{r.esp || seedEspMap?.[r.emailAddress] || "—"}</TableCell>
            <TableCell className="text-sm text-muted-foreground">
              {new Date(r.utcDate).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
