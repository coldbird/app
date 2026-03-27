"use client";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { CustomerFilterCombobox } from "@/components/health/customer-filter-combobox";
import { ProfileFilterCombobox } from "@/components/health/profile-filter-combobox";
import { DomainFilterCombobox } from "@/components/health/domain-filter-combobox";
import type { HealthDomainOption, HealthCustomerOption, HealthProfileOption, MailboxHealthStatus } from "@/types/health.types";
import { IconSearch, IconX } from "@tabler/icons-react";

const STATUS_OPTIONS: readonly { label: string; value: MailboxHealthStatus }[] = [
  { label: "All", value: "all" },
  { label: "Degraded", value: "degraded" },
  { label: "Healthy", value: "healthy" },
] as const;

const PROVIDER_OPTIONS = [
  { label: "All Providers", value: "all" },
  { label: "Instantly", value: "INSTANTLY" },
  { label: "Smartlead", value: "SMARTLEAD" },
  { label: "PlusVibe", value: "PLUSVIBE" },
  { label: "Email Bison", value: "EMAIL_BISON" },
] as const;

const WARMUP_OPTIONS = [
  { label: "Any Warmup", value: "any" },
  { label: "0–7 days", value: "0-7" },
  { label: "7–14 days", value: "7-14" },
  { label: "14–30 days", value: "14-30" },
  { label: "30+ days", value: "30-999" },
] as const;

interface AllMailboxesFilterBarProps {
  readonly search: string;
  readonly customerId: string | undefined;
  readonly profileId: string | undefined;
  readonly domainId: string | undefined;
  readonly provider: string | undefined;
  readonly status: MailboxHealthStatus;
  readonly warmupRange: string;
  readonly customerOptions: readonly HealthCustomerOption[];
  readonly profileOptions: readonly HealthProfileOption[];
  readonly domainOptions: readonly HealthDomainOption[];
  readonly onSearchChange: (value: string) => void;
  readonly onCustomerChange: (value: string) => void;
  readonly onProfileChange: (value: string) => void;
  readonly onDomainChange: (value: string) => void;
  readonly onProviderChange: (value: string) => void;
  readonly onStatusChange: (value: MailboxHealthStatus) => void;
  readonly onWarmupChange: (value: string) => void;
  readonly onClear: () => void;
  readonly hasActiveFilters: boolean;
}

export function AllMailboxesFilterBar({
  search,
  customerId,
  profileId,
  domainId,
  provider,
  status,
  warmupRange,
  customerOptions,
  profileOptions,
  domainOptions,
  onSearchChange,
  onCustomerChange,
  onProfileChange,
  onDomainChange,
  onProviderChange,
  onStatusChange,
  onWarmupChange,
  onClear,
  hasActiveFilters,
}: AllMailboxesFilterBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative w-[240px]">
        <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          placeholder="Search email or domain..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="h-8 pl-9 text-xs"
        />
      </div>

      <CustomerFilterCombobox options={customerOptions} value={customerId} onChange={onCustomerChange} />
      <ProfileFilterCombobox options={profileOptions} value={profileId} onChange={onProfileChange} />
      <DomainFilterCombobox options={domainOptions} value={domainId} onChange={onDomainChange} />

      <Select value={provider ?? "all"} onValueChange={onProviderChange}>
        <SelectTrigger size="sm" className="w-[140px] text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PROVIDER_OPTIONS.map((o) => (
            <SelectItem key={o.value} value={o.value} className="text-xs">
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <ToggleGroup
        type="single"
        value={status}
        /* v8 ignore next -- ToggleGroup deselect guard */
        onValueChange={(v) => { if (v) onStatusChange(v as MailboxHealthStatus); }}
        size="sm"
        variant="outline"
      >
        {STATUS_OPTIONS.map((opt) => (
          <ToggleGroupItem key={opt.value} value={opt.value} className="text-xs px-2.5">
            {opt.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <Select value={warmupRange} onValueChange={onWarmupChange}>
        <SelectTrigger size="sm" className="w-[130px] text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {WARMUP_OPTIONS.map((o) => (
            <SelectItem key={o.value} value={o.value} className="text-xs">
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={onClear} className="h-8 text-xs">
          <IconX className="mr-1 size-3.5" />
          Clear
        </Button>
      )}
    </div>
  );
}
