"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { IconShieldSearch, IconSettings, IconSearch, IconX } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { DomainFilterCombobox } from "@/components/health/domain-filter-combobox";
import { SpamTestMailboxCard } from "@/components/spam-test/spam-test-mailbox-card";
import { SpamTestRunButton } from "@/components/spam-test/spam-test-run-button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type { SpamTestDashboardItem } from "@/types";
import type { HealthDomainOption } from "@/types/health.types";

interface MailboxOption {
  readonly id: string;
  readonly emailAddress: string;
  readonly domainId: string;
}

interface SpamTestListClientProps {
  readonly items: SpamTestDashboardItem[];
  readonly domainOptions: readonly HealthDomainOption[];
  readonly mailboxOptions: readonly MailboxOption[];
  readonly seedCount: number;
}

function SpamTestMailboxEmptyCard({ emailAddress, mailboxId, seedCount }: { emailAddress: string; mailboxId: string; seedCount: number }) {
  return (
    <Link href={`/dashboard/spam-test/${mailboxId}`}>
      <Card className="hover:shadow-md transition-shadow cursor-pointer h-full opacity-60">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium truncate">{emailAddress}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground">No tests run yet</p>
        </CardContent>
        <CardFooter className="pt-0 pb-3">
          <div onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}>
            <SpamTestRunButton mailboxId={mailboxId} seedCount={seedCount} />
          </div>
        </CardFooter>
      </Card>
    </Link>
  );
}

export function SpamTestListClient({ items, domainOptions, mailboxOptions, seedCount }: SpamTestListClientProps) {
  const [search, setSearch] = useState("");
  const [domainId, setDomainId] = useState<string | undefined>(undefined);

  const itemMap = useMemo(
    () => new Map(items.map((item) => [item.mailboxId, item])),
    [items],
  );

  const filtered = useMemo(() => {
    return mailboxOptions.filter((m) => {
      const matchesDomain = !domainId || m.domainId === domainId;
      const matchesSearch =
        !search || m.emailAddress.toLowerCase().includes(search.toLowerCase());
      return matchesDomain && matchesSearch;
    });
  }, [mailboxOptions, domainId, search]);

  const hasActiveFilters = !!search || !!domainId;

  function handleClear() {
    setSearch("");
    setDomainId(undefined);
  }

  function handleDomainChange(value: string) {
    setDomainId(value === "all" ? undefined : value);
  }

  return (
    <div className="flex flex-col gap-6 px-4 lg:px-6 py-4">
      <PageHeader
        title="Spam Test"
        description="Inbox placement monitoring — last 4 days results per active mailbox."
      >
        <Button variant="outline" size="sm" asChild>
          <Link href="/dashboard/spam-test/config">
            <IconSettings className="mr-2 size-4" />
            Configure
          </Link>
        </Button>
      </PageHeader>

      {mailboxOptions.length === 0 ? (
        <EmptyState
          icon={<IconShieldSearch className="size-8 text-muted-foreground" />}
          title="No active mailboxes"
          description="Configure your test email and seed addresses, then activate mailboxes to start testing."
          actionLabel="Configure Now"
          onAction={() => { window.location.href = "/dashboard/spam-test/config"; }}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-[240px]">
              <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="Search mailbox..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-8 pl-9 text-xs"
              />
            </div>

            <DomainFilterCombobox
              options={domainOptions}
              value={domainId}
              onChange={handleDomainChange}
            />

            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={handleClear} className="h-8 text-xs">
                <IconX className="mr-1 size-3.5" />
                Clear
              </Button>
            )}
          </div>

          {filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground">No mailboxes match filters.</p>
          ) : (
            <div className="grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
              {filtered.map((m) => {
                const data = itemMap.get(m.id);
                return data ? (
                  <SpamTestMailboxCard key={m.id} item={data} seedCount={seedCount} />
                ) : (
                  <SpamTestMailboxEmptyCard key={m.id} emailAddress={m.emailAddress} mailboxId={m.id} seedCount={seedCount} />
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
