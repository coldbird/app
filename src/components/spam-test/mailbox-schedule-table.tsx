"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

interface ScheduleRow {
  readonly mailboxId: string;
  readonly emailAddress: string;
  testsPerDay: number;
  enabled: boolean;
}

interface MailboxScheduleTableProps {
  readonly rows: ScheduleRow[];
  readonly onChange: (updated: ScheduleRow[]) => void;
}

export function MailboxScheduleTable({ rows, onChange }: MailboxScheduleTableProps) {
  function update(mailboxId: string, patch: Partial<Pick<ScheduleRow, "testsPerDay" | "enabled">>) {
    onChange(rows.map((r) => (r.mailboxId === mailboxId ? { ...r, ...patch } : r)));
  }

  if (rows.length === 0) {
    return (
      <p className="text-sm text-muted-foreground py-4 text-center">
        No mailboxes available. Add mailboxes first.
      </p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Mailbox</TableHead>
          <TableHead className="w-36">Tests Per Day</TableHead>
          <TableHead className="w-24">Enabled</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => {
          const switchId = `enabled-${row.mailboxId}`;
          return (
            <TableRow key={row.mailboxId}>
              <TableCell className="font-mono text-sm">{row.emailAddress}</TableCell>
              <TableCell>
                <Input
                  type="number"
                  min={0}
                  max={10}
                  value={row.testsPerDay}
                  onChange={(e) =>
                    update(row.mailboxId, {
                      testsPerDay: Math.min(10, Math.max(0, parseInt(e.target.value, 10) || 0)),
                    })
                  }
                  className="w-20 h-8 text-sm"
                />
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <Switch
                    id={switchId}
                    checked={row.enabled}
                    onCheckedChange={(checked) => update(row.mailboxId, { enabled: checked })}
                  />
                  <Label htmlFor={switchId} className="text-xs cursor-pointer">
                    {row.enabled ? "On" : "Off"}
                  </Label>
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
