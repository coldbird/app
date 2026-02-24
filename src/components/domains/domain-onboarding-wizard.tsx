"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { errorFallback } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  IconCircleCheck,
  IconCircleX,
  IconLoader2,
  IconCopy,
  IconArrowRight,
  IconArrowLeft,
  IconWorldWww,
  IconServer,
  IconRefresh,
} from "@tabler/icons-react";
import { toast } from "sonner";
import {
  onboardingStartAction,
  onboardingGetNameserversAction,
  onboardingCheckNameserversAction,
  onboardingFinalizeAction,
  onboardingAutoUpdateNameserversAction,
} from "@/actions/domain-onboarding.actions";
import { validateDomainExistsAction } from "@/actions/domain-validation.actions";
import type { CustomerOption } from "@/types";

// ─── Types ──────────────────────────────────────────────────────────────────

type Step = 1 | 2 | 3 | 4 | 5;

type DomainCheckStatus = "idle" | "checking" | "valid" | "invalid";

export interface ResumeDomain {
  id: string;
  name: string;
  customerId: string;
  nameserverStatus: string;
  assignedNameservers: string[];
}

interface OnboardingWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customers: CustomerOption[];
  resumeDomain?: ResumeDomain | null;
  /** When set, pre-selects and locks the customer (hides dropdown). */
  defaultCustomerId?: string;
}

// ─── Step Labels ────────────────────────────────────────────────────────────

const STEP_LABELS: Record<Step, string> = {
  1: "Select Customer & Domain",
  2: "Verifying Domain",
  3: "Nameservers",
  4: "Waiting for NS Update",
  5: "Complete",
};

// ─── Component ──────────────────────────────────────────────────────────────

export function DomainOnboardingWizard({
  open,
  onOpenChange,
  customers,
  resumeDomain,
  defaultCustomerId,
}: OnboardingWizardProps) {
  // ── State ──
  const [step, setStep] = useState<Step>(1);
  const [customerId, setCustomerId] = useState(defaultCustomerId ?? "");
  const [domainName, setDomainName] = useState("");
  const [domainCheckStatus, setDomainCheckStatus] = useState<DomainCheckStatus>("idle");
  const [domainCheckError, setDomainCheckError] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Data from server
  const [domainId, setDomainId] = useState("");
  const [nameservers, setNameservers] = useState<string[]>([]);

  // Polling
  const [pollCount, setPollCount] = useState(0);
  const [nsUpdated, setNsUpdated] = useState(false);
  const [currentNs, setCurrentNs] = useState<string[]>([]);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Auto-NS tracking
  const [autoNsProvider, setAutoNsProvider] = useState<string | null>(null);

  // Domain debounce
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Track which resume domain we've already initialised for
  const resumedIdRef = useRef<string | null>(null);

  function stopPolling() {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }

  // ── Resume: pre-populate state when resumeDomain is provided ──
  useEffect(() => {
    if (!open || !resumeDomain) return;
    /* v8 ignore next */
    if (resumedIdRef.current === resumeDomain.id) return; // already initialised

    resumedIdRef.current = resumeDomain.id;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Intentional: sync state from resumeDomain prop
    setDomainId(resumeDomain.id);
    setDomainName(resumeDomain.name);
    setCustomerId(resumeDomain.customerId);
    setError("");
    setLoading(false);

    const status = resumeDomain.nameserverStatus;

    if (status === "ACTIVE") {
      // Domain already fully onboarded or on Cloudflare — skip straight to finalize
      setStep(2);
      setNameservers(resumeDomain.assignedNameservers);
      (async () => {
        setLoading(true);
        const finalResult = await onboardingFinalizeAction(
          resumeDomain.id,
          resumeDomain.name.trim().toLowerCase(),
        );
        setLoading(false);

        if (!finalResult.success) {
          setError(finalResult.error ?? "Failed to finalize domain.");
          return;
        }

        setStep(5);
        toast.success("Domain onboarded successfully!");
      })();
    } else if (status === "NS_ASSIGNED" && resumeDomain.assignedNameservers.length > 0) {
      // Nameservers already fetched – attempt auto-NS, else fall back to manual step 3
      setNameservers(resumeDomain.assignedNameservers);
      setStep(2);
      (async () => {
        setLoading(true);
        const autoResult = await onboardingAutoUpdateNameserversAction(
          resumeDomain.name.trim().toLowerCase(),
          resumeDomain.assignedNameservers,
        );

        if (autoResult.success && autoResult.data) {
          setAutoNsProvider(autoResult.data.providerName);
          toast.success(`Nameservers auto-updated via ${autoResult.data.providerName}!`);
          setLoading(false);
          setStep(4);
          setPollCount(0);
          setNsUpdated(false);
          setCurrentNs([]);

          pollRef.current = setInterval(async () => {
            setPollCount((c) => c + 1);
            const checkResult = await onboardingCheckNameserversAction(
              resumeDomain.name.trim().toLowerCase(),
              resumeDomain.assignedNameservers,
            );
            if (checkResult.success && checkResult.data) {
              setCurrentNs(checkResult.data.currentNameservers);
              if (checkResult.data.updated) {
                setNsUpdated(true);
                stopPolling();
              }
            }
          }, 10000);
          return;
        }

        // Auto-NS not available — fall back to manual step 3
        setLoading(false);
        setStep(3);
      })();
    } else {
      // PENDING or FAILED – need to (re-)fetch nameservers via CF
      setStep(2);
      setNameservers([]);
      // Trigger CF setup automatically
      (async () => {
        setLoading(true);
        const nsResult = await onboardingGetNameserversAction(
          resumeDomain.id,
          resumeDomain.name.trim().toLowerCase(),
        );

        if (!nsResult.success || !nsResult.data) {
          setLoading(false);
          setError(nsResult.error ?? "Failed to get nameservers.");
          return;
        }

        const assignedNs = nsResult.data.nameservers;
        setNameservers(assignedNs);

        // Attempt auto-NS update before falling back to manual step 3
        const autoResult = await onboardingAutoUpdateNameserversAction(
          resumeDomain.name.trim().toLowerCase(),
          assignedNs,
        );

        if (autoResult.success && autoResult.data) {
          setAutoNsProvider(autoResult.data.providerName);
          toast.success(`Nameservers auto-updated via ${autoResult.data.providerName}!`);
          setLoading(false);
          setStep(4);
          setPollCount(0);
          setNsUpdated(false);
          setCurrentNs([]);

          pollRef.current = setInterval(async () => {
            setPollCount((c) => c + 1);
            const checkResult = await onboardingCheckNameserversAction(
              resumeDomain.name.trim().toLowerCase(),
              assignedNs,
            );
            if (checkResult.success && checkResult.data) {
              setCurrentNs(checkResult.data.currentNameservers);
              if (checkResult.data.updated) {
                setNsUpdated(true);
                stopPolling();
              }
            }
          }, 10000);
          return;
        }

        // Auto-NS not available — fall back to manual step 3
        setLoading(false);
        setStep(3);
      })();
    }
  }, [open, resumeDomain]);

  // ── Reset on close ──
  function handleOpenChange(isOpen: boolean) {
    if (!isOpen) {
      resetAll();
    }
    onOpenChange(isOpen);
  }

  function resetAll() {
    setStep(1);
    /* v8 ignore next */
    setCustomerId(defaultCustomerId ?? "");
    setDomainName("");
    setDomainCheckStatus("idle");
    setDomainCheckError("");
    setLoading(false);
    setError("");
    setDomainId("");
    setNameservers([]);
    setPollCount(0);
    setNsUpdated(false);
    setCurrentNs([]);
    setAutoNsProvider(null);
    resumedIdRef.current = null;
    stopPolling();
  }

  // ── Debounced domain validation ──
  useEffect(() => {
    if (!domainName.trim()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Intentional: reset validation on empty input
      setDomainCheckStatus("idle");
      setDomainCheckError("");
      return;
    }

    setDomainCheckStatus("checking");
    setDomainCheckError("");

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      const result = await validateDomainExistsAction(domainName);
      /* v8 ignore next */
      if (result.success && result.data?.valid) {
        setDomainCheckStatus("valid");
        setDomainCheckError("");
      } else {
        setDomainCheckStatus("invalid");
        setDomainCheckError(errorFallback(result.error, "Domain not found."));
      }
    }, 600);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [domainName]);

  // ── Cleanup polling on unmount ──
  useEffect(() => {
    return () => stopPolling();
  }, []);

  // ── Step 1 → 2: Start onboarding (validate + create DB record) ──
  async function handleStartOnboarding() {
    setLoading(true);
    setError("");

    const result = await onboardingStartAction(customerId, domainName);
    if (!result.success || !result.data) {
      setError(result.error ?? "Failed to start onboarding.");
      setLoading(false);
      return;
    }

    setDomainId(result.data.domainId);
    setStep(2);

    // Immediately proceed to get nameservers
    const nsResult = await onboardingGetNameserversAction(
      result.data.domainId,
      domainName.trim().toLowerCase(),
    );

    if (!nsResult.success || !nsResult.data) {
      setLoading(false);
      setError(nsResult.error ?? "Failed to get nameservers.");
      return;
    }

    // ── Fast-path: domain already exists on Cloudflare ──
    if (nsResult.data.alreadyOnCloudflare) {
      const { dkim, mx } = nsResult.data;
      // Domain is already on CF – skip NS assignment & polling, go straight to finalization
      toast.info(
        `Domain already on Cloudflare. DKIM: ${dkim ? "found" : "not found"}, MX: ${mx ? "found" : "not found"}. Finalizing...`,
      );

      // Finalize: add SPF, DMARC, redirect rule
      const finalResult = await onboardingFinalizeAction(
        result.data.domainId,
        domainName.trim().toLowerCase(),
      );
      setLoading(false);

      if (!finalResult.success) {
        setError(finalResult.error ?? "Failed to finalize domain.");
        return;
      }

      setStep(5);
      toast.success("Domain onboarded successfully!");
      return;
    }

    // ── Normal flow: domain NOT on Cloudflare ──
    const assignedNs = nsResult.data.nameservers;
    setNameservers(assignedNs);

    // ── Attempt auto-NS update via connected domain providers ──
    const autoNsResult = await onboardingAutoUpdateNameserversAction(
      domainName.trim().toLowerCase(),
      assignedNs,
    );

    if (autoNsResult.success && autoNsResult.data) {
      // NS auto-updated — skip step 3 (manual), go straight to step 4 (polling)
      setAutoNsProvider(autoNsResult.data.providerName);
      toast.success(`Nameservers auto-updated via ${autoNsResult.data.providerName}!`);
      setLoading(false);
      setStep(4);
      setPollCount(0);
      setNsUpdated(false);
      setCurrentNs([]);

      // Start polling for NS propagation
      pollRef.current = setInterval(async () => {
        setPollCount((c) => c + 1);
        const checkResult = await onboardingCheckNameserversAction(
          domainName.trim().toLowerCase(),
          assignedNs,
        );
        if (checkResult.success && checkResult.data) {
          setCurrentNs(checkResult.data.currentNameservers);
          if (checkResult.data.updated) {
            setNsUpdated(true);
            stopPolling();
          }
        }
      }, 10000);
      return;
    }

    // Auto-NS failed or no provider found — fall through to manual step 3
    setLoading(false);
    setStep(3);
  }

  // ── Step 3 → 4: User confirms NS updated, start polling ──
  function handleStartPolling() {
    setStep(4);
    setPollCount(0);
    setNsUpdated(false);
    setCurrentNs([]);

    pollRef.current = setInterval(async () => {
      setPollCount((c) => c + 1);

      const result = await onboardingCheckNameserversAction(
        domainName.trim().toLowerCase(),
        nameservers,
      );

      if (result.success && result.data) {
        setCurrentNs(result.data.currentNameservers);
        if (result.data.updated) {
          setNsUpdated(true);
          stopPolling();
        }
      }
    }, 10000); // Poll every 10 seconds
  }

  // ── Step 4 → 5: Finalize (re-add to Cloudflare) ──
  const handleFinalize = useCallback(async () => {
    setLoading(true);
    setError("");

    const result = await onboardingFinalizeAction(
      domainId,
      domainName.trim().toLowerCase(),
    );

    setLoading(false);

    if (!result.success) {
      setError(result.error ?? "Failed to finalize domain.");
      return;
    }

    setStep(5);
    toast.success("Domain onboarded successfully!");
  }, [domainId, domainName]);

  // Auto-finalize when NS verified
  useEffect(() => {
    if (nsUpdated && step === 4) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Intentional: auto-trigger finalization
      handleFinalize();
    }
  }, [nsUpdated, step, handleFinalize]);

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard!");
  }

  // ── Render ──
  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <IconWorldWww className="size-5" />
            Onboard Domain
          </DialogTitle>
          <DialogDescription>
            Step {step} of 5 — {STEP_LABELS[step]}
          </DialogDescription>
        </DialogHeader>

        {/* Step indicator */}
        <div className="flex gap-1">
          {([1, 2, 3, 4, 5] as Step[]).map((s) => (
            <div
              key={s}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                s <= step ? "bg-primary" : "bg-muted"
              }`}
            />
          ))}
        </div>

        {/* Error banner */}
        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
            <IconCircleX className="size-4 shrink-0" />
            {error}
          </div>
        )}

        {/* ── Step 1: Select Customer + Domain ── */}
        {step === 1 && (
          <div className="space-y-4">
            {!defaultCustomerId && (
              <div className="space-y-2">
                <Label>Customer <span className="text-destructive">*</span></Label>
                <Select value={customerId} onValueChange={setCustomerId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a customer" />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label>Domain Name <span className="text-destructive">*</span></Label>
              <div className="relative">
                <Input
                  placeholder="e.g. example.com"
                  value={domainName}
                  onChange={(e) => setDomainName(e.target.value)}
                  className={
                    domainCheckStatus === "invalid"
                      ? "border-destructive pr-9"
                      : domainCheckStatus === "valid"
                        ? "border-green-500 pr-9"
                        : ""
                  }
                />
                {domainCheckStatus === "checking" && (
                  <IconLoader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
                )}
                {domainCheckStatus === "valid" && (
                  <IconCircleCheck className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-green-500" />
                )}
                {domainCheckStatus === "invalid" && (
                  <IconCircleX className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-destructive" />
                )}
              </div>
              {domainCheckStatus === "invalid" && (
                <p className="text-sm text-destructive">{domainCheckError}</p>
              )}
              {domainCheckStatus === "valid" && (
                <p className="text-sm text-green-600">Domain exists and is reachable.</p>
              )}
            </div>

            <Button
              className="w-full"
              disabled={!customerId || domainCheckStatus !== "valid" || loading}
              onClick={handleStartOnboarding}
            >
              {loading ? (
                <>
                  <IconLoader2 className="mr-2 size-4 animate-spin" />
                  Starting...
                </>
              ) : (
                <>
                  Continue
                  <IconArrowRight className="ml-2 size-4" />
                </>
              )}
            </Button>
          </div>
        )}

        {/* ── Step 2: Verifying / Fetching NS ── */}
        {step === 2 && (
          <div className="flex flex-col items-center gap-4 py-8">
            <IconLoader2 className="text-primary size-10 animate-spin" />
            <div className="text-center">
              <p className="font-medium">Setting up with Cloudflare...</p>
              <p className="text-muted-foreground mt-1 text-sm">
                Adding domain and retrieving nameservers. This may take a moment.
              </p>
            </div>
          </div>
        )}

        {/* ── Step 3: Show Nameservers ── */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="rounded-lg border bg-muted/30 p-4">
              <div className="mb-3 flex items-center gap-2">
                <IconServer className="text-primary size-5" />
                <h3 className="font-semibold">Update Your Nameservers</h3>
              </div>
              <p className="text-muted-foreground mb-4 text-sm">
                Go to your domain registrar and replace the current nameservers with these Cloudflare nameservers:
              </p>
              <div className="space-y-2">
                {nameservers.map((ns) => (
                  <div
                    key={ns}
                    className="flex items-center justify-between rounded-md border bg-background px-3 py-2"
                  >
                    <code className="text-sm font-medium">{ns}</code>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7"
                      onClick={() => copyToClipboard(ns)}
                    >
                      <IconCopy className="size-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => {
                  copyToClipboard(nameservers.join("\n"));
                }}
              >
                <IconCopy className="mr-1.5 size-3.5" />
                Copy All
              </Button>
            </div>

            <div className="flex gap-2">
              {!resumeDomain && (
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setStep(1);
                    setError("");
                  }}
                >
                  <IconArrowLeft className="mr-2 size-4" />
                  Back
                </Button>
              )}
              <Button className="flex-1" onClick={handleStartPolling}>
                I&apos;ve Updated Nameservers
                <IconArrowRight className="ml-2 size-4" />
              </Button>
            </div>
          </div>
        )}

        {/* ── Step 4: Polling for NS propagation ── */}
        {step === 4 && (
          <div className="space-y-4">
            <div className="flex flex-col items-center gap-4 py-4">
              {nsUpdated ? (
                <IconCircleCheck className="size-10 text-green-500" />
              ) : (
                <IconRefresh className="text-primary size-10 animate-spin" />
              )}
              <div className="text-center">
                <p className="font-medium">
                  {nsUpdated
                    ? "Nameservers verified!"
                    : "Checking nameserver propagation..."}
                </p>
                <p className="text-muted-foreground mt-1 text-sm">
                  {nsUpdated
                    ? "Finalizing domain setup with Cloudflare..."
                    : `Checked ${pollCount} time${pollCount !== 1 ? "s" : ""}. DNS propagation can take up to 48 hours.`}
                </p>
                {autoNsProvider && !nsUpdated && (
                  <p className="text-muted-foreground mt-1 text-xs">
                    Nameservers were auto-updated via <span className="font-medium">{autoNsProvider}</span>.
                  </p>
                )}
              </div>
            </div>

            {/* Progress indicator */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Propagation Status</span>
                <Badge variant={nsUpdated ? "default" : "secondary"}>
                  {nsUpdated ? "Verified" : "Pending"}
                </Badge>
              </div>
              <Progress value={nsUpdated ? 100 : Math.min(pollCount * 5, 90)} />
            </div>

            {/* Expected vs Current NS */}
            <div className="space-y-3 rounded-lg border p-4">
              <div>
                <p className="text-muted-foreground mb-1 text-xs font-medium uppercase tracking-wider">
                  Expected Nameservers
                </p>
                <div className="space-y-1">
                  {nameservers.map((ns) => (
                    <div key={ns} className="flex items-center gap-2 text-sm">
                      <IconCircleCheck className="size-3.5 text-green-500" />
                      <code>{ns}</code>
                    </div>
                  ))}
                </div>
              </div>
              {currentNs.length > 0 && (
                <div>
                  <p className="text-muted-foreground mb-1 text-xs font-medium uppercase tracking-wider">
                    Current Nameservers
                  </p>
                  <div className="space-y-1">
                    {currentNs.map((ns) => {
                      const isExpected = nameservers
                        .map((n) => n.toLowerCase())
                        .includes(ns.toLowerCase());
                      return (
                        <div key={ns} className="flex items-center gap-2 text-sm">
                          {isExpected ? (
                            <IconCircleCheck className="size-3.5 text-green-500" />
                          ) : (
                            <IconCircleX className="size-3.5 text-muted-foreground" />
                          )}
                          <code>{ns}</code>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {loading && (
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <IconLoader2 className="size-4 animate-spin" />
                Finalizing with Cloudflare...
              </div>
            )}
          </div>
        )}

        {/* ── Step 5: Complete ── */}
        {step === 5 && (
          <div className="flex flex-col items-center gap-4 py-8">
            <div className="flex size-16 items-center justify-center rounded-full bg-green-500/10">
              <IconCircleCheck className="size-8 text-green-500" />
            </div>
            <div className="text-center">
              <p className="text-lg font-semibold">Domain Onboarded!</p>
              <p className="text-muted-foreground mt-1 text-sm">
                <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                  {domainName.trim().toLowerCase()}
                </code>{" "}
                has been added to Cloudflare and is ready for email configuration.
              </p>
            </div>
            <Button
              className="mt-2"
              onClick={() => {
                handleOpenChange(false);
              }}
            >
              Done
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
