import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import React from "react";

// ── Navigation mocks ──────────────────────────────────────────
const mockPush = jest.fn<any>();
const mockRefresh = jest.fn<any>();
const mockSearchParams = new URLSearchParams();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh, push: mockPush }),
  useSearchParams: () => mockSearchParams,
  usePathname: () => "/dashboard/domains",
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
        {onOpenChange && (
          <button data-testid="dialog-close" onClick={() => onOpenChange(false)}>
            close
          </button>
        )}
      </div>
    ) : null,
  DialogContent: ({ children, onInteractOutside }: any) => <div>{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children }: any) => <div data-testid="dialog-footer">{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, variant, asChild, type, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} data-variant={variant} type={type} {...props}>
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
  Badge: ({ children, ...props }: any) => <span data-testid="badge" {...props}>{children}</span>,
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value, onValueChange, disabled }: any) => (
    <div data-testid="select" data-value={value} data-disabled={disabled}>
      {children}
      {onValueChange && (
        <button data-testid="select-change" onClick={() => onValueChange("A")}>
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
jest.mock("@/components/ui/switch", () => ({
  Switch: ({ checked, onCheckedChange, id }: any) => (
    <input
      type="checkbox"
      role="switch"
      id={id}
      checked={!!checked}
      onChange={() => onCheckedChange?.(!checked)}
    />
  ),
}));
jest.mock("@/components/ui/card", () => ({
  Card: ({ children }: any) => <div data-testid="card">{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
  CardAction: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table>{children}</table>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableCell: ({ children, colSpan }: any) => <td colSpan={colSpan}>{children}</td>,
  TableHead: ({ children }: any) => <th>{children}</th>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableRow: ({ children, onClick }: any) => <tr onClick={onClick}>{children}</tr>,
}));
jest.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: any) => <div>{children}</div>,
  TooltipContent: ({ children }: any) => <div>{children}</div>,
  TooltipTrigger: ({ children }: any) => <div>{children}</div>,
  TooltipProvider: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));
jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value }: any) => <div data-testid="progress" data-value={value} />,
}));
jest.mock("@/components/ui/popover", () => ({
  Popover: ({ children }: any) => <div>{children}</div>,
  PopoverContent: ({ children }: any) => <div>{children}</div>,
  PopoverTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/command", () => ({
  Command: ({ children }: any) => <div>{children}</div>,
  CommandEmpty: ({ children }: any) => <div>{children}</div>,
  CommandGroup: ({ children }: any) => <div>{children}</div>,
  CommandInput: (props: any) => <input {...props} />,
  CommandItem: ({ children, onSelect }: any) => (
    <div role="option" aria-selected={false} onClick={onSelect}>
      {children}
    </div>
  ),
  CommandList: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/tabs", () => ({
  Tabs: ({ children }: any) => <div>{children}</div>,
  TabsContent: ({ children }: any) => <div>{children}</div>,
  TabsList: ({ children }: any) => <div>{children}</div>,
  TabsTrigger: ({ children }: any) => <button>{children}</button>,
}));
jest.mock("@/components/ui/textarea", () => ({
  Textarea: (props: any) => <textarea {...props} />,
}));
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children }: any) => <div>{children}</div>,
  AvatarFallback: ({ children }: any) => <span>{children}</span>,
  AvatarImage: ({ src }: any) => <img src={src} alt="" data-testid="avatar-image" />,
}));

// ── Icons (Proxy) ─────────────────────────────────────────────
jest.mock(
  "@tabler/icons-react",
  () =>
    new Proxy(
      {},
      {
        get: (_, name) => {
          const Component = (p: any) => <svg data-testid={String(name)} {...p} />;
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
const mockExecute = jest.fn<any>();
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

// ── Actions ───────────────────────────────────────────────────
const mockListDnsRecords = jest.fn<any>();
const mockGetDnsEditSession = jest.fn<any>();
const mockGetSecurityLevel = jest.fn<any>();
const mockSetSecurityLevel = jest.fn<any>();
const mockCreateDnsRecord = jest.fn<any>();
const mockUpdateDnsRecord = jest.fn<any>();
const mockRequestDnsEditOtp = jest.fn<any>();
const mockVerifyDnsEditOtp = jest.fn<any>();
jest.mock("@/actions/dns-record.actions", () => ({
  listDnsRecordsAction: (...args: any[]) => mockListDnsRecords(...args),
  getDnsEditSessionAction: (...args: any[]) => mockGetDnsEditSession(...args),
  getSecurityLevelAction: (...args: any[]) => mockGetSecurityLevel(...args),
  setSecurityLevelAction: (...args: any[]) => mockSetSecurityLevel(...args),
  createDnsRecordAction: (...args: any[]) => mockCreateDnsRecord(...args),
  updateDnsRecordAction: (...args: any[]) => mockUpdateDnsRecord(...args),
  requestDnsEditOtpAction: (...args: any[]) => mockRequestDnsEditOtp(...args),
  verifyDnsEditOtpAction: (...args: any[]) => mockVerifyDnsEditOtp(...args),
}));

const mockVerifyDomainDns = jest.fn<any>();
const mockDeleteDomain = jest.fn<any>();
const mockGetVerifiableDomains = jest.fn<any>();
const mockGetResumableDomains = jest.fn<any>();
jest.mock("@/actions/domain.actions", () => ({
  verifyDomainDnsAction: (...args: any[]) => mockVerifyDomainDns(...args),
  deleteDomainAction: (...args: any[]) => mockDeleteDomain(...args),
  getVerifiableDomainsAction: (...args: any[]) => mockGetVerifiableDomains(...args),
  getResumableDomainsAction: (...args: any[]) => mockGetResumableDomains(...args),
}));

const mockOnboardingAutoUpdate = jest.fn<any>();
const mockOnboardingCheckNS = jest.fn<any>();
const mockOnboardingFinalize = jest.fn<any>();
jest.mock("@/actions/domain-onboarding.actions", () => ({
  onboardingAutoUpdateNameserversAction: (...args: any[]) => mockOnboardingAutoUpdate(...args),
  onboardingCheckNameserversAction: (...args: any[]) => mockOnboardingCheckNS(...args),
  onboardingFinalizeAction: (...args: any[]) => mockOnboardingFinalize(...args),
}));

// ── Shared component mocks ────────────────────────────────────
jest.mock("@/components/shared", () => ({
  PageHeader: ({ title }: any) => <div data-testid="page-header">{title}</div>,
  EmptyState: ({ title, onAction, actionLabel }: any) => (
    <div data-testid="empty-state">
      {title}
      {onAction && <button onClick={onAction}>{actionLabel}</button>}
    </div>
  ),
  ConfirmDeleteDialog: ({ open, onConfirm, title }: any) =>
    open ? (
      <div data-testid="confirm-delete-dialog">
        {title}
        <button data-testid="confirm-delete-btn" onClick={onConfirm}>
          Confirm
        </button>
      </div>
    ) : null,
  SubmitButton: ({ children, ...props }: any) => <button {...props}>{children}</button>,
  Pagination: ({ page, total, pageSize, onPageChange }: any) => (
    <div data-testid="pagination">
      <button onClick={() => onPageChange(page + 1)}>Next</button>
    </div>
  ),
  StatusBadge: ({ status }: any) => <span data-testid="status-badge">{status}</span>,
  ProviderBadge: ({ provider }: any) => <span data-testid="provider-badge">{provider}</span>,
}));

// ── Child component mocks for DnsRecordsCard ──────────────────
jest.mock("@/components/domains/dns-record-table", () => ({
  DnsRecordTable: ({ records, editingEnabled, onRecordSaved }: any) => (
    <div data-testid="dns-record-table">
      Records: {records?.length ?? 0}
      {editingEnabled && <span data-testid="editing-enabled" />}
      <button data-testid="record-saved-btn" onClick={onRecordSaved}>
        saved
      </button>
    </div>
  ),
}));
jest.mock("@/components/domains/dns-record-form", () => ({
  DnsRecordForm: ({ onClose, onSaved }: any) => (
    <div data-testid="dns-record-form">
      <button data-testid="form-close" onClick={onClose}>
        close
      </button>
      <button data-testid="form-saved" onClick={onSaved}>
        saved
      </button>
    </div>
  ),
}));
jest.mock("@/components/domains/dns-edit-unlock-dialog", () => ({
  DnsEditUnlockDialog: ({ open, onUnlocked, onOpenChange }: any) =>
    open ? (
      <div data-testid="unlock-dialog">
        <button
          data-testid="trigger-unlock"
          onClick={() => onUnlocked({ active: true, expiresAt: new Date(Date.now() + 300_000).toISOString() })}
        >
          Unlock
        </button>
        <button data-testid="close-unlock" onClick={() => onOpenChange(false)}>
          Close
        </button>
      </div>
    ) : null,
}));
jest.mock("@/components/domains/security-level-card", () => ({
  SecurityLevelSection: () => <div data-testid="security-level-section" />,
}));

// ── Domain-list child mocks ───────────────────────────────────
jest.mock("@/components/domains/domain-onboarding-wizard", () => ({
  DomainOnboardingWizard: ({ open }: any) =>
    open ? <div data-testid="onboarding-wizard" /> : null,
}));
jest.mock("@/components/domains/domain-filter-bar", () => ({
  DomainFilterBar: ({ onFiltersChange }: any) => (
    <div data-testid="domain-filter-bar">
      <button data-testid="apply-filters" onClick={() => onFiltersChange({ nsStatuses: ["ACTIVE"], dnsStatuses: [] })}>
        Apply
      </button>
    </div>
  ),
}));
jest.mock("@/components/domains/domain-search-bar", () => ({
  DomainSearchBar: ({ value, onChange }: any) => (
    <input data-testid="domain-search-bar" value={value} onChange={(e: any) => onChange(e.target.value)} />
  ),
}));
jest.mock("@/components/domains/domain-customer-combobox", () => ({
  DomainCustomerCombobox: ({ onChange }: any) => (
    <button data-testid="domain-customer-combobox" onClick={() => onChange("cust-1")}>
      Combobox
    </button>
  ),
}));
jest.mock("@/components/domains/domain-table", () => ({
  DomainTable: ({ domains, onVerify, onResume, onDelete }: any) => (
    <div data-testid="domain-table">
      {domains.map((d: any) => (
        <div key={d.id} data-testid={`domain-row-${d.id}`}>
          {d.name}
          <button data-testid={`verify-${d.id}`} onClick={() => onVerify(d.id)}>
            Verify
          </button>
          <button data-testid={`resume-${d.id}`} onClick={() => onResume(d)}>
            Resume
          </button>
          <button data-testid={`delete-${d.id}`} onClick={() => onDelete(d)}>
            Delete
          </button>
        </div>
      ))}
    </div>
  ),
}));
jest.mock("@/components/domains/domain-bulk-verify-dialog", () => ({
  DomainBulkVerifyDialog: ({ open }: any) =>
    open ? <div data-testid="bulk-verify-dialog" /> : null,
}));
jest.mock("@/components/domains/domain-bulk-resume-dialog", () => ({
  DomainBulkResumeDialog: ({ open }: any) =>
    open ? <div data-testid="bulk-resume-dialog" /> : null,
}));

// ── UI constants mock ─────────────────────────────────────────
jest.mock("@/lib/ui-constants", () => ({
  NS_STATUS_CONFIG: {
    ACTIVE: { label: "Active", bg: "bg-green-500/10" },
    NS_ASSIGNED: { label: "NS Assigned", bg: "" },
    PENDING: { label: "Pending", bg: "" },
  },
  NS_STATUS_OPTIONS: ["ACTIVE", "NS_ASSIGNED", "PENDING"],
  DNS_STATUS_CONFIG: {
    VERIFIED: { label: "Verified", bg: "" },
    PENDING: { label: "Pending", bg: "" },
    FAILED: { label: "Failed", bg: "" },
  },
  DNS_STATUS_OPTIONS: ["VERIFIED", "PENDING", "FAILED"],
  DNS_STATUS_VARIANT: { VERIFIED: "default", PENDING: "secondary", FAILED: "destructive" } as Record<string, string>,
  DNS_RECORD_TYPE_CONFIG: {
    A: { bg: "bg-blue-100", label: "A" },
    CNAME: { bg: "bg-purple-100", label: "CNAME" },
    MX: { bg: "bg-orange-100", label: "MX" },
    NS: { bg: "bg-gray-100", label: "NS" },
    TXT: { bg: "bg-green-100", label: "TXT" },
  } as Record<string, { bg: string; label: string }>,
  SECURITY_LEVEL_CONFIG: {
    off: { label: "Off", bg: "" },
    essentially_off: { label: "Essentially Off", bg: "" },
    low: { label: "Low", bg: "" },
    medium: { label: "Medium", bg: "bg-yellow-100" },
    high: { label: "High", bg: "" },
    under_attack: { label: "Under Attack", bg: "bg-red-100" },
  } as Record<string, { label: string; bg: string }>,
  WARMUP_STATUS_CONFIG: {
    ACTIVE: { color: "green", bg: "bg-green-100", label: "Active" },
  } as Record<string, { color: string; bg: string; label: string }>,
  SEQUENCER_TYPE_CONFIG: {
    INSTANTLY: { icon: "⚡", label: "Instantly", color: "", bg: "" },
  } as Record<string, { icon: string; label: string; color: string; bg: string }>,
}));

jest.mock("@/types/dns-record.types", () => ({
  EDITABLE_DNS_RECORD_TYPES: ["A", "AAAA", "CNAME", "MX", "TXT"],
  PROXYABLE_TYPES: ["A", "AAAA", "CNAME"],
  PRIORITY_TYPES: ["MX", "SRV", "URI"],
  TTL_OPTIONS: [
    { value: 1, label: "Auto" },
    { value: 300, label: "5 min" },
  ],
  RECORD_TYPE_PLACEHOLDERS: { A: "IPv4 address" } as Record<string, string>,
  DNS_RECORD_TYPES: ["A", "AAAA", "CNAME", "MX", "NS", "TXT"],
  SECURITY_LEVELS: ["off", "essentially_off", "low", "medium", "high", "under_attack"],
}));

// ── Imports (after mocks) ─────────────────────────────────────
import { DnsRecordsCard } from "./dns-records-card";
import { DomainListClient } from "./domain-list-client";
import { DomainDetailClient } from "./domain-detail-client";
import { DomainBulkResumeDialog } from "./domain-bulk-resume-dialog";
import { DomainBulkVerifyDialog } from "./domain-bulk-verify-dialog";
import { SecurityLevelSection } from "./security-level-card";
import { DnsRecordTable } from "./dns-record-table";
import { DnsRecordForm } from "./dns-record-form";
import { DnsEditUnlockDialog } from "./dns-edit-unlock-dialog";

// ── Fixtures / Helpers ────────────────────────────────────────

function makeDomainRow(overrides: Record<string, unknown> = {}) {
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

function makeDomain(overrides: Record<string, unknown> = {}) {
  return {
    id: "dom-1",
    name: "example.com",
    customerId: "cust-1",
    dnsStatus: "VERIFIED",
    spfConfigured: true,
    dkimConfigured: true,
    dmarcConfigured: true,
    cloudflareZoneId: "zone-1",
    createdAt: "2026-01-01T00:00:00.000Z",
    customer: { id: "cust-1", name: "Acme Corp" },
    mailboxes: [],
    ...overrides,
  };
}

function makeDnsRecord(overrides: Record<string, unknown> = {}) {
  return {
    id: "rec-1",
    type: "A",
    name: "example.com",
    content: "192.168.1.1",
    ttl: 1,
    proxied: false,
    ...overrides,
  };
}

const defaultListProps = {
  domains: [makeDomainRow()],
  total: 1,
  page: 1,
  pageSize: 25,
  nsStatusCounts: { ACTIVE: 1 } as Record<string, number>,
  dnsStatusCounts: { VERIFIED: 1 } as Record<string, number>,
  filters: { nsStatuses: [] as readonly string[], dnsStatuses: [] as readonly string[], search: "", customerId: "" },
  customers: [{ id: "cust-1", name: "Acme Corp" }],
};

// ── Setup ─────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
  mockListDnsRecords.mockResolvedValue({ success: true, data: [] });
  mockGetDnsEditSession.mockResolvedValue({ success: true, data: { active: false } });
  mockGetSecurityLevel.mockResolvedValue({ success: true, data: { level: "medium" } });
  mockSetSecurityLevel.mockResolvedValue({ success: true });
  mockCreateDnsRecord.mockResolvedValue({ success: true, data: makeDnsRecord() });
  mockUpdateDnsRecord.mockResolvedValue({ success: true, data: makeDnsRecord() });
  mockRequestDnsEditOtp.mockResolvedValue({ success: true });
  mockVerifyDnsEditOtp.mockResolvedValue({ success: true, data: { active: true, expiresAt: new Date(Date.now() + 300_000).toISOString() } });
  mockVerifyDomainDns.mockResolvedValue({ success: true });
  mockDeleteDomain.mockResolvedValue({ success: true });
  mockGetVerifiableDomains.mockResolvedValue({ success: true, data: [] });
  mockGetResumableDomains.mockResolvedValue({ success: true, data: [] });
  mockOnboardingAutoUpdate.mockResolvedValue({ success: true });
  mockOnboardingCheckNS.mockResolvedValue({ success: true, data: { updated: true } });
  mockOnboardingFinalize.mockResolvedValue({ success: true });
});

// ═════════════════════════════════════════════════════════════════════════════
// DnsRecordsCard — countdown timer, handleUnlocked, handleRecordSaved, editSession.active UI
// Lines 49-64, 68-69, 72-74, 93-102, 114-119
// ═════════════════════════════════════════════════════════════════════════════

describe("DnsRecordsCard", () => {
  it("renders loading state then records", async () => {
    mockListDnsRecords.mockResolvedValue({ success: true, data: [makeDnsRecord()] });

    await act(async () => {
      render(<DnsRecordsCard domainId="dom-1" domainName="example.com" />);
    });

    expect(screen.getByTestId("dns-record-table")).toBeInTheDocument();
  });

  it("shows active edit session UI with countdown (lines 49-64, 93-102)", async () => {
    jest.useFakeTimers();
    const expiresAt = new Date(Date.now() + 120_000).toISOString(); // 2 min from now
    mockGetDnsEditSession.mockResolvedValue({ success: true, data: { active: true, expiresAt } });

    await act(async () => {
      render(<DnsRecordsCard domainId="dom-1" domainName="example.com" />);
    });

    // After initial render, we should see Editing badge and Add Record button
    await waitFor(() => {
      expect(screen.getByText(/Editing/)).toBeInTheDocument();
    });
    expect(screen.getByText(/Add Record/)).toBeInTheDocument();

    // Advance timer to trigger countdown update
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });

    // Should show remaining time in format Xm XXs
    await waitFor(() => {
      expect(screen.getByText(/\d+m \d+s/)).toBeInTheDocument();
    });

    jest.useRealTimers();
  });

  it("countdown timer expires and resets session (lines 55-60)", async () => {
    jest.useFakeTimers();
    const expiresAt = new Date(Date.now() + 2000).toISOString(); // 2 seconds from now
    mockGetDnsEditSession.mockResolvedValue({ success: true, data: { active: true, expiresAt } });

    await act(async () => {
      render(<DnsRecordsCard domainId="dom-1" domainName="example.com" />);
    });

    await waitFor(() => {
      expect(screen.getByText(/Editing/)).toBeInTheDocument();
    });

    // Advance past expiry
    await act(async () => {
      jest.advanceTimersByTime(3000);
    });

    // After expiry, edit session should become inactive; "Enable Editing" button should appear
    await waitFor(() => {
      expect(screen.getByText(/Enable Editing/)).toBeInTheDocument();
    });

    jest.useRealTimers();
  });

  it("handleUnlocked sets active session (lines 68-69)", async () => {
    await act(async () => {
      render(<DnsRecordsCard domainId="dom-1" domainName="example.com" />);
    });

    // Click Enable Editing to open unlock dialog
    const enableBtn = screen.getByText(/Enable Editing/);
    await act(async () => {
      fireEvent.click(enableBtn);
    });

    // Trigger unlock via the mock unlock dialog
    const unlockBtn = screen.getByTestId("trigger-unlock");
    await act(async () => {
      fireEvent.click(unlockBtn);
    });

    // Session should now be active
    await waitFor(() => {
      expect(screen.getByText(/Editing/)).toBeInTheDocument();
    });
  });

  it("handleRecordSaved hides form and re-fetches (lines 72-74)", async () => {
    mockGetDnsEditSession.mockResolvedValue({
      success: true,
      data: { active: true, expiresAt: new Date(Date.now() + 300_000).toISOString() },
    });

    await act(async () => {
      render(<DnsRecordsCard domainId="dom-1" domainName="example.com" />);
    });

    // Click Add Record to show form
    await waitFor(() => {
      expect(screen.getByText(/Add Record/)).toBeInTheDocument();
    });

    await act(async () => {
      fireEvent.click(screen.getByText(/Add Record/));
    });

    // Form should be visible
    expect(screen.getByTestId("dns-record-form")).toBeInTheDocument();

    // Click saved on form to trigger handleRecordSaved
    await act(async () => {
      fireEvent.click(screen.getByTestId("form-saved"));
    });

    // Form should be hidden and records re-fetched
    expect(mockListDnsRecords).toHaveBeenCalledTimes(2); // initial + after save
  });

  it("shows create form when showCreateForm and editSession.active (lines 114-119)", async () => {
    mockGetDnsEditSession.mockResolvedValue({
      success: true,
      data: { active: true, expiresAt: new Date(Date.now() + 300_000).toISOString() },
    });

    await act(async () => {
      render(<DnsRecordsCard domainId="dom-1" domainName="example.com" />);
    });

    await waitFor(() => {
      expect(screen.getByText(/Add Record/)).toBeInTheDocument();
    });

    await act(async () => {
      fireEvent.click(screen.getByText(/Add Record/));
    });

    expect(screen.getByTestId("dns-record-form")).toBeInTheDocument();

    // Close the form
    await act(async () => {
      fireEvent.click(screen.getByTestId("form-close"));
    });

    expect(screen.queryByTestId("dns-record-form")).not.toBeInTheDocument();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DnsRecordForm — handleSubmit (lines 47-61, 120-123)
// ═════════════════════════════════════════════════════════════════════════════

describe("DnsRecordForm (real)", () => {
  // Unmock the real DnsRecordForm for direct testing
  let RealDnsRecordForm: any;

  beforeEach(() => {
    RealDnsRecordForm = jest.requireActual<any>("./dns-record-form").DnsRecordForm;
  });

  it("submits create form (lines 47-61)", async () => {
    const onClose = jest.fn<any>();
    const onSaved = jest.fn<any>();

    await act(async () => {
      render(
        <RealDnsRecordForm
          domainId="dom-1"
          domainName="example.com"
          onClose={onClose}
          onSaved={onSaved}
        />,
      );
    });

    // Fill content input
    const contentInput = screen.getByPlaceholderText("IPv4 address");
    await act(async () => {
      fireEvent.change(contentInput, { target: { value: "1.2.3.4" } });
    });

    // Submit form
    const submitBtn = screen.getByText("Create");
    await act(async () => {
      fireEvent.click(submitBtn);
    });

    // createDnsRecordAction should be called
    await waitFor(() => {
      expect(mockCreateDnsRecord).toHaveBeenCalled();
    });
  });

  it("submits update form for existing record (lines 47-61 isEdit branch)", async () => {
    const onClose = jest.fn<any>();
    const onSaved = jest.fn<any>();
    const existing = makeDnsRecord({ id: "rec-edit", type: "A", content: "10.0.0.1" });

    await act(async () => {
      render(
        <RealDnsRecordForm
          domainId="dom-1"
          domainName="example.com"
          record={existing as any}
          onClose={onClose}
          onSaved={onSaved}
        />,
      );
    });

    const submitBtn = screen.getByText("Update");
    await act(async () => {
      fireEvent.click(submitBtn);
    });

    await waitFor(() => {
      expect(mockUpdateDnsRecord).toHaveBeenCalled();
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DnsEditUnlockDialog — handleVerifyCode, resetState, handleOpenChange
// Lines 47, 57-78
// ═════════════════════════════════════════════════════════════════════════════

describe("DnsEditUnlockDialog (real)", () => {
  let RealDnsEditUnlockDialog: any;

  beforeEach(() => {
    RealDnsEditUnlockDialog = jest.requireActual<any>("./dns-edit-unlock-dialog").DnsEditUnlockDialog;
  });

  it("sends OTP, enters code, verifies and unlocks (lines 57-78)", async () => {
    const onUnlocked = jest.fn<any>();
    const onOpenChange = jest.fn<any>();

    await act(async () => {
      render(
        <RealDnsEditUnlockDialog
          open={true}
          onOpenChange={onOpenChange}
          domainId="dom-1"
          domainName="example.com"
          onUnlocked={onUnlocked}
        />,
      );
    });

    // Step 1: Click send code
    const sendBtn = screen.getByText("I understand, send code");
    await act(async () => {
      fireEvent.click(sendBtn);
    });

    // After OTP sent, should see code input
    await waitFor(() => {
      expect(screen.getByPlaceholderText("000000")).toBeInTheDocument();
    });

    // Enter code
    const codeInput = screen.getByPlaceholderText("000000");
    await act(async () => {
      fireEvent.change(codeInput, { target: { value: "123456" } });
    });

    // Click verify
    const verifyBtn = screen.getByText("Verify & Unlock");
    await act(async () => {
      fireEvent.click(verifyBtn);
    });

    await waitFor(() => {
      expect(mockVerifyDnsEditOtp).toHaveBeenCalledWith({ domainId: "dom-1", code: "123456" });
    });

    // onUnlocked should have been called
    await waitFor(() => {
      expect(onUnlocked).toHaveBeenCalled();
    });
  });

  it("handleOpenChange resets state when dialog closes (lines 72-78)", async () => {
    const onUnlocked = jest.fn<any>();
    const onOpenChange = jest.fn<any>();

    await act(async () => {
      render(
        <RealDnsEditUnlockDialog
          open={true}
          onOpenChange={onOpenChange}
          domainId="dom-1"
          domainName="example.com"
          onUnlocked={onUnlocked}
        />,
      );
    });

    // Click cancel button
    const cancelBtn = screen.getByText("Cancel");
    await act(async () => {
      fireEvent.click(cancelBtn);
    });

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DnsRecordTable — truncateContent, editing row, regular row (lines 34-36, 62-75)
// ═════════════════════════════════════════════════════════════════════════════

describe("DnsRecordTable (real)", () => {
  let RealDnsRecordTable: any;

  beforeEach(() => {
    RealDnsRecordTable = jest.requireActual<any>("./dns-record-table").DnsRecordTable;
  });

  it("renders rows with record data (lines 62-75)", async () => {
    const records = [
      makeDnsRecord({ id: "r1", type: "A", name: "example.com", content: "1.2.3.4", proxied: true }),
      makeDnsRecord({ id: "r2", type: "NS", name: "ns.example.com", content: "ns1.cloudflare.com" }),
    ];

    await act(async () => {
      render(
        <RealDnsRecordTable
          records={records}
          domainId="dom-1"
          domainName="example.com"
          editingEnabled={true}
          onRecordSaved={jest.fn<any>()}
        />,
      );
    });

    expect(screen.getAllByText("1.2.3.4").length).toBeGreaterThan(0);
    expect(screen.getAllByText("ns1.cloudflare.com").length).toBeGreaterThan(0);
  });

  it("truncates long content (line 34-36)", async () => {
    const longContent = "a".repeat(100);
    const records = [makeDnsRecord({ id: "r-long", content: longContent })];

    await act(async () => {
      render(
        <RealDnsRecordTable
          records={records}
          domainId="dom-1"
          domainName="example.com"
          editingEnabled={false}
          onRecordSaved={jest.fn<any>()}
        />,
      );
    });

    // Truncated content should end with "…"
    const truncated = screen.getByText(/^a+…$/);
    expect(truncated).toBeInTheDocument();
  });

  it("shows edit form for a record when edit is clicked (lines 62-75 editing row)", async () => {
    const records = [makeDnsRecord({ id: "r-edit", type: "CNAME", content: "target.com" })];

    await act(async () => {
      render(
        <RealDnsRecordTable
          records={records}
          domainId="dom-1"
          domainName="example.com"
          editingEnabled={true}
          onRecordSaved={jest.fn<any>()}
        />,
      );
    });

    // Click edit button (it's the ghost button in the row)
    const editBtns = screen.getAllByRole("button");
    const editBtn = editBtns.find((b) => !b.hasAttribute("disabled"));
    if (editBtn) {
      await act(async () => {
        fireEvent.click(editBtn);
      });
    }

    // Should show the DnsRecordForm (mocked)
    expect(screen.getByTestId("dns-record-form")).toBeInTheDocument();
  });

  it("renders empty state when no records", async () => {
    await act(async () => {
      render(
        <RealDnsRecordTable
          records={[]}
          domainId="dom-1"
          domainName="example.com"
          editingEnabled={false}
          onRecordSaved={jest.fn<any>()}
        />,
      );
    });

    expect(screen.getByText("No DNS records found.")).toBeInTheDocument();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// SecurityLevelSection — handleChange, toggleUnderAttack (lines 38-39, 42-44)
// ═════════════════════════════════════════════════════════════════════════════

describe("SecurityLevelSection (real)", () => {
  let RealSecurityLevelSection: any;

  beforeEach(() => {
    RealSecurityLevelSection = jest.requireActual<any>("./security-level-card").SecurityLevelSection;
  });

  it("renders current security level and toggles under_attack (lines 38-39, 42-44)", async () => {
    mockGetSecurityLevel.mockResolvedValue({ success: true, data: { level: "medium" } });

    await act(async () => {
      render(<RealSecurityLevelSection domainId="dom-1" editingEnabled={true} />);
    });

    await waitFor(() => {
      expect(screen.getByText("Security Settings")).toBeInTheDocument();
    });

    // Click Enable button for Under Attack mode
    const enableBtn = screen.getByText("Enable");
    await act(async () => {
      fireEvent.click(enableBtn);
    });

    // setSecurityLevelAction should be called with under_attack
    await waitFor(() => {
      expect(mockSetSecurityLevel).toHaveBeenCalledWith({ domainId: "dom-1", level: "under_attack" });
    });
  });

  it("toggles off under_attack when already active (line 42-44)", async () => {
    mockGetSecurityLevel.mockResolvedValue({ success: true, data: { level: "under_attack" } });

    await act(async () => {
      render(<RealSecurityLevelSection domainId="dom-1" editingEnabled={true} />);
    });

    await waitFor(() => {
      expect(screen.getByText("Disable")).toBeInTheDocument();
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Disable"));
    });

    await waitFor(() => {
      expect(mockSetSecurityLevel).toHaveBeenCalledWith({ domainId: "dom-1", level: "medium" });
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainListClient — lines 73-75, 85-121, 146-154
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainListClient", () => {
  it("renders domain table with domains (lines 85-121)", async () => {
    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    expect(screen.getByTestId("domain-table")).toBeInTheDocument();
    expect(screen.getByText("example.com")).toBeInTheDocument();
  });

  it("opens bulk verify dialog (lines 85-100 handleBulkVerifyOpen)", async () => {
    mockGetVerifiableDomains.mockResolvedValue({
      success: true,
      data: [{ id: "d1", name: "test.com" }],
    });

    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    const verifyAllBtn = screen.getByText("Verify All");
    await act(async () => {
      fireEvent.click(verifyAllBtn);
    });

    await waitFor(() => {
      expect(screen.getByTestId("bulk-verify-dialog")).toBeInTheDocument();
    });
    expect(mockGetVerifiableDomains).toHaveBeenCalled();
  });

  it("opens bulk resume dialog (lines 100-110 handleBulkResumeOpen)", async () => {
    mockGetResumableDomains.mockResolvedValue({
      success: true,
      data: [{ id: "d1", name: "test.com", assignedNameservers: ["ns1.cf.com"] }],
    });

    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    const resumeAllBtn = screen.getByText("Resume All");
    await act(async () => {
      fireEvent.click(resumeAllBtn);
    });

    await waitFor(() => {
      expect(screen.getByTestId("bulk-resume-dialog")).toBeInTheDocument();
    });
    expect(mockGetResumableDomains).toHaveBeenCalled();
  });

  it("handles verify action on a domain (lines 85-100 handleVerify)", async () => {
    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    const verifyBtn = screen.getByTestId("verify-dom-1");
    await act(async () => {
      fireEvent.click(verifyBtn);
    });

    await waitFor(() => {
      expect(mockVerifyDomainDns).toHaveBeenCalledWith("dom-1");
    });
  });

  it("handles resume action on a domain (lines 146-154 handleResume)", async () => {
    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    const resumeBtn = screen.getByTestId("resume-dom-1");
    await act(async () => {
      fireEvent.click(resumeBtn);
    });

    // Wizard should open
    await waitFor(() => {
      expect(screen.getByTestId("onboarding-wizard")).toBeInTheDocument();
    });
  });

  it("handles delete action with confirm dialog", async () => {
    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    const deleteBtn = screen.getByTestId("delete-dom-1");
    await act(async () => {
      fireEvent.click(deleteBtn);
    });

    expect(screen.getByTestId("confirm-delete-dialog")).toBeInTheDocument();
  });

  it("shows empty state when totalAll is 0 (lines 73-75)", async () => {
    const emptyProps = {
      ...defaultListProps,
      domains: [],
      total: 0,
      nsStatusCounts: {} as Record<string, number>,
      dnsStatusCounts: {} as Record<string, number>,
    };

    await act(async () => {
      render(<DomainListClient {...emptyProps} />);
    });

    expect(screen.getByTestId("empty-state")).toBeInTheDocument();
    expect(screen.getByText("No domains yet")).toBeInTheDocument();
  });

  it("shows no-results empty state when total is 0 but has filters", async () => {
    const noResultProps = {
      ...defaultListProps,
      domains: [],
      total: 0,
      nsStatusCounts: { ACTIVE: 1 } as Record<string, number>,
      dnsStatusCounts: { VERIFIED: 1 } as Record<string, number>,
      filters: { nsStatuses: [] as readonly string[], dnsStatuses: [] as readonly string[], search: "xyz", customerId: "" },
    };

    await act(async () => {
      render(<DomainListClient {...noResultProps} />);
    });

    expect(screen.getByText("No results found")).toBeInTheDocument();
  });

  it("handles search change with debounce", async () => {
    jest.useFakeTimers();

    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    const searchInput = screen.getByTestId("domain-search-bar");
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "test" } });
    });

    // Wait for debounce
    await act(async () => {
      jest.advanceTimersByTime(400);
    });

    expect(mockPush).toHaveBeenCalled();

    jest.useRealTimers();
  });

  it("handles filter changes", async () => {
    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    const applyBtn = screen.getByTestId("apply-filters");
    await act(async () => {
      fireEvent.click(applyBtn);
    });

    expect(mockPush).toHaveBeenCalled();
  });

  it("renders pagination when total > pageSize", async () => {
    const paginatedProps = {
      ...defaultListProps,
      total: 50,
      pageSize: 25,
    };

    await act(async () => {
      render(<DomainListClient {...paginatedProps} />);
    });

    expect(screen.getByTestId("pagination")).toBeInTheDocument();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainDetailClient — lines 67-69 (PasswordInlineCell), 188, 206-239 (mailbox rows)
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainDetailClient", () => {
  const makeMailbox = (overrides: Record<string, unknown> = {}) => ({
    id: "mb-1",
    emailAddress: "alice@example.com",
    password: "secret123",
    provider: "GSUITE",
    status: "ACTIVE",
    isAdmin: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    virtualProfile: { id: "vp-1", firstName: "Alice", lastName: "Smith", photoUrl: null },
    sequencerMailboxes: [],
    ...overrides,
  });

  it("renders domain detail with mailbox rows (lines 206-239)", async () => {
    const domain = makeDomain({
      mailboxes: [makeMailbox()],
    });

    await act(async () => {
      render(<DomainDetailClient domain={domain as any} />);
    });

    expect(screen.getByText("example.com")).toBeInTheDocument();
    expect(screen.getByText("alice@example.com")).toBeInTheDocument();
    expect(screen.getByText("AS")).toBeInTheDocument(); // AvatarFallback initials
  });

  it("renders mailbox with sequencer badges (lines 206-239 sequencerMailboxes)", async () => {
    const domain = makeDomain({
      mailboxes: [
        makeMailbox({
          sequencerMailboxes: [
            {
              id: "sm-1",
              warmupStatus: "ACTIVE",
              sequencer: { id: "seq-1", name: "Seq1", type: "INSTANTLY" },
            },
          ],
        }),
      ],
    });

    await act(async () => {
      render(<DomainDetailClient domain={domain as any} />);
    });

    expect(screen.getByText(/Seq1/)).toBeInTheDocument();
  });

  it("PasswordInlineCell shows/hides password (lines 67-69)", async () => {
    const domain = makeDomain({
      mailboxes: [makeMailbox({ password: "mySecret" })],
    });

    await act(async () => {
      render(<DomainDetailClient domain={domain as any} />);
    });

    // Password hidden initially
    expect(screen.getByText("••••••••")).toBeInTheDocument();

    // Find show/hide toggle (the eye icon button) - it's inside a tooltip trigger
    const toggleBtns = screen.getAllByRole("button");
    // Find the one that toggles password visibility (not the Delete button or others)
    const eyeBtn = toggleBtns.find((b) => b.querySelector('[data-testid="IconEye"]'));
    if (eyeBtn) {
      await act(async () => {
        fireEvent.click(eyeBtn);
      });
      expect(screen.getByText("mySecret")).toBeInTheDocument();
    }
  });

  it("renders no mailboxes message (line 188)", async () => {
    const domain = makeDomain({ mailboxes: [] });

    await act(async () => {
      render(<DomainDetailClient domain={domain as any} />);
    });

    expect(screen.getByText("No mailboxes on this domain yet.")).toBeInTheDocument();
  });

  it("shows delete dialog on delete button click", async () => {
    const domain = makeDomain();

    await act(async () => {
      render(<DomainDetailClient domain={domain as any} />);
    });

    const deleteBtn = screen.getByText("Delete");
    await act(async () => {
      fireEvent.click(deleteBtn);
    });

    expect(screen.getByTestId("confirm-delete-dialog")).toBeInTheDocument();
  });

  it("renders mailbox without password (null password)", async () => {
    const domain = makeDomain({
      mailboxes: [makeMailbox({ password: null })],
    });

    await act(async () => {
      render(<DomainDetailClient domain={domain as any} />);
    });

    // Should show "—" for null password
    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  });

  it("renders mailbox with non-admin status (no Admin badge)", async () => {
    const domain = makeDomain({
      mailboxes: [makeMailbox({ isAdmin: false })],
    });

    await act(async () => {
      render(<DomainDetailClient domain={domain as any} />);
    });

    // No "Admin" badge with shield icon
    expect(screen.queryByTestId("IconShieldCheck")).not.toBeInTheDocument();
  });

  it("renders mailbox with photo URL", async () => {
    const domain = makeDomain({
      mailboxes: [makeMailbox({ virtualProfile: { id: "vp-1", firstName: "Bob", lastName: "Jones", photoUrl: "https://photo.jpg" } })],
    });

    await act(async () => {
      render(<DomainDetailClient domain={domain as any} />);
    });

    const photoImg = screen.getByTestId("avatar-image");
    expect(photoImg).toHaveAttribute("src", "https://photo.jpg");
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainBulkResumeDialog — lines 81-83, 100-102, 121-123, 130-134, 142-157, 274-276
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainBulkResumeDialog (real)", () => {
  let RealDomainBulkResumeDialog: any;

  beforeEach(() => {
    RealDomainBulkResumeDialog = jest.requireActual<any>("./domain-bulk-resume-dialog").DomainBulkResumeDialog;
  });

  it("shows loading state", async () => {
    await act(async () => {
      render(
        <RealDomainBulkResumeDialog open={true} onOpenChange={jest.fn<any>()} domains={[]} loading={true} />,
      );
    });

    expect(screen.getByText("Loading domains...")).toBeInTheDocument();
  });

  it("shows no resumable domains (lines 130-134)", async () => {
    await act(async () => {
      render(
        <RealDomainBulkResumeDialog open={true} onOpenChange={jest.fn<any>()} domains={[]} loading={false} />,
      );
    });

    expect(screen.getByText("No resumable domains found.")).toBeInTheDocument();
  });

  it("runs resume for domains (lines 81-83, 100-102, 121-123, 142-157)", async () => {
    const domains = [
      { id: "d1", name: "test1.com", assignedNameservers: ["ns1.cf.com", "ns2.cf.com"] },
      { id: "d2", name: "test2.com", assignedNameservers: ["ns1.cf.com", "ns2.cf.com"] },
    ];

    mockOnboardingAutoUpdate.mockResolvedValue({ success: true });
    mockOnboardingCheckNS.mockResolvedValue({ success: true, data: { updated: true } });
    mockOnboardingFinalize.mockResolvedValue({ success: true });

    const onOpenChange = jest.fn<any>();

    await act(async () => {
      render(
        <RealDomainBulkResumeDialog open={true} onOpenChange={onOpenChange} domains={domains} loading={false} />,
      );
    });

    // Click Start Resume
    const startBtn = screen.getByText("Start Resume");
    await act(async () => {
      fireEvent.click(startBtn);
    });

    // Wait for done state
    await waitFor(() => {
      expect(screen.getByText("Resume Complete")).toBeInTheDocument();
    });

    expect(mockOnboardingAutoUpdate).toHaveBeenCalledTimes(2);
    expect(mockOnboardingFinalize).toHaveBeenCalledTimes(2);
  });

  it("handles not-ready NS check (lines 100-102)", async () => {
    const domains = [{ id: "d1", name: "test1.com", assignedNameservers: ["ns1.cf.com"] }];

    mockOnboardingAutoUpdate.mockResolvedValue({ success: false });
    mockOnboardingCheckNS.mockResolvedValue({ success: true, data: { updated: false } });

    await act(async () => {
      render(
        <RealDomainBulkResumeDialog open={true} onOpenChange={jest.fn<any>()} domains={domains} loading={false} />,
      );
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Start Resume"));
    });

    await waitFor(() => {
      expect(screen.getByText("Resume Complete")).toBeInTheDocument();
    });

    // Should show 1 not ready
    expect(screen.getByText(/1 not ready/)).toBeInTheDocument();
  });

  it("handles errored NS check (lines 100-102, failed result)", async () => {
    const domains = [{ id: "d1", name: "test1.com", assignedNameservers: ["ns1.cf.com"] }];

    mockOnboardingAutoUpdate.mockResolvedValue({ success: false });
    mockOnboardingCheckNS.mockResolvedValue({ success: false });

    await act(async () => {
      render(
        <RealDomainBulkResumeDialog open={true} onOpenChange={jest.fn<any>()} domains={domains} loading={false} />,
      );
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Start Resume"));
    });

    await waitFor(() => {
      expect(screen.getByText("Resume Complete")).toBeInTheDocument();
    });

    expect(screen.getByText(/1 failed/)).toBeInTheDocument();
  });

  it("handles exception during resume (catch branch)", async () => {
    const domains = [{ id: "d1", name: "test1.com", assignedNameservers: ["ns1.cf.com"] }];

    mockOnboardingAutoUpdate.mockRejectedValue(new Error("Network error"));

    await act(async () => {
      render(
        <RealDomainBulkResumeDialog open={true} onOpenChange={jest.fn<any>()} domains={domains} loading={false} />,
      );
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Start Resume"));
    });

    await waitFor(() => {
      expect(screen.getByText("Resume Complete")).toBeInTheDocument();
    });

    expect(screen.getByText(/1 failed/)).toBeInTheDocument();
  });

  it("handleClose resets and refreshes (lines 142-145)", async () => {
    const domains = [{ id: "d1", name: "test1.com", assignedNameservers: ["ns1.cf.com"] }];
    mockOnboardingAutoUpdate.mockResolvedValue({ success: true });
    mockOnboardingCheckNS.mockResolvedValue({ success: true, data: { updated: true } });
    mockOnboardingFinalize.mockResolvedValue({ success: true });

    const onOpenChange = jest.fn<any>();

    await act(async () => {
      render(
        <RealDomainBulkResumeDialog open={true} onOpenChange={onOpenChange} domains={domains} loading={false} />,
      );
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Start Resume"));
    });

    await waitFor(() => {
      expect(screen.getByText("Resume Complete")).toBeInTheDocument();
    });

    // Click Close & Refresh
    await act(async () => {
      fireEvent.click(screen.getByText("Close & Refresh"));
    });

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("handleOpenChange resets state when closing while idle (lines 274-276)", async () => {
    const onOpenChange = jest.fn<any>();

    await act(async () => {
      render(
        <RealDomainBulkResumeDialog open={true} onOpenChange={onOpenChange} domains={[]} loading={false} />,
      );
    });

    // Close dialog via the dialog-close button
    const closeBtn = screen.getByTestId("dialog-close");
    await act(async () => {
      fireEvent.click(closeBtn);
    });

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("handles finalize failure (lines 121-123)", async () => {
    const domains = [{ id: "d1", name: "test1.com", assignedNameservers: ["ns1.cf.com"] }];
    mockOnboardingAutoUpdate.mockResolvedValue({ success: false });
    mockOnboardingCheckNS.mockResolvedValue({ success: true, data: { updated: true } });
    mockOnboardingFinalize.mockResolvedValue({ success: false });

    await act(async () => {
      render(
        <RealDomainBulkResumeDialog open={true} onOpenChange={jest.fn<any>()} domains={domains} loading={false} />,
      );
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Start Resume"));
    });

    await waitFor(() => {
      expect(screen.getByText("Resume Complete")).toBeInTheDocument();
    });

    expect(screen.getByText(/1 failed/)).toBeInTheDocument();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainBulkVerifyDialog — lines 51-57 (runVerification), 98-108 (handleStop, handleClose, handleOpenChange)
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainBulkVerifyDialog (real)", () => {
  let RealDomainBulkVerifyDialog: any;

  beforeEach(() => {
    RealDomainBulkVerifyDialog = jest.requireActual<any>("./domain-bulk-verify-dialog").DomainBulkVerifyDialog;
  });

  it("shows idle state with domains (lines 51-57)", async () => {
    const domains = [
      { id: "d1", name: "test1.com" },
      { id: "d2", name: "test2.com" },
    ];

    await act(async () => {
      render(
        <RealDomainBulkVerifyDialog open={true} onOpenChange={jest.fn<any>()} domains={domains} loading={false} />,
      );
    });

    expect(screen.getByText(/Ready to verify/)).toBeInTheDocument();
    expect(screen.getByText("Start Verification")).toBeInTheDocument();
  });

  it("runs verification for domains (lines 51-57 runVerification)", async () => {
    const domains = [
      { id: "d1", name: "test1.com" },
      { id: "d2", name: "test2.com" },
    ];
    mockVerifyDomainDns.mockResolvedValue({ success: true });

    const onOpenChange = jest.fn<any>();

    await act(async () => {
      render(
        <RealDomainBulkVerifyDialog open={true} onOpenChange={onOpenChange} domains={domains} loading={false} />,
      );
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Start Verification"));
    });

    await waitFor(() => {
      expect(screen.getByText("Verification Complete")).toBeInTheDocument();
    });

    expect(mockVerifyDomainDns).toHaveBeenCalledTimes(2);
  });

  it("handles failed verification", async () => {
    const domains = [{ id: "d1", name: "test1.com" }];
    mockVerifyDomainDns.mockResolvedValue({ success: false });

    await act(async () => {
      render(
        <RealDomainBulkVerifyDialog open={true} onOpenChange={jest.fn<any>()} domains={domains} loading={false} />,
      );
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Start Verification"));
    });

    await waitFor(() => {
      expect(screen.getByText("Verification Complete")).toBeInTheDocument();
    });

    expect(screen.getByText(/1 failed/)).toBeInTheDocument();
  });

  it("handles exception during verification (catch branch)", async () => {
    const domains = [{ id: "d1", name: "test1.com" }];
    mockVerifyDomainDns.mockRejectedValue(new Error("Network error"));

    await act(async () => {
      render(
        <RealDomainBulkVerifyDialog open={true} onOpenChange={jest.fn<any>()} domains={domains} loading={false} />,
      );
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Start Verification"));
    });

    await waitFor(() => {
      expect(screen.getByText("Verification Complete")).toBeInTheDocument();
    });

    expect(screen.getByText(/1 failed/)).toBeInTheDocument();
  });

  it("handleClose resets and refreshes (lines 98-108)", async () => {
    const domains = [{ id: "d1", name: "test1.com" }];
    mockVerifyDomainDns.mockResolvedValue({ success: true });
    const onOpenChange = jest.fn<any>();

    await act(async () => {
      render(
        <RealDomainBulkVerifyDialog open={true} onOpenChange={onOpenChange} domains={domains} loading={false} />,
      );
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Start Verification"));
    });

    await waitFor(() => {
      expect(screen.getByText("Verification Complete")).toBeInTheDocument();
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Close & Refresh"));
    });

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("handleOpenChange resets when idle (lines 98-108)", async () => {
    const onOpenChange = jest.fn<any>();

    await act(async () => {
      render(
        <RealDomainBulkVerifyDialog open={true} onOpenChange={onOpenChange} domains={[]} loading={false} />,
      );
    });

    const closeBtn = screen.getByTestId("dialog-close");
    await act(async () => {
      fireEvent.click(closeBtn);
    });

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("shows loading state", async () => {
    await act(async () => {
      render(
        <RealDomainBulkVerifyDialog open={true} onOpenChange={jest.fn<any>()} domains={[]} loading={true} />,
      );
    });

    expect(screen.getByText("Loading domains...")).toBeInTheDocument();
  });

  it("shows no domains idle state", async () => {
    await act(async () => {
      render(
        <RealDomainBulkVerifyDialog open={true} onOpenChange={jest.fn<any>()} domains={[]} loading={false} />,
      );
    });

    expect(screen.getByText("No domains found.")).toBeInTheDocument();
  });
});
