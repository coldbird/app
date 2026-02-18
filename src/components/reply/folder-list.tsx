"use client";

import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  IconInbox,
  IconSend,
  IconFile,
  IconTrash,
  IconAlertTriangle,
  IconStar,
  IconFolder,
  IconArchive,
} from "@tabler/icons-react";
import type { EmailFolder } from "@/types/reply.types";

interface Props {
  readonly folders: readonly EmailFolder[];
  readonly selectedFolder: string;
  readonly onSelectFolder: (path: string) => void;
  readonly loading: boolean;
}

const FOLDER_ICONS: Record<string, typeof IconInbox> = {
  "\\Inbox": IconInbox,
  "\\Sent": IconSend,
  "\\Drafts": IconFile,
  "\\Trash": IconTrash,
  "\\Junk": IconAlertTriangle,
  "\\Flagged": IconStar,
  "\\Archive": IconArchive,
};

function getFolderIcon(folder: EmailFolder) {
  if (folder.specialUse && FOLDER_ICONS[folder.specialUse]) {
    return FOLDER_ICONS[folder.specialUse];
  }
  // Fallback by name
  const name = folder.name.toLowerCase();
  if (name === "inbox") return IconInbox;
  if (name.includes("sent")) return IconSend;
  if (name.includes("draft")) return IconFile;
  if (name.includes("trash") || name.includes("deleted")) return IconTrash;
  if (name.includes("spam") || name.includes("junk")) return IconAlertTriangle;
  return IconFolder;
}

export function FolderList({
  folders,
  selectedFolder,
  onSelectFolder,
  loading,
}: Props) {
  if (loading) {
    return (
      <div className="flex flex-col gap-1 p-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </div>
    );
  }

  if (folders.length === 0) {
    return (
      <div className="text-muted-foreground flex items-center justify-center p-6 text-sm">
        No folders found.
      </div>
    );
  }

  return (
    <nav className="flex flex-col gap-0.5 p-2">
      {folders.map((folder) => {
        const Icon = getFolderIcon(folder);
        const isSelected = folder.path === selectedFolder;

        return (
          <button
            key={folder.path}
            type="button"
            onClick={() => onSelectFolder(folder.path)}
            className={cn(
              "flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors",
              isSelected
                ? "bg-accent text-accent-foreground font-medium"
                : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
            )}
          >
            <Icon className="size-4 shrink-0" />
            <span className="flex-1 truncate text-left">{folder.name}</span>
            {folder.unseenCount > 0 && (
              <Badge variant="secondary" className="ml-auto text-xs">
                {folder.unseenCount}
              </Badge>
            )}
          </button>
        );
      })}
    </nav>
  );
}
