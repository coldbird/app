import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import React from "react";

// ─── Global mocks ───────────────────────────────────────────────────────────

jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: jest.fn<any>(), push: jest.fn<any>() }),
}));

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));

// UI mocks
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) =>
    open !== false ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children }: any) => <div>{children}</div>,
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
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...props }: any) => <span data-testid="badge" {...props}>{children}</span>,
}));
jest.mock("@/components/ui/card", () => ({
  Card: ({ children }: any) => <div data-testid="card">{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));
jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value }: any) => <div data-testid="progress" data-value={value} />,
}));
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table>{children}</table>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableCell: ({ children }: any) => <td>{children}</td>,
  TableHead: ({ children }: any) => <th>{children}</th>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableRow: ({ children }: any) => <tr>{children}</tr>,
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value, disabled }: any) => (
    <div data-testid="select" data-value={value} data-disabled={disabled}>
      {children}
    </div>
  ),
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: () => <span />,
}));

// Icons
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

// Actions
const mockOnboardingAutoUpdate = jest.fn<any>();
const mockOnboardingCheckNS = jest.fn<any>();
const mockOnboardingFinalize = jest.fn<any>();
jest.mock("@/actions/domain-onboarding.actions", () => ({
  onboardingAutoUpdateNameserversAction: (...args: any[]) => mockOnboardingAutoUpdate(...args),
  onboardingCheckNameserversAction: (...args: any[]) => mockOnboardingCheckNS(...args),
  onboardingFinalizeAction: (...args: any[]) => mockOnboardingFinalize(...args),
}));

const mockListDnsRecords = jest.fn<any>();
const mockGetDnsEditSession = jest.fn<any>();
const mockGetSecurityLevel = jest.fn<any>();
const mockSetSecurityLevel = jest.fn<any>();
jest.mock("@/actions/dns-record.actions", () => ({
  listDnsRecordsAction: (...args: any[]) => mockListDnsRecords(...args),
  getDnsEditSessionAction: (...args: any[]) => mockGetDnsEditSession(...args),
  getSecurityLevelAction: (...args: any[]) => mockGetSecurityLevel(...args),
  setSecurityLevelAction: (...args: any[]) => mockSetSecurityLevel(...args),
}));

// Mock useServerAction
const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({ execute: mockExecute, isPending: false }),
}));

// Mock child components for DnsRecordsCard
jest.mock("@/components/domains/dns-record-table", () => ({
  DnsRecordTable: ({ records }: any) => (
    <div data-testid="dns-record-table">Records: {records?.length ?? 0}</div>
  ),
}));
jest.mock("@/components/domains/dns-record-form", () => ({
  DnsRecordForm: () => <div data-testid="dns-record-form" />,
}));
jest.mock("@/components/domains/dns-edit-unlock-dialog", () => ({
  DnsEditUnlockDialog: ({ open }: any) =>
    open ? <div data-testid="unlock-dialog" /> : null,
}));
jest.mock("@/components/domains/security-level-card", () => ({
  SecurityLevelSection: () => <div data-testid="security-level-section" />,
}));

jest.mock("@/lib/ui-constants", () => ({
  NS_STATUS_CONFIG: {
    ACTIVE: { label: "Active", bg: "bg-green-500/10" },
    NS_ASSIGNED: { label: "NS Assigned", bg: "" },
    PENDING: { label: "Pending", bg: "" },
    NS_VERIFIED: { label: "NS Verified", bg: "" },
    FAILED: { label: "Failed", bg: "" },
  },
  NS_STATUS_OPTIONS: ["ACTIVE", "NS_ASSIGNED", "PENDING", "NS_VERIFIED", "FAILED"],
  DNS_STATUS_CONFIG: {
    VERIFIED: { label: "Verified", bg: "" },
    PENDING: { label: "Pending", bg: "" },
    FAILED: { label: "Failed", bg: "" },
  },
  DNS_STATUS_OPTIONS: ["VERIFIED", "PENDING", "FAILED"],
  DNS_STATUS_VARIANT: { VERIFIED: "default", PENDING: "secondary", FAILED: "destructive" },
  SECURITY_LEVEL_CONFIG: {
    off: { label: "Off", bg: "" },
    essentially_off: { label: "Essentially Off", bg: "" },
    low: { label: "Low", bg: "" },
    medium: { label: "Medium", bg: "" },
    high: { label: "High", bg: "" },
    under_attack: { label: "Under Attack", bg: "" },
  },
}));

jest.mock("@/types/dns-record.types", () => ({
  SECURITY_LEVELS: ["off", "essentially_off", "low", "medium", "high", "under_attack"],
}));

jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

// ─── Imports ────────────────────────────────────────────────────────────────

import { DomainBulkResumeDialog } from "./domain-bulk-resume-dialog";
import { DnsRecordsCard } from "./dns-records-card";
import { DomainFilterBar } from "./domain-filter-bar";
import { DomainTable } from "./domain-table";
import { DomainSearchBar } from "./domain-search-bar";

// Need the real SecurityLevelSection to test directly
const { SecurityLevelSection: RealSecurityLevelSection } = jest.requireActual(
  "./security-level-card",
) as any;

// ─── Helpers ────────────────────────────────────────────────────────────────

function makeDomain(overrides: Record<string, unknown> = {}) {
  return {
    id: "dom-1",
    name: "example.com",
    customerId: "cust-1",
    dnsStatus: "VERIFIED",
    nameserverStatus: "ACTIVE",
    assignedNameservers: ["ns1.cloudflare.com", "ns2.cloudflare.com"],
    spfConfigured: true,
    dkimConfigured: true,
    dmarcConfigured: true,
    cloudflareZoneId: "zone-1",
    createdAt: "2026-01-01T00:00:00.000Z",
    customer: { id: "cust-1", name: "Acme Corp" },
    _count: { mailboxes: 5 },
    ...overrides,
  };
}

// ═════════════════════════════════════════════════════════════════════════════
// DomainBulkResumeDialog
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainBulkResumeDialog", () => {
  const baseProps = {
    open: true,
    onOpenChange: jest.fn<any>(),
    domains: [] as { id: string; name: string; assignedNameservers: string[] }[],
    loading: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders dialog title 'Bulk Resume Onboarding'", () => {
    render(<DomainBulkResumeDialog {...baseProps} />);
    expect(screen.getByText("Bulk Resume Onboarding")).toBeDefined();
  });

  it("shows loading state when loading prop is true", () => {
    render(<DomainBulkResumeDialog {...baseProps} loading={true} />);
    expect(screen.getByText("Loading domains...")).toBeDefined();
  });

  it("shows 'No resumable domains found.' when domains array is empty and not loading", () => {
    render(<DomainBulkResumeDialog {...baseProps} />);
    expect(screen.getByText("No resumable domains found.")).toBeDefined();
  });

  it("shows NS_ASSIGNED hint when no domains", () => {
    render(<DomainBulkResumeDialog {...baseProps} />);
    expect(screen.getByText("Only domains with NS_ASSIGNED status can be resumed.")).toBeDefined();
  });

  it("shows domain count and 'Start Resume' button when domains exist", () => {
    const domains = [
      { id: "d-1", name: "a.com", assignedNameservers: ["ns1.cf.com"] },
      { id: "d-2", name: "b.com", assignedNameservers: ["ns1.cf.com"] },
    ];
    render(<DomainBulkResumeDialog {...baseProps} domains={domains} />);
    expect(screen.getByText("Start Resume")).toBeDefined();
  });

  it("mentions number of ready domains", () => {
    const domains = [
      { id: "d-1", name: "a.com", assignedNameservers: ["ns1.cf.com"] },
    ];
    render(<DomainBulkResumeDialog {...baseProps} domains={domains} />);
    expect(screen.getByText(/Ready to resume/)).toBeDefined();
  });

  it("does not render when open is false", () => {
    render(<DomainBulkResumeDialog {...baseProps} open={false} />);
    expect(screen.queryByText("Bulk Resume Onboarding")).toBeNull();
  });

  it("starts the resume process when 'Start Resume' is clicked", async () => {
    mockOnboardingAutoUpdate.mockResolvedValue({ success: false });
    mockOnboardingCheckNS.mockResolvedValue({ success: true, data: { updated: true } });
    mockOnboardingFinalize.mockResolvedValue({ success: true });

    const domains = [
      { id: "d-1", name: "a.com", assignedNameservers: ["ns1.cf.com"] },
    ];
    render(<DomainBulkResumeDialog {...baseProps} domains={domains} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Start Resume"));
    });
    // Should show done state after processing
    await waitFor(() => {
      expect(screen.getByText("Resume Complete")).toBeDefined();
    });
  });

  it("shows 'Close & Refresh' button when done", async () => {
    mockOnboardingAutoUpdate.mockResolvedValue({ success: false });
    mockOnboardingCheckNS.mockResolvedValue({ success: true, data: { updated: false } });

    const domains = [
      { id: "d-1", name: "a.com", assignedNameservers: ["ns1.cf.com"] },
    ];
    render(<DomainBulkResumeDialog {...baseProps} domains={domains} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Start Resume"));
    });
    await waitFor(() => {
      expect(screen.getByText(/Close/)).toBeDefined();
    });
  });

  it("increments 'not ready' counter when NS not propagated", async () => {
    mockOnboardingAutoUpdate.mockResolvedValue({ success: false });
    mockOnboardingCheckNS.mockResolvedValue({ success: true, data: { updated: false } });

    const domains = [
      { id: "d-1", name: "a.com", assignedNameservers: ["ns1.cf.com"] },
    ];
    render(<DomainBulkResumeDialog {...baseProps} domains={domains} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Start Resume"));
    });
    await waitFor(() => {
      expect(screen.getByText(/1 not ready/)).toBeDefined();
    });
  });

  it("increments 'failed' counter on check error", async () => {
    mockOnboardingAutoUpdate.mockResolvedValue({ success: false });
    mockOnboardingCheckNS.mockResolvedValue({ success: false });

    const domains = [
      { id: "d-1", name: "a.com", assignedNameservers: ["ns1.cf.com"] },
    ];
    render(<DomainBulkResumeDialog {...baseProps} domains={domains} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Start Resume"));
    });
    await waitFor(() => {
      expect(screen.getByText(/1 failed/)).toBeDefined();
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DnsRecordsCard
// ═════════════════════════════════════════════════════════════════════════════

describe("DnsRecordsCard", () => {
  const baseProps = { domainId: "dom-1", domainName: "example.com" };

  beforeEach(() => {
    jest.clearAllMocks();
    mockListDnsRecords.mockResolvedValue({ success: true, data: [] });
    mockGetDnsEditSession.mockResolvedValue({ success: true, data: { active: false } });
  });

  it("renders 'DNS Records' title", async () => {
    await act(async () => {
      render(<DnsRecordsCard {...baseProps} />);
    });
    expect(screen.getByText("DNS Records")).toBeDefined();
  });

  it("shows 'Enable Editing' button when session is inactive", async () => {
    await act(async () => {
      render(<DnsRecordsCard {...baseProps} />);
    });
    expect(screen.getByText("Enable Editing")).toBeDefined();
  });

  it("fetches DNS records on mount", async () => {
    await act(async () => {
      render(<DnsRecordsCard {...baseProps} />);
    });
    expect(mockListDnsRecords).toHaveBeenCalledWith("dom-1");
  });

  it("fetches edit session on mount", async () => {
    await act(async () => {
      render(<DnsRecordsCard {...baseProps} />);
    });
    expect(mockGetDnsEditSession).toHaveBeenCalledWith("dom-1");
  });

  it("renders the DnsRecordTable child", async () => {
    await act(async () => {
      render(<DnsRecordsCard {...baseProps} />);
    });
    await waitFor(() => {
      expect(screen.getByTestId("dns-record-table")).toBeDefined();
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainFilterBar
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainFilterBar", () => {
  const defaultProps = {
    nsStatusCounts: { ACTIVE: 10, NS_ASSIGNED: 5, PENDING: 2, NS_VERIFIED: 3, FAILED: 1 } as Record<string, number>,
    dnsStatusCounts: { VERIFIED: 8, PENDING: 6, FAILED: 2 } as Record<string, number>,
    filters: { nsStatuses: [] as string[], dnsStatuses: [] as string[] },
    onFiltersChange: jest.fn<any>(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders 'NS Status' label", () => {
    render(<DomainFilterBar {...defaultProps} />);
    expect(screen.getByText("NS Status")).toBeDefined();
  });

  it("renders 'DNS Status' label", () => {
    render(<DomainFilterBar {...defaultProps} />);
    expect(screen.getByText("DNS Status")).toBeDefined();
  });

  it("shows 'All' badges with total counts", () => {
    render(<DomainFilterBar {...defaultProps} />);
    // NS All = 21, DNS All = 16
    expect(screen.getByText("All (21)")).toBeDefined();
    expect(screen.getByText("All (16)")).toBeDefined();
  });

  it("shows individual status badges with counts", () => {
    render(<DomainFilterBar {...defaultProps} />);
    expect(screen.getByText("Active (10)")).toBeDefined();
    expect(screen.getByText("Verified (8)")).toBeDefined();
  });

  it("calls onFiltersChange when NS status badge is clicked", () => {
    render(<DomainFilterBar {...defaultProps} />);
    fireEvent.click(screen.getByText("Active (10)"));
    expect(defaultProps.onFiltersChange).toHaveBeenCalledWith({
      nsStatuses: ["ACTIVE"],
      dnsStatuses: [],
    });
  });

  it("calls onFiltersChange to toggle off an active NS filter", () => {
    const props = {
      ...defaultProps,
      filters: { nsStatuses: ["ACTIVE"], dnsStatuses: [] },
    };
    render(<DomainFilterBar {...props} />);
    fireEvent.click(screen.getByText("Active (10)"));
    expect(defaultProps.onFiltersChange).toHaveBeenCalledWith({
      nsStatuses: [],
      dnsStatuses: [],
    });
  });

  it("calls onFiltersChange when DNS status badge is clicked", () => {
    render(<DomainFilterBar {...defaultProps} />);
    fireEvent.click(screen.getByText("Verified (8)"));
    expect(defaultProps.onFiltersChange).toHaveBeenCalledWith({
      nsStatuses: [],
      dnsStatuses: ["VERIFIED"],
    });
  });

  it("clears NS filters when 'All' in NS row is clicked", () => {
    const props = {
      ...defaultProps,
      filters: { nsStatuses: ["ACTIVE"], dnsStatuses: ["VERIFIED"] },
    };
    render(<DomainFilterBar {...props} />);
    fireEvent.click(screen.getByText("All (21)"));
    expect(defaultProps.onFiltersChange).toHaveBeenCalledWith({
      nsStatuses: [],
      dnsStatuses: ["VERIFIED"],
    });
  });

  it("shows 'Clear filters' button when filters are active", () => {
    const props = {
      ...defaultProps,
      filters: { nsStatuses: ["ACTIVE"], dnsStatuses: [] },
    };
    render(<DomainFilterBar {...props} />);
    expect(screen.getByText("Clear filters")).toBeDefined();
  });

  it("clears all filters when 'Clear filters' is clicked", () => {
    const props = {
      ...defaultProps,
      filters: { nsStatuses: ["ACTIVE"], dnsStatuses: ["PENDING"] },
    };
    render(<DomainFilterBar {...props} />);
    fireEvent.click(screen.getByText("Clear filters"));
    expect(defaultProps.onFiltersChange).toHaveBeenCalledWith({
      nsStatuses: [],
      dnsStatuses: [],
    });
  });

  it("does not show 'Clear filters' when no filters active", () => {
    render(<DomainFilterBar {...defaultProps} />);
    expect(screen.queryByText("Clear filters")).toBeNull();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainTable
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainTable", () => {
  const baseProps = {
    domains: [] as any[],
    verifyingId: null as string | null,
    onVerify: jest.fn<any>(),
    onResume: jest.fn<any>(),
    onDelete: jest.fn<any>(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders table column headers", () => {
    render(<DomainTable {...baseProps} />);
    expect(screen.getByText("Domain")).toBeDefined();
    expect(screen.getByText("Customer")).toBeDefined();
    expect(screen.getByText("NS Status")).toBeDefined();
    expect(screen.getByText("DNS Status")).toBeDefined();
  });

  it("renders domain name as a link", () => {
    const domains = [makeDomain()] as any[];
    render(<DomainTable {...baseProps} domains={domains} />);
    const link = screen.getByText("example.com");
    expect(link.closest("a")?.getAttribute("href")).toBe("/dashboard/domains/dom-1");
  });

  it("renders customer name as a link", () => {
    const domains = [makeDomain()] as any[];
    render(<DomainTable {...baseProps} domains={domains} />);
    const link = screen.getByText("Acme Corp");
    expect(link.closest("a")?.getAttribute("href")).toBe("/dashboard/customers/cust-1");
  });

  it("shows SPF/DKIM/DMARC checkmarks when configured", () => {
    const domains = [makeDomain()] as any[];
    render(<DomainTable {...baseProps} domains={domains} />);
    const checks = screen.getAllByText("✓");
    expect(checks.length).toBe(3); // SPF, DKIM, DMARC
  });

  it("shows dashes for unconfigured SPF/DKIM/DMARC", () => {
    const domains = [makeDomain({ spfConfigured: false, dkimConfigured: false, dmarcConfigured: false })] as any[];
    render(<DomainTable {...baseProps} domains={domains} />);
    const dashes = screen.getAllByText("—");
    expect(dashes.length).toBe(3);
  });

  it("shows mailbox count", () => {
    const domains = [makeDomain({ _count: { mailboxes: 12 } })] as any[];
    render(<DomainTable {...baseProps} domains={domains} />);
    expect(screen.getByText("12")).toBeDefined();
  });

  it("shows 'Verify DNS' button for ACTIVE domain", () => {
    const domains = [makeDomain({ nameserverStatus: "ACTIVE" })] as any[];
    render(<DomainTable {...baseProps} domains={domains} />);
    expect(screen.getByText("Verify DNS")).toBeDefined();
  });

  it("shows 'Resume' button for NS_ASSIGNED domain", () => {
    const domains = [makeDomain({ nameserverStatus: "NS_ASSIGNED" })] as any[];
    render(<DomainTable {...baseProps} domains={domains} />);
    expect(screen.getByText("Resume")).toBeDefined();
  });

  it("calls onVerify when 'Verify DNS' is clicked", () => {
    const domains = [makeDomain()] as any[];
    render(<DomainTable {...baseProps} domains={domains} />);
    fireEvent.click(screen.getByText("Verify DNS"));
    expect(baseProps.onVerify).toHaveBeenCalledWith("dom-1");
  });

  it("calls onResume when 'Resume' is clicked", () => {
    const domain = makeDomain({ nameserverStatus: "PENDING" });
    render(<DomainTable {...baseProps} domains={[domain as any]} />);
    fireEvent.click(screen.getByText("Resume"));
    expect(baseProps.onResume).toHaveBeenCalledWith(domain);
  });

  it("calls onDelete when trash icon is clicked", () => {
    const domain = makeDomain();
    render(<DomainTable {...baseProps} domains={[domain as any]} />);
    // The trash button has only an icon
    const trashIcon = screen.getByTestId("IconTrash");
    fireEvent.click(trashIcon.closest("button")!);
    expect(baseProps.onDelete).toHaveBeenCalledWith(domain);
  });

  it("shows 'Verifying...' when verifyingId matches", () => {
    const domains = [makeDomain()] as any[];
    render(<DomainTable {...baseProps} domains={domains} verifyingId="dom-1" />);
    expect(screen.getByText("Verifying...")).toBeDefined();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// SecurityLevelSection (real component)
// ═════════════════════════════════════════════════════════════════════════════

describe("SecurityLevelSection", () => {
  const baseProps = { domainId: "dom-1", editingEnabled: true };

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetSecurityLevel.mockResolvedValue({ success: true, data: { level: "medium" } });
  });

  it("renders 'Security Settings' title", async () => {
    await act(async () => {
      render(<RealSecurityLevelSection {...baseProps} />);
    });
    await waitFor(() => {
      expect(screen.getByText("Security Settings")).toBeDefined();
    });
  });

  it("shows 'Under Attack Mode' section", async () => {
    await act(async () => {
      render(<RealSecurityLevelSection {...baseProps} />);
    });
    await waitFor(() => {
      expect(screen.getByText("Under Attack Mode")).toBeDefined();
    });
  });

  it("shows 'Security Level' label", async () => {
    await act(async () => {
      render(<RealSecurityLevelSection {...baseProps} />);
    });
    await waitFor(() => {
      expect(screen.getByText("Security Level")).toBeDefined();
    });
  });

  it("fetches security level on mount", async () => {
    await act(async () => {
      render(<RealSecurityLevelSection {...baseProps} />);
    });
    expect(mockGetSecurityLevel).toHaveBeenCalledWith("dom-1");
  });

  it("shows loading text initially when level is null", () => {
    mockGetSecurityLevel.mockReturnValue(new Promise(() => {})); // never resolves
    render(<RealSecurityLevelSection {...baseProps} />);
    expect(screen.getByText("Loading security settings…")).toBeDefined();
  });

  it("shows hint to enable editing when editingEnabled is false", async () => {
    await act(async () => {
      render(<RealSecurityLevelSection domainId="dom-1" editingEnabled={false} />);
    });
    await waitFor(() => {
      expect(screen.getByText("Enable DNS editing to modify security settings.")).toBeDefined();
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainSearchBar
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainSearchBar", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders search input with placeholder", () => {
    render(<DomainSearchBar value="" onChange={jest.fn<any>()} />);
    expect(screen.getByPlaceholderText("Search domains...")).toBeDefined();
  });

  it("displays the provided value in the input", () => {
    render(<DomainSearchBar value="test.com" onChange={jest.fn<any>()} />);
    expect((screen.getByPlaceholderText("Search domains...") as HTMLInputElement).value).toBe("test.com");
  });

  it("calls onChange when typing", () => {
    const onChange = jest.fn<any>();
    render(<DomainSearchBar value="" onChange={onChange} />);
    fireEvent.change(screen.getByPlaceholderText("Search domains..."), { target: { value: "new" } });
    expect(onChange).toHaveBeenCalledWith("new");
  });

  it("shows clear button when value is non-empty", () => {
    render(<DomainSearchBar value="something" onChange={jest.fn<any>()} />);
    // IconX is rendered as clear button
    expect(screen.getByTestId("IconX")).toBeDefined();
  });

  it("does not show clear button when value is empty", () => {
    render(<DomainSearchBar value="" onChange={jest.fn<any>()} />);
    expect(screen.queryByTestId("IconX")).toBeNull();
  });

  it("calls onChange with empty string when clear is clicked", () => {
    const onChange = jest.fn<any>();
    render(<DomainSearchBar value="hello" onChange={onChange} />);
    fireEvent.click(screen.getByTestId("IconX").closest("button")!);
    expect(onChange).toHaveBeenCalledWith("");
  });
});
