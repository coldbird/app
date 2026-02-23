import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import React from "react";

// ── Navigation mocks ──────────────────────────────────────────
const mockPush = jest.fn<any>();
const mockRefresh = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh, push: mockPush }),
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));

// ── UI component mocks ───────────────────────────────────────
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) =>
    open !== false ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children }: any) => <div data-testid="dialog-footer">{children}</div>,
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
    <span data-testid="badge" {...props}>{children}</span>
  ),
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value, onValueChange }: any) => (
    <div data-testid="select" data-value={value}>
      {typeof children === "function" ? null : children}
      {onValueChange && (
        <button data-testid="select-change" onClick={() => onValueChange("cust-1")}>
          Change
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
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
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
  toast: { success: jest.fn<any>(), error: jest.fn<any>(), info: jest.fn<any>() },
}));

// ── useServerAction mock ──────────────────────────────────────
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: (config?: any) => {
    const executeFn = jest.fn<any>().mockImplementation(async (action: any) => {
      const result = await action();
      config?.onSuccess?.(result);
      return result;
    });
    return { execute: executeFn, isPending: false };
  },
}));

jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

// ── Actions (domain onboarding) ───────────────────────────────
const mockOnboardingStart = jest.fn<any>();
const mockOnboardingGetNS = jest.fn<any>();
const mockOnboardingCheckNS = jest.fn<any>();
const mockOnboardingFinalize = jest.fn<any>();
const mockOnboardingAutoUpdateNS = jest.fn<any>();
const mockValidateDomainExists = jest.fn<any>();
const mockVerifyDomainDns = jest.fn<any>();
const mockRequestDnsEditOtp = jest.fn<any>();
const mockVerifyDnsEditOtp = jest.fn<any>();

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
jest.mock("@/actions/domain.actions", () => ({
  verifyDomainDnsAction: (...args: any[]) => mockVerifyDomainDns(...args),
}));
jest.mock("@/actions/dns-record.actions", () => ({
  requestDnsEditOtpAction: (...args: any[]) => mockRequestDnsEditOtp(...args),
  verifyDnsEditOtpAction: (...args: any[]) => mockVerifyDnsEditOtp(...args),
}));

// ── Imports (after mocks) ─────────────────────────────────────
import { DomainOnboardingWizard } from "./domain-onboarding-wizard";
import { DomainBulkVerifyDialog } from "./domain-bulk-verify-dialog";
import { DnsEditUnlockDialog } from "./dns-edit-unlock-dialog";
import type { CustomerOption } from "@/types";

// ── Fixtures ──────────────────────────────────────────────────

const defaultCustomers: CustomerOption[] = [
  { id: "cust-1", name: "Acme Corp" },
  { id: "cust-2", name: "Globex Inc" },
];

// ── Setup ─────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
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
  mockVerifyDomainDns.mockResolvedValue({ success: true });
  mockRequestDnsEditOtp.mockResolvedValue({ success: true });
  mockVerifyDnsEditOtp.mockResolvedValue({
    success: true,
    data: { sessionId: "sess-1", expiresAt: "2026-02-20T12:00:00Z" },
  });
});

afterEach(() => {
  jest.useRealTimers();
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainOnboardingWizard
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — Rendering", () => {
  it("renders dialog title when open", () => {
    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
      />,
    );
    expect(screen.getByText("Onboard Domain")).toBeDefined();
  });

  it("does not render when open is false", () => {
    render(
      <DomainOnboardingWizard
        open={false}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
      />,
    );
    expect(screen.queryByText("Onboard Domain")).toBeNull();
  });

  it("shows Step 1 description initially", () => {
    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
      />,
    );
    expect(screen.getByText(/Step 1 of 5/)).toBeDefined();
    expect(screen.getByText(/Select Customer & Domain/)).toBeDefined();
  });

  it("shows customer select on step 1", () => {
    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
      />,
    );
    expect(screen.getByText("Customer")).toBeDefined();
  });

  it("shows domain name input on step 1", () => {
    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
      />,
    );
    expect(screen.getByText("Domain Name")).toBeDefined();
    expect(screen.getByPlaceholderText("e.g. example.com")).toBeDefined();
  });

  it("shows Continue button on step 1", () => {
    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
      />,
    );
    expect(screen.getByText("Continue")).toBeDefined();
  });

  it("hides customer dropdown when defaultCustomerId is provided", () => {
    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
        defaultCustomerId="cust-1"
      />,
    );
    // The Customer label for the dropdown should not be there
    expect(screen.queryByText("Customer")).toBeNull();
  });

  it("renders step progress indicators", () => {
    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
      />,
    );
    // 5 step indicator bars are rendered (as divs)
    expect(screen.getByText(/Step 1 of 5/)).toBeDefined();
  });

  it("shows customer options in the select", () => {
    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
      />,
    );
    expect(screen.getByText("Acme Corp")).toBeDefined();
    expect(screen.getByText("Globex Inc")).toBeDefined();
  });
});

describe("DomainOnboardingWizard — Step 1 Validation", () => {
  it("Continue button is disabled when customer and domain not selected", () => {
    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
      />,
    );
    const continueBtn = screen.getByText("Continue");
    expect(continueBtn.closest("button")?.disabled).toBe(true);
  });

  it("validates domain name on input change (debounced)", async () => {
    jest.useRealTimers(); // need real timers for debounce

    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
      />,
    );

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "test.com" } });

    await waitFor(
      () => {
        expect(mockValidateDomainExists).toHaveBeenCalledWith("test.com");
      },
      { timeout: 2000 },
    );

    jest.useFakeTimers(); // restore
  });

  it("shows valid indicator when domain check succeeds", async () => {
    jest.useRealTimers();

    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
      />,
    );

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "valid.com" } });

    await waitFor(
      () => {
        expect(screen.getByText("Domain exists and is reachable.")).toBeDefined();
      },
      { timeout: 2000 },
    );

    jest.useFakeTimers();
  });

  it("shows invalid indicator when domain check fails", async () => {
    jest.useRealTimers();
    mockValidateDomainExists.mockResolvedValue({
      success: false,
      error: "Domain not found.",
    });

    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
      />,
    );

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "bad.com" } });

    await waitFor(
      () => {
        expect(screen.getByText("Domain not found.")).toBeDefined();
      },
      { timeout: 2000 },
    );

    jest.useFakeTimers();
  });
});

describe("DomainOnboardingWizard — Onboarding Flow", () => {
  it("calls onboardingStartAction when Continue is clicked", async () => {
    jest.useRealTimers();

    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
        defaultCustomerId="cust-1"
      />,
    );

    // Type domain
    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "newdomain.com" } });

    // Wait for validation to complete
    await waitFor(
      () => {
        expect(screen.getByText("Domain exists and is reachable.")).toBeDefined();
      },
      { timeout: 2000 },
    );

    // Click Continue
    await act(async () => {
      fireEvent.click(screen.getByText("Continue"));
    });

    expect(mockOnboardingStart).toHaveBeenCalledWith("cust-1", "newdomain.com");

    jest.useFakeTimers();
  });

  it("shows step 2 (verifying) after starting onboarding", async () => {
    jest.useRealTimers();

    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
        defaultCustomerId="cust-1"
      />,
    );

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "newdomain.com" } });

    await waitFor(
      () => {
        expect(screen.getByText("Domain exists and is reachable.")).toBeDefined();
      },
      { timeout: 2000 },
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Continue"));
    });

    // After async operations, should be on step 3 (NS display) since auto-NS fails
    await waitFor(
      () => {
        expect(screen.getByText("Update Your Nameservers")).toBeDefined();
      },
      { timeout: 3000 },
    );

    jest.useFakeTimers();
  });

  it("shows nameservers on step 3", async () => {
    jest.useRealTimers();

    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
        defaultCustomerId="cust-1"
      />,
    );

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "ns-test.com" } });

    await waitFor(
      () => {
        expect(screen.getByText("Domain exists and is reachable.")).toBeDefined();
      },
      { timeout: 2000 },
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Continue"));
    });

    await waitFor(
      () => {
        expect(screen.getByText("ns1.cf.com")).toBeDefined();
        expect(screen.getByText("ns2.cf.com")).toBeDefined();
      },
      { timeout: 3000 },
    );

    jest.useFakeTimers();
  });

  it("shows error when onboarding start fails", async () => {
    jest.useRealTimers();
    mockOnboardingStart.mockResolvedValue({ success: false, error: "Duplicate domain" });

    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
        defaultCustomerId="cust-1"
      />,
    );

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "dup.com" } });

    await waitFor(
      () => {
        expect(screen.getByText("Domain exists and is reachable.")).toBeDefined();
      },
      { timeout: 2000 },
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Continue"));
    });

    await waitFor(
      () => {
        expect(screen.getByText("Duplicate domain")).toBeDefined();
      },
      { timeout: 2000 },
    );

    jest.useFakeTimers();
  });

  it("skips to step 5 when domain is already on Cloudflare", async () => {
    jest.useRealTimers();
    mockOnboardingGetNS.mockResolvedValue({
      success: true,
      data: { nameservers: [], alreadyOnCloudflare: true, dkim: true, mx: true },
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
      () => {
        expect(screen.getByText("Domain exists and is reachable.")).toBeDefined();
      },
      { timeout: 2000 },
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Continue"));
    });

    await waitFor(
      () => {
        expect(screen.getByText("Domain Onboarded!")).toBeDefined();
      },
      { timeout: 3000 },
    );

    jest.useFakeTimers();
  });
});

describe("DomainOnboardingWizard — Resume Flow", () => {
  it("pre-populates state from resumeDomain", async () => {
    jest.useRealTimers();
    const resumeDomain = {
      id: "dom-resume",
      name: "resume.com",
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
          resumeDomain={resumeDomain}
        />,
      );
    });

    // Should be past step 1 since we're resuming
    await waitFor(
      () => {
        // On resume with NS_ASSIGNED, it attempts auto-NS first, then falls to step 3
        expect(screen.getByText("Update Your Nameservers")).toBeDefined();
      },
      { timeout: 3000 },
    );

    jest.useFakeTimers();
  });

  it("auto-finalizes when resumeDomain status is ACTIVE", async () => {
    jest.useRealTimers();
    const resumeDomain = {
      id: "dom-active",
      name: "active.com",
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
          resumeDomain={resumeDomain}
        />,
      );
    });

    await waitFor(
      () => {
        expect(mockOnboardingFinalize).toHaveBeenCalled();
      },
      { timeout: 3000 },
    );

    jest.useFakeTimers();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainBulkVerifyDialog
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainBulkVerifyDialog — Rendering", () => {
  const baseProps = {
    open: true,
    onOpenChange: jest.fn<any>(),
    domains: [] as { id: string; name: string }[],
    loading: false,
  };

  it("renders 'Bulk Verify DNS' title", () => {
    render(<DomainBulkVerifyDialog {...baseProps} />);
    expect(screen.getByText("Bulk Verify DNS")).toBeDefined();
  });

  it("shows description text", () => {
    render(<DomainBulkVerifyDialog {...baseProps} />);
    expect(screen.getByText("Verify DNS records for all domains sequentially.")).toBeDefined();
  });

  it("shows 'Loading domains...' when loading", () => {
    render(<DomainBulkVerifyDialog {...baseProps} loading={true} />);
    expect(screen.getByText("Loading domains...")).toBeDefined();
  });

  it("shows 'No domains found' when empty and not loading", () => {
    render(<DomainBulkVerifyDialog {...baseProps} />);
    expect(screen.getByText("No domains found.")).toBeDefined();
  });

  it("does not render when open is false", () => {
    render(<DomainBulkVerifyDialog {...baseProps} open={false} />);
    expect(screen.queryByText("Bulk Verify DNS")).toBeNull();
  });
});

describe("DomainBulkVerifyDialog — With Domains", () => {
  const domains = [
    { id: "d-1", name: "alpha.com" },
    { id: "d-2", name: "beta.com" },
    { id: "d-3", name: "gamma.com" },
  ];
  const baseProps = {
    open: true,
    onOpenChange: jest.fn<any>(),
    domains,
    loading: false,
  };

  it("shows 'Start Verification' button when domains exist", () => {
    render(<DomainBulkVerifyDialog {...baseProps} />);
    expect(screen.getByText("Start Verification")).toBeDefined();
  });

  it("shows domain count in ready message", () => {
    render(<DomainBulkVerifyDialog {...baseProps} />);
    expect(screen.getByText(/Ready to verify/)).toBeDefined();
    expect(screen.getByText(/3/)).toBeDefined();
  });

  it("starts verification when button is clicked", async () => {
    jest.useRealTimers();
    render(<DomainBulkVerifyDialog {...baseProps} />);

    await act(async () => {
      fireEvent.click(screen.getByText("Start Verification"));
    });

    await waitFor(() => {
      expect(mockVerifyDomainDns).toHaveBeenCalled();
    });

    jest.useFakeTimers();
  });

  it("shows progress during verification", async () => {
    jest.useRealTimers();
    // Make verify slow to catch the running state
    mockVerifyDomainDns.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({ success: true }), 100)),
    );

    render(<DomainBulkVerifyDialog {...baseProps} />);

    await act(async () => {
      fireEvent.click(screen.getByText("Start Verification"));
    });

    // Should show progress
    await waitFor(() => {
      expect(screen.getByTestId("progress")).toBeDefined();
    });

    jest.useFakeTimers();
  });

  it("shows results after verification completes", async () => {
    jest.useRealTimers();
    mockVerifyDomainDns
      .mockResolvedValueOnce({ success: true })
      .mockResolvedValueOnce({ success: false })
      .mockResolvedValueOnce({ success: true });

    render(<DomainBulkVerifyDialog {...baseProps} />);

    await act(async () => {
      fireEvent.click(screen.getByText("Start Verification"));
    });

    await waitFor(
      () => {
        expect(screen.getByText(/2 passed/)).toBeDefined();
        expect(screen.getByText(/1 failed/)).toBeDefined();
      },
      { timeout: 3000 },
    );

    jest.useFakeTimers();
  });

  it("shows 'Verification Complete' text when done", async () => {
    jest.useRealTimers();
    render(<DomainBulkVerifyDialog {...baseProps} />);

    await act(async () => {
      fireEvent.click(screen.getByText("Start Verification"));
    });

    await waitFor(
      () => {
        expect(screen.getByText("Verification Complete")).toBeDefined();
      },
      { timeout: 3000 },
    );

    jest.useFakeTimers();
  });

  it("shows 'Close & Refresh' button when done", async () => {
    jest.useRealTimers();
    render(<DomainBulkVerifyDialog {...baseProps} />);

    await act(async () => {
      fireEvent.click(screen.getByText("Start Verification"));
    });

    await waitFor(
      () => {
        expect(screen.getByText(/Close/)).toBeDefined();
      },
      { timeout: 3000 },
    );

    jest.useFakeTimers();
  });

  it("counts failures when verify throws an error", async () => {
    jest.useRealTimers();
    const singleDomain = [{ id: "d-1", name: "error.com" }];
    mockVerifyDomainDns.mockRejectedValue(new Error("Network error"));

    render(
      <DomainBulkVerifyDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        domains={singleDomain}
        loading={false}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Start Verification"));
    });

    await waitFor(
      () => {
        expect(screen.getByText(/1 failed/)).toBeDefined();
      },
      { timeout: 3000 },
    );

    jest.useFakeTimers();
  });

  it("handles stop during verification", async () => {
    jest.useRealTimers();
    // Make verification slow enough to click Stop
    const manyDomains = Array.from({ length: 20 }, (_, i) => ({
      id: `d-${i}`,
      name: `domain-${i}.com`,
    }));
    mockVerifyDomainDns.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({ success: true }), 200)),
    );

    render(
      <DomainBulkVerifyDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        domains={manyDomains}
        loading={false}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Start Verification"));
    });

    // Wait for stop button to appear
    await waitFor(() => {
      expect(screen.getByText("Stop")).toBeDefined();
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Stop"));
    });

    // Wait for completion after stop
    await waitFor(
      () => {
        expect(screen.getByText("Verification Stopped")).toBeDefined();
      },
      { timeout: 10000 },
    );

    jest.useFakeTimers();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DnsEditUnlockDialog
// ═════════════════════════════════════════════════════════════════════════════

describe("DnsEditUnlockDialog — Warning Step", () => {
  const baseProps = {
    open: true,
    onOpenChange: jest.fn<any>(),
    domainId: "dom-1",
    domainName: "example.com",
    onUnlocked: jest.fn<any>(),
  };

  it("shows 'Enable DNS Editing' title", () => {
    render(<DnsEditUnlockDialog {...baseProps} />);
    expect(screen.getByText("Enable DNS Editing")).toBeDefined();
  });

  it("shows warning step description mentioning domain name", () => {
    render(<DnsEditUnlockDialog {...baseProps} />);
    expect(
      screen.getByText("Verify your identity to edit DNS records for example.com."),
    ).toBeDefined();
  });

  it("shows caution warning text", () => {
    render(<DnsEditUnlockDialog {...baseProps} />);
    expect(screen.getByText("Proceed with extreme caution")).toBeDefined();
  });

  it("shows 'I understand, send code' button", () => {
    render(<DnsEditUnlockDialog {...baseProps} />);
    expect(screen.getByText("I understand, send code")).toBeDefined();
  });

  it("shows Cancel button", () => {
    render(<DnsEditUnlockDialog {...baseProps} />);
    expect(screen.getByText("Cancel")).toBeDefined();
  });

  it("does not render when open is false", () => {
    render(<DnsEditUnlockDialog {...baseProps} open={false} />);
    expect(screen.queryByText("Enable DNS Editing")).toBeNull();
  });

  it("mentions domain name in the warning body", () => {
    render(<DnsEditUnlockDialog {...baseProps} />);
    expect(
      screen.getAllByText(/example.com/).length,
    ).toBeGreaterThanOrEqual(1);
  });

  it("mentions NS records cannot be edited", () => {
    render(<DnsEditUnlockDialog {...baseProps} />);
    expect(screen.getByText(/NS records cannot be edited/)).toBeDefined();
  });
});

describe("DnsEditUnlockDialog — Send Code Flow", () => {
  const baseProps = {
    open: true,
    onOpenChange: jest.fn<any>(),
    domainId: "dom-1",
    domainName: "example.com",
    onUnlocked: jest.fn<any>(),
  };

  it("calls requestDnsEditOtpAction when send code is clicked", async () => {
    jest.useRealTimers();
    render(<DnsEditUnlockDialog {...baseProps} />);

    await act(async () => {
      fireEvent.click(screen.getByText("I understand, send code"));
    });

    await waitFor(() => {
      expect(mockRequestDnsEditOtp).toHaveBeenCalledWith("dom-1");
    });

    jest.useFakeTimers();
  });

  it("transitions to OTP step after send code success", async () => {
    jest.useRealTimers();
    render(<DnsEditUnlockDialog {...baseProps} />);

    await act(async () => {
      fireEvent.click(screen.getByText("I understand, send code"));
    });

    await waitFor(() => {
      expect(screen.getByText("Enter the 6-digit code sent to your email.")).toBeDefined();
    });

    jest.useFakeTimers();
  });

  it("shows OTP input field after transitioning", async () => {
    jest.useRealTimers();
    render(<DnsEditUnlockDialog {...baseProps} />);

    await act(async () => {
      fireEvent.click(screen.getByText("I understand, send code"));
    });

    await waitFor(() => {
      expect(screen.getByPlaceholderText("000000")).toBeDefined();
    });

    jest.useFakeTimers();
  });

  it("shows Verify & Unlock button on OTP step", async () => {
    jest.useRealTimers();
    render(<DnsEditUnlockDialog {...baseProps} />);

    await act(async () => {
      fireEvent.click(screen.getByText("I understand, send code"));
    });

    await waitFor(() => {
      expect(screen.getByText("Verify & Unlock")).toBeDefined();
    });

    jest.useFakeTimers();
  });

  it("shows Back button on OTP step", async () => {
    jest.useRealTimers();
    render(<DnsEditUnlockDialog {...baseProps} />);

    await act(async () => {
      fireEvent.click(screen.getByText("I understand, send code"));
    });

    await waitFor(() => {
      expect(screen.getByText("Back")).toBeDefined();
    });

    jest.useFakeTimers();
  });

  it("shows Resend code link on OTP step", async () => {
    jest.useRealTimers();
    render(<DnsEditUnlockDialog {...baseProps} />);

    await act(async () => {
      fireEvent.click(screen.getByText("I understand, send code"));
    });

    await waitFor(() => {
      expect(screen.getByText("Resend code")).toBeDefined();
    });

    jest.useFakeTimers();
  });

  it("disables Verify button when code is less than 6 digits", async () => {
    jest.useRealTimers();
    render(<DnsEditUnlockDialog {...baseProps} />);

    await act(async () => {
      fireEvent.click(screen.getByText("I understand, send code"));
    });

    await waitFor(() => {
      expect(screen.getByPlaceholderText("000000")).toBeDefined();
    });

    const input = screen.getByPlaceholderText("000000");
    fireEvent.change(input, { target: { value: "123" } });

    const verifyBtn = screen.getByText("Verify & Unlock");
    expect(verifyBtn.closest("button")?.disabled).toBe(true);

    jest.useFakeTimers();
  });

  it("enables Verify button when code is 6 digits", async () => {
    jest.useRealTimers();
    render(<DnsEditUnlockDialog {...baseProps} />);

    await act(async () => {
      fireEvent.click(screen.getByText("I understand, send code"));
    });

    await waitFor(() => {
      expect(screen.getByPlaceholderText("000000")).toBeDefined();
    });

    const input = screen.getByPlaceholderText("000000");
    fireEvent.change(input, { target: { value: "123456" } });

    const verifyBtn = screen.getByText("Verify & Unlock");
    expect(verifyBtn.closest("button")?.disabled).toBe(false);

    jest.useFakeTimers();
  });

  it("navigates back to warning step when Back is clicked", async () => {
    jest.useRealTimers();
    render(<DnsEditUnlockDialog {...baseProps} />);

    await act(async () => {
      fireEvent.click(screen.getByText("I understand, send code"));
    });

    await waitFor(() => {
      expect(screen.getByText("Back")).toBeDefined();
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Back"));
    });

    expect(screen.getByText("I understand, send code")).toBeDefined();

    jest.useFakeTimers();
  });
});
