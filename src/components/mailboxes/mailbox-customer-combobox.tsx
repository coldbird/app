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
import { IconCheck, IconBuilding, IconSelector } from "@tabler/icons-react";
import { cn } from "@/lib/utils";

interface CustomerOption {
  readonly id: string;
  readonly name: string;
}

interface MailboxCustomerComboboxProps {
  readonly customers: CustomerOption[];
  readonly value: string | null;
  readonly onChange: (customerId: string | null) => void;
}

export function MailboxCustomerCombobox({ customers, value, onChange }: MailboxCustomerComboboxProps) {
  const [open, setOpen] = useState(false);
  const selected = customers.find((c) => c.id === value);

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
            <IconBuilding className="size-4 shrink-0 text-muted-foreground" />
            {selected ? selected.name : "All Customers"}
          </span>
          <IconSelector className="ml-1 size-3.5 shrink-0 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[200px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search customers..." />
          <CommandList>
            <CommandEmpty>No customer found.</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value="__all__"
                onSelect={() => { onChange(null); setOpen(false); }}
              >
                <IconCheck className={cn("mr-2 size-3.5", !value ? "opacity-100" : "opacity-0")} />
                All Customers
              </CommandItem>
              {customers.map((c) => (
                <CommandItem
                  key={c.id}
                  value={c.name}
                  onSelect={() => { onChange(c.id === value ? null : c.id); setOpen(false); }}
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
