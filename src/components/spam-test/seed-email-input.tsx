"use client";

import { useState, type KeyboardEvent } from "react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { IconX } from "@tabler/icons-react";

interface SeedEmailInputProps {
  readonly value: string[];
  readonly onChange: (emails: string[]) => void;
  readonly placeholder?: string;
}

export function SeedEmailInput({ value, onChange, placeholder }: SeedEmailInputProps) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  function addEmail(raw: string) {
    const email = raw.trim().toLowerCase();
    if (!email) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError(`"${email}" is not a valid email address.`);
      return;
    }
    if (value.includes(email)) {
      setError(`"${email}" is already in the list.`);
      return;
    }
    onChange([...value, email]);
    setDraft("");
    setError(null);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addEmail(draft);
    }
    if (e.key === "Backspace" && draft === "" && value.length > 0) {
      onChange(value.slice(0, -1));
      setError(null);
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text");
    const emails = pasted.split(/[\s,;]+/).filter(Boolean);
    const valid: string[] = [];
    for (const raw of emails) {
      const email = raw.trim().toLowerCase();
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !value.includes(email) && !valid.includes(email)) {
        valid.push(email);
      }
    }
    if (valid.length > 0) {
      onChange([...value, ...valid]);
    }
  }

  function remove(email: string) {
    onChange(value.filter((e) => e !== email));
    setError(null);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-1.5 rounded-md border border-input bg-background px-3 py-2 min-h-10 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
        {value.map((email) => (
          <Badge key={email} variant="secondary" className="gap-1 text-xs">
            {email}
            <button
              type="button"
              onClick={() => remove(email)}
              className="rounded-sm hover:text-destructive outline-none focus:ring-1"
            >
              <IconX className="size-3" />
            </button>
          </Badge>
        ))}
        <Input
          value={draft}
          onChange={(e) => { setDraft(e.target.value); setError(null); }}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onBlur={() => { if (draft.trim()) addEmail(draft); }}
          placeholder={value.length === 0 ? (placeholder ?? "Type email and press Enter or comma") : "Add more…"}
          className="flex-1 min-w-[200px] border-none shadow-none focus-visible:ring-0 px-0 h-auto py-0 text-sm"
        />
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
      <p className="text-xs text-muted-foreground">{value.length} seed address{value.length !== 1 ? "es" : ""}</p>
    </div>
  );
}
