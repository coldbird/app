"use client";

import { useState, useTransition, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardAction,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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
  IconPlus,
  IconTrash,
  IconRefresh,
  IconDotsVertical,
  IconSearch,
  IconMail,
  IconMailOff,
  IconLink,
  IconLinkOff,
  IconCopy,
  IconFilter,
  IconX,
  IconBolt,
  IconCloudUp,
  IconUserCircle,
  IconWorld,
  IconCheck,
  IconAlertTriangle,
  IconArrowRight,
  IconUsers,
  IconCircleCheck,
} from "@tabler/icons-react";
import { toast } from "sonner";
import {
  createMailboxAction,
  deleteMailboxAction,
  updateMailboxStatusAction,
  toggleMailboxInstantlyAction,
  bulkUpdateMailboxStatusAction,
  checkMailboxUsernameAction,
} from "@/actions/mailbox.actions";
import type { ActionResult } from "@/types";

interface Mailbox {
  id: string;
  emailAddress: string;
  provider: string;
  status: string;
  domainId: string;
  virtualProfileId: string;
  instantlyLinked: boolean;
  smtpHost: string | null;
  smtpPort: number | null;
  smtpUsername: string | null;
  createdAt: string;
  domain: { id: string; name: string };
  virtualProfile: { id: string; firstName: string; lastName: string };
}

interface Option {
  id: string;
  name: string;
}

interface DomainOption {
  id: string;
  name: string;
  customerId: string;
}

interface ProfileOption {
  id: string;
  name: string;
  customerId: string;
}

const STATUS_OPTIONS = ["PENDING", "CREATED", "ACTIVE", "WARMING", "PAUSED", "DISABLED"];
const PROVIDER_OPTIONS = ["GSUITE", "MICROSOFT365", "SMTP"];

const STATUS_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
  PENDING: { color: "text-yellow-600", bg: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border-yellow-500/20", label: "Pending" },
  CREATED: { color: "text-blue-600", bg: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/20", label: "Created" },
  ACTIVE: { color: "text-green-600", bg: "bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/20", label: "Active" },
  WARMING: { color: "text-orange-600", bg: "bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/20", label: "Warming" },
  PAUSED: { color: "text-gray-500", bg: "bg-gray-500/15 text-gray-600 dark:text-gray-400 border-gray-500/20", label: "Paused" },
  DISABLED: { color: "text-red-600", bg: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/20", label: "Disabled" },
};

const PROVIDER_CONFIG: Record<string, { icon: string; label: string }> = {
  GSUITE: { icon: "G", label: "Google Workspace" },
  MICROSOFT365: { icon: "M", label: "Microsoft 365" },
  SMTP: { icon: "S", label: "Custom SMTP" },
};

function StatusDot({ status }: { status: string }) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.PENDING;
  return <span className={`inline-block size-2 rounded-full ${config.color} bg-current`} />;
}

function ProviderIcon({ provider }: { provider: string }) {
  const config = PROVIDER_CONFIG[provider] ?? PROVIDER_CONFIG.SMTP;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex size-7 items-center justify-center rounded-md border bg-muted/50 text-xs font-semibold text-muted-foreground">
          {config.icon}
        </span>
      </TooltipTrigger>
      <TooltipContent>{config.label}</TooltipContent>
    </Tooltip>
  );
}

export function MailboxListClient({
  mailboxes,
  customers,
  domains,
  profiles,
}: {
  mailboxes: Mailbox[];
  customers: Option[];
  domains: DomainOption[];
  profiles: ProfileOption[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [provider, setProvider] = useState("GSUITE");
  const [customerId, setCustomerId] = useState("");
  const [domainId, setDomainId] = useState("");
  const [profileId, setProfileId] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [usernameExists, setUsernameExists] = useState(false);
  const [checkingUsername, setCheckingUsername] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState("ACTIVE");
  const [isPending, startTransition] = useTransition();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [deleteTarget, setDeleteTarget] = useState<Mailbox | null>(null);
  const [createdEmail, setCreatedEmail] = useState<string | null>(null);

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

  const filteredMailboxes = useMemo(() => {
    return mailboxes.filter((mb) => {
      const matchSearch =
        !searchQuery ||
        mb.emailAddress.toLowerCase().includes(searchQuery.toLowerCase()) ||
        mb.domain.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        `${mb.virtualProfile.firstName} ${mb.virtualProfile.lastName}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase());
      const matchStatus = statusFilter === "ALL" || mb.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [mailboxes, searchQuery, statusFilter]);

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

  function generatePassword() {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%";
    let pwd = "";
    for (let i = 0; i < 14; i++) pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    setPassword(pwd);
  }

  const allSelected = filteredMailboxes.length > 0 && selected.size === filteredMailboxes.length;

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (allSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filteredMailboxes.map((m) => m.id)));
    }
  }

  function copyEmail(email: string) {
    navigator.clipboard.writeText(email);
    toast.success("Copied to clipboard");
  }

  function handleCreate(formData: FormData) {
    if (!selectedDomain || !username) return;
    const emailAddress = `${username}@${selectedDomain.name}`;
    formData.set("emailAddress", emailAddress);
    formData.set("password", password);
    formData.set("provider", provider);
    formData.set("domainId", domainId);
    formData.set("virtualProfileId", profileId);
    const initial: ActionResult = { success: false };
    startTransition(async () => {
      const result = await createMailboxAction(initial, formData);
      if (result.success) {
        toast.success("Mailbox created.");
        setCreatedEmail(emailAddress);
        router.refresh();
      } else {
        toast.error(result.error ?? "Failed to create mailbox.");
      }
    });
  }

  function handleStatusChange(id: string, status: string) {
    startTransition(async () => {
      const result = await updateMailboxStatusAction(id, status);
      if (result.success) {
        toast.success("Status updated.");
        router.refresh();
      } else {
        toast.error(result.error ?? "Failed to update status.");
      }
    });
  }

  function handleInstantlyToggle(id: string, current: boolean) {
    startTransition(async () => {
      const result = await toggleMailboxInstantlyAction(id, !current);
      if (result.success) {
        toast.success(current ? "Unlinked from Instantly." : "Linked to Instantly.");
        router.refresh();
      } else {
        toast.error(result.error ?? "Failed to toggle.");
      }
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      const result = await deleteMailboxAction(id);
      if (result.success) {
        toast.success("Mailbox deleted.");
        setSelected((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
        setDeleteTarget(null);
        router.refresh();
      } else {
        toast.error(result.error ?? "Failed to delete.");
      }
    });
  }

  function handleBulkStatus() {
    const ids = Array.from(selected);
    startTransition(async () => {
      const result = await bulkUpdateMailboxStatusAction(ids, bulkStatus);
      if (result.success) {
        toast.success(`Updated ${ids.length} mailboxes to ${bulkStatus}.`);
        setSelected(new Set());
        router.refresh();
      } else {
        toast.error(result.error ?? "Bulk update failed.");
      }
    });
  }

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    mailboxes.forEach((mb) => {
      counts[mb.status] = (counts[mb.status] || 0) + 1;
    });
    return counts;
  }, [mailboxes]);

  return (
    <TooltipProvider>
      <div className="space-y-4 px-4 lg:px-6">
        {/* Header Card */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle className="text-xl">Mailboxes</CardTitle>
              <CardDescription className="mt-1">
                Manage email accounts across all domains.
                {mailboxes.length > 0 && (
                  <span className="ml-1 text-foreground font-medium">
                    {mailboxes.length} total
                  </span>
                )}
              </CardDescription>
            </div>
            <CardAction>
              <Dialog open={open} onOpenChange={(isOpen) => {
                setOpen(isOpen);
                if (!isOpen) {
                  setCreatedEmail(null);
                  setProvider("GSUITE");
                  setCustomerId("");
                  setDomainId("");
                  setProfileId("");
                  setUsername("");
                  setPassword("");
                }
              }}>
                <DialogTrigger asChild>
                  <Button size="sm">
                    <IconPlus className="mr-2 size-4" />
                    Add Mailbox
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-lg">
                  {createdEmail ? (
                    /* ── Success View ── */
                    <div className="flex flex-col items-center py-2">
                      <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-green-500/15">
                        <IconCircleCheck className="size-8 text-green-600" />
                      </div>
                      <h3 className="text-lg font-semibold">Mailbox Created!</h3>
                      <p className="mt-1 text-sm text-muted-foreground text-center">
                        <span className="font-medium text-foreground">{createdEmail}</span>{" "}
                        has been created successfully.
                      </p>

                      <Separator className="my-5 w-full" />

                      <p className="mb-3 text-sm font-medium text-muted-foreground">What would you like to do next?</p>
                      <div className="grid w-full gap-2">
                        <Button
                          variant="outline"
                          className="justify-between h-auto py-3 px-4"
                          onClick={() => {
                            setCreatedEmail(null);
                            setProvider("GSUITE");
                            setCustomerId("");
                            setDomainId("");
                            setProfileId("");
                            setUsername("");
                            setPassword("");
                          }}
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex size-8 items-center justify-center rounded-md bg-blue-500/10">
                              <IconUsers className="size-4 text-blue-600" />
                            </div>
                            <div className="text-left">
                              <div className="text-sm font-medium">Different customer</div>
                              <div className="text-xs text-muted-foreground">Start fresh with a new customer</div>
                            </div>
                          </div>
                          <IconArrowRight className="size-4 text-muted-foreground" />
                        </Button>

                        <Button
                          variant="outline"
                          className="justify-between h-auto py-3 px-4"
                          onClick={() => {
                            setCreatedEmail(null);
                            setDomainId("");
                            setProfileId("");
                            setUsername("");
                            setPassword("");
                          }}
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex size-8 items-center justify-center rounded-md bg-purple-500/10">
                              <IconWorld className="size-4 text-purple-600" />
                            </div>
                            <div className="text-left">
                              <div className="text-sm font-medium">Different domain</div>
                              <div className="text-xs text-muted-foreground">Same customer, pick another domain</div>
                            </div>
                          </div>
                          <IconArrowRight className="size-4 text-muted-foreground" />
                        </Button>

                        <Button
                          variant="outline"
                          className="justify-between h-auto py-3 px-4"
                          onClick={() => {
                            setCreatedEmail(null);
                            setProfileId("");
                            setUsername("");
                            setPassword("");
                          }}
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex size-8 items-center justify-center rounded-md bg-orange-500/10">
                              <IconUserCircle className="size-4 text-orange-600" />
                            </div>
                            <div className="text-left">
                              <div className="text-sm font-medium">Different virtual profile</div>
                              <div className="text-xs text-muted-foreground">Same customer & domain, new profile</div>
                            </div>
                          </div>
                          <IconArrowRight className="size-4 text-muted-foreground" />
                        </Button>

                        <Button
                          variant="outline"
                          className="justify-between h-auto py-3 px-4"
                          onClick={() => {
                            setCreatedEmail(null);
                            setUsername("");
                            setPassword("");
                          }}
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex size-8 items-center justify-center rounded-md bg-green-500/10">
                              <IconMail className="size-4 text-green-600" />
                            </div>
                            <div className="text-left">
                              <div className="text-sm font-medium">Same virtual profile</div>
                              <div className="text-xs text-muted-foreground">Keep everything, just add another email</div>
                            </div>
                          </div>
                          <IconArrowRight className="size-4 text-muted-foreground" />
                        </Button>
                      </div>

                      <Separator className="my-4 w-full" />

                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-muted-foreground"
                        onClick={() => {
                          setCreatedEmail(null);
                          setOpen(false);
                          setProvider("GSUITE");
                          setCustomerId("");
                          setDomainId("");
                          setProfileId("");
                          setUsername("");
                          setPassword("");
                        }}
                      >
                        Done, close dialog
                      </Button>
                    </div>
                  ) : (
                  /* ── Create Form ── */
                  <>
                  <DialogHeader>
                    <DialogTitle>Create New Mailbox</DialogTitle>
                    <DialogDescription>
                      Set up a new email account for outreach or communication.
                    </DialogDescription>
                  </DialogHeader>
                  <form action={handleCreate} className="space-y-5">
                    {/* Provider */}
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Provider</Label>
                      <Select value={provider} onValueChange={setProvider}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {PROVIDER_OPTIONS.map((p) => (
                            <SelectItem key={p} value={p}>
                              <div className="flex items-center gap-2">
                                <span className="inline-flex size-5 items-center justify-center rounded border bg-muted text-[10px] font-bold">
                                  {PROVIDER_CONFIG[p]?.icon ?? "?"}
                                </span>
                                {PROVIDER_CONFIG[p]?.label ?? p}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <Separator />

                    {/* Customer */}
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

                    {/* Virtual Profile */}
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">
                        <IconUserCircle className="mr-1.5 inline size-4 text-muted-foreground" />
                        Virtual Profile
                      </Label>
                      <Select
                        value={profileId}
                        onValueChange={setProfileId}
                        disabled={!customerId}
                      >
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
                      <Select
                        value={domainId}
                        onValueChange={setDomainId}
                        disabled={!customerId}
                      >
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
                      <Label htmlFor="username" className="text-sm font-medium">
                        Email Address
                      </Label>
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
                      <Label htmlFor="password" className="text-sm font-medium">
                        Password
                      </Label>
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
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={generatePassword}
                            >
                              <IconRefresh className="size-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Generate password</TooltipContent>
                        </Tooltip>
                      </div>
                    </div>

                    <Separator />

                    <Button
                      type="submit"
                      className="w-full"
                      disabled={isPending || !customerId || !domainId || !profileId || !username || !password || usernameExists || checkingUsername}
                    >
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
                  </>
                  )}
                </DialogContent>
              </Dialog>
            </CardAction>
          </CardHeader>

          {/* Status summary pills */}
          {mailboxes.length > 0 && (
            <CardContent className="pt-0">
              <div className="flex flex-wrap items-center gap-2">
                {Object.entries(statusCounts).map(([status, count]) => {
                  const config = STATUS_CONFIG[status];
                  return (
                    <button
                      key={status}
                      onClick={() => setStatusFilter(statusFilter === status ? "ALL" : status)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                        statusFilter === status
                          ? config?.bg ?? "bg-muted"
                          : "bg-transparent text-muted-foreground hover:bg-muted/50"
                      }`}
                    >
                      <StatusDot status={status} />
                      {config?.label ?? status} ({count})
                    </button>
                  );
                })}
                {statusFilter !== "ALL" && (
                  <button
                    onClick={() => setStatusFilter("ALL")}
                    className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <IconX className="size-3" />
                    Clear filter
                  </button>
                )}
              </div>
            </CardContent>
          )}
        </Card>

        {/* Search & Filter Bar */}
        {mailboxes.length > 0 && (
          <div className="flex items-center gap-3">
            <div className="relative flex-1 max-w-sm">
              <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="Search mailboxes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <IconX className="size-3.5" />
                </button>
              )}
            </div>
            {filteredMailboxes.length !== mailboxes.length && (
              <span className="text-xs text-muted-foreground">
                Showing {filteredMailboxes.length} of {mailboxes.length}
              </span>
            )}
          </div>
        )}

        {/* Bulk Actions Bar */}
        {selected.size > 0 && (
          <div className="flex items-center gap-3 rounded-lg border bg-primary/5 px-4 py-2.5 animate-in slide-in-from-top-1 duration-200">
            <div className="flex items-center gap-2">
              <div className="flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">
                {selected.size}
              </div>
              <span className="text-sm font-medium">selected</span>
            </div>
            <Separator orientation="vertical" className="h-5" />
            <div className="flex items-center gap-2">
              <Select value={bulkStatus} onValueChange={setBulkStatus}>
                <SelectTrigger className="h-8 w-36 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((s) => (
                    <SelectItem key={s} value={s}>
                      <div className="flex items-center gap-2">
                        <StatusDot status={s} />
                        {STATUS_CONFIG[s]?.label ?? s}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button size="sm" variant="default" onClick={handleBulkStatus} disabled={isPending} className="h-8 text-xs">
                <IconBolt className="mr-1.5 size-3.5" />
                Apply
              </Button>
            </div>
            <Separator orientation="vertical" className="h-5" />
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())} className="h-8 text-xs text-muted-foreground">
              <IconX className="mr-1 size-3.5" />
              Clear
            </Button>
          </div>
        )}

        {/* Table / Empty State */}
        {mailboxes.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-muted">
                <IconMailOff className="size-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold">No mailboxes yet</h3>
              <p className="text-muted-foreground mt-1 mb-6 max-w-sm text-center text-sm">
                Create your first mailbox to start managing email accounts for your domains.
              </p>
              <Button onClick={() => setOpen(true)}>
                <IconPlus className="mr-2 size-4" />
                Add your first mailbox
              </Button>
            </CardContent>
          </Card>
        ) : filteredMailboxes.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-muted">
                <IconSearch className="size-6 text-muted-foreground" />
              </div>
              <h3 className="text-sm font-semibold">No results found</h3>
              <p className="text-muted-foreground mt-1 text-sm">
                Try adjusting your search or filter criteria.
              </p>
              <Button
                variant="ghost"
                size="sm"
                className="mt-3"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("ALL");
                }}
              >
                Clear all filters
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card className="overflow-hidden py-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30 hover:bg-muted/30">
                    <TableHead className="w-12 pl-4">
                      <Checkbox checked={allSelected} onCheckedChange={toggleAll} />
                    </TableHead>
                    <TableHead className="min-w-[240px]">Email Address</TableHead>
                    <TableHead className="w-20 text-center">Provider</TableHead>
                    <TableHead className="w-32">Status</TableHead>
                    <TableHead>Domain</TableHead>
                    <TableHead>Profile</TableHead>
                    <TableHead className="w-24 text-center">Instantly</TableHead>
                    <TableHead className="w-14 text-right pr-4" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMailboxes.map((mb) => (
                    <TableRow
                      key={mb.id}
                      data-state={selected.has(mb.id) ? "selected" : undefined}
                      className="group"
                    >
                      <TableCell className="pl-4">
                        <Checkbox
                          checked={selected.has(mb.id)}
                          onCheckedChange={() => toggleSelect(mb.id)}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <IconMail className="size-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate font-medium text-sm">
                                {mb.emailAddress}
                              </span>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button
                                    onClick={() => copyEmail(mb.emailAddress)}
                                    className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-foreground"
                                  >
                                    <IconCopy className="size-3.5" />
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent>Copy email</TooltipContent>
                              </Tooltip>
                            </div>
                            <span className="text-xs text-muted-foreground">
                              Added {new Date(mb.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <ProviderIcon provider={mb.provider} />
                      </TableCell>
                      <TableCell>
                        <Select
                          value={mb.status}
                          onValueChange={(val) => handleStatusChange(mb.id, val)}
                        >
                          <SelectTrigger className="h-7 w-[110px] border-none shadow-none px-0 focus:ring-0">
                            <Badge
                              variant="outline"
                              className={`text-xs font-medium ${STATUS_CONFIG[mb.status]?.bg ?? ""}`}
                            >
                              <StatusDot status={mb.status} />
                              <span className="ml-1.5">{STATUS_CONFIG[mb.status]?.label ?? mb.status}</span>
                            </Badge>
                          </SelectTrigger>
                          <SelectContent>
                            {STATUS_OPTIONS.map((s) => (
                              <SelectItem key={s} value={s}>
                                <div className="flex items-center gap-2">
                                  <StatusDot status={s} />
                                  {STATUS_CONFIG[s]?.label ?? s}
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <IconWorld className="size-3.5 text-muted-foreground shrink-0" />
                          <span className="text-sm text-muted-foreground truncate">
                            {mb.domain.name}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <IconUserCircle className="size-3.5 text-muted-foreground shrink-0" />
                          <span className="text-sm text-muted-foreground truncate">
                            {mb.virtualProfile.firstName} {mb.virtualProfile.lastName}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              onClick={() => handleInstantlyToggle(mb.id, mb.instantlyLinked)}
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                                mb.instantlyLinked
                                  ? "bg-green-500/15 text-green-700 dark:text-green-400 hover:bg-green-500/25"
                                  : "bg-muted text-muted-foreground hover:bg-muted/80"
                              }`}
                            >
                              {mb.instantlyLinked ? (
                                <IconLink className="size-3.5" />
                              ) : (
                                <IconLinkOff className="size-3.5" />
                              )}
                              {mb.instantlyLinked ? "Linked" : "Unlinked"}
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>
                            {mb.instantlyLinked ? "Click to unlink from Instantly" : "Click to link to Instantly"}
                          </TooltipContent>
                        </Tooltip>
                      </TableCell>
                      <TableCell className="pr-4">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8 opacity-0 group-hover:opacity-100 data-[state=open]:opacity-100 transition-opacity"
                            >
                              <IconDotsVertical className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem onClick={() => copyEmail(mb.emailAddress)}>
                              <IconCopy className="mr-2 size-4" />
                              Copy email
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleInstantlyToggle(mb.id, mb.instantlyLinked)}>
                              {mb.instantlyLinked ? (
                                <>
                                  <IconLinkOff className="mr-2 size-4" />
                                  Unlink Instantly
                                </>
                              ) : (
                                <>
                                  <IconLink className="mr-2 size-4" />
                                  Link Instantly
                                </>
                              )}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => setDeleteTarget(mb)}
                              className="text-red-600 focus:text-red-600"
                            >
                              <IconTrash className="mr-2 size-4" />
                              Delete mailbox
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete mailbox?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete{" "}
              <span className="font-medium text-foreground">{deleteTarget?.emailAddress}</span>.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteTarget && handleDelete(deleteTarget.id)}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
            >
              <IconTrash className="mr-2 size-4" />
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </TooltipProvider>
  );
}
