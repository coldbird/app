"use client";

import { useState, useTransition, useMemo, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  IconPlus, IconTrash, IconRefresh, IconShieldCheck,
  IconBrandGoogle, IconBrandWindows, IconServer,
  IconCheck, IconX, IconLoader2,
} from "@tabler/icons-react";
import { toast } from "sonner";
import {
  createMailboxAction,
  deleteMailboxAction,
  updateMailboxStatusAction,
  toggleMailboxInstantlyAction,
  checkEmailExistsAction,
} from "@/actions/mailbox.actions";
import type { ActionResult } from "@/types";

// ─── Types ──────────────────────────────────────────────────────────────────

interface Mailbox {
  id: string;
  emailAddress: string;
  password: string | null;
  provider: string;
  status: string;
  instantlyLinked: boolean;
  isAdmin: boolean;
  domainId: string;
  virtualProfileId: string;
  virtualProfile: { firstName: string; lastName: string; photoUrl: string | null };
}

interface DomainWithMailboxes {
  id: string;
  name: string;
  mailboxes: Mailbox[];
}

interface Profile {
  id: string;
  firstName: string;
  lastName: string;
  photoUrl: string | null;
}

// ─── Helpers ────────────────────────────────────────────────────────────────

const MAILBOX_STATUSES = [
  "PENDING", "CREATED", "ACTIVE", "WARMING", "PAUSED", "DISABLED",
] as const;

function generatePassword(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < 10; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function getProviderIcon(provider: string) {
  switch (provider) {
    case "GSUITE":
      return <IconBrandGoogle className="size-4" />;
    case "MICROSOFT365":
      return <IconBrandWindows className="size-4" />;
    case "SMTP":
      return <IconServer className="size-4" />;
    default:
      return null;
  }
}

function getProviderLabel(provider: string) {
  switch (provider) {
    case "GSUITE":
      return "Google Workspace";
    case "MICROSOFT365":
      return "Microsoft 365";
    case "SMTP":
      return "SMTP";
    default:
      return provider;
  }
}

function getStatusColor(status: string) {
  switch (status) {
    case "ACTIVE":
      return "default" as const;
    case "WARMING":
      return "secondary" as const;
    case "PAUSED":
    case "DISABLED":
      return "destructive" as const;
    default:
      return "outline" as const;
  }
}

function getInitials(firstName: string, lastName: string) {
  return `${firstName[0] ?? ""}${lastName[0] ?? ""}`.toUpperCase();
}

// ─── Component ──────────────────────────────────────────────────────────────

export function CustomerMailboxesCard({
  domains,
  profiles,
}: {
  domains: DomainWithMailboxes[];
  profiles: Profile[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Create form state — new order: provider → profile → domain → username → password
  const [provider, setProvider] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [selectedProfileId, setSelectedProfileId] = useState("");
  const [selectedDomainId, setSelectedDomainId] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  // Username availability state
  const [emailStatus, setEmailStatus] = useState<"idle" | "checking" | "available" | "taken">("idle");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selectedDomain = domains.find((d) => d.id === selectedDomainId);
  const selectedProfile = profiles.find((p) => p.id === selectedProfileId);

  const fullEmail = username && selectedDomain
    ? `${username.toLowerCase().replace(/[^a-z0-9._-]/g, "")}@${selectedDomain.name}`
    : "";

  // Real-time email uniqueness check
  useEffect(() => {
    if (!fullEmail) {
      setEmailStatus("idle");
      return;
    }
    setEmailStatus("checking");
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const { exists } = await checkEmailExistsAction(fullEmail);
        setEmailStatus(exists ? "taken" : "available");
      } catch {
        setEmailStatus("idle");
      }
    }, 400);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [fullEmail]);

  const allMailboxes = useMemo(
    () =>
      domains.flatMap((domain) =>
        domain.mailboxes.map((mb) => ({ ...mb, domainName: domain.name })),
      ),
    [domains],
  );

  const resetForm = useCallback(() => {
    setProvider("");
    setIsAdmin(false);
    setSelectedProfileId("");
    setSelectedDomainId("");
    setUsername("");
    setPassword("");
    setEmailStatus("idle");
  }, []);

  function handleOpenChange(value: boolean) {
    setOpen(value);
    if (!value) resetForm();
  }

  function handleCreate(formData: FormData) {
    formData.set("emailAddress", fullEmail);
    formData.set("password", password);
    formData.set("domainId", selectedDomainId);
    formData.set("virtualProfileId", selectedProfileId);
    formData.set("provider", provider);
    formData.set("isAdmin", String(isAdmin));

    const initial: ActionResult = { success: false };
    startTransition(async () => {
      const result = await createMailboxAction(initial, formData);
      if (result.success) {
        toast.success("Mailbox created.");
        handleOpenChange(false);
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

  function handleInstantlyToggle(id: string, checked: boolean) {
    startTransition(async () => {
      const result = await toggleMailboxInstantlyAction(id, checked);
      if (result.success) {
        router.refresh();
      } else {
        toast.error(result.error ?? "Failed to toggle Instantly.");
      }
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      const result = await deleteMailboxAction(id);
      if (result.success) {
        toast.success("Mailbox deleted.");
        router.refresh();
      } else {
        toast.error(result.error ?? "Failed to delete mailbox.");
      }
    });
  }

  const canCreate = domains.length > 0 && profiles.length > 0;
  const isFormReady =
    fullEmail && password && provider && selectedDomainId && selectedProfileId && emailStatus === "available";

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Mailboxes ({allMailboxes.length})</CardTitle>
          <CardDescription>
            All mailboxes across this customer&apos;s domains.
          </CardDescription>
        </div>
        <Dialog open={open} onOpenChange={handleOpenChange}>
          <DialogTrigger asChild>
            <Button size="sm" disabled={!canCreate}>
              <IconPlus className="mr-2 size-4" />
              Add Mailbox
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>Add Mailbox</DialogTitle>
            </DialogHeader>
            <form action={handleCreate} className="space-y-5">
              {/* 1. Provider */}
              <div className="space-y-2">
                <Label>Provider</Label>
                <div className="grid grid-cols-3 gap-3">
                  {([
                    { value: "GSUITE", label: "Google Workspace", icon: <IconBrandGoogle className="size-5" /> },
                    { value: "MICROSOFT365", label: "Microsoft 365", icon: <IconBrandWindows className="size-5" /> },
                    { value: "SMTP", label: "coldBirds SMTP", icon: <IconServer className="size-5" /> },
                  ] as const).map((p) => (
                    <button
                      key={p.value}
                      type="button"
                      onClick={() => setProvider(p.value)}
                      className={`flex flex-col items-center gap-2 rounded-lg border p-3 text-sm transition-colors
                        ${
                          provider === p.value
                            ? "border-primary bg-primary/5 text-primary ring-1 ring-primary"
                            : "border-border hover:bg-accent hover:text-accent-foreground"
                        }`}
                    >
                      {p.icon}
                      <span className="text-xs font-medium">{p.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Admin toggle for GSuite/MS365 */}
              {(provider === "GSUITE" || provider === "MICROSOFT365") && (
                <div className="flex items-center gap-3 rounded-lg border p-3">
                  <Checkbox
                    id="isAdmin"
                    checked={isAdmin}
                    onCheckedChange={(checked) => setIsAdmin(checked === true)}
                  />
                  <div>
                    <Label htmlFor="isAdmin" className="cursor-pointer text-sm font-medium">
                      <IconShieldCheck className="mr-1 inline size-4" />
                      {provider === "GSUITE" ? "GSuite" : "MS365"} Admin Account
                    </Label>
                    <p className="text-muted-foreground text-xs">
                      Mark this mailbox as an admin account for the workspace.
                    </p>
                  </div>
                </div>
              )}

              {/* 2. Virtual Profile */}
              {provider && (
                <div className="space-y-2">
                  <Label>Virtual Profile</Label>
                  <Select
                    value={selectedProfileId}
                    onValueChange={setSelectedProfileId}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a profile" />
                    </SelectTrigger>
                    <SelectContent>
                      {profiles.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          <div className="flex items-center gap-2">
                            <Avatar className="size-5">
                              <AvatarImage src={p.photoUrl ?? undefined} />
                              <AvatarFallback className="text-[10px]">
                                {getInitials(p.firstName, p.lastName)}
                              </AvatarFallback>
                            </Avatar>
                            {p.firstName} {p.lastName}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* 3. Domain */}
              {selectedProfileId && (
                <div className="space-y-2">
                  <Label>Domain</Label>
                  <Select
                    value={selectedDomainId}
                    onValueChange={(v) => {
                      setSelectedDomainId(v);
                      setUsername("");
                      setEmailStatus("idle");
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a domain" />
                    </SelectTrigger>
                    <SelectContent>
                      {domains.map((d) => (
                        <SelectItem key={d.id} value={d.id}>
                          {d.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* 4. Username */}
              {selectedDomainId && selectedDomain && (
                <div className="space-y-2">
                  <Label>Username</Label>
                  <div className="flex items-center gap-0">
                    <div className="relative flex-1">
                      <Input
                        value={username}
                        onChange={(e) =>
                          setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ""))
                        }
                        placeholder="john.doe"
                        className="rounded-r-none pr-8"
                      />
                      {username && (
                        <div className="absolute right-2 top-1/2 -translate-y-1/2">
                          {emailStatus === "checking" && (
                            <IconLoader2 className="text-muted-foreground size-4 animate-spin" />
                          )}
                          {emailStatus === "available" && (
                            <IconCheck className="size-4 text-green-500" />
                          )}
                          {emailStatus === "taken" && (
                            <IconX className="size-4 text-red-500" />
                          )}
                        </div>
                      )}
                    </div>
                    <div className="bg-muted text-muted-foreground flex h-9 items-center rounded-r-md border border-l-0 px-3 text-sm">
                      @{selectedDomain.name}
                    </div>
                  </div>
                  {emailStatus === "taken" && (
                    <p className="text-xs text-red-500">
                      This email is already taken. Please choose a different username.
                    </p>
                  )}
                  {emailStatus === "available" && (
                    <p className="text-xs text-green-600">
                      {fullEmail} is available.
                    </p>
                  )}
                </div>
              )}

              {/* 5. Password */}
              {emailStatus === "available" && (
                <div className="space-y-2">
                  <Label>Password</Label>
                  <div className="flex gap-2">
                    <Input
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter or auto-generate"
                      className="font-mono"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => setPassword(generatePassword())}
                      title="Generate password"
                    >
                      <IconRefresh className="size-4" />
                    </Button>
                  </div>
                  <p className="text-muted-foreground text-xs">
                    10 characters · lowercase letters &amp; numbers only
                  </p>
                </div>
              )}

              {/* Preview */}
              {isFormReady && selectedProfile && (
                <div className="flex items-center gap-3 rounded-lg border bg-muted/50 p-3">
                  <Avatar className="size-10">
                    <AvatarImage src={selectedProfile.photoUrl ?? undefined} />
                    <AvatarFallback>
                      {getInitials(selectedProfile.firstName, selectedProfile.lastName)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {selectedProfile.firstName} {selectedProfile.lastName}
                    </p>
                    <p className="text-muted-foreground truncate text-xs">{fullEmail}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {getProviderIcon(provider)}
                    <span className="text-xs">{getProviderLabel(provider)}</span>
                  </div>
                  {isAdmin && (
                    <Badge variant="outline" className="ml-1 text-xs">
                      <IconShieldCheck className="mr-1 size-3" />
                      Admin
                    </Badge>
                  )}
                </div>
              )}

              <Button
                type="submit"
                className="w-full"
                disabled={isPending || !isFormReady}
              >
                {isPending ? "Creating..." : "Create Mailbox"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </CardHeader>

      {/* Table */}
      <CardContent>
        {!canCreate ? (
          <p className="text-muted-foreground text-sm">
            Add a domain and a profile first to create mailboxes.
          </p>
        ) : allMailboxes.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No mailboxes yet. Add one to get started.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Profile / Email</TableHead>
                  <TableHead>Domain</TableHead>
                  <TableHead>Provider</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-center">Instantly</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allMailboxes.map((mb) => (
                  <TableRow key={mb.id}>
                    {/* Profile + Email */}
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="size-8">
                          <AvatarImage src={mb.virtualProfile.photoUrl ?? undefined} />
                          <AvatarFallback className="text-xs">
                            {getInitials(mb.virtualProfile.firstName, mb.virtualProfile.lastName)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
                            {mb.virtualProfile.firstName} {mb.virtualProfile.lastName}
                            {mb.isAdmin && (
                              <IconShieldCheck className="text-primary ml-1 inline size-3.5" />
                            )}
                          </p>
                          <p className="text-muted-foreground truncate text-xs">
                            {mb.emailAddress}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    {/* Domain */}
                    <TableCell className="text-muted-foreground text-sm">
                      {mb.domainName}
                    </TableCell>
                    {/* Provider */}
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        {getProviderIcon(mb.provider)}
                        <span className="text-sm">{getProviderLabel(mb.provider)}</span>
                      </div>
                    </TableCell>
                    {/* Status */}
                    <TableCell>
                      <Select
                        value={mb.status}
                        onValueChange={(v) => handleStatusChange(mb.id, v)}
                      >
                        <SelectTrigger className="h-7 w-28">
                          <Badge variant={getStatusColor(mb.status)} className="text-xs">
                            {mb.status}
                          </Badge>
                        </SelectTrigger>
                        <SelectContent>
                          {MAILBOX_STATUSES.map((s) => (
                            <SelectItem key={s} value={s}>
                              {s}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    {/* Instantly */}
                    <TableCell className="text-center">
                      <Checkbox
                        checked={mb.instantlyLinked}
                        onCheckedChange={(checked) =>
                          handleInstantlyToggle(mb.id, checked === true)
                        }
                      />
                    </TableCell>
                    {/* Actions */}
                    <TableCell className="text-right">
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <IconTrash className="size-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete mailbox?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will permanently delete {mb.emailAddress}.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDelete(mb.id)}>
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
