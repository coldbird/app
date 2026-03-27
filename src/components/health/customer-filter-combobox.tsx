"use client";

import { useState } from "react";
import type { HealthCustomerOption } from "@/types/health.types";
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

interface CustomerFilterComboboxProps {
  readonly options: readonly HealthCustomerOption[];
  readonly value: string | undefined;
  readonly onChange: (customerId: string) => void;
}

export function CustomerFilterCombobox({ options, value, onChange }: CustomerFilterComboboxProps) {
  const [open, setOpen] = useState(false);

  if (options.length <= 1) return null;

  const selectedOption = value ? options.find((c) => c.id === value) : undefined;
  const selectedName = selectedOption ? selectedOption.name : undefined;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="h-8 w-[180px] justify-between text-xs font-normal">
          {selectedName ? selectedName : "All Customers"}
          <IconSelector className="ml-1 size-3.5 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[220px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search customers..." className="h-8 text-xs" />
          <CommandList>
            <CommandEmpty>No customers found.</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value="all"
                onSelect={() => { onChange("all"); setOpen(false); }}
              >
                <IconCheck className={cn("mr-2 size-3.5", !value ? "opacity-100" : "opacity-0")} />
                All Customers
              </CommandItem>
              {options.map((c) => (
                <CommandItem
                  key={c.id}
                  value={c.name}
                  onSelect={() => { onChange(c.id); setOpen(false); }}
                >
                  <IconCheck className={cn("mr-2 size-3.5", value === c.id ? "opacity-100" : "opacity-0")} />
                  {c.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
