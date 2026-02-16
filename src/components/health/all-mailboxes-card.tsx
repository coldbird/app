"use client";

import Link from "next/link";
import type { AllMailboxHealthItem } from "@/types/health.types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AllMailboxesTable } from "@/components/health/all-mailboxes-table";
import { IconMailbox, IconArrowRight } from "@tabler/icons-react";

interface AllMailboxesCardProps {
  readonly mailboxes: readonly AllMailboxHealthItem[];
}

export function AllMailboxesCard({ mailboxes }: AllMailboxesCardProps) {
  if (mailboxes.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <IconMailbox className="size-4" />
            All Mailboxes
            <Badge variant="secondary" className="text-xs">{mailboxes.length}</Badge>
          </CardTitle>
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard/mailbox-health/all">
              See the complete list
              <IconArrowRight className="ml-1 size-3.5" />
            </Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <AllMailboxesTable mailboxes={mailboxes} />
      </CardContent>
    </Card>
  );
}
