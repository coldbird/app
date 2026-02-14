"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { IconPlus, IconShieldLock, IconLock, IconRefresh } from "@tabler/icons-react";
import { listDnsRecordsAction, getDnsEditSessionAction } from "@/actions/dns-record.actions";
import { DnsRecordTable } from "@/components/domains/dns-record-table";
import { DnsRecordForm } from "@/components/domains/dns-record-form";
import { DnsEditUnlockDialog } from "@/components/domains/dns-edit-unlock-dialog";
import { SecurityLevelSection } from "@/components/domains/security-level-card";
import type { DnsRecord, DnsEditSession } from "@/types/dns-record.types";

interface DnsRecordsCardProps {
  readonly domainId: string;
  readonly domainName: string;
}

export function DnsRecordsCard({ domainId, domainName }: DnsRecordsCardProps) {
  const [records, setRecords] = useState<DnsRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [editSession, setEditSession] = useState<DnsEditSession>({ active: false });
  const [showUnlockDialog, setShowUnlockDialog] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [remaining, setRemaining] = useState("");

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    const result = await listDnsRecordsAction(domainId);
    if (result.success && result.data) setRecords(result.data);
    setLoading(false);
  }, [domainId]);

  const fetchSession = useCallback(async () => {
    const result = await getDnsEditSessionAction(domainId);
    if (result.success && result.data) setEditSession(result.data);
  }, [domainId]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
  useEffect(() => { void fetchRecords(); }, [fetchRecords]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load
  useEffect(() => { void fetchSession(); }, [fetchSession]);

  // Countdown timer for active edit session
  useEffect(() => {
    if (!editSession.active || !editSession.expiresAt) return;
    const deadline = new Date(editSession.expiresAt).getTime();

    const interval = setInterval(() => {
      const diff = deadline - Date.now();
      if (diff <= 0) {
        clearInterval(interval);
        setRemaining("");
        setEditSession({ active: false });
        return;
      }
      const mins = Math.floor(diff / 60_000);
      const secs = Math.floor((diff % 60_000) / 1000);
      setRemaining(`${mins}m ${secs.toString().padStart(2, "0")}s`);
    }, 1000);

    return () => clearInterval(interval);
  }, [editSession.active, editSession.expiresAt]);

  function handleUnlocked(session: DnsEditSession) {
    setEditSession(session);
  }

  function handleRecordSaved() {
    setShowCreateForm(false);
    void fetchRecords();
  }

  return (
    <>
      <Card className="lg:col-span-2">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                DNS Records
                <Badge variant="secondary" className="text-xs">{records.length}</Badge>
              </CardTitle>
              <CardDescription>Manage DNS records for this domain via Cloudflare.</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={() => void fetchRecords()} className="size-8">
                <IconRefresh className={`size-4 ${loading ? "animate-spin" : ""}`} />
              </Button>
              {editSession.active ? (
                <>
                  <Badge variant="outline" className="bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20 text-xs">
                    <IconShieldLock className="mr-1 size-3" />
                    Editing — {remaining}
                  </Badge>
                  <Button size="sm" onClick={() => setShowCreateForm(true)} disabled={showCreateForm}>
                    <IconPlus className="mr-1.5 size-4" />
                    Add Record
                  </Button>
                </>
              ) : (
                <Button variant="outline" size="sm" onClick={() => setShowUnlockDialog(true)}>
                  <IconLock className="mr-1.5 size-4" />
                  Enable Editing
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {showCreateForm && editSession.active && (
            <DnsRecordForm
              domainId={domainId}
              domainName={domainName}
              onClose={() => setShowCreateForm(false)}
              onSaved={handleRecordSaved}
            />
          )}
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <p className="text-sm text-muted-foreground">Loading DNS records…</p>
            </div>
          ) : (
            <DnsRecordTable
              records={records}
              domainId={domainId}
              domainName={domainName}
              editingEnabled={editSession.active}
              onRecordSaved={handleRecordSaved}
            />
          )}
          <Separator />
          <SecurityLevelSection domainId={domainId} editingEnabled={editSession.active} />
        </CardContent>
      </Card>

      <DnsEditUnlockDialog
        open={showUnlockDialog}
        onOpenChange={setShowUnlockDialog}
        domainId={domainId}
        domainName={domainName}
        onUnlocked={handleUnlocked}
      />
    </>
  );
}
