"use client";

import { useState, useEffect, useTransition } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { IconX, IconPlus, IconTag, IconNote, IconCheck, IconTrash } from "@tabler/icons-react";
import {
  fetchAllLabelsAction,
  fetchUserLabelsAction,
  createLabelAction,
  assignLabelAction,
  removeLabelAction,
  fetchUserNotesAction,
  addAdminNoteAction,
  deleteAdminNoteAction,
} from "@/actions/admin.actions";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface LabelItem {
  readonly id: string;
  readonly name: string;
  readonly color: string;
}

export interface NoteItem {
  readonly id: string;
  readonly content: string;
  readonly createdAt: string; // serialised Date
}

export interface UserManageSheetProps {
  readonly userId: string;
  readonly userName: string | null;
  readonly userEmail: string;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

// ─── Colour presets for new labels ──────────────────────────────────────────

const COLOUR_PRESETS = [
  "#ef4444", "#f97316", "#eab308", "#22c55e",
  "#06b6d4", "#6366f1", "#a855f7", "#ec4899",
  "#6b7280", "#0ea5e9",
];

function formatNoteDate(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ─── Label combobox ──────────────────────────────────────────────────────────

interface LabelComboboxProps {
  readonly allLabels: LabelItem[];
  readonly assignedIds: Set<string>;
  readonly onAssign: (labelId: string) => void;
  readonly onRemove: (labelId: string) => void;
  readonly onCreate: (name: string, color: string) => Promise<void>;
}

function LabelCombobox({
  allLabels,
  assignedIds,
  onAssign,
  onRemove,
  onCreate,
}: LabelComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [newColor, setNewColor] = useState(COLOUR_PRESETS[5]);
  const [creating, startCreating] = useTransition();

  const filtered = allLabels.filter((l) =>
    l.name.toLowerCase().includes(search.toLowerCase()),
  );
  const canCreate =
    search.trim().length > 0 &&
    !allLabels.some((l) => l.name.toLowerCase() === search.trim().toLowerCase());

  async function handleCreate() {
    await onCreate(search.trim(), newColor);
    setSearch("");
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5">
          <IconPlus className="h-3.5 w-3.5" />
          Add label
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search or create label…"
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            {filtered.length === 0 && !canCreate && (
              <CommandEmpty>No labels found.</CommandEmpty>
            )}
            <CommandGroup heading="Labels">
              {filtered.map((label) => (
                <CommandItem
                  key={label.id}
                  onSelect={() => {
                    if (assignedIds.has(label.id)) {
                      onRemove(label.id);
                    } else {
                      onAssign(label.id);
                    }
                    setOpen(false);
                  }}
                  className="gap-2"
                >
                  <span
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{ backgroundColor: label.color }}
                  />
                  <span className="flex-1">{label.name}</span>
                  {assignedIds.has(label.id) && (
                    <IconCheck className="h-3.5 w-3.5 text-emerald-600" />
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
            {canCreate && (
              <>
                <CommandSeparator />
                <CommandGroup heading="Create new">
                  <div className="px-2 py-1.5 space-y-2">
                    <div className="flex flex-wrap gap-1.5">
                      {COLOUR_PRESETS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          aria-label={`Pick colour ${c}`}
                          className="h-5 w-5 rounded-full border-2 transition-transform hover:scale-110"
                          style={{
                            backgroundColor: c,
                            borderColor: newColor === c ? "white" : "transparent",
                            outline: newColor === c ? `2px solid ${c}` : "none",
                          }}
                          onClick={() => setNewColor(c)}
                        />
                      ))}
                    </div>
                    <Button
                      size="sm"
                      className="w-full gap-1.5"
                      disabled={creating}
                      onClick={() => startCreating(handleCreate)}
                    >
                      <IconPlus className="h-3.5 w-3.5" />
                      Create &quot;{search.trim()}&quot;
                    </Button>
                  </div>
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

// ─── Main sheet ──────────────────────────────────────────────────────────────

export function UserManageSheet({
  userId,
  userName,
  userEmail,
  open,
  onOpenChange,
}: UserManageSheetProps) {
  const [allLabels, setAllLabels] = useState<LabelItem[]>([]);
  const [assignedLabels, setAssignedLabels] = useState<LabelItem[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [noteInput, setNoteInput] = useState("");
  const [loadingNotes, setLoadingNotes] = useState(false);
  const [addingNote, startAddingNote] = useTransition();
  const [labelsPending, startLabelTransition] = useTransition();

  // Load data when sheet opens
  useEffect(() => {
    if (!open) return;
    void (async () => {
      const [allRes, userRes, notesRes] = await Promise.all([
        fetchAllLabelsAction(),
        fetchUserLabelsAction(userId),
        fetchUserNotesAction(userId),
      ]);
      if (allRes.success && allRes.data) setAllLabels(allRes.data);
      if (userRes.success && userRes.data) setAssignedLabels(userRes.data);
      if (notesRes.success && notesRes.data) {
        setNotes(
          notesRes.data.map((n) => ({
            ...n,
            createdAt: n.createdAt instanceof Date ? n.createdAt.toISOString() : String(n.createdAt),
          })),
        );
      }
    })();
  }, [open, userId]);

  const assignedIds = new Set(assignedLabels.map((l) => l.id));

  function handleAssign(labelId: string) {
    startLabelTransition(async () => {
      await assignLabelAction(userId, labelId);
      const label = allLabels.find((l) => l.id === labelId);
      if (label) setAssignedLabels((prev) => [...prev, label]);
    });
  }

  function handleRemoveLabel(labelId: string) {
    startLabelTransition(async () => {
      await removeLabelAction(userId, labelId);
      setAssignedLabels((prev) => prev.filter((l) => l.id !== labelId));
    });
  }

  async function handleCreateLabel(name: string, color: string) {
    const res = await createLabelAction(name, color);
    if (res.success && res.data) {
      const newLabel = res.data;
      setAllLabels((prev) => [...prev, newLabel].sort((a, b) => a.name.localeCompare(b.name)));
      await assignLabelAction(userId, newLabel.id);
      setAssignedLabels((prev) => [...prev, newLabel]);
    }
  }

  function handleAddNote() {
    if (!noteInput.trim()) return;
    startAddingNote(async () => {
      const res = await addAdminNoteAction(userId, noteInput);
      if (res.success && res.data) {
        const note = res.data;
        setNotes((prev) => [
          {
            ...note,
            createdAt: note.createdAt instanceof Date ? note.createdAt.toISOString() : String(note.createdAt),
          },
          ...prev,
        ]);
        setNoteInput("");
      }
    });
  }

  function handleDeleteNote(noteId: string) {
    startAddingNote(async () => {
      await deleteAdminNoteAction(noteId);
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
    });
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-[480px] sm:w-[520px] overflow-y-auto flex flex-col gap-0 p-0">
        {/* Header */}
        <SheetHeader className="px-6 pt-6 pb-4 border-b">
          <SheetTitle className="text-base font-semibold">
            {userName ?? userEmail}
          </SheetTitle>
          <p className="text-xs text-muted-foreground">{userEmail}</p>
        </SheetHeader>

        <div className="flex flex-col gap-6 p-6">
          {/* Labels section */}
          <section aria-labelledby="labels-heading">
            <div className="flex items-center justify-between mb-3">
              <h3 id="labels-heading" className="flex items-center gap-1.5 text-sm font-medium">
                <IconTag className="h-4 w-4 text-muted-foreground" />
                Labels
              </h3>
              <LabelCombobox
                allLabels={allLabels}
                assignedIds={assignedIds}
                onAssign={handleAssign}
                onRemove={handleRemoveLabel}
                onCreate={handleCreateLabel}
              />
            </div>
            {assignedLabels.length === 0 ? (
              <p className="text-xs text-muted-foreground">No labels assigned.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5" aria-label="Assigned labels">
                {assignedLabels.map((label) => (
                  <span
                    key={label.id}
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
                    style={{ backgroundColor: label.color }}
                  >
                    {label.name}
                    <button
                      type="button"
                      aria-label={`Remove label ${label.name}`}
                      className="hover:opacity-75 transition-opacity"
                      disabled={labelsPending}
                      onClick={() => handleRemoveLabel(label.id)}
                    >
                      <IconX className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </section>

          <Separator />

          {/* Notes section */}
          <section aria-labelledby="notes-heading">
            <h3 id="notes-heading" className="flex items-center gap-1.5 text-sm font-medium mb-3">
              <IconNote className="h-4 w-4 text-muted-foreground" />
              Notes
            </h3>

            {/* Add note */}
            <div className="flex flex-col gap-2 mb-4">
              <Textarea
                placeholder="Write a note about this user…"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                rows={3}
                className="resize-none text-sm"
                aria-label="New note"
              />
              <Button
                size="sm"
                disabled={addingNote || !noteInput.trim()}
                onClick={handleAddNote}
                className="self-end"
              >
                {addingNote ? "Adding…" : "Add note"}
              </Button>
            </div>

            {/* Notes list */}
            {notes.length === 0 ? (
              <p className="text-xs text-muted-foreground">No notes yet.</p>
            ) : (
              <ul className="space-y-3" aria-label="User notes">
                {notes.map((note) => (
                  <li
                    key={note.id}
                    className="rounded-lg border bg-muted/40 p-3 text-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="flex-1 whitespace-pre-wrap break-words">{note.content}</p>
                      <button
                        type="button"
                        aria-label="Delete note"
                        className="text-muted-foreground hover:text-destructive transition-colors shrink-0 mt-0.5"
                        onClick={() => handleDeleteNote(note.id)}
                      >
                        <IconTrash className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      {formatNoteDate(note.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}
