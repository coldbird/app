"use client";

import Link from "next/link";
import { IconShieldSearch, IconSettings } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { SpamTestMailboxCard } from "@/components/spam-test/spam-test-mailbox-card";
import type { SpamTestDashboardItem } from "@/types";

interface SpamTestListClientProps {
  readonly items: SpamTestDashboardItem[];
}

export function SpamTestListClient({ items }: SpamTestListClientProps) {
  return (
    <div className="flex flex-col gap-6 px-4 lg:px-6 py-4">
      <PageHeader
        title="Spam Test"
        description="Inbox placement monitoring — last 4 days results per mailbox."
      >
        <Button variant="outline" size="sm" asChild>
          <Link href="/dashboard/spam-test/config">
            <IconSettings className="mr-2 size-4" />
            Configure
          </Link>
        </Button>
      </PageHeader>

      {items.length === 0 ? (
        <EmptyState
          icon={<IconShieldSearch className="size-8 text-muted-foreground" />}
          title="No spam tests yet"
          description="Configure your test email and seed addresses, then enable schedules per mailbox."
          actionLabel="Configure Now"
          onAction={() => { window.location.href = "/dashboard/spam-test/config"; }}
        />
      ) : (
        <div className="grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <SpamTestMailboxCard key={item.mailboxId} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
