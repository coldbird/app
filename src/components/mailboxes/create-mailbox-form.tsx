"use client";

import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
} from "@tabler/icons-react";
import { MAILBOX_PROVIDER_CONFIG, MAILBOX_PROVIDER_OPTIONS } from "@/lib/ui-constants";
import { generateSecurePassword } from "@/lib/utils";
import { checkMailboxUsernameAction } from "@/actions/mailbox.actions";
import type { CustomerOption, DomainOption, ProfileOption } from "@/types";

interface CreateMailboxFormProps {
  customers: CustomerOption[];
  domains: DomainOption[];
  profiles: ProfileOption[];
  isPending: boolean;
  onSubmit: (data: {
    emailAddress: string;
    password: string;
    provider: string;
    domainId: string;
    virtualProfileId: string;
  }) => void;
  /** When set, pre-selects and locks the customer (hides dropdown). */
  defaultCustomerId?: string;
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
    setDomainId("");
    setProfileId("");
  }, [customerId]);

  // Debounced username availability check
  useEffect(() => {
    if (!username || !selectedDomain) {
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

  function handleSubmit(formData: FormData) {
    if (!selectedDomain || !username) return;
    onSubmit({
      emailAddress: `${username}@${selectedDomain.name}`,
      password,
      provider,
      domainId,
      virtualProfileId: profileId,
    });
  }

  const canSubmit = customerId && domainId && profileId && username && password && !usernameExists && !checkingUsername;

  return (
    <form action={handleSubmit} className="space-y-5">
      {/* Provider */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Provider</Label>
        <Select value={provider} onValueChange={setProvider}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MAILBOX_PROVIDER_OPTIONS.map((p) => (
              <SelectItem key={p} value={p}>
                <div className="flex items-center gap-2">
                  <span className="inline-flex size-5 items-center justify-center rounded border bg-muted text-[10px] font-bold">
                    {MAILBOX_PROVIDER_CONFIG[p]?.icon ?? "?"}
                  </span>
                  {MAILBOX_PROVIDER_CONFIG[p]?.label ?? p}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Separator />

      {/* Customer */}
      {!defaultCustomerId && (
        <div className="space-y-2">
          <Label className="text-sm font-medium">
            <IconUserCircle className="mr-1.5 inline size-4 text-muted-foreground" />
            Customer
          </Label>
          <Select value={customerId} onValueChange={setCustomerId}>
            <SelectTrigger>
              <SelectValue placeholder="Select a customer..." />
            </SelectTrigger>
            <SelectContent>
              {customers.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Virtual Profile */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">
          <IconUserCircle className="mr-1.5 inline size-4 text-muted-foreground" />
          Virtual Profile
        </Label>
        <Select value={profileId} onValueChange={setProfileId} disabled={!customerId}>
          <SelectTrigger>
            <SelectValue
              placeholder={
                !customerId
                  ? "Select a customer first"
                  : filteredProfiles.length === 0
                    ? "No profiles for this customer"
                    : "Select a profile..."
              }
            />
          </SelectTrigger>
          <SelectContent>
            {filteredProfiles.length === 0 ? (
              <div className="px-2 py-4 text-center text-sm text-muted-foreground">
                No virtual profiles found for this customer.
              </div>
            ) : (
              filteredProfiles.map((p) => (
                <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
              ))
            )}
          </SelectContent>
        </Select>
      </div>

      {/* Domain */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">
          <IconWorld className="mr-1.5 inline size-4 text-muted-foreground" />
          Domain
        </Label>
        <Select value={domainId} onValueChange={setDomainId} disabled={!customerId}>
          <SelectTrigger>
            <SelectValue
              placeholder={
                !customerId
                  ? "Select a customer first"
                  : filteredDomains.length === 0
                    ? "No domains for this customer"
                    : "Select a domain..."
              }
            />
          </SelectTrigger>
          <SelectContent>
            {filteredDomains.length === 0 ? (
              <div className="px-2 py-4 text-center text-sm text-muted-foreground">
                No domains found for this customer.
              </div>
            ) : (
              filteredDomains.map((d) => (
                <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
              ))
            )}
          </SelectContent>
        </Select>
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
