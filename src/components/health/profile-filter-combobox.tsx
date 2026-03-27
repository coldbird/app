"use client";

import { useState } from "react";
import type { HealthProfileOption } from "@/types/health.types";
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

interface ProfileFilterComboboxProps {
  readonly options: readonly HealthProfileOption[];
  readonly value: string | undefined;
  readonly onChange: (profileId: string) => void;
}

export function ProfileFilterCombobox({ options, value, onChange }: ProfileFilterComboboxProps) {
  const [open, setOpen] = useState(false);

  if (options.length <= 1) return null;

  const selectedOption = value ? options.find((p) => p.id === value) : undefined;
  const selectedName = selectedOption
    ? `${selectedOption.firstName} ${selectedOption.lastName}`
    : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="h-8 w-[180px] justify-between text-xs font-normal">
          {selectedName ? selectedName : "All Profiles"}
          <IconSelector className="ml-1 size-3.5 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[220px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search profiles..." className="h-8 text-xs" />
          <CommandList>
            <CommandEmpty>No profiles found.</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value="all"
                onSelect={() => { onChange("all"); setOpen(false); }}
              >
                <IconCheck className={cn("mr-2 size-3.5", !value ? "opacity-100" : "opacity-0")} />
                All Profiles
              </CommandItem>
              {options.map((p) => {
                const fullName = `${p.firstName} ${p.lastName}`;
                return (
                  <CommandItem
                    key={p.id}
                    value={fullName}
                    onSelect={() => { onChange(p.id); setOpen(false); }}
                  >
                    <IconCheck className={cn("mr-2 size-3.5", value === p.id ? "opacity-100" : "opacity-0")} />
                    {fullName}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
