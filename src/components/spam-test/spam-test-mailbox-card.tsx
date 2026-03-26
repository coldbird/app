"use client";

import Link from "next/link";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { SpamTestDaySummaryCard } from "@/components/spam-test/spam-test-day-summary";
import { SpamTestRunButton } from "@/components/spam-test/spam-test-run-button";
import { cn } from "@/lib/utils";
import type { SpamTestDashboardItem } from "@/types";

interface SpamTestMailboxCardProps {
  readonly item: SpamTestDashboardItem;
  readonly seedCount: number;
}

export function SpamTestMailboxCard({ item, seedCount }: SpamTestMailboxCardProps) {
  const avgPct = Math.round(item.avgInboxRate * 100);
  const hasAnyTest = item.daySummaries.some((d) => d.totalCount > 0);

  return (
    <Link href={`/dashboard/spam-test/${item.mailboxId}`}>
      <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-sm font-medium truncate">{item.mailboxEmail}</CardTitle>
            {hasAnyTest && (
              <span
                className={cn(
                  "text-sm font-bold shrink-0",
                  avgPct >= 80 ? "text-green-600" : avgPct >= 50 ? "text-yellow-600" : "text-red-600",
                )}
              >
                {avgPct}% avg
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex gap-1.5 flex-wrap">
            {item.daySummaries.map((d) => (
              <SpamTestDaySummaryCard key={d.date} summary={d} />
            ))}
          </div>
          {item.lastTestAt && (
            <p className="mt-2 text-[11px] text-muted-foreground">
              Last test: {new Date(item.lastTestAt).toLocaleDateString()}
            </p>
          )}
        </CardContent>
        <CardFooter className="pt-0 pb-3">
          <div onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}>
            <SpamTestRunButton mailboxId={item.mailboxId} seedCount={seedCount} />
          </div>
        </CardFooter>
      </Card>
    </Link>
  );
}
