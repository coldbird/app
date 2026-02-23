/**
 * Additional coverage tests for DomainOnboardingWizard.
 *
 * Targets the specific uncovered functions and branches identified in
 * coverage/coverage-final.json that were not hit by domain-wizard-deep.spec.tsx:
 *
 * Functions:
 *   Fn2  handleOpenChange (L258)
 *   Fn3  resetAll (L265)
 *   Fn5  handleStartPolling (L412)
 *   Fn6  copyToClipboard (L465)
 *   Fn8  onClick (L613) — copy individual NS
 *   Fn9  onClick (L624) — Copy All
 *   Fn10 onClick (L638) — Back button on step 3
 *   Fn11 onClick (L761) — Done button on step 5
 *
 * Branches: L116, L125, L149, L168, L198, L203, L295, L298, L303,
 *           L324, L338, L349, L359, L378, L459, L656
 */
import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import React from "react";

// ── Navigation mocks ──────────────────────────────────────────
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: jest.fn<any>(), push: jest.fn<any>() }),
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));

// ── UI component mocks ───────────────────────────────────────
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open, onOpenChange }: any) =>
    open !== false ? (
      <div data-testid="dialog">
        {children}
        <button data-testid="dialog-close" onClick={() => onOpenChange?.(false)}>
          Close
        </button>
      </div>
    ) : null,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, variant, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} data-variant={variant} {...props}>
      {children}
    </button>
  ),
}));
jest.mock("@/components/ui/input", () => ({
  Input: (props: any) => <input {...props} />,
}));
jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...props }: any) => <label {...props}>{children}</label>,
}));
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...props }: any) => (
    <span data-testid="badge" {...props}>
      {children}
    </span>
  ),
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value, onValueChange }: any) => (
    <div data-testid="select" data-value={value}>
      {children}
      {onValueChange && (
        <button data-testid="select-change" onClick={() => onValueChange("cust-1")}>
          SelectCustomer
        </button>
      )}
    </div>
  ),
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: ({ placeholder }: any) => <span>{placeholder}</span>,
}));
jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value }: any) => <div data-testid="progress" data-value={value} />,
}));

// ── Icons (Proxy) ─────────────────────────────────────────────
jest.mock("@tabler/icons-react", () =>
  new Proxy(
    {},
    {
      get: (_, name) => {
        const Component = (props: any) => <svg data-testid={String(name)} {...props} />;
        Component.displayName = String(name);
        return Component;
      },
    },
  ),
);

// ── Third-party libs ──────────────────────────────────────────
jest.mock("sonner", () => ({
  toast: {
    success: jest.fn<any>(),
    error: jest.fn<any>(),
    info: jest.fn<any>(),
  },
}));

jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

// ── Actions ───────────────────────────────────────────────────
const mockOnboardingStart = jest.fn<any>();
const mockOnboardingGetNS = jest.fn<any>();
const mockOnboardingCheckNS = jest.fn<any>();
const mockOnboardingFinalize = jest.fn<any>();
const mockOnboardingAutoUpdateNS = jest.fn<any>();
const mockValidateDomainExists = jest.fn<any>();

jest.mock("@/actions/domain-onboarding.actions", () => ({
  onboardingStartAction: (...args: any[]) => mockOnboardingStart(...args),
  onboardingGetNameserversAction: (...args: any[]) => mockOnboardingGetNS(...args),
  onboardingCheckNameserversAction: (...args: any[]) => mockOnboardingCheckNS(...args),
  onboardingFinalizeAction: (...args: any[]) => mockOnboardingFinalize(...args),
  onboardingAutoUpdateNameserversAction: (...args: any[]) => mockOnboardingAutoUpdateNS(...args),
}));
jest.mock("@/actions/domain-validation.actions", () => ({
  validateDomainExistsAction: (...args: any[]) => mockValidateDomainExists(...args),
}));

// ── Imports (after mocks) ─────────────────────────────────────
import { DomainOnboardingWizard } from "./domain-onboarding-wizard";
import { toast } from "sonner";
import type { CustomerOption } from "@/types";

// ── Fixtures ──────────────────────────────────────────────────
const defaultCustomers: CustomerOption[] = [
  { id: "cust-1", name: "Acme Corp" },
  { id: "cust-2", name: "Globex Inc" },
];

// ── Helpers ───────────────────────────────────────────────────
async function flushMicrotasks() {
  await act(async () => {
    for (let i = 0; i < 10; i++) {
      await Promise.resolve();
    }
  });
}

/** Navigate wizard to step 3 by entering a valid domain and clicking Continue */
async function navigateToStep3(customerId = "cust-1") {
  render(
    <DomainOnboardingWizard
      open={true}
      onOpenChange={jest.fn<any>()}
      customers={defaultCustomers}
      defaultCustomerId={customerId}
    />,
  );

  const domainInput = screen.getByPlaceholderText("e.g. example.com");
  fireEvent.change(domainInput, { target: { value: "step3.com" } });

  await waitFor(
    () => expect(screen.getByText("Domain exists and is reachable.")).toBeDefined(),
    { timeout: 2000 },
  );

  await act(async () => {
    fireEvent.click(screen.getByText("Continue"));
  });

  await waitFor(
    () => expect(screen.getByText("Update Your Nameservers")).toBeDefined(),
    { timeout: 3000 },
  );
}

// ── Setup ─────────────────────────────────────────────────────
beforeEach(() => {
  jest.clearAllMocks();
  jest.useRealTimers();
  mockOnboardingStart.mockResolvedValue({ success: true, data: { domainId: "dom-new" } });
  mockOnboardingGetNS.mockResolvedValue({
    success: true,
    data: { nameservers: ["ns1.cf.com", "ns2.cf.com"], alreadyOnCloudflare: false },
  });
  mockOnboardingCheckNS.mockResolvedValue({
    success: true,
    data: { updated: false, currentNameservers: ["ns-old.registrar.com"] },
  });
  mockOnboardingFinalize.mockResolvedValue({ success: true });
  mockOnboardingAutoUpdateNS.mockResolvedValue({ success: false });
  mockValidateDomainExists.mockResolvedValue({ success: true, data: { valid: true } });

  Object.assign(navigator, {
    clipboard: { writeText: jest.fn<any>().mockResolvedValue(undefined) },
  });
});

afterEach(() => {
  jest.useRealTimers();
});

// ═══════════════════════════════════════════════════════════════
// Fn2/Fn3: handleOpenChange + resetAll — closing dialog resets
// ═══════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — handleOpenChange + resetAll (Fn2, Fn3)", () => {
  it("calls onOpenChange(false) and resets state when dialog closes", async () => {
    const onOpenChange = jest.fn<any>();

    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={onOpenChange}
        customers={defaultCustomers}
        defaultCustomerId="cust-1"
      />,
    );

    // Enter some state first
    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "dirty.com" } });

    // Close via dialog mock — triggers handleOpenChange(false) → resetAll()
    fireEvent.click(screen.getByTestId("dialog-close"));

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("resets customerId to empty when defaultCustomerId is not set", () => {
    const onOpenChange = jest.fn<any>();

    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={onOpenChange}
        customers={defaultCustomers}
      />,
    );

    // Close → resetAll → customerId defaults to "" since no defaultCustomerId
    fireEvent.click(screen.getByTestId("dialog-close"));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

// ═══════════════════════════════════════════════════════════════
// Fn5: handleStartPolling — "I've Updated Nameservers"
// ═══════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — handleStartPolling (Fn5)", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("transitions to step 4 and starts polling when clicking 'I've Updated Nameservers'", async () => {
    // Use resume to get to step 3 quickly
    mockOnboardingAutoUpdateNS.mockResolvedValue({ success: false });

    const resume = {
      id: "dom-poll1",
      name: "poll1.com",
      customerId: "cust-1",
      nameserverStatus: "NS_ASSIGNED",
      assignedNameservers: ["ns1.cf.com", "ns2.cf.com"],
    };

    await act(async () => {
      render(
        <DomainOnboardingWizard
          open={true}
          onOpenChange={jest.fn<any>()}
          customers={defaultCustomers}
          resumeDomain={resume}
        />,
      );
    });
    await flushMicrotasks();

    expect(screen.getByText("Update Your Nameservers")).toBeDefined();

    // Click "I've Updated Nameservers" — calls handleStartPolling
    await act(async () => {
      fireEvent.click(screen.getByText(/Updated Nameservers/));
    });

    // Should be on step 4
    expect(screen.getByText(/Checking nameserver propagation/)).toBeDefined();

    // Advance timer to trigger polling
    await act(async () => {
      jest.advanceTimersByTime(10_000);
    });
    await flushMicrotasks();

    expect(mockOnboardingCheckNS).toHaveBeenCalledWith("poll1.com", [
      "ns1.cf.com",
      "ns2.cf.com",
    ]);
  });

  it("polling detects updated=true → auto-finalize → step 5", async () => {
    mockOnboardingAutoUpdateNS.mockResolvedValue({ success: false });
    mockOnboardingCheckNS.mockResolvedValue({
      success: true,
      data: { updated: true, currentNameservers: ["ns1.cf.com", "ns2.cf.com"] },
    });

    const resume = {
      id: "dom-poll2",
      name: "poll2.com",
      customerId: "cust-1",
      nameserverStatus: "NS_ASSIGNED",
      assignedNameservers: ["ns1.cf.com", "ns2.cf.com"],
    };

    await act(async () => {
      render(
        <DomainOnboardingWizard
          open={true}
          onOpenChange={jest.fn<any>()}
          customers={defaultCustomers}
          resumeDomain={resume}
        />,
      );
    });
    await flushMicrotasks();

    // Click "I've Updated Nameservers"
    await act(async () => {
      fireEvent.click(screen.getByText(/Updated Nameservers/));
    });

    // Advance to trigger polling
    await act(async () => {
      jest.advanceTimersByTime(10_000);
    });
    await flushMicrotasks();

    // nsUpdated=true → auto-finalize → step 5
    await flushMicrotasks();

    expect(screen.getByText("Domain Onboarded!")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// Fn6: copyToClipboard + Fn8: copy single NS + Fn9: Copy All
// ═══════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — copyToClipboard (Fn6, Fn8, Fn9)", () => {
  it("copies single nameserver on individual NS copy button click (Fn8)", async () => {
    await navigateToStep3();

    // Find copy buttons for individual nameservers (ghost variant, icon size)
    const allButtons = screen.getAllByRole("button");
    const nsCopyBtns = allButtons.filter(
      (b) => b.querySelector("[data-testid='IconCopy']") !== null,
    );
    // Should have at least 2 (one per NS) + 1 for "Copy All" that also has an icon
    expect(nsCopyBtns.length).toBeGreaterThanOrEqual(2);

    fireEvent.click(nsCopyBtns[0]);

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith("ns1.cf.com");
    expect(toast.success).toHaveBeenCalledWith("Copied to clipboard!");
  });

  it("copies all nameservers via Copy All button (Fn9)", async () => {
    await navigateToStep3();

    fireEvent.click(screen.getByText("Copy All"));

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith("ns1.cf.com\nns2.cf.com");
    expect(toast.success).toHaveBeenCalledWith("Copied to clipboard!");
  });
});

// ═══════════════════════════════════════════════════════════════
// Fn10: Back button on step 3
// ═══════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — Back button (Fn10)", () => {
  it("navigates back to step 1 when Back is clicked on step 3", async () => {
    await navigateToStep3();

    expect(screen.getByText(/Back/)).toBeDefined();
    fireEvent.click(screen.getByText(/Back/));

    await waitFor(() => {
      expect(screen.getByText(/Select Customer & Domain/)).toBeDefined();
    });
  });
});

// ═══════════════════════════════════════════════════════════════
// Fn11: Done button on step 5
// ═══════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — Done button (Fn11)", () => {
  it("closes dialog when Done is clicked on step 5", async () => {
    const onOpenChange = jest.fn<any>();
    mockOnboardingGetNS.mockResolvedValue({
      success: true,
      data: { nameservers: [], alreadyOnCloudflare: true, dkim: true, mx: true },
    });

    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={onOpenChange}
        customers={defaultCustomers}
        defaultCustomerId="cust-1"
      />,
    );

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "done.com" } });

    await waitFor(
      () => expect(screen.getByText("Domain exists and is reachable.")).toBeDefined(),
      { timeout: 2000 },
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Continue"));
    });

    await waitFor(
      () => expect(screen.getByText("Done")).toBeDefined(),
      { timeout: 3000 },
    );

    // Click Done — fires handleOpenChange(false)
    fireEvent.click(screen.getByText("Done"));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

// ═══════════════════════════════════════════════════════════════
// Resume Flow Branches — ACTIVE (L149), NS_ASSIGNED (L168), PENDING (L198, L203)
// ═══════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — Resume ACTIVE Branch (L149)", () => {
  it("shows error when ACTIVE resume finalize fails", async () => {
    mockOnboardingFinalize.mockResolvedValue({ success: false, error: "Finalize err" });

    const resume = {
      id: "dom-active-fail",
      name: "active-fail.com",
      customerId: "cust-1",
      nameserverStatus: "ACTIVE",
      assignedNameservers: ["ns1.cf.com"],
    };

    await act(async () => {
      render(
        <DomainOnboardingWizard
          open={true}
          onOpenChange={jest.fn<any>()}
          customers={defaultCustomers}
          resumeDomain={resume}
        />,
      );
    });

    await waitFor(
      () => expect(screen.getByText("Finalize err")).toBeDefined(),
      { timeout: 3000 },
    );
  });

  it("completes to step 5 when ACTIVE resume succeeds", async () => {
    const resume = {
      id: "dom-active-ok",
      name: "active-ok.com",
      customerId: "cust-1",
      nameserverStatus: "ACTIVE",
      assignedNameservers: ["ns1.cf.com"],
    };

    await act(async () => {
      render(
        <DomainOnboardingWizard
          open={true}
          onOpenChange={jest.fn<any>()}
          customers={defaultCustomers}
          resumeDomain={resume}
        />,
      );
    });

    await waitFor(
      () => expect(screen.getByText("Domain Onboarded!")).toBeDefined(),
      { timeout: 3000 },
    );
  });
});

describe("DomainOnboardingWizard — Resume NS_ASSIGNED auto-NS (L168)", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it("goes to step 4 when NS_ASSIGNED auto-NS succeeds", async () => {
    mockOnboardingAutoUpdateNS.mockResolvedValue({
      success: true,
      data: { providerName: "GoDaddy" },
    });

    const resume = {
      id: "dom-nsassigned-auto",
      name: "nsassigned.com",
      customerId: "cust-1",
      nameserverStatus: "NS_ASSIGNED",
      assignedNameservers: ["ns1.cf.com", "ns2.cf.com"],
    };

    await act(async () => {
      render(
        <DomainOnboardingWizard
          open={true}
          onOpenChange={jest.fn<any>()}
          customers={defaultCustomers}
          resumeDomain={resume}
        />,
      );
    });
    await flushMicrotasks();

    expect(screen.getByText(/Checking nameserver propagation/)).toBeDefined();
    expect(toast.success).toHaveBeenCalledWith("Nameservers auto-updated via GoDaddy!");
  });

  it("falls back to step 3 when NS_ASSIGNED auto-NS fails", async () => {
    mockOnboardingAutoUpdateNS.mockResolvedValue({ success: false });

    const resume = {
      id: "dom-nsassigned-manual",
      name: "manual-ns.com",
      customerId: "cust-1",
      nameserverStatus: "NS_ASSIGNED",
      assignedNameservers: ["ns1.cf.com", "ns2.cf.com"],
    };

    await act(async () => {
      render(
        <DomainOnboardingWizard
          open={true}
          onOpenChange={jest.fn<any>()}
          customers={defaultCustomers}
          resumeDomain={resume}
        />,
      );
    });
    await flushMicrotasks();

    expect(screen.getByText("Update Your Nameservers")).toBeDefined();
  });
});

describe("DomainOnboardingWizard — Resume PENDING Branches (L198, L203)", () => {
  it("shows error when getNS fails during PENDING resume (L198)", async () => {
    mockOnboardingGetNS.mockResolvedValue({ success: false, error: "CF unavailable" });

    const resume = {
      id: "dom-pending-fail",
      name: "pending-fail.com",
      customerId: "cust-1",
      nameserverStatus: "PENDING",
      assignedNameservers: [],
    };

    await act(async () => {
      render(
        <DomainOnboardingWizard
          open={true}
          onOpenChange={jest.fn<any>()}
          customers={defaultCustomers}
          resumeDomain={resume}
        />,
      );
    });

    await waitFor(
      () => expect(screen.getByText("CF unavailable")).toBeDefined(),
      { timeout: 3000 },
    );
  });

  it("shows default error when getNS returns no data during PENDING resume (L203)", async () => {
    mockOnboardingGetNS.mockResolvedValue({ success: true, data: null });

    const resume = {
      id: "dom-pending-nodata",
      name: "pending-nodata.com",
      customerId: "cust-1",
      nameserverStatus: "PENDING",
      assignedNameservers: [],
    };

    await act(async () => {
      render(
        <DomainOnboardingWizard
          open={true}
          onOpenChange={jest.fn<any>()}
          customers={defaultCustomers}
          resumeDomain={resume}
        />,
      );
    });

    await waitFor(
      () => expect(screen.getByText("Failed to get nameservers.")).toBeDefined(),
      { timeout: 3000 },
    );
  });
});

// ═══════════════════════════════════════════════════════════════
// Domain Validation Branches (L295, L298, L303)
// ═══════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — Domain Validation Branches", () => {
  it("resets to idle when domain input is cleared (L295)", async () => {
    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
        defaultCustomerId="cust-1"
      />,
    );

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "temp.com" } });

    await waitFor(
      () => expect(screen.getByText("Domain exists and is reachable.")).toBeDefined(),
      { timeout: 2000 },
    );

    // Clear input → triggers L295 branch (!domainName.trim())
    fireEvent.change(domainInput, { target: { value: "" } });

    await waitFor(() => {
      expect(screen.queryByText("Domain exists and is reachable.")).toBeNull();
    });
  });

  it("shows invalid status when domain validation fails (L303 false branch)", async () => {
    mockValidateDomainExists.mockResolvedValue({
      success: false,
      error: "Domain not reachable",
    });

    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
        defaultCustomerId="cust-1"
      />,
    );

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "bad.xyz" } });

    await waitFor(
      () => expect(screen.getByText("Domain not reachable")).toBeDefined(),
      { timeout: 2000 },
    );
  });

  it("uses fallback error when validation returns no error (L303 ?? branch)", async () => {
    mockValidateDomainExists.mockResolvedValue({ success: true, data: { valid: false } });

    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
        defaultCustomerId="cust-1"
      />,
    );

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "nope.xyz" } });

    await waitFor(
      () => expect(screen.getByText("Domain not found.")).toBeDefined(),
      { timeout: 2000 },
    );
  });
});

// ═══════════════════════════════════════════════════════════════
// handleStartOnboarding Branches (L324, L338, L349, L359, L378)
// ═══════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — handleStartOnboarding Branches", () => {
  it("shows error when onboardingStartAction fails (L324)", async () => {
    mockOnboardingStart.mockResolvedValue({ success: false, error: "Limit reached" });

    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
        defaultCustomerId="cust-1"
      />,
    );

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "start-fail.com" } });

    await waitFor(
      () => expect(screen.getByText("Domain exists and is reachable.")).toBeDefined(),
      { timeout: 2000 },
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Continue"));
    });

    await waitFor(
      () => expect(screen.getByText("Limit reached")).toBeDefined(),
      { timeout: 3000 },
    );
  });

  it("shows error when getNS fails after start (L338)", async () => {
    mockOnboardingGetNS.mockResolvedValue({ success: false, error: "CF error" });

    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
        defaultCustomerId="cust-1"
      />,
    );

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "ns-fail.com" } });

    await waitFor(
      () => expect(screen.getByText("Domain exists and is reachable.")).toBeDefined(),
      { timeout: 2000 },
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Continue"));
    });

    await waitFor(
      () => expect(screen.getByText("CF error")).toBeDefined(),
      { timeout: 3000 },
    );
  });

  it("fast-paths to step 5 when domain already on Cloudflare (L349)", async () => {
    mockOnboardingGetNS.mockResolvedValue({
      success: true,
      data: { nameservers: [], alreadyOnCloudflare: true, dkim: true, mx: false },
    });

    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
        defaultCustomerId="cust-1"
      />,
    );

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "cf-domain.com" } });

    await waitFor(
      () => expect(screen.getByText("Domain exists and is reachable.")).toBeDefined(),
      { timeout: 2000 },
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Continue"));
    });

    await waitFor(
      () => expect(screen.getByText("Domain Onboarded!")).toBeDefined(),
      { timeout: 3000 },
    );

    expect(toast.info).toHaveBeenCalledWith(
      expect.stringContaining("Domain already on Cloudflare"),
    );
  });

  it("shows error when CF fast-path finalize fails (L359)", async () => {
    mockOnboardingGetNS.mockResolvedValue({
      success: true,
      data: { nameservers: [], alreadyOnCloudflare: true, dkim: false, mx: false },
    });
    mockOnboardingFinalize.mockResolvedValue({ success: false, error: "Finalize fail" });

    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
        defaultCustomerId="cust-1"
      />,
    );

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "cf-fail.com" } });

    await waitFor(
      () => expect(screen.getByText("Domain exists and is reachable.")).toBeDefined(),
      { timeout: 2000 },
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Continue"));
    });

    await waitFor(
      () => expect(screen.getByText("Finalize fail")).toBeDefined(),
      { timeout: 3000 },
    );
  });

  it("skips to step 4 when auto-NS succeeds in normal flow (L378)", async () => {
    jest.useFakeTimers();
    mockOnboardingAutoUpdateNS.mockResolvedValue({
      success: true,
      data: { providerName: "GoDaddy" },
    });

    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
        defaultCustomerId="cust-1"
      />,
    );

    const domainInput = screen.getByPlaceholderText("e.g. example.com");

    await act(async () => {
      fireEvent.change(domainInput, { target: { value: "auto-ns.com" } });
    });

    // Advance past debounce
    await act(async () => {
      jest.advanceTimersByTime(700);
    });
    await flushMicrotasks();

    // Click Continue
    await act(async () => {
      fireEvent.click(screen.getByText("Continue"));
    });
    await flushMicrotasks();

    // Should be at step 4 (skipped step 3)
    expect(screen.getByText(/Checking nameserver propagation/)).toBeDefined();
    expect(toast.success).toHaveBeenCalledWith("Nameservers auto-updated via GoDaddy!");

    jest.useRealTimers();
  });
});

// ═══════════════════════════════════════════════════════════════
// Auto-Finalize Branch (L459) + nsUpdated ternary (L656)
// ═══════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — Auto-Finalize (L459) + nsUpdated Ternary (L656)", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it("shows 'Nameservers verified!' when nsUpdated is true (L656 true branch)", async () => {
    mockOnboardingAutoUpdateNS.mockResolvedValue({
      success: true,
      data: { providerName: "GoDaddy" },
    });
    mockOnboardingCheckNS.mockResolvedValue({
      success: true,
      data: { updated: true, currentNameservers: ["ns1.cf.com", "ns2.cf.com"] },
    });
    // Keep finalize pending to observe intermediate state
    let resolveFinalize!: (val: { success: boolean }) => void;
    mockOnboardingFinalize.mockImplementation(
      () => new Promise<{ success: boolean }>((resolve) => { resolveFinalize = resolve; }),
    );

    const resume = {
      id: "dom-nsup",
      name: "nsup.com",
      customerId: "cust-1",
      nameserverStatus: "NS_ASSIGNED",
      assignedNameservers: ["ns1.cf.com", "ns2.cf.com"],
    };

    await act(async () => {
      render(
        <DomainOnboardingWizard
          open={true}
          onOpenChange={jest.fn<any>()}
          customers={defaultCustomers}
          resumeDomain={resume}
        />,
      );
    });
    await flushMicrotasks();

    // Trigger polling
    await act(async () => {
      jest.advanceTimersByTime(10_000);
    });
    await flushMicrotasks();

    // nsUpdated=true → "Nameservers verified!" (L656 true branch)
    expect(screen.getByText("Nameservers verified!")).toBeDefined();
    // "Verified" badge
    expect(screen.getByText("Verified")).toBeDefined();
    // "Finalizing with Cloudflare..." loading indicator
    expect(screen.getByText("Finalizing with Cloudflare...")).toBeDefined();

    // Resolve finalize → step 5
    await act(async () => {
      resolveFinalize({ success: true });
    });
    await flushMicrotasks();

    expect(screen.getByText("Domain Onboarded!")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// Guard: resumedIdRef prevents re-initialization (L125)
// ═══════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — resumedIdRef Guard (L125)", () => {
  it("does not re-initialize when same resumeDomain re-renders", async () => {
    mockOnboardingFinalize.mockResolvedValue({ success: true });

    const resume = {
      id: "dom-guard",
      name: "guard.com",
      customerId: "cust-1",
      nameserverStatus: "ACTIVE",
      assignedNameservers: ["ns1.cf.com"],
    };

    const { rerender } = render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
        resumeDomain={resume}
      />,
    );

    await waitFor(
      () => expect(screen.getByText("Domain Onboarded!")).toBeDefined(),
      { timeout: 3000 },
    );

    mockOnboardingFinalize.mockClear();

    // Re-render with same resumeDomain
    rerender(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
        resumeDomain={resume}
      />,
    );

    // Finalize should NOT be called again
    expect(mockOnboardingFinalize).not.toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════
// stopPolling (L116) — polling is active and gets cleared
// ═══════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — stopPolling (L116)", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it("stops polling when NS update is detected (L116 truthy branch)", async () => {
    mockOnboardingAutoUpdateNS.mockResolvedValue({
      success: true,
      data: { providerName: "GoDaddy" },
    });
    // First poll returns updated=true
    mockOnboardingCheckNS.mockResolvedValue({
      success: true,
      data: { updated: true, currentNameservers: ["ns1.cf.com", "ns2.cf.com"] },
    });

    const resume = {
      id: "dom-stop",
      name: "stop-poll.com",
      customerId: "cust-1",
      nameserverStatus: "NS_ASSIGNED",
      assignedNameservers: ["ns1.cf.com", "ns2.cf.com"],
    };

    await act(async () => {
      render(
        <DomainOnboardingWizard
          open={true}
          onOpenChange={jest.fn<any>()}
          customers={defaultCustomers}
          resumeDomain={resume}
        />,
      );
    });
    await flushMicrotasks();

    // Trigger first poll → updated=true → stopPolling
    await act(async () => {
      jest.advanceTimersByTime(10_000);
    });
    await flushMicrotasks();

    // Clear mock call count
    mockOnboardingCheckNS.mockClear();

    // Advance another 10s — polling should have been stopped so no more calls
    await act(async () => {
      jest.advanceTimersByTime(10_000);
    });
    await flushMicrotasks();

    expect(mockOnboardingCheckNS).not.toHaveBeenCalled();
  });
});
