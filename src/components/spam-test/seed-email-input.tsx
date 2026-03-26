"use client";

import { useState, type KeyboardEvent } from "react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { IconX } from "@tabler/icons-react";
import { cn } from "@/lib/utils";
import type { SeedEmailMxRecord } from "@/types";

// ─── Provider badge config ────────────────────────────────────────────────────

const PROVIDER_LABELS: Record<string, { label: string; className: string }> = {
  GOOGLE_WORKSPACE: { label: "G", className: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300" },
  MICROSOFT_365:   { label: "MS", className: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300" },
  YAHOO:           { label: "Y", className: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300" },
  PROTONMAIL:      { label: "PM", className: "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300" },
  BARRACUDA:       { label: "BAR", className: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300" },
  MIMECAST:        { label: "MC", className: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300" },
  PROOFPOINT:      { label: "PP", className: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300" },
  AMAZON_SES:      { label: "SES", className: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300" },
  MAILGUN:         { label: "MG", className: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300" },
  CUSTOM:          { label: "?", className: "bg-muted text-muted-foreground" },
  UNKNOWN:         { label: "?", className: "bg-muted text-muted-foreground" },
};

const PROVIDER_FULL: Record<string, string> = {
  GOOGLE_WORKSPACE: "Google Workspace",
  MICROSOFT_365:   "Microsoft 365",
  YAHOO:           "Yahoo Mail",
  PROTONMAIL:      "ProtonMail",
  BARRACUDA:       "Barracuda",
  MIMECAST:        "Mimecast",
  PROOFPOINT:      "Proofpoint",
  AMAZON_SES:      "Amazon SES",
  MAILGUN:         "Mailgun",
  CUSTOM:          "Custom MX",
  UNKNOWN:         "Unknown",
};

// ─── Component ────────────────────────────────────────────────────────────────

interface SeedEmailInputProps {
  readonly value: string[];
  readonly onChange: (emails: string[]) => void;
  readonly placeholder?: string;
  readonly providers?: readonly SeedEmailMxRecord[];
}

export function SeedEmailInput({ value, onChange, placeholder, providers }: SeedEmailInputProps) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  const providerMap = new Map(providers?.map((p) => [p.email, p]) ?? []);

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
        {value.map((email) => {
          const rec = providerMap.get(email);
          const badge = rec ? (PROVIDER_LABELS[rec.provider] ?? PROVIDER_LABELS["CUSTOM"]) : null;
          const fullName = rec ? (PROVIDER_FULL[rec.provider] ?? "Custom MX") : null;
          return (
            <Badge key={email} variant="secondary" className="gap-1 text-xs">
              {email}
              {badge && (
                <span
                  title={fullName ?? undefined}
                  className={cn(
                    "inline-flex items-center rounded px-1 py-0 text-[10px] font-semibold leading-tight ml-0.5",
                    badge.className,
                  )}
                >
                  {badge.label}
                </span>
              )}
              <button
                type="button"
                onClick={() => remove(email)}
                className="rounded-sm hover:text-destructive outline-none focus:ring-1"
              >
                <IconX className="size-3" />
              </button>
            </Badge>
          );
        })}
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
