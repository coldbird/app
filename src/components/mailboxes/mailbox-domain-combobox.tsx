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
import { IconCheck, IconWorld, IconSelector } from "@tabler/icons-react";
import { cn } from "@/lib/utils";

interface DomainOption {
  readonly id: string;
  readonly name: string;
}

interface MailboxDomainComboboxProps {
  readonly domains: DomainOption[];
  readonly value: string | null;
  readonly onChange: (domainId: string | null) => void;
}

export function MailboxDomainCombobox({ domains, value, onChange }: MailboxDomainComboboxProps) {
  const [open, setOpen] = useState(false);
  const selected = domains.find((d) => d.id === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-[220px] justify-between font-normal"
        >
          <span className="flex items-center gap-2 truncate">
            <IconWorld className="size-4 shrink-0 text-muted-foreground" />
            {selected ? selected.name : "All Domains"}
          </span>
          <IconSelector className="ml-1 size-3.5 shrink-0 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[220px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search domains..." />
          <CommandList>
            <CommandEmpty>No domain found.</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value="__all__"
                onSelect={() => {
                  onChange(null);
                  setOpen(false);
                }}
              >
                <IconCheck className={cn("mr-2 size-3.5", !value ? "opacity-100" : "opacity-0")} />
                All Domains
              </CommandItem>
              {domains.map((domain) => (
                <CommandItem
                  key={domain.id}
                  value={domain.name}
                  onSelect={() => {
                    onChange(domain.id === value ? null : domain.id);
                    setOpen(false);
                  }}
                >
                  <IconCheck
                    className={cn("mr-2 size-3.5", value === domain.id ? "opacity-100" : "opacity-0")}
                  />
                  {domain.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
