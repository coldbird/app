"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IconX } from "@tabler/icons-react";
import { GENDER_CONFIG, GENDER_VALUES } from "@/lib/ui-constants";

export interface ProfileFilters {
  readonly genders: readonly string[];
}

interface ProfileFilterBarProps {
  readonly genderCounts: Record<string, number>;
  readonly filters: ProfileFilters;
  readonly onFiltersChange: (filters: ProfileFilters) => void;
}

function toggleInArray(arr: readonly string[], value: string): string[] {
  return arr.includes(value)
    ? arr.filter((v) => v !== value)
    : [...arr, value];
}

const hasAnyFilter = (f: ProfileFilters): boolean => f.genders.length > 0;

export function ProfileFilterBar({ genderCounts, filters, onFiltersChange }: ProfileFilterBarProps) {
  const totalGenders = Object.values(genderCounts).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-3">
      {/* Gender row */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs font-medium text-muted-foreground">Gender</span>
        <button
          type="button"
          onClick={() => onFiltersChange({ ...filters, genders: [] })}
          className="transition-transform active:scale-95"
        >
          <Badge
            variant={filters.genders.length === 0 ? "default" : "outline"}
            className="cursor-pointer px-3 py-1 text-xs font-medium"
          >
            All ({totalGenders})
          </Badge>
        </button>
        {GENDER_VALUES.map((gender) => {
          const config = GENDER_CONFIG[gender];
          const count = genderCounts[gender] ?? 0;
          const active = filters.genders.includes(gender);
          /* v8 ignore next 2 -- config always defined for static GENDER_VALUES entries */
          const bg = config?.bg ?? "";
          const label = config?.label ?? gender;
          return (
            <button
              type="button"
              key={gender}
              onClick={() =>
                onFiltersChange({ ...filters, genders: toggleInArray(filters.genders, gender) })
              }
              className="transition-transform active:scale-95"
            >
              <Badge
                variant={active ? "default" : "outline"}
                className={`cursor-pointer px-3 py-1 text-xs font-medium ${!active ? bg : ""}`}
              >
                {label} ({count})
              </Badge>
            </button>
          );
        })}

        {/* Clear all */}
        {hasAnyFilter(filters) && (
          <>
            <span className="mx-1 h-4 w-px bg-border" />
            <Button
              variant="ghost"
              size="sm"
              className="h-6 gap-1 px-2 text-xs text-muted-foreground"
              onClick={() => onFiltersChange({ genders: [] })}
            >
              <IconX className="size-3" />
              Clear filters
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
