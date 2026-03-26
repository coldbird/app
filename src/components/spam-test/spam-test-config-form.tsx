"use client";

import { useState, useTransition } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { IconLoader2 } from "@tabler/icons-react";
import { PageHeader } from "@/components/shared/page-header";
import { SpamTestEmailCard } from "@/components/spam-test/spam-test-email-card";
import { SeedEmailInput } from "@/components/spam-test/seed-email-input";
import { saveSpamTestConfigAction } from "@/actions/spam-test.actions";
import { toast } from "sonner";
import type { SpamTestConfigRow, SpamTestAttachment } from "@/types";

interface SpamTestConfigFormProps {
  readonly config: SpamTestConfigRow | null;
}

export function SpamTestConfigForm({ config }: SpamTestConfigFormProps) {
  const [emailFields, setEmailFields] = useState({
    fromName: config?.fromName ?? "",
    subjectLine: config?.subjectLine ?? "",
    bodyHtml: config?.bodyHtml ?? "",
    attachments: (config?.attachments as SpamTestAttachment[]) ?? [],
  });

  const [seedEmails, setSeedEmails] = useState<string[]>([...(config?.seedEmails ?? [])]);
  const [testsPerDay, setTestsPerDay] = useState(config?.testsPerDay ?? 1);
  const [enabled, setEnabled] = useState(config?.enabled ?? true);

  const [isPending, startTransition] = useTransition();

  function handleSave() {
    startTransition(async () => {
      const formData = new FormData();
      formData.set("fromName", emailFields.fromName);
      formData.set("subjectLine", emailFields.subjectLine);
      formData.set("bodyHtml", emailFields.bodyHtml);
      formData.set("attachments", JSON.stringify(emailFields.attachments));
      formData.set("seedEmails", JSON.stringify(seedEmails));
      formData.set("testsPerDay", String(testsPerDay));
      formData.set("enabled", String(enabled));

      const result = await saveSpamTestConfigAction(
        { success: true, data: config },
        formData,
      );

      if (result.success) {
        toast.success("Config saved.");
      } else {
        toast.error(result.error ?? "Failed to save config.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-6 px-4 lg:px-6 py-4 max-w-3xl">
      <PageHeader
        title="Spam Test Config"
        description="Configure the test email, seed addresses, and global schedule."
      />

      <Card>
        <CardHeader>
          <CardTitle>Sample Email</CardTitle>
          <CardDescription>
            This email will be sent from each active mailbox to all seed addresses during a test.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <SpamTestEmailCard value={emailFields} onChange={setEmailFields} />
          <Separator />
          <div className="flex flex-col gap-1.5">
            <p className="text-sm font-medium">Seed Email Addresses</p>
            <p className="text-xs text-muted-foreground mb-1">
              Addresses that will receive the test email. Type and press Enter or comma to add.
            </p>
            <SeedEmailInput value={seedEmails} onChange={setSeedEmails} />
          </div>
          <Separator />
          <div className="flex flex-col gap-4">
            <p className="text-sm font-medium">Schedule</p>
            <div className="flex items-center gap-4">
              <div className="flex flex-col gap-1.5 w-40">
                <Label htmlFor="testsPerDay" className="text-xs text-muted-foreground">
                  Tests per day (0–10)
                </Label>
                <Input
                  id="testsPerDay"
                  type="number"
                  min={0}
                  max={10}
                  value={testsPerDay}
                  onChange={(e) => setTestsPerDay(Math.min(10, Math.max(0, Number(e.target.value))))}
                />
              </div>
              <div className="flex items-center gap-2 pt-5">
                <Switch
                  id="enabled"
                  checked={enabled}
                  onCheckedChange={setEnabled}
                />
                <Label htmlFor="enabled" className="text-sm">
                  {enabled ? "Enabled — runs daily at 8:00 UTC" : "Disabled"}
                </Label>
              </div>
            </div>
          </div>
          <div className="flex justify-end">
            <Button onClick={handleSave} disabled={isPending}>
              {isPending && <IconLoader2 className="mr-2 size-4 animate-spin" />}
              Save Config
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
