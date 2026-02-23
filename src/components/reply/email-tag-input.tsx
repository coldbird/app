"use client";

import { useState, useRef, type KeyboardEvent } from "react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { IconX } from "@tabler/icons-react";
import { toast } from "sonner";

interface Props {
  readonly label: string;
  readonly emails: readonly string[];
  readonly onAdd: (email: string) => void;
  readonly onRemove: (index: number) => void;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function EmailTagInput({ label, emails, onAdd, onRemove }: Props) {
  const [inputValue, setInputValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === "," || e.key === "Tab") {
      e.preventDefault();
      addEmail();
    }
    if (e.key === "Backspace" && !inputValue && emails.length > 0) {
      onRemove(emails.length - 1);
    }
  }

  function addEmail() {
    const value = inputValue.trim().replace(/,$/g, "");
    if (!value) return;
    if (!isValidEmail(value)) {
      toast.error(`"${value}" is not a valid email address.`);
      return;
    }
    if (emails.includes(value)) {
      setInputValue("");
      return;
    }
    onAdd(value);
    setInputValue("");
  }

  function handleBlur() {
    if (inputValue.trim()) addEmail();
  }

  return (
    <div
      className="flex min-h-8 flex-wrap items-center gap-1 rounded-md border px-2 py-1 focus-within:ring-1 focus-within:ring-ring"
      onClick={() => { if (inputRef.current) inputRef.current.focus(); }}
      onKeyDown={() => {}}
      role="group"
    >
      <span className="text-muted-foreground shrink-0 text-xs font-medium">
        {label}:
      </span>
      {emails.map((email, i) => (
        <Badge key={email} variant="secondary" className="gap-1 py-0 text-xs">
          {email}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRemove(i);
            }}
            className="hover:text-destructive ml-0.5"
          >
            <IconX className="size-3" />
          </button>
        </Badge>
      ))}
      <Input
        ref={inputRef}
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        placeholder={emails.length === 0 ? "Add email..." : ""}
        className="h-6 min-w-[120px] flex-1 border-0 p-0 text-xs shadow-none focus-visible:ring-0"
      />
    </div>
  );
}
