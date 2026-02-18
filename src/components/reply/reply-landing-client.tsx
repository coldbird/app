"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  IconMail,
  IconSearch,
} from "@tabler/icons-react";
import { ReplyLayoutSkeleton } from "./reply-layout-skeleton";
import { DASHBOARD_ROUTES } from "@/lib/constants";

interface MailboxOption {
  id: string;
  emailAddress: string;
}

interface Props {
  mailboxes: readonly MailboxOption[];
}

export function ReplyLandingClient({ mailboxes }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(true);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    if (!search.trim()) return mailboxes;
    const q = search.toLowerCase();
    return mailboxes.filter((m) =>
      m.emailAddress.toLowerCase().includes(q),
    );
  }, [mailboxes, search]);

  function handleSelect(mailboxId: string) {
    setOpen(false);
    router.push(`${DASHBOARD_ROUTES.REPLY}/${mailboxId}`);
  }

  return (
    <div className="relative">
      {/* Background skeleton to show what the feature looks like */}
      <ReplyLayoutSkeleton />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Select Mailbox</DialogTitle>
            <DialogDescription>
              Choose a mailbox to view and manage your emails.
            </DialogDescription>
          </DialogHeader>

          <div className="relative">
            <IconSearch className="text-muted-foreground absolute left-3 top-1/2 size-4 -translate-y-1/2" />
            <Input
              placeholder="Search mailboxes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              autoFocus
            />
          </div>

          <div className="max-h-[300px] overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="text-muted-foreground py-6 text-center text-sm">
                {mailboxes.length === 0
                  ? "No active mailboxes found."
                  : "No mailboxes match your search."}
              </p>
            ) : (
              <div className="flex flex-col gap-0.5">
                {filtered.map((mailbox) => (
                  <button
                    key={mailbox.id}
                    type="button"
                    onClick={() => handleSelect(mailbox.id)}
                    className="hover:bg-accent flex items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors"
                  >
                    <IconMail className="text-muted-foreground size-4 shrink-0" />
                    <span className="truncate text-sm font-medium">
                      {mailbox.emailAddress}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
