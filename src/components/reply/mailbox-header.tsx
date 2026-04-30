"use client";

import { useState, useEffect, useMemo } from "react";
import { boolText } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  IconChevronDown,
  IconFlame,
  IconPlugConnected,
  IconRefresh,
  IconSearch,
} from "@tabler/icons-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { DASHBOARD_ROUTES } from "@/lib/constants";
import { getReplyMailboxOptions } from "@/actions/reply.actions";

interface MailboxInfo {
  readonly id: string;
  readonly emailAddress: string;
  readonly status: string;
  readonly sequencerName: string | null;
  readonly warmupStartedAt: string | null;
  readonly warmupStatus: string | null;
  readonly profileName: string | null;
  readonly profilePhotoUrl: string | null;
  readonly customerName: string | null;
}

function getStatusVariant(
  status: string,
): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "ACTIVE":
    case "WARMING":
      return "default";
    case "PAUSED":
    case "SUSPENDED":
    case "DISABLED":
    case "DISCONNECTED":
      return "destructive";
    default:
      return "secondary";
  }
}

function computeWarmupDays(warmupStartedAt: string | null): number | null {
  if (!warmupStartedAt) return null;
  const start = new Date(warmupStartedAt);
  const now = new Date();
  return Math.floor((now.getTime() - start.getTime()) / 86_400_000);
}

interface Props {
  readonly mailbox: MailboxInfo;
  readonly onRefresh: () => void;
  readonly refreshing: boolean;
}

export function MailboxHeader({ mailbox, onRefresh, refreshing }: Props) {
  const router = useRouter();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [switcherSearch, setSwitcherSearch] = useState("");
  const [mailboxOptions, setMailboxOptions] = useState<
    { id: string; emailAddress: string }[]
  >([]);
  const [mailboxOptionsLoaded, setMailboxOptionsLoaded] = useState(false);

  useEffect(() => {
    if (switcherOpen && !mailboxOptionsLoaded) {
      void getReplyMailboxOptions().then((res) => {
        if (res.success && res.data) setMailboxOptions(res.data);
        setMailboxOptionsLoaded(true);
      });
    }
  }, [switcherOpen, mailboxOptionsLoaded]);

  const warmupDays = computeWarmupDays(mailbox.warmupStartedAt);

  const filteredOptions = useMemo(() => {
    if (!switcherSearch.trim()) return mailboxOptions;
    const q = switcherSearch.toLowerCase();
    return mailboxOptions.filter((m) =>
      m.emailAddress.toLowerCase().includes(q),
    );
  }, [mailboxOptions, switcherSearch]);

  function handleSwitchMailbox(id: string) {
    setSwitcherOpen(false);
    setSwitcherSearch("");
    router.push(`${DASHBOARD_ROUTES.REPLY}/${id}/INBOX`);
  }

  const displayName = mailbox.profileName || mailbox.emailAddress;

  return (
    <div className="flex items-center gap-3 border-b px-4 py-2.5">
      <Popover open={switcherOpen} onOpenChange={setSwitcherOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="hover:bg-muted flex items-center gap-3 rounded-md px-2 py-1 transition-colors"
          >
            <Avatar className="size-8">
              {mailbox.profilePhotoUrl ? (
                <AvatarImage
                  src={mailbox.profilePhotoUrl}
                  alt={displayName}
                />
              ) : null}
              <AvatarFallback className="text-xs">
                {displayName
                  .split(/[\s@]/)
                  .slice(0, 2)
                  /* v8 ignore next -- split always produces non-empty parts */
                  .map((s) => (s[0] ?? "").toUpperCase())
                  .join("")}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col text-left">
              <span className="text-sm font-medium leading-tight">
                {displayName}
              </span>
              <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
                <span>{mailbox.emailAddress}</span>
                {mailbox.customerName ? (
                  <>
                    <span>·</span>
                    <span>{mailbox.customerName}</span>
                  </>
                ) : null}
              </div>
            </div>
            <IconChevronDown className="text-muted-foreground size-4" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-72 p-2">
          <div className="relative mb-2">
            <IconSearch className="text-muted-foreground absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2" />
            <Input
              placeholder="Search mailboxes..."
              value={switcherSearch}
              onChange={(e) => setSwitcherSearch(e.target.value)}
              className="h-8 pl-8 text-sm"
              autoFocus
            />
          </div>
          <div className="max-h-[240px] overflow-y-auto">
            {!mailboxOptionsLoaded ? (
              <p className="text-muted-foreground py-4 text-center text-xs">
                Loading…
              </p>
            ) : filteredOptions.length === 0 ? (
              <p className="text-muted-foreground py-4 text-center text-xs">
                No mailboxes found.
              </p>
            ) : (
              filteredOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSwitchMailbox(opt.id)}
                  className={`hover:bg-muted flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors ${
                    boolText(opt.id === mailbox.id, "bg-muted font-medium", "")
                  }`}
                >
                  <Avatar className="size-6">
                    <AvatarFallback className="text-[10px]">
                      {opt.emailAddress
                        .split("@")[0]
                        .slice(0, 2)
                        .toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span className="truncate">{opt.emailAddress}</span>
                </button>
              ))
            )}
          </div>
        </PopoverContent>
      </Popover>

      {/* Mailbox metadata badges */}
      <div className="flex items-center gap-2">
        <Badge
          variant={getStatusVariant(mailbox.status)}
          className="px-1.5 py-0 text-[10px]"
        >
          {mailbox.status}
        </Badge>
        {mailbox.sequencerName ? (
          <Badge
            variant="outline"
            className="text-muted-foreground gap-1 px-1.5 py-0 text-[10px]"
          >
            <IconPlugConnected className="size-2.5" />
            {mailbox.sequencerName}
          </Badge>
        ) : null}
        {warmupDays !== null && mailbox.warmupStatus === "WARMING" ? (
          <Badge
            variant="outline"
            className="text-muted-foreground gap-1 px-1.5 py-0 text-[10px]"
          >
            <IconFlame className="size-2.5" />
            {warmupDays}d warming
          </Badge>
        ) : null}
      </div>

      <Button
        variant="ghost"
        size="sm"
        onClick={onRefresh}
        disabled={refreshing}
        className="ml-auto h-7 gap-1.5 px-2 text-xs"
      >
        <IconRefresh
          className={`size-3.5 ${refreshing ? "animate-spin" : ""}`}
        />
        Refresh
      </Button>
    </div>
  );
}
