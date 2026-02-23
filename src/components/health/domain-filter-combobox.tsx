"use client";

import { useState } from "react";
import type { HealthDomainOption } from "@/types/health.types";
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

interface DomainFilterComboboxProps {
  readonly options: readonly HealthDomainOption[];
  readonly value: string | undefined;
  readonly onChange: (domainId: string) => void;
}

export function DomainFilterCombobox({ options, value, onChange }: DomainFilterComboboxProps) {
  const [open, setOpen] = useState(false);

  if (options.length <= 1) return null;

  const selectedOption = value ? options.find((d) => d.id === value) : undefined;
  const selectedName = selectedOption ? selectedOption.name : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="h-8 w-[180px] justify-between text-xs font-normal">
          {selectedName ? selectedName : "All Domains"}
          <IconSelector className="ml-1 size-3.5 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[220px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search domains..." className="h-8 text-xs" />
          <CommandList>
            <CommandEmpty>No domains found.</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value="all"
                onSelect={() => { onChange("all"); setOpen(false); }}
              >
                <IconCheck className={cn("mr-2 size-3.5", !value ? "opacity-100" : "opacity-0")} />
                All Domains
              </CommandItem>
              {options.map((d) => (
                <CommandItem
                  key={d.id}
                  value={d.name}
                  onSelect={() => { onChange(d.id); setOpen(false); }}
                >
                  <IconCheck className={cn("mr-2 size-3.5", value === d.id ? "opacity-100" : "opacity-0")} />
                  {d.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
