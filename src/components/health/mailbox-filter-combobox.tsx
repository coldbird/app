"use client";

import { useState } from "react";
import type { HealthMailboxOption } from "@/types/health.types";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { IconCheck, IconSelector } from "@tabler/icons-react";
import { cn } from "@/lib/utils";

interface MailboxFilterComboboxProps {
  readonly options: readonly HealthMailboxOption[];
  readonly value: string | undefined;
  readonly onChange: (mailboxId: string) => void;
  readonly disabled?: boolean;
}

export function MailboxFilterCombobox({ options, value, onChange, disabled }: MailboxFilterComboboxProps) {
  const [open, setOpen] = useState(false);

  const selectedLabel = value ? options.find((m) => m.id === value)?.emailAddress : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-8 w-[220px] justify-between text-xs font-normal"
          disabled={disabled}
        >
          <span className="truncate">{selectedLabel ?? "All Mailboxes"}</span>
          <IconSelector className="ml-1 size-3.5 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[260px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search mailboxes..." className="h-8 text-xs" />
          <CommandList>
            <CommandEmpty>No mailboxes found.</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value="all"
                onSelect={() => { onChange("all"); setOpen(false); }}
              >
                <IconCheck className={cn("mr-2 size-3.5", !value ? "opacity-100" : "opacity-0")} />
                All Mailboxes
              </CommandItem>
              {options.map((m) => (
                <CommandItem
                  key={m.id}
                  value={m.emailAddress}
                  onSelect={() => { onChange(m.id); setOpen(false); }}
                >
                  <IconCheck className={cn("mr-2 size-3.5", value === m.id ? "opacity-100" : "opacity-0")} />
                  <span className="truncate">{m.emailAddress}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
