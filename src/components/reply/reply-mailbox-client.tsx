"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from "@/components/ui/resizable";
import { FolderList } from "./folder-list";
import { EmailList } from "./email-list";
import { EmailReader } from "./email-reader";
import { MailboxHeader } from "./mailbox-header";
import { getMailboxFolders } from "@/actions/reply.actions";
import type { EmailFolder } from "@/types/reply.types";
import { toast } from "sonner";
import { DASHBOARD_ROUTES } from "@/lib/constants";

interface Props {
  readonly mailbox: {
    readonly id: string;
    readonly emailAddress: string;
    readonly provider: string;
    readonly status: string;
    readonly sequencerName: string | null;
    readonly warmupStartedAt: string | null;
    readonly warmupStatus: string | null;
    readonly profileName: string | null;
    readonly profilePhotoUrl: string | null;
    readonly customerName: string | null;
  };
  readonly initialFolders: EmailFolder[];
  readonly initialFolder: string;
  readonly initialQuery: string;
  readonly initialMessageId: string | null;
  readonly initialUid: number | null;
  readonly initialHideWarmup: boolean;
}

export function ReplyMailboxClient({
  mailbox,
  initialFolders,
  initialFolder,
  initialQuery,
  initialMessageId,
  initialUid,
  initialHideWarmup,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [folders, setFolders] = useState<EmailFolder[]>(initialFolders);
  const [selectedFolder, setSelectedFolder] = useState(initialFolder);
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(
    initialMessageId,
  );
  const [selectedUid, setSelectedUid] = useState<number | null>(initialUid);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [hideWarmup, setHideWarmup] = useState(initialHideWarmup);
  const [refreshKey, setRefreshKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ─── Reload folders (used by manual refresh) ──────────────────────────
  const reloadFolders = useCallback(async () => {
    const result = await getMailboxFolders(mailbox.id);
    if (result.success && result.data) {
      setFolders(result.data);
    } else {
      toast.error(result.error ?? "Failed to load folders.");
    }
  }, [mailbox.id]);

  // ─── Refresh ──────────────────────────────────────────────────────────
  function handleRefresh() {
    setRefreshing(true);
    setRefreshKey((k) => k + 1);
    void reloadFolders().finally(() => setRefreshing(false));
  }

  // Auto-refresh emails every 30s
  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setRefreshKey((k) => k + 1);
    }, 30_000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  // ─── URL sync ─────────────────────────────────────────────────────────
  const buildUrl = useCallback(
    (
      folder: string,
      query: string,
      msgId: string | null,
      uid: number | null = null,
      warmupHidden = hideWarmup,
    ) => {
      const base = `${DASHBOARD_ROUTES.REPLY}/${mailbox.id}/${encodeURIComponent(folder)}`;
      const params = new URLSearchParams();
      if (query) params.set("query", query);
      if (msgId) params.set("mail_show", msgId);
      if (uid !== null) params.set("mail_uid", String(uid));
      if (!warmupHidden) params.set("warmup", "show");
      const qs = params.toString();
      return qs ? `${base}?${qs}` : base;
    },
    [mailbox.id, hideWarmup],
  );

  const syncUrl = useCallback(
    (folder: string, query: string, msgId: string | null, uid: number | null = null) => {
      const url = buildUrl(folder, query, msgId, uid);
      if (url !== `${pathname}${window.location.search}`) {
        router.replace(url, { scroll: false });
      }
    },
    [buildUrl, pathname, router],
  );

  // ─── Event handlers ───────────────────────────────────────────────────
  function handleSelectFolder(path: string) {
    setSelectedFolder(path);
    setSelectedMessageId(null);
    setSearchQuery("");
    router.push(buildUrl(path, "", null), { scroll: false });
  }

  function handleSelectEmail(uid: number, messageId: string) {
    setSelectedMessageId(messageId);
    setSelectedUid(uid);
    syncUrl(selectedFolder, searchQuery, messageId, uid);
  }

  function handleSearchChange(query: string) {
    setSearchQuery(query);
    syncUrl(selectedFolder, query, selectedMessageId, selectedUid);
  }

  function handleHideWarmupChange(hidden: boolean) {
    setHideWarmup(hidden);
    const url = buildUrl(selectedFolder, searchQuery, selectedMessageId, selectedUid, hidden);
    router.replace(url, { scroll: false });
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col">
      <MailboxHeader
        mailbox={mailbox}
        onRefresh={handleRefresh}
        refreshing={refreshing}
      />

      <div className="flex min-h-0 flex-1">
        <div className="w-52 shrink-0 overflow-y-auto border-r">
          <FolderList
            folders={folders}
            selectedFolder={selectedFolder}
            onSelectFolder={handleSelectFolder}
            loading={false}
          />
        </div>

        <ResizablePanelGroup
          orientation="horizontal"
          className="min-h-0 flex-1"
        >
          <ResizablePanel defaultSize={40} minSize={25}>
            <EmailList
              mailboxId={mailbox.id}
              folder={selectedFolder}
              selectedMessageId={selectedMessageId}
              onSelectEmail={handleSelectEmail}
              searchQuery={searchQuery}
              onSearchChange={handleSearchChange}
              refreshKey={refreshKey}
              hideWarmup={hideWarmup}
              onHideWarmupChange={handleHideWarmupChange}
            />
          </ResizablePanel>

          <ResizableHandle withHandle />

          <ResizablePanel defaultSize={60}>
            <EmailReader
              mailboxId={mailbox.id}
              mailboxEmail={mailbox.emailAddress}
              folder={selectedFolder}
              messageId={selectedMessageId}
              uid={selectedUid}
            />
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  );
}
