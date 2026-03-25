"use client";

import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  IconRefresh,
  IconMail,
  IconUserCircle,
  IconWorld,
  IconCheck,
  IconAlertTriangle,
  IconSelector,
  IconInfoCircle,
} from "@tabler/icons-react";
import { cn, generateSecurePassword } from "@/lib/utils";
import { MAILBOX_PROVIDER_CONFIG, MAILBOX_PROVIDER_OPTIONS } from "@/lib/ui-constants";
import { checkMailboxUsernameAction } from "@/actions/mailbox.actions";
import type { CustomerOption, DomainOption, ProfileOption } from "@/types";

interface CreateMailboxFormProps {
  readonly customers: CustomerOption[];
  readonly domains: DomainOption[];
  readonly profiles: ProfileOption[];
  readonly isPending: boolean;
  readonly onSubmit: (data: {
    emailAddress: string;
    password: string;
    provider: string;
    domainId: string;
    virtualProfileId: string;
  }) => void;
  /** When set, pre-selects and locks the customer (hides dropdown). */
  readonly defaultCustomerId?: string;
}

/**
 * Form for creating a new mailbox.
 * Handles provider selection, customer filtering, username availability check,
 * and password generation.
 */
export function CreateMailboxForm({
  customers,
  domains,
  profiles,
  isPending,
  onSubmit,
  defaultCustomerId,
}: CreateMailboxFormProps) {
  const [provider, setProvider] = useState("GSUITE");
  const [customerId, setCustomerId] = useState(defaultCustomerId ?? "");
  const [domainId, setDomainId] = useState("");
  const [profileId, setProfileId] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [usernameExists, setUsernameExists] = useState(false);
  const [checkingUsername, setCheckingUsername] = useState(false);

  // Combobox open states
  const [customerOpen, setCustomerOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [domainOpen, setDomainOpen] = useState(false);

  const selectedCustomer = customers.find((c) => c.id === customerId);
  const selectedProfile = profiles.find((p) => p.id === profileId);
  const selectedDomain = domains.find((d) => d.id === domainId);

  const filteredDomains = useMemo(
    () => (customerId ? domains.filter((d) => d.customerId === customerId) : domains),
    [domains, customerId],
  );

  const filteredProfiles = useMemo(
    () => (customerId ? profiles.filter((p) => p.customerId === customerId) : profiles),
    [profiles, customerId],
  );

  // Reset domain & profile when customer changes
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Intentional: reset dependent filters
    setDomainId("");
    setProfileId("");
  }, [customerId]);

  // Auto-generate password when switching to M365 (OAuth is used; password stored for fallback)
  useEffect(() => {
    if (provider === "MICROSOFT365") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Intentional: auto-populate for M365
      setPassword(generateSecurePassword());
    }
  }, [provider]);

  // Debounced username availability check
  useEffect(() => {
    if (!username || !selectedDomain) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Intentional: reset check state
      setUsernameExists(false);
      return;
    }
    setCheckingUsername(true);
    const timeout = setTimeout(async () => {
      const result = await checkMailboxUsernameAction(username, selectedDomain.name);
      if (result.success && result.data) {
        setUsernameExists(result.data.exists);
      }
      setCheckingUsername(false);
    }, 400);
    return () => {
      clearTimeout(timeout);
      setCheckingUsername(false);
    };
  }, [username, selectedDomain]);

  function handleSubmit() {
    if (!selectedDomain || !username) return;
    onSubmit({
      emailAddress: `${username}@${selectedDomain.name}`,
      password,
      provider,
      domainId,
      virtualProfileId: profileId,
    });
  }

  const canSubmit = customerId && domainId && profileId && username && (provider === "MICROSOFT365" || !!password) && !usernameExists && !checkingUsername;

  return (
    <form action={handleSubmit} className="space-y-5">
      {/* Provider */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Provider</Label>
        <div className="flex flex-wrap gap-3">
          {MAILBOX_PROVIDER_OPTIONS.map((p) => (
            <label
              key={p}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 transition-colors",
                provider === p
                  ? "border-primary bg-primary/5"
                  : "border-input hover:bg-accent"
              )}
            >
              <input
                type="radio"
                name="provider"
                value={p}
                checked={provider === p}
                onChange={() => setProvider(p)}
                className="sr-only"
              />
              <span className="inline-flex size-5 items-center justify-center rounded border bg-muted text-[10px] font-bold">
                {MAILBOX_PROVIDER_CONFIG[p]?.icon ?? "?"}
              </span>
              <span className="text-sm font-medium">{MAILBOX_PROVIDER_CONFIG[p]?.label ?? p}</span>
            </label>
          ))}
        </div>
      </div>

      <Separator />

      {/* Customer */}
      {!defaultCustomerId && (
        <div className="space-y-2">
          <Label className="text-sm font-medium">
            <IconUserCircle className="mr-1.5 inline size-4 text-muted-foreground" />
            Customer
          </Label>
          <Popover open={customerOpen} onOpenChange={setCustomerOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={customerOpen}
                className="w-full justify-between font-normal"
              >
                {selectedCustomer ? selectedCustomer.name : "Select a customer..."}
                <IconSelector className="ml-2 size-4 shrink-0 text-muted-foreground" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
              <Command>
                <CommandInput placeholder="Search customers..." />
                <CommandList>
                  <CommandEmpty>No customer found.</CommandEmpty>
                  <CommandGroup>
                    {customers.map((c) => (
                      <CommandItem
                        key={c.id}
                        value={c.name}
                        onSelect={() => { setCustomerId(c.id); setCustomerOpen(false); }}
                      >
                        <IconCheck className={cn("mr-2 size-3.5", customerId === c.id ? "opacity-100" : "opacity-0")} />
                        {c.name}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>
      )}

      {/* Virtual Profile */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">
          <IconUserCircle className="mr-1.5 inline size-4 text-muted-foreground" />
          Virtual Profile
        </Label>
        <Popover open={profileOpen} onOpenChange={setProfileOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={profileOpen}
              className="w-full justify-between font-normal"
              disabled={!customerId}
            >
              {!customerId
                ? "Select a customer first"
                : selectedProfile
                  ? selectedProfile.name
                  : filteredProfiles.length === 0
                    ? "No profiles for this customer"
                    : "Select a profile..."}
              <IconSelector className="ml-2 size-4 shrink-0 text-muted-foreground" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
            <Command>
              <CommandInput placeholder="Search profiles..." />
              <CommandList>
                <CommandEmpty>No profile found.</CommandEmpty>
                <CommandGroup>
                  {filteredProfiles.map((p) => (
                    <CommandItem
                      key={p.id}
                      value={p.name}
                      onSelect={() => { setProfileId(p.id); setProfileOpen(false); }}
                    >
                      <IconCheck className={cn("mr-2 size-3.5", profileId === p.id ? "opacity-100" : "opacity-0")} />
                      {p.name}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>

      {/* Domain */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">
          <IconWorld className="mr-1.5 inline size-4 text-muted-foreground" />
          Domain
        </Label>
        <Popover open={domainOpen} onOpenChange={setDomainOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={domainOpen}
              className="w-full justify-between font-normal"
              disabled={!customerId}
            >
              {!customerId
                ? "Select a customer first"
                : selectedDomain
                  ? selectedDomain.name
                  : filteredDomains.length === 0
                    ? "No domains for this customer"
                    : "Select a domain..."}
              <IconSelector className="ml-2 size-4 shrink-0 text-muted-foreground" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
            <Command>
              <CommandInput placeholder="Search domains..." />
              <CommandList>
                <CommandEmpty>No domain found.</CommandEmpty>
                <CommandGroup>
                  {filteredDomains.map((d) => (
                    <CommandItem
                      key={d.id}
                      value={d.name}
                      onSelect={() => { setDomainId(d.id); setDomainOpen(false); }}
                    >
                      <IconCheck className={cn("mr-2 size-3.5", domainId === d.id ? "opacity-100" : "opacity-0")} />
                      {d.name}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>

      <Separator />

      {/* Username with real-time check */}
      <div className="space-y-2">
        <Label htmlFor="username" className="text-sm font-medium">Email Address</Label>
        <div className="flex items-center gap-0">
          <div className="relative flex-1">
            <Input
              id="username"
              name="username"
              placeholder="john.doe"
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase().trim())}
              required
              className={`rounded-r-none ${
                usernameExists
                  ? "border-red-500 focus-visible:ring-red-500"
                  : username && selectedDomain && !checkingUsername && !usernameExists
                    ? "border-green-500 focus-visible:ring-green-500"
                    : ""
              }`}
            />
            {checkingUsername && (
              <span className="text-muted-foreground absolute right-3 top-1/2 -translate-y-1/2 text-xs animate-pulse">
                Checking...
              </span>
            )}
            {username && selectedDomain && !checkingUsername && !usernameExists && (
              <IconCheck className="text-green-500 absolute right-3 top-1/2 -translate-y-1/2 size-4" />
            )}
            {usernameExists && (
              <IconAlertTriangle className="text-red-500 absolute right-3 top-1/2 -translate-y-1/2 size-4" />
            )}
          </div>
          <div className="flex h-9 items-center rounded-r-md border border-l-0 bg-muted px-3 text-sm text-muted-foreground">
            @{selectedDomain?.name ?? "domain.com"}
          </div>
        </div>
        {usernameExists && (
          <p className="flex items-center gap-1 text-sm text-red-500">
            <IconAlertTriangle className="size-3.5" />
            This username is already taken.
          </p>
        )}
        {username && selectedDomain && !usernameExists && !checkingUsername && (
          <p className="flex items-center gap-1 text-sm text-green-600">
            <IconCheck className="size-3.5" />
            {username}@{selectedDomain.name} is available
          </p>
        )}
      </div>

      {/* Password with auto-generate */}
      {provider === "MICROSOFT365" ? (
        <div className="flex items-center gap-2 rounded-md border border-blue-200 bg-blue-50 p-3 text-sm text-blue-700 dark:border-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
          <IconInfoCircle className="size-4 shrink-0" />
          Authentication will use Microsoft OAuth — configure in the admin panel after creation.
        </div>
      ) : (
        <div className="space-y-2">
          <Label htmlFor="password" className="text-sm font-medium">Password</Label>
          <div className="flex items-center gap-2">
            <Input
              id="password"
              name="password"
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter or generate a password"
              required
              className="font-mono text-sm"
            />
            <Tooltip>
              <TooltipTrigger asChild>
                <Button type="button" variant="outline" size="icon" onClick={() => setPassword(generateSecurePassword())}>
                  <IconRefresh className="size-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Generate password</TooltipContent>
            </Tooltip>
          </div>
        </div>
      )}

      <Separator />

      <Button type="submit" className="w-full" disabled={isPending || !canSubmit}>
        {isPending ? (
          <>
            <IconRefresh className="mr-2 size-4 animate-spin" />
            Creating...
          </>
        ) : (
          <>
            <IconMail className="mr-2 size-4" />
            Create Mailbox
          </>
        )}
      </Button>
    </form>
  );
}

/** Reset all form state — called from parent to reset after success actions */
export interface CreateMailboxFormResetOptions {
  keepCustomer?: boolean;
  keepDomain?: boolean;
  keepProfile?: boolean;
}
