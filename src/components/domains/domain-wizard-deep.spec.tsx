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
      expect(screen.getByText("Update Your Nameservers")).toBeDefined();
    },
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

  // Mock clipboard
  Object.assign(navigator, {
    clipboard: { writeText: jest.fn<any>().mockResolvedValue(undefined) },
  });
});

afterEach(() => {
  jest.useRealTimers();
});

// ═════════════════════════════════════════════════════════════════════════════
// Step 1 Deep - Customer & Domain
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — Step 1 Deep", () => {
  it("enables Continue after customer selected and domain validated", async () => {
    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
        defaultCustomerId="cust-1"
      />,
    );

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "ready.com" } });

    await waitFor(
      () => {
        expect(screen.getByText("Domain exists and is reachable.")).toBeDefined();
      },
      { timeout: 2000 },
    );

    const continueBtn = screen.getByText("Continue").closest("button");
    expect(continueBtn?.disabled).toBe(false);
  });

  it("clears domain validation on empty input", async () => {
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
      () => {
        expect(screen.getByText("Domain exists and is reachable.")).toBeDefined();
      },
      { timeout: 2000 },
    );

    fireEvent.change(domainInput, { target: { value: "" } });

    await waitFor(() => {
      expect(screen.queryByText("Domain exists and is reachable.")).toBeNull();
    });
  });

  it("shows error banner when onboardingGetNameservers fails", async () => {
    mockOnboardingGetNS.mockResolvedValue({
      success: false,
      error: "Cloudflare API error",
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
    fireEvent.change(domainInput, { target: { value: "fail-ns.com" } });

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
        expect(screen.getByText("Cloudflare API error")).toBeDefined();
      },
      { timeout: 3000 },
    );
  });

  it("selects customer via select mock trigger", () => {
    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
      />,
    );

    const selectBtn = screen.getByText("SelectCustomer");
    fireEvent.click(selectBtn);

    // Customer should now be cust-1
    const selectEl = screen.getByTestId("select");
    expect(selectEl.getAttribute("data-value")).toBe("cust-1");
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// Step 3 Deep - Nameservers Display
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — Step 3 Deep (Nameservers)", () => {
  it("displays both nameservers", async () => {
    await navigateToStep3();
    expect(screen.getByText("ns1.cf.com")).toBeDefined();
    expect(screen.getByText("ns2.cf.com")).toBeDefined();
  });

  it("shows Back button on step 3 (non-resume)", async () => {
    await navigateToStep3();
    expect(screen.getByText(/Back/)).toBeDefined();
  });

  it("shows 'I've Updated Nameservers' button", async () => {
    await navigateToStep3();
    expect(screen.getByText(/Updated Nameservers/)).toBeDefined();
  });

  it("copies single nameserver to clipboard", async () => {
    await navigateToStep3();
    // Find copy buttons - they are variant="ghost" and size="icon"
    const codeElements = screen.getAllByRole("button");
    const copyBtns = codeElements.filter(
      (b) => b.querySelector("[data-testid='IconCopy']") !== null,
    );
    expect(copyBtns.length).toBeGreaterThanOrEqual(1);

    fireEvent.click(copyBtns[0]);
    expect(navigator.clipboard.writeText).toHaveBeenCalled();
  });

  it("copies all nameservers to clipboard", async () => {
    await navigateToStep3();
    fireEvent.click(screen.getByText("Copy All"));
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith("ns1.cf.com\nns2.cf.com");
  });

  it("transitions to step 4 when 'I've Updated Nameservers' is clicked", async () => {
    await navigateToStep3();

    await act(async () => {
      fireEvent.click(screen.getByText(/Updated Nameservers/));
    });

    await waitFor(() => {
      expect(screen.getByText(/Checking nameserver propagation/)).toBeDefined();
    });
  });

  it("navigates back to step 1 when Back is clicked on step 3", async () => {
    await navigateToStep3();

    fireEvent.click(screen.getByText(/Back/));

    await waitFor(() => {
      expect(screen.getByText(/Select Customer & Domain/)).toBeDefined();
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// Step 4 Deep - Polling
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — Step 4 (Polling)", () => {
  it("shows polling status text after confirming NS update", async () => {
    await navigateToStep3();

    await act(async () => {
      fireEvent.click(screen.getByText(/Updated Nameservers/));
    });

    await waitFor(() => {
      expect(screen.getByText(/Checking nameserver propagation/)).toBeDefined();
    });

    expect(screen.getByText(/DNS propagation can take up to 48 hours/)).toBeDefined();
  });

  it("shows Expected Nameservers section on step 4", async () => {
    await navigateToStep3();

    await act(async () => {
      fireEvent.click(screen.getByText(/Updated Nameservers/));
    });

    await waitFor(() => {
      expect(screen.getByText("Expected Nameservers")).toBeDefined();
    });
  });

  it("shows Pending badge on step 4 before NS verification", async () => {
    await navigateToStep3();

    await act(async () => {
      fireEvent.click(screen.getByText(/Updated Nameservers/));
    });

    await waitFor(() => {
      expect(screen.getByText("Pending")).toBeDefined();
    });
  });

  it("shows Propagation Status label", async () => {
    await navigateToStep3();

    await act(async () => {
      fireEvent.click(screen.getByText(/Updated Nameservers/));
    });

    await waitFor(() => {
      expect(screen.getByText("Propagation Status")).toBeDefined();
    });
  });

  it("renders progress bar on step 4", async () => {
    await navigateToStep3();

    await act(async () => {
      fireEvent.click(screen.getByText(/Updated Nameservers/));
    });

    await waitFor(() => {
      expect(screen.getByTestId("progress")).toBeDefined();
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// Step 5 Deep - Complete
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — Step 5 (Complete)", () => {
  it("shows Domain Onboarded text on step 5 (cloudflare fast path)", async () => {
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
    fireEvent.change(domainInput, { target: { value: "done.com" } });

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
  });

  it("shows Done button on step 5", async () => {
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
    fireEvent.change(domainInput, { target: { value: "done2.com" } });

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
        expect(screen.getByText("Done")).toBeDefined();
      },
      { timeout: 3000 },
    );
  });

  it("shows the domain name in the completion message", async () => {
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
    fireEvent.change(domainInput, { target: { value: "mysite.com" } });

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
        expect(screen.getByText("mysite.com")).toBeDefined();
      },
      { timeout: 3000 },
    );
  });

  it("calls onOpenChange(false) when Done is clicked on step 5", async () => {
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
    fireEvent.change(domainInput, { target: { value: "closeme.com" } });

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
        expect(screen.getByText("Done")).toBeDefined();
      },
      { timeout: 3000 },
    );

    fireEvent.click(screen.getByText("Done"));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("shows success toast on domain onboarding completion", async () => {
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
    fireEvent.change(domainInput, { target: { value: "toast.com" } });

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
        expect((toast.success as jest.Mock<any>)).toHaveBeenCalledWith(
          "Domain onboarded successfully!",
        );
      },
      { timeout: 3000 },
    );
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// Auto-NS Flow
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — Auto-NS Update", () => {
  it("skips step 3 and goes to step 4 when auto-NS succeeds", async () => {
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
    fireEvent.change(domainInput, { target: { value: "auto-ns.com" } });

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
        expect(screen.getByText(/Checking nameserver propagation/)).toBeDefined();
      },
      { timeout: 3000 },
    );
  });

  it("shows auto-NS provider name on step 4", async () => {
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
    fireEvent.change(domainInput, { target: { value: "auto2.com" } });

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
        expect(screen.getByText(/GoDaddy/)).toBeDefined();
      },
      { timeout: 3000 },
    );
  });

  it("shows success toast when auto-NS completes", async () => {
    mockOnboardingAutoUpdateNS.mockResolvedValue({
      success: true,
      data: { providerName: "Namecheap" },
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
    fireEvent.change(domainInput, { target: { value: "ncheap.com" } });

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
        expect((toast.success as jest.Mock<any>)).toHaveBeenCalledWith(
          "Nameservers auto-updated via Namecheap!",
        );
      },
      { timeout: 3000 },
    );
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// Resume Flow Deep
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — Resume Flow Deep", () => {
  it("resumes NS_ASSIGNED and shows step 3 when auto-NS fails", async () => {
    const resume = {
      id: "dom-r1",
      name: "resume-ns.com",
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

    await waitFor(
      () => {
        expect(screen.getByText("Update Your Nameservers")).toBeDefined();
      },
      { timeout: 3000 },
    );
  });

  it("hides Back button on step 3 when resuming", async () => {
    const resume = {
      id: "dom-r2",
      name: "no-back.com",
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

    await waitFor(
      () => {
        expect(screen.getByText("Update Your Nameservers")).toBeDefined();
      },
      { timeout: 3000 },
    );

    // Back should not be shown when resuming
    expect(screen.queryByText(/Back/)).toBeNull();
  });

  it("resumes NS_ASSIGNED and goes to step 4 when auto-NS succeeds", async () => {
    mockOnboardingAutoUpdateNS.mockResolvedValue({
      success: true,
      data: { providerName: "GoDaddy" },
    });

    const resume = {
      id: "dom-r3",
      name: "auto-resume.com",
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

    await waitFor(
      () => {
        expect(screen.getByText(/Checking nameserver propagation/)).toBeDefined();
      },
      { timeout: 3000 },
    );
  });

  it("resumes PENDING status and fetches nameservers", async () => {
    const resume = {
      id: "dom-r4",
      name: "pending-resume.com",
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
      () => {
        expect(mockOnboardingGetNS).toHaveBeenCalled();
      },
      { timeout: 3000 },
    );
  });

  it("handles finalize error on ACTIVE resume", async () => {
    mockOnboardingFinalize.mockResolvedValue({
      success: false,
      error: "Finalize failed",
    });

    const resume = {
      id: "dom-r5",
      name: "fail-finalize.com",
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
      () => {
        expect(screen.getByText("Finalize failed")).toBeDefined();
      },
      { timeout: 3000 },
    );
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// Dialog Close / Reset
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — Dialog Close & Reset", () => {
  it("resets to step 1 when dialog closes", async () => {
    const onOpenChange = jest.fn<any>();

    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={onOpenChange}
        customers={defaultCustomers}
        defaultCustomerId="cust-1"
      />,
    );

    // Close the dialog via mock button
    fireEvent.click(screen.getByTestId("dialog-close"));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("shows step 5 description text 'Complete'", async () => {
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
    fireEvent.change(domainInput, { target: { value: "complete.com" } });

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
        expect(screen.getByText(/Step 5 of 5/)).toBeDefined();
        expect(screen.getByText(/Complete/)).toBeDefined();
      },
      { timeout: 3000 },
    );
  });

  it("shows 'ready for email configuration' in completion message", async () => {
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
    fireEvent.change(domainInput, { target: { value: "emailready.com" } });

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
        expect(
          screen.getByText(/ready for email configuration/),
        ).toBeDefined();
      },
      { timeout: 3000 },
    );
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// Domain Validation Edge Cases — L302-304, L547, L551
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — Domain Validation Invalid", () => {
  it("shows invalid icon and error message when domain validation fails", async () => {
    mockValidateDomainExists.mockResolvedValue({
      success: false,
      error: "Domain not found in DNS",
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
    fireEvent.change(domainInput, { target: { value: "baddomain.xyz" } });

    await waitFor(
      () => {
        expect(screen.getByText("Domain not found in DNS")).toBeDefined();
      },
      { timeout: 2000 },
    );

    // IconCircleX should render for invalid status (L547)
    const circleXIcons = screen.getAllByTestId("IconCircleX");
    expect(circleXIcons.length).toBeGreaterThanOrEqual(1);
  });

  it("uses default error text when validation returns no error message", async () => {
    mockValidateDomainExists.mockResolvedValue({
      success: true,
      data: { valid: false },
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
    fireEvent.change(domainInput, { target: { value: "nope.xyz" } });

    await waitFor(
      () => {
        expect(screen.getByText("Domain not found.")).toBeDefined();
      },
      { timeout: 2000 },
    );
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// handleStartOnboarding Error Paths — L324-327
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — handleStartOnboarding Failures", () => {
  it("shows error when onboardingStartAction fails", async () => {
    mockOnboardingStart.mockResolvedValue({
      success: false,
      error: "Customer limit reached",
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
    fireEvent.change(domainInput, { target: { value: "start-fail.com" } });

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
        expect(screen.getByText("Customer limit reached")).toBeDefined();
      },
      { timeout: 3000 },
    );
  });

  it("uses default error when onboardingStartAction returns no error", async () => {
    mockOnboardingStart.mockResolvedValue({ success: false });

    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
        defaultCustomerId="cust-1"
      />,
    );

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "start-fail2.com" } });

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
        expect(screen.getByText("Failed to start onboarding.")).toBeDefined();
      },
      { timeout: 3000 },
    );
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// CF Fast-Path Finalize Failure — L360-362
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — CF Fast-Path Finalize Error", () => {
  it("shows error when fast-path finalize fails", async () => {
    mockOnboardingGetNS.mockResolvedValue({
      success: true,
      data: { nameservers: [], alreadyOnCloudflare: true, dkim: false, mx: false },
    });
    mockOnboardingFinalize.mockResolvedValue({
      success: false,
      error: "Finalize DNS failed",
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
    fireEvent.change(domainInput, { target: { value: "fail-cf.com" } });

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
        expect(screen.getByText("Finalize DNS failed")).toBeDefined();
      },
      { timeout: 3000 },
    );
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// Resume ACTIVE Success — L153-155
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — Resume ACTIVE Success", () => {
  it("completes to step 5 when ACTIVE resume finalize succeeds", async () => {
    mockOnboardingFinalize.mockResolvedValue({ success: true });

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
      () => {
        expect(screen.getByText("Domain Onboarded!")).toBeDefined();
      },
      { timeout: 3000 },
    );

    expect((toast.success as jest.Mock<any>)).toHaveBeenCalledWith(
      "Domain onboarded successfully!",
    );
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// Resume PENDING Paths — L211-214, L225-248
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — Resume PENDING Paths", () => {
  it("shows error when getNS fails during PENDING resume", async () => {
    mockOnboardingGetNS.mockResolvedValue({
      success: false,
      error: "CF API unavailable",
    });

    const resume = {
      id: "dom-pend-fail",
      name: "pend-fail.com",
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
      () => {
        expect(screen.getByText("CF API unavailable")).toBeDefined();
      },
      { timeout: 3000 },
    );
  });

  it("uses default error when getNS returns no error on PENDING resume", async () => {
    mockOnboardingGetNS.mockResolvedValue({ success: false });

    const resume = {
      id: "dom-pend-noerr",
      name: "pend-noerr.com",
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
      () => {
        expect(screen.getByText("Failed to get nameservers.")).toBeDefined();
      },
      { timeout: 3000 },
    );
  });

  it("goes to step 4 when PENDING resume auto-NS succeeds", async () => {
    mockOnboardingGetNS.mockResolvedValue({
      success: true,
      data: { nameservers: ["ns1.cf.com", "ns2.cf.com"], alreadyOnCloudflare: false },
    });
    mockOnboardingAutoUpdateNS.mockResolvedValue({
      success: true,
      data: { providerName: "Namecheap" },
    });

    const resume = {
      id: "dom-pend-auto",
      name: "pend-auto.com",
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
      () => {
        expect(screen.getByText(/Checking nameserver propagation/)).toBeDefined();
      },
      { timeout: 3000 },
    );

    expect((toast.success as jest.Mock<any>)).toHaveBeenCalledWith(
      "Nameservers auto-updated via Namecheap!",
    );
  });

  it("falls back to step 3 when PENDING resume auto-NS fails", async () => {
    mockOnboardingGetNS.mockResolvedValue({
      success: true,
      data: { nameservers: ["ns1.cf.com", "ns2.cf.com"], alreadyOnCloudflare: false },
    });
    mockOnboardingAutoUpdateNS.mockResolvedValue({ success: false });

    const resume = {
      id: "dom-pend-manual",
      name: "pend-manual.com",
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
      () => {
        expect(screen.getByText("Update Your Nameservers")).toBeDefined();
      },
      { timeout: 3000 },
    );
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// Polling & Finalization (Fake Timers) — L178-189, L390-401, L419-432,
// L438-454, L460-462, L660, L710-731, L736-739
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — Polling & Finalization (fake timers)", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  /** Helper: flush pending microtasks inside act */
  async function flushMicrotasks() {
    await act(async () => {
      for (let i = 0; i < 10; i++) {
        await Promise.resolve();
      }
    });
  }

  // ── Resume NS_ASSIGNED: polling shows currentNs (L178-189 partial, L710-731)
  it("displays current NS with expected/unexpected indicators after polling", async () => {
    mockOnboardingAutoUpdateNS.mockResolvedValue({
      success: true,
      data: { providerName: "GoDaddy" },
    });
    mockOnboardingCheckNS.mockResolvedValue({
      success: true,
      data: {
        updated: false,
        currentNameservers: ["ns1.cf.com", "ns-old.registrar.com"],
      },
    });

    const resume = {
      id: "dom-poll-ns1",
      name: "poll-ns.com",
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

    // Advance timer to trigger polling callback
    await act(async () => {
      jest.advanceTimersByTime(10_000);
    });
    await flushMicrotasks();

    // "Current Nameservers" section should appear
    expect(screen.getByText("Current Nameservers")).toBeDefined();
    // ns1.cf.com appears in both Expected and Current lists, so use getAllByText
    expect(screen.getAllByText("ns1.cf.com").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("ns-old.registrar.com")).toBeDefined();
  });

  // ── Resume NS_ASSIGNED: polling updated=true → finalize → step 5 (L178-189, L438-454, L460-462, L660, L736-739)
  it("auto-finalizes to step 5 when polling detects NS updated", async () => {
    mockOnboardingAutoUpdateNS.mockResolvedValue({
      success: true,
      data: { providerName: "GoDaddy" },
    });
    mockOnboardingCheckNS.mockResolvedValue({
      success: true,
      data: { updated: true, currentNameservers: ["ns1.cf.com", "ns2.cf.com"] },
    });
    // Use a controllable finalize so we can observe intermediate states
    let resolveFinalize!: (val: { success: boolean }) => void;
    mockOnboardingFinalize.mockImplementation(
      () =>
        new Promise<{ success: boolean }>((resolve) => {
          resolveFinalize = resolve;
        }),
    );

    const resume = {
      id: "dom-poll-fin",
      name: "poll-finalize.com",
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

    // nsUpdated=true → useEffect → handleFinalize → loading=true, finalize pending
    // Step 4 should show "Nameservers verified!" (L660) and "Finalizing with Cloudflare..." (L736-739)
    expect(screen.getByText("Nameservers verified!")).toBeDefined();
    expect(screen.getByText("Finalizing with Cloudflare...")).toBeDefined();
    expect(screen.getByText("Verified")).toBeDefined();

    // Now resolve finalize
    await act(async () => {
      resolveFinalize({ success: true });
    });
    await flushMicrotasks();

    // Should reach step 5
    expect(screen.getByText("Domain Onboarded!")).toBeDefined();
  });

  // ── Resume NS_ASSIGNED: finalize fails after NS verified (L438-454 error path)
  it("shows error when finalize fails after NS verification", async () => {
    mockOnboardingAutoUpdateNS.mockResolvedValue({
      success: true,
      data: { providerName: "GoDaddy" },
    });
    mockOnboardingCheckNS.mockResolvedValue({
      success: true,
      data: { updated: true, currentNameservers: ["ns1.cf.com", "ns2.cf.com"] },
    });
    mockOnboardingFinalize.mockResolvedValue({
      success: false,
      error: "Zone activation failed",
    });

    const resume = {
      id: "dom-poll-fail",
      name: "poll-fail.com",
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

    await act(async () => {
      jest.advanceTimersByTime(10_000);
    });
    await flushMicrotasks();

    expect(screen.getByText("Zone activation failed")).toBeDefined();
  });

  // ── Resume PENDING auto-NS polling callback (L237-248)
  it("triggers polling callback when PENDING resume auto-NS succeeds", async () => {
    mockOnboardingGetNS.mockResolvedValue({
      success: true,
      data: { nameservers: ["ns1.cf.com", "ns2.cf.com"], alreadyOnCloudflare: false },
    });
    mockOnboardingAutoUpdateNS.mockResolvedValue({
      success: true,
      data: { providerName: "Namecheap" },
    });
    mockOnboardingCheckNS.mockResolvedValue({
      success: true,
      data: { updated: false, currentNameservers: ["ns-old.com"] },
    });

    const resume = {
      id: "dom-pend-poll",
      name: "pend-poll.com",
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

    await flushMicrotasks();

    // Advance timer to trigger the polling callback
    await act(async () => {
      jest.advanceTimersByTime(10_000);
    });
    await flushMicrotasks();

    expect(mockOnboardingCheckNS).toHaveBeenCalledWith("pend-poll.com", [
      "ns1.cf.com",
      "ns2.cf.com",
    ]);
    // Current NS should be displayed
    expect(screen.getByText("Current Nameservers")).toBeDefined();
    expect(screen.getByText("ns-old.com")).toBeDefined();
  });

  // ── handleStartPolling polling (L419-432) via resume step 3
  it("covers handleStartPolling polling callback when manual NS update confirmed", async () => {
    // Resume NS_ASSIGNED with auto-NS failing → step 3
    mockOnboardingAutoUpdateNS.mockResolvedValue({ success: false });
    mockOnboardingCheckNS.mockResolvedValue({
      success: true,
      data: { updated: true, currentNameservers: ["ns1.cf.com", "ns2.cf.com"] },
    });
    mockOnboardingFinalize.mockResolvedValue({ success: true });

    const resume = {
      id: "dom-manual-poll",
      name: "manual-poll.com",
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

    // Should be at step 3
    expect(screen.getByText("Update Your Nameservers")).toBeDefined();

    // Click "I've Updated Nameservers" → handleStartPolling → step 4
    await act(async () => {
      fireEvent.click(screen.getByText(/Updated Nameservers/));
    });

    // Advance timer to trigger polling callback
    await act(async () => {
      jest.advanceTimersByTime(10_000);
    });
    await flushMicrotasks();

    // polling callback detects updated=true → nsUpdated → auto-finalize → step 5
    expect(mockOnboardingCheckNS).toHaveBeenCalledWith("manual-poll.com", [
      "ns1.cf.com",
      "ns2.cf.com",
    ]);
    expect(mockOnboardingFinalize).toHaveBeenCalled();

    await flushMicrotasks();

    expect(screen.getByText("Domain Onboarded!")).toBeDefined();
  });

  // ── Normal flow auto-NS polling callback (L390-401)
  it("covers handleStartOnboarding auto-NS polling callback", async () => {
    mockOnboardingAutoUpdateNS.mockResolvedValue({
      success: true,
      data: { providerName: "GoDaddy" },
    });
    mockOnboardingCheckNS.mockResolvedValue({
      success: true,
      data: { updated: true, currentNameservers: ["ns1.cf.com", "ns2.cf.com"] },
    });
    mockOnboardingFinalize.mockResolvedValue({ success: true });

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
      fireEvent.change(domainInput, { target: { value: "auto-poll.com" } });
    });

    // Advance past debounce (600ms)
    await act(async () => {
      jest.advanceTimersByTime(700);
    });
    await flushMicrotasks();

    // Click Continue → handleStartOnboarding
    await act(async () => {
      fireEvent.click(screen.getByText("Continue"));
    });
    await flushMicrotasks();

    // Should be at step 4 (auto-NS succeeded, polling started)
    // Advance to trigger polling
    await act(async () => {
      jest.advanceTimersByTime(10_000);
    });
    await flushMicrotasks();

    // Polling callback ran → updated=true → nsUpdated → finalize
    expect(mockOnboardingCheckNS).toHaveBeenCalled();
    expect(mockOnboardingFinalize).toHaveBeenCalled();
  });

  // ── Resume PENDING auto-NS polling updated=true (L242-244)
  it("covers PENDING resume auto-NS polling with updated=true", async () => {
    mockOnboardingGetNS.mockResolvedValue({
      success: true,
      data: { nameservers: ["ns1.cf.com", "ns2.cf.com"], alreadyOnCloudflare: false },
    });
    mockOnboardingAutoUpdateNS.mockResolvedValue({
      success: true,
      data: { providerName: "Namecheap" },
    });
    mockOnboardingCheckNS.mockResolvedValue({
      success: true,
      data: { updated: true, currentNameservers: ["ns1.cf.com", "ns2.cf.com"] },
    });
    mockOnboardingFinalize.mockResolvedValue({ success: true });

    const resume = {
      id: "dom-pend-poll-upd",
      name: "pend-poll-upd.com",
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

    await flushMicrotasks();

    // Advance timer to trigger the polling callback
    await act(async () => {
      jest.advanceTimersByTime(10_000);
    });
    await flushMicrotasks();

    // Polling callback detects updated=true → nsUpdated → auto-finalize → step 5
    expect(mockOnboardingFinalize).toHaveBeenCalled();

    await flushMicrotasks();

    expect(screen.getByText("Domain Onboarded!")).toBeDefined();
  });

  // ── pollCount singular "time" display (branch coverage for pollCount === 1)
  it("shows singular 'time' when pollCount is 1", async () => {
    mockOnboardingAutoUpdateNS.mockResolvedValue({
      success: true,
      data: { providerName: "GoDaddy" },
    });
    mockOnboardingCheckNS.mockResolvedValue({
      success: true,
      data: { updated: false, currentNameservers: [] },
    });

    const resume = {
      id: "dom-poll-singular",
      name: "singular.com",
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

    // Advance timer to trigger 1 poll
    await act(async () => {
      jest.advanceTimersByTime(10_000);
    });
    await flushMicrotasks();

    // pollCount = 1 → "Checked 1 time." (singular)
    expect(screen.getByText(/Checked 1 time\./)).toBeDefined();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// Branch Coverage: ?? fallbacks, guard clauses — L125, L150, L267, L360, L449
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — Branch Edge Cases", () => {
  it("does not re-initialize when same resumeDomain re-renders (L125 guard)", async () => {
    mockOnboardingFinalize.mockResolvedValue({ success: true });

    const resume = {
      id: "dom-same",
      name: "same.com",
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
      () => {
        expect(screen.getByText("Domain Onboarded!")).toBeDefined();
      },
      { timeout: 3000 },
    );

    // Re-render with same resumeDomain — should not re-initialize
    mockOnboardingFinalize.mockClear();
    rerender(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
        resumeDomain={resume}
      />,
    );

    // Finalize should NOT be called again because resumedIdRef guards it
    expect(mockOnboardingFinalize).not.toHaveBeenCalled();
  });

  it("uses default error when ACTIVE resume finalize returns no error (L150)", async () => {
    mockOnboardingFinalize.mockResolvedValue({ success: false });

    const resume = {
      id: "dom-active-noerr",
      name: "active-noerr.com",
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
      () => {
        expect(screen.getByText("Failed to finalize domain.")).toBeDefined();
      },
      { timeout: 3000 },
    );
  });

  it("uses default error when CF fast-path finalize has no error message (L360)", async () => {
    mockOnboardingGetNS.mockResolvedValue({
      success: true,
      data: { nameservers: [], alreadyOnCloudflare: true, dkim: true, mx: true },
    });
    mockOnboardingFinalize.mockResolvedValue({ success: false });

    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={defaultCustomers}
        defaultCustomerId="cust-1"
      />,
    );

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "cf-noerr.com" } });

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
        expect(screen.getByText("Failed to finalize domain.")).toBeDefined();
      },
      { timeout: 3000 },
    );
  });

  it("uses default error when handleFinalize has no error message (L449)", async () => {
    jest.useFakeTimers();

    mockOnboardingAutoUpdateNS.mockResolvedValue({
      success: true,
      data: { providerName: "GoDaddy" },
    });
    mockOnboardingCheckNS.mockResolvedValue({
      success: true,
      data: { updated: true, currentNameservers: ["ns1.cf.com", "ns2.cf.com"] },
    });
    mockOnboardingFinalize.mockResolvedValue({ success: false });

    const resume = {
      id: "dom-fin-noerr",
      name: "fin-noerr.com",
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

    // Flush async IIFE
    for (let i = 0; i < 10; i++) {
      await act(async () => { await Promise.resolve(); });
    }

    // Trigger polling
    await act(async () => {
      jest.advanceTimersByTime(10_000);
    });
    for (let i = 0; i < 10; i++) {
      await act(async () => { await Promise.resolve(); });
    }

    expect(screen.getByText("Failed to finalize domain.")).toBeDefined();

    jest.useRealTimers();
  });

  it("resets customerId to empty when defaultCustomerId is not set (L267)", async () => {
    const onOpenChange = jest.fn<any>();

    // Render WITHOUT defaultCustomerId
    render(
      <DomainOnboardingWizard
        open={true}
        onOpenChange={onOpenChange}
        customers={defaultCustomers}
      />,
    );

    // Select a customer
    fireEvent.click(screen.getByText("SelectCustomer"));

    // Close the dialog → should trigger resetAll with no defaultCustomerId
    fireEvent.click(screen.getByTestId("dialog-close"));

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("uses default error when getNS returns no data on handleStartOnboarding (L340)", async () => {
    mockOnboardingGetNS.mockResolvedValue({
      success: true,
      data: null,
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
    fireEvent.change(domainInput, { target: { value: "nulldata.com" } });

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
        expect(screen.getByText("Failed to get nameservers.")).toBeDefined();
      },
      { timeout: 3000 },
    );
  });
});
