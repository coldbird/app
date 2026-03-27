"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { SpamTestDaySummaryCard } from "@/components/spam-test/spam-test-day-summary";
import { SpamTestResultsTable } from "@/components/spam-test/spam-test-results-table";
import { SpamTestRunButton } from "@/components/spam-test/spam-test-run-button";
import { IconShieldSearch } from "@tabler/icons-react";
import type { SpamTestRow, SpamTestDaySummary } from "@/types";

interface SpamTestDetailClientProps {
  readonly mailboxId: string;
  readonly mailboxEmail: string;
  readonly tests: SpamTestRow[];
  readonly seedCount: number;
}

function buildDaySummaries(tests: SpamTestRow[]): SpamTestDaySummary[] {
  const summaries: SpamTestDaySummary[] = [];
  for (let d = 3; d >= 0; d--) {
    const day = new Date();
    day.setDate(day.getDate() - d);
    const dateStr = day.toISOString().slice(0, 10);

    const dayTest = tests.find(
      (t) => t.scheduledAt.slice(0, 10) === dateStr && t.status === "COMPLETED",
    );

    summaries.push({
      date: dateStr,
      inboxCount: dayTest?.inboxCount ?? 0,
      spamCount: dayTest?.spamCount ?? 0,
      promotionsCount: dayTest?.promotionsCount ?? 0,
      otherCount: (dayTest?.otherCount ?? 0) + (dayTest?.socialCount ?? 0) + (dayTest?.updatesCount ?? 0),
      totalCount: dayTest?.totalCount ?? 0,
      inboxRate: dayTest?.inboxRate ?? 0,
      testId: dayTest?.id ?? null,
    });
  }
  return summaries;
}

export function SpamTestDetailClient({ mailboxId, mailboxEmail, tests, seedCount }: SpamTestDetailClientProps) {
  const daySummaries = buildDaySummaries(tests);
  const [selectedTestId, setSelectedTestId] = useState<string | null>(
    daySummaries.find((d) => d.testId)?.testId ?? null,
  );

  const selectedTest = tests.find((t) => t.id === selectedTestId);

  const completedTests = tests.filter((t) => t.status === "COMPLETED");
  const avgInboxRate =
    completedTests.length > 0
      ? Math.round((completedTests.reduce((s, t) => s + t.inboxRate, 0) / completedTests.length) * 100)
      : null;

  return (
    <div className="flex flex-col gap-6 px-4 lg:px-6 py-4">
      <PageHeader
        title={mailboxEmail}
        description="Spam test results — last 4 days"
      >
        <SpamTestRunButton mailboxId={mailboxId} seedCount={seedCount} />
      </PageHeader>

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

      {/* Day timeline */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">4-Day Timeline — click a day to see results</CardTitle>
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
            <SpamTestResultsTable results={selectedTest.results} />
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
