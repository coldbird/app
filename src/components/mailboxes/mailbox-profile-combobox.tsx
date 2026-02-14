"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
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
} from "@/components/ui/command";
import { IconCheck, IconUser, IconSelector } from "@tabler/icons-react";
import { cn } from "@/lib/utils";

interface ProfileOption {
  readonly id: string;
  readonly name: string;
}

interface MailboxProfileComboboxProps {
  readonly profiles: ProfileOption[];
  readonly value: string | null;
  readonly onChange: (profileId: string | null) => void;
}

export function MailboxProfileCombobox({ profiles, value, onChange }: MailboxProfileComboboxProps) {
  const [open, setOpen] = useState(false);
  const selected = profiles.find((p) => p.id === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-[200px] justify-between font-normal"
        >
          <span className="flex items-center gap-2 truncate">
            <IconUser className="size-4 shrink-0 text-muted-foreground" />
            {selected ? selected.name : "All Profiles"}
          </span>
          <IconSelector className="ml-1 size-3.5 shrink-0 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[200px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search profiles..." />
          <CommandList>
            <CommandEmpty>No profile found.</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value="__all__"
                onSelect={() => { onChange(null); setOpen(false); }}
              >
                <IconCheck className={cn("mr-2 size-3.5", !value ? "opacity-100" : "opacity-0")} />
                All Profiles
              </CommandItem>
              {profiles.map((p) => (
                <CommandItem
                  key={p.id}
                  value={p.name}
                  onSelect={() => { onChange(p.id === value ? null : p.id); setOpen(false); }}
                >
                  <IconCheck className={cn("mr-2 size-3.5", value === p.id ? "opacity-100" : "opacity-0")} />
                  {p.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
