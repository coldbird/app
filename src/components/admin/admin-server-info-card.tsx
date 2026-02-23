"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { IconWorld, IconMail, IconServer } from "@tabler/icons-react";
import { PROVIDER_MAIL_CONFIG } from "@/lib/mail-server-config";
import { InfoRow } from "./info-row";
import type { AdminMailboxRow } from "./admin-types";

interface AdminServerInfoCardProps {
  readonly mailbox: AdminMailboxRow;
}

export function AdminServerInfoCard({ mailbox }: AdminServerInfoCardProps) {
  const providerConfig = PROVIDER_MAIL_CONFIG[mailbox.provider];

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b bg-muted/30">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-slate-500/10">
            <IconServer className="size-4 text-slate-600 dark:text-slate-400" />
          </div>
          <CardTitle className="text-base">Domain & Server Info</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="p-6">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* Domain */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
              <IconWorld className="size-4" />
              Domain
            </div>
            <InfoRow label="Domain" value={mailbox.domain.name} />
            <InfoRow label="NS Status" value={mailbox.domain.nameserverStatus} />
          </div>

          {/* SMTP */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
              <IconMail className="size-4" />
              SMTP (auto)
            </div>
            <InfoRow
              label="Host"
              /* v8 ignore next */
              value={mailbox.smtpHost ?? providerConfig?.smtpHost ?? null}
            />
            <InfoRow
              label="Port"
              /* v8 ignore next */
              value={mailbox.smtpPort ?? providerConfig?.smtpPort ?? null}
            />
          </div>

          {/* IMAP */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
              <IconServer className="size-4" />
              IMAP (auto)
            </div>
            <InfoRow
              label="Host"
              /* v8 ignore next */
              value={mailbox.imapHost ?? providerConfig?.imapHost ?? null}
            />
            <InfoRow
              label="Port"
              /* v8 ignore next */
              value={mailbox.imapPort ?? providerConfig?.imapPort ?? null}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
