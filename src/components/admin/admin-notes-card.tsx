"use client";

import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  IconLoader2,
  IconDeviceFloppy,
  IconNotes,
  IconCheck,
} from "@tabler/icons-react";
import { toast } from "sonner";
import { updateAdminMailboxAction } from "@/actions/admin.actions";

interface AdminNotesCardProps {
  readonly mailboxId: string;
  readonly savedNotes: string | null;
}

export function AdminNotesCard({ mailboxId, savedNotes }: AdminNotesCardProps) {
  const [notes, setNotes] = useState(savedNotes ?? "");
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  async function handleSave() {
    setSaving(true);
    const result = await updateAdminMailboxAction({
      id: mailboxId,
      adminNotes: notes.trim(),
    });
    setSaving(false);
    if (result.success) {
      toast.success("Notes saved.");
      setDirty(false);
    } else {
      toast.error(result.error ?? "Failed to save notes.");
    }
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b bg-muted/30">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-slate-500/10">
            <IconNotes className="size-4 text-slate-600 dark:text-slate-400" />
          </div>
          <div>
            <CardTitle className="text-base">Admin Notes</CardTitle>
            <CardDescription>
              Internal notes about this mailbox (issues, special instructions,
              etc.)
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 p-6">
        <div className="space-y-2">
          <Label htmlFor="adminNotes">Notes</Label>
          <Textarea
            id="adminNotes"
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value);
              setDirty(true);
            }}
            placeholder="Any issues, special instructions, login problems..."
            rows={3}
          />
        </div>
        <div className="flex justify-end">
          <Button
            onClick={handleSave}
            disabled={saving || !dirty}
            variant={dirty ? "default" : "outline"}
            size="sm"
            className="shadow-sm"
          >
            {saving ? (
              <IconLoader2 className="mr-1.5 size-4 animate-spin" />
            ) : !dirty ? (
              <IconCheck className="mr-1.5 size-4 text-muted-foreground" />
            ) : (
              <IconDeviceFloppy className="mr-1.5 size-4" />
            )}
            {saving ? "Saving..." : dirty ? "Save Notes" : "Saved"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
