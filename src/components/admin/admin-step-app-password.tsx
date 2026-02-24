"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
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
  IconLock,
  IconCheck,
} from "@tabler/icons-react";
import { toast } from "sonner";
import { saveAppPasswordAction } from "@/actions/admin.actions";

interface AdminStepAppPasswordProps {
  readonly mailboxId: string;
  readonly savedAppPassword: string | null;
  readonly onSaved: (appPassword: string) => void;
}

export function AdminStepAppPassword({
  mailboxId,
  savedAppPassword,
  onSaved,
}: AdminStepAppPasswordProps) {
  const [appPassword, setAppPassword] = useState(savedAppPassword ?? "");
  const [saving, setSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(!!savedAppPassword);

  async function handleSave() {
    /* v8 ignore start -- button disabled when !appPassword.trim() */
    if (!appPassword.trim()) {
      toast.error("Please enter the app password.");
      return;
    }
    /* v8 ignore stop */
    setSaving(true);
    const result = await saveAppPasswordAction({
      mailboxId,
      appPassword: appPassword.trim(),
    });
    setSaving(false);
    if (result.success) {
      toast.success("App password saved.");
      setIsSaved(true);
      onSaved(appPassword.trim());
    } else {
      toast.error(result.error ?? "Failed to save app password.");
    }
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b bg-muted/30">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-amber-500/10">
            <IconLock className="size-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <CardTitle className="text-base">
              Step 2 — App Password
            </CardTitle>
            <CardDescription>
              Generate a Google App Password and paste it here. This will be used
              as the IMAP &amp; SMTP password.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 p-6">
        <div className="space-y-2">
          <Label htmlFor="appPassword">Google App Password</Label>
          <div className="flex gap-2">
            <Input
              id="appPassword"
              type="text"
              value={appPassword}
              onChange={(e) => {
                setAppPassword(e.target.value);
                setIsSaved(false);
              }}
              placeholder="e.g. abcd efgh ijkl mnop"
              className="flex-1 font-mono"
            />
            <Button
              onClick={handleSave}
              disabled={saving || !appPassword.trim()}
              variant={isSaved ? "outline" : "default"}
              className="shrink-0"
            >
              {saving ? (
                <IconLoader2 className="mr-1.5 size-4 animate-spin" />
              ) : isSaved ? (
                <IconCheck className="mr-1.5 size-4 text-emerald-600" />
              ) : (
                <IconDeviceFloppy className="mr-1.5 size-4" />
              )}
              {isSaved ? "Saved" : "Save Password"}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Go to{" "}
            <a
              href="https://myaccount.google.com/apppasswords"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline"
            >
              Google App Passwords
            </a>{" "}
            to generate one. Make sure 2FA (TOTP) is enabled first.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
