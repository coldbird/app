"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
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
import { IconCheck, IconSelector, IconX } from "@tabler/icons-react";
import { cn } from "@/lib/utils";

export interface TagOption {
  readonly id: string;
  readonly label: string;
}

interface TagMultiSelectProps {
  readonly options: readonly TagOption[];
  readonly value: readonly string[];
  readonly onChange: (tagIds: string[]) => void;
  readonly placeholder?: string;
}

export function TagMultiSelect({
  options,
  value,
  onChange,
  placeholder = "Select tags…",
}: TagMultiSelectProps) {
  const [open, setOpen] = useState(false);

  function toggleTag(id: string) {
    if (value.includes(id)) {
      onChange(value.filter((t) => t !== id));
    } else {
      onChange([...value, id]);
    }
  }

  function removeTag(id: string) {
    onChange(value.filter((t) => t !== id));
  }

  /** Resolve tag ID to label for display */
  function getLabel(id: string): string {
    return options.find((o) => o.id === id)?.label ?? id;
  }

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between font-normal"
          >
            <span className="truncate text-sm">
              {value.length > 0 ? `${value.length} tag${value.length > 1 ? "s" : ""} selected` : placeholder}
            </span>
            <IconSelector className="ml-2 size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
          <Command>
            <CommandInput placeholder="Search tags…" className="h-9" />
            <CommandList>
              <CommandEmpty>No tags found.</CommandEmpty>
              <CommandGroup>
                {options.map((opt) => {
                  const selected = value.includes(opt.id);
                  return (
                    <CommandItem
                      key={opt.id}
                      value={opt.label}
                      onSelect={() => toggleTag(opt.id)}
                    >
                      <IconCheck className={cn("mr-2 size-4", selected ? "opacity-100" : "opacity-0")} />
                      {opt.label}
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((id) => (
            <Badge key={id} variant="secondary" className="gap-1 pr-1">
              {getLabel(id)}
              <button
                type="button"
                onClick={() => removeTag(id)}
                className="ml-0.5 rounded-full p-0.5 hover:bg-muted-foreground/20"
              >
                <IconX className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
