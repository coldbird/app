"use client";

import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/empty-state";
import { SpamTestDaySummaryCard } from "@/components/spam-test/spam-test-day-summary";
import { SpamTestResultsTable } from "@/components/spam-test/spam-test-results-table";
import { SpamTestRunButton } from "@/components/spam-test/spam-test-run-button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { IconShieldSearch } from "@tabler/icons-react";
import { cn } from "@/lib/utils";
import type { SpamTestRow, SpamTestDaySummary } from "@/types";

interface SpamTestDetailClientProps {
  readonly mailboxId: string;
  readonly mailboxEmail: string;
  readonly tests: SpamTestRow[];
  readonly seedCount: number;
  readonly seedEspMap?: Record<string, string>;
  readonly profileName?: string;
  readonly photoUrl?: string | null;
  readonly domainName?: string;
  readonly customerName?: string;
  readonly createdAt?: string;
  readonly lastTestedAt?: string | null;
}

function buildDaySummaries(tests: SpamTestRow[]): SpamTestDaySummary[] {
  const completedByDate = new Map<string, SpamTestRow[]>();
  for (const t of tests) {
    if (t.status !== "COMPLETED") continue;
    const dateStr = t.scheduledAt.slice(0, 10);
    const group = completedByDate.get(dateStr) ?? [];
    group.push(t);
    completedByDate.set(dateStr, group);
  }

  return Array.from(completedByDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateStr, dayTests]) => {
      const inboxCount = dayTests.reduce((s, t) => s + t.inboxCount, 0);
      const spamCount = dayTests.reduce((s, t) => s + t.spamCount, 0);
      const promotionsCount = dayTests.reduce((s, t) => s + t.promotionsCount, 0);
      const otherCount = dayTests.reduce((s, t) => s + (t.otherCount ?? 0) + (t.socialCount ?? 0) + (t.updatesCount ?? 0), 0);
      const totalCount = dayTests.reduce((s, t) => s + t.totalCount, 0);
      const inboxRate = totalCount > 0 ? inboxCount / totalCount : 0;

      return {
        date: dateStr,
        inboxCount,
        spamCount,
        promotionsCount,
        otherCount,
        totalCount,
        inboxRate,
        testId: dayTests[0]?.id ?? null,
        testCount: dayTests.length,
      };
    });
}

export function SpamTestDetailClient({ mailboxId, mailboxEmail, tests, seedCount, seedEspMap, profileName, photoUrl, domainName, customerName, createdAt, lastTestedAt }: SpamTestDetailClientProps) {
  const daySummaries = buildDaySummaries(tests);
  const [selectedTestId, setSelectedTestId] = useState<string | null>(
    daySummaries.find((d) => d.testId)?.testId ?? null,
  );

  const selectedTest = tests.find((t) => t.id === selectedTestId);

  const completedTests = tests.filter((t) => t.status === "COMPLETED" && t.totalCount > 0);
  const avgInboxRate =
    completedTests.length > 0
      ? Math.round((completedTests.reduce((s, t) => s + t.inboxRate, 0) / completedTests.length) * 100)
      : null;

  const espBreakdown = useMemo(() => {
    if (!seedEspMap) return [];
    const groups: Record<string, { inbox: number; total: number }> = {};
    for (const t of completedTests) {
      for (const r of t.results) {
        const provider = seedEspMap[r.emailAddress] ?? "OTHER";
        const group = provider.includes("GOOGLE") ? "Google"
          : provider.includes("MICROSOFT") ? "Outlook"
          : "Other";
        const entry = groups[group] ??= { inbox: 0, total: 0 };
        entry.total++;
        if (r.placement === "INBOX") entry.inbox++;
      }
    }
    return ["Google", "Outlook", "Other"]
      .filter((g) => groups[g]?.total)
      .map((g) => ({
        label: g,
        inbox: groups[g].inbox,
        total: groups[g].total,
        pct: Math.round((groups[g].inbox / groups[g].total) * 100),
      }));
  }, [completedTests, seedEspMap]);

  return (
    <div className="flex flex-col gap-6 px-4 lg:px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Avatar size="lg">
            {photoUrl ? (
              <AvatarImage src={photoUrl} alt={mailboxEmail} />
            ) : null}
            <AvatarFallback>
              {(profileName ?? mailboxEmail)[0]?.toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-xl font-semibold">{profileName ?? mailboxEmail}</h1>
            <p className="text-sm text-muted-foreground">{mailboxEmail}</p>
            <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
              {domainName && <span>{domainName}</span>}
              {domainName && customerName && <span>·</span>}
              {customerName && <span>{customerName}</span>}
              {(domainName || customerName) && createdAt && <span>·</span>}
              {createdAt && <span>Created {new Date(createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>}
              {lastTestedAt && <span>·</span>}
              {lastTestedAt && <span>Last tested {new Date(lastTestedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>}
            </div>
          </div>
        </div>
        <SpamTestRunButton mailboxId={mailboxId} seedCount={seedCount} />
      </div>

      {/* Summary stats */}
      {avgInboxRate !== null && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard label="Avg Inbox Rate" value={`${avgInboxRate}%`} />
          <StatCard label="Tests Run" value={`${completedTests.length}`} />
          <StatCard
            label="Best Day"
            value={
              completedTests.length > 0
                ? `${Math.round(Math.max(...completedTests.map((t) => t.inboxRate)) * 100)}%`
                : "—"
            }
          />
          <StatCard
            label="Worst Day"
            value={
              completedTests.length > 0
                ? `${Math.round(Math.min(...completedTests.map((t) => t.inboxRate)) * 100)}%`
                : "—"
            }
          />
        </div>
      )}

      {/* ESP placement breakdown */}
      {espBreakdown.length > 0 && (
        <div className={cn("grid gap-3", espBreakdown.length === 1 ? "grid-cols-1" : espBreakdown.length === 2 ? "grid-cols-2" : "grid-cols-3")}>
          {espBreakdown.map((esp) => (
            <Card key={esp.label}>
              <CardContent className="pt-4 pb-4">
                <p className="text-xs text-muted-foreground">{esp.label}</p>
                <p className={cn(
                  "text-2xl font-bold mt-1",
                  esp.pct >= 80 ? "text-green-700" : esp.pct >= 50 ? "text-yellow-700" : "text-red-700",
                )}>
                  {esp.pct}%
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {esp.inbox}/{esp.total} inbox
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Day timeline */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Test Timeline — click a day to see results</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3 flex-wrap">
            {daySummaries.map((d) => (
              <SpamTestDaySummaryCard
                key={d.date}
                summary={d}
                selected={selectedTestId === d.testId}
                onClick={() => d.testId && setSelectedTestId(d.testId)}
              />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Results table */}
      {selectedTest ? (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">
              {new Date(selectedTest.scheduledAt).toLocaleDateString("en-US", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
              {" — "}
              {selectedTest.inboxCount}/{selectedTest.totalCount} inbox ({Math.round(selectedTest.inboxRate * 100)}%)
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <SpamTestResultsTable results={selectedTest.results} seedEspMap={seedEspMap} />
          </CardContent>
        </Card>
      ) : (
        <EmptyState
          icon={<IconShieldSearch className="size-8 text-muted-foreground" />}
          title="No test selected"
          description="Select a day above to view seed inbox placement results."
        />
      )}
    </div>
  );
}

function StatCard({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <Card>
      <CardContent className="pt-4 pb-4">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-2xl font-bold mt-1">{value}</p>
      </CardContent>
    </Card>
  );
}
