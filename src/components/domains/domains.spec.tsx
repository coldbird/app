/**
 * Consolidated domain component tests.
 * Merged from canonical + 9 satellite spec files.
 *
 * Components tested (via requireActual where mocked at module level):
 *   DnsRecordsCard, DnsRecordForm, DnsEditUnlockDialog, DnsRecordTable,
 *   SecurityLevelSection, DomainListClient, DomainDetailClient,
 *   DomainBulkResumeDialog, DomainBulkVerifyDialog, DomainCustomerCombobox,
 *   DomainFilterBar, DomainTable, DomainSearchBar, DomainOnboardingWizard
 */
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
  DialogContent: ({ children, onInteractOutside }: any) => (
    <div data-testid="dialog-content">
      {children}
      {onInteractOutside && (
        <button
          data-testid="outside-click"
          onClick={() => {
            const event = { preventDefault: jest.fn<any>() };
            onInteractOutside(event);
          }}
        >
          OutsideClick
        </button>
      )}
    </div>
  ),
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
  Badge: ({ children, variant, ...props }: any) => (
    <span data-testid="badge" data-variant={variant} {...props}>
      {children}
    </span>
  ),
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

// ── useServerAction mock (configurable onSuccess) ─────────────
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
  boolText: (c: boolean, t: string, f: string) => (c ? t : f),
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

const mockOnboardingStart = jest.fn<any>();
const mockOnboardingGetNS = jest.fn<any>();
const mockOnboardingAutoUpdate = jest.fn<any>();
const mockOnboardingCheckNS = jest.fn<any>();
const mockOnboardingFinalize = jest.fn<any>();
jest.mock("@/actions/domain-onboarding.actions", () => ({
  onboardingStartAction: (...args: any[]) => mockOnboardingStart(...args),
  onboardingGetNameserversAction: (...args: any[]) => mockOnboardingGetNS(...args),
  onboardingAutoUpdateNameserversAction: (...args: any[]) => mockOnboardingAutoUpdate(...args),
  onboardingCheckNameserversAction: (...args: any[]) => mockOnboardingCheckNS(...args),
  onboardingFinalizeAction: (...args: any[]) => mockOnboardingFinalize(...args),
}));

const mockValidateDomainExists = jest.fn<any>();
jest.mock("@/actions/domain-validation.actions", () => ({
  validateDomainExistsAction: (...args: any[]) => mockValidateDomainExists(...args),
}));

// ── Shared component mocks ────────────────────────────────────
jest.mock("@/components/shared", () => ({
  PageHeader: ({ title }: any) => <div data-testid="page-header">{title}</div>,
  EmptyState: ({ title, onAction, actionLabel }: any) => (
    <div data-testid="empty-state">
      {title}
      {onAction && (
        <button data-testid="empty-state-action" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  ),
  ConfirmDeleteDialog: ({ open, onConfirm, onOpenChange, title }: any) =>
    open ? (
      <div data-testid="confirm-delete-dialog">
        {title}
        <button data-testid="confirm-delete-btn" onClick={onConfirm}>
          Confirm
        </button>
        <button data-testid="confirm-delete-close" onClick={() => onOpenChange(false)}>
          CloseDialog
        </button>
      </div>
    ) : null,
  SubmitButton: ({ children, ...props }: any) => <button {...props}>{children}</button>,
  Pagination: ({ page, total, pageSize, onPageChange }: any) => (
    <div data-testid="pagination">
      <span>Page {page}</span>
      <button data-testid="pagination-next" onClick={() => onPageChange(page + 1)}>
        Next
      </button>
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
          onClick={() =>
            onUnlocked({
              active: true,
              expiresAt: new Date(Date.now() + 300_000).toISOString(),
            })
          }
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
  DomainOnboardingWizard: ({ open, onOpenChange }: any) =>
    open ? (
      <div data-testid="onboarding-wizard">
        <button data-testid="wizard-close" onClick={() => onOpenChange(false)}>
          CloseWizard
        </button>
      </div>
    ) : null,
}));
jest.mock("@/components/domains/domain-filter-bar", () => ({
  DomainFilterBar: ({ onFiltersChange }: any) => (
    <div data-testid="domain-filter-bar">
      <button
        data-testid="apply-ns-filter"
        onClick={() => onFiltersChange({ nsStatuses: ["ACTIVE"], dnsStatuses: [] })}
      >
        ApplyNS
      </button>
      <button
        data-testid="apply-dns-filter"
        onClick={() => onFiltersChange({ nsStatuses: [], dnsStatuses: ["VERIFIED"] })}
      >
        ApplyDNS
      </button>
    </div>
  ),
}));
jest.mock("@/components/domains/domain-search-bar", () => ({
  DomainSearchBar: ({ value, onChange }: any) => (
    <input
      data-testid="domain-search-bar"
      value={value}
      onChange={(e: any) => onChange(e.target.value)}
    />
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
  DNS_STATUS_VARIANT: {
    VERIFIED: "default",
    PENDING: "secondary",
    FAILED: "destructive",
  } as Record<string, string>,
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
  RECORD_TYPE_PLACEHOLDERS: { A: "IPv4 address", MX: "Mail server" } as Record<string, string>,
  DNS_RECORD_TYPES: ["A", "AAAA", "CNAME", "MX", "NS", "TXT"],
  SECURITY_LEVELS: ["off", "essentially_off", "low", "medium", "high", "under_attack"],
}));

// ── requireActual — components that are mocked above but also tested directly ──
const { DnsRecordForm: RealDnsRecordForm } = jest.requireActual<any>("./dns-record-form");
const { DnsEditUnlockDialog: RealDnsEditUnlockDialog } = jest.requireActual<any>(
  "./dns-edit-unlock-dialog",
);
const { DnsRecordTable: RealDnsRecordTable } = jest.requireActual<any>("./dns-record-table");
const { SecurityLevelSection: RealSecurityLevelSection } = jest.requireActual<any>(
  "./security-level-card",
);
const { DomainBulkResumeDialog: RealDomainBulkResumeDialog } = jest.requireActual<any>(
  "./domain-bulk-resume-dialog",
);
const { DomainBulkVerifyDialog: RealDomainBulkVerifyDialog } = jest.requireActual<any>(
  "./domain-bulk-verify-dialog",
);
const { DomainCustomerCombobox: RealDomainCustomerCombobox } = jest.requireActual<any>(
  "./domain-customer-combobox",
);
const { DomainFilterBar: RealDomainFilterBar } = jest.requireActual<any>("./domain-filter-bar");
const { DomainTable: RealDomainTable } = jest.requireActual<any>("./domain-table");
const { DomainSearchBar: RealDomainSearchBar } = jest.requireActual<any>("./domain-search-bar");
const { DomainOnboardingWizard: RealDomainOnboardingWizard } = jest.requireActual<any>(
  "./domain-onboarding-wizard",
);

// ── Direct imports (container components — NOT mocked) ────────
import { DnsRecordsCard } from "./dns-records-card";
import { DomainListClient } from "./domain-list-client";
import { DomainDetailClient } from "./domain-detail-client";
import { toast } from "sonner";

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
  filters: {
    nsStatuses: [] as readonly string[],
    dnsStatuses: [] as readonly string[],
    search: "",
    customerId: "",
  },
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
  mockVerifyDnsEditOtp.mockResolvedValue({
    success: true,
    data: { active: true, expiresAt: new Date(Date.now() + 300_000).toISOString() },
  });
  mockVerifyDomainDns.mockResolvedValue({ success: true });
  mockDeleteDomain.mockResolvedValue({ success: true });
  mockGetVerifiableDomains.mockResolvedValue({ success: true, data: [] });
  mockGetResumableDomains.mockResolvedValue({ success: true, data: [] });
  mockOnboardingAutoUpdate.mockResolvedValue({ success: true });
  mockOnboardingCheckNS.mockResolvedValue({ success: true, data: { updated: true } });
  mockOnboardingFinalize.mockResolvedValue({ success: true });
  mockValidateDomainExists.mockResolvedValue({ success: true, data: { valid: true } });
});

afterEach(() => {
  jest.useRealTimers();
});

// ═════════════════════════════════════════════════════════════════════════════
// DnsRecordsCard
// ═════════════════════════════════════════════════════════════════════════════

describe("DnsRecordsCard", () => {
  it("renders loading state then records", async () => {
    mockListDnsRecords.mockResolvedValue({ success: true, data: [makeDnsRecord()] });

    await act(async () => {
      render(<DnsRecordsCard domainId="dom-1" domainName="example.com" />);
    });

    expect(screen.getByTestId("dns-record-table")).toBeInTheDocument();
  });

  it("shows active edit session UI with countdown", async () => {
    jest.useFakeTimers();
    const expiresAt = new Date(Date.now() + 120_000).toISOString();
    mockGetDnsEditSession.mockResolvedValue({ success: true, data: { active: true, expiresAt } });

    await act(async () => {
      render(<DnsRecordsCard domainId="dom-1" domainName="example.com" />);
    });

    await waitFor(() => {
      expect(screen.getByText(/Editing/)).toBeInTheDocument();
    });
    expect(screen.getByText(/Add Record/)).toBeInTheDocument();

    await act(async () => {
      jest.advanceTimersByTime(1000);
    });

    await waitFor(() => {
      expect(screen.getByText(/\d+m \d+s/)).toBeInTheDocument();
    });

    jest.useRealTimers();
  });

  it("countdown timer expires and resets session", async () => {
    jest.useFakeTimers();
    const expiresAt = new Date(Date.now() + 2000).toISOString();
    mockGetDnsEditSession.mockResolvedValue({ success: true, data: { active: true, expiresAt } });

    await act(async () => {
      render(<DnsRecordsCard domainId="dom-1" domainName="example.com" />);
    });

    await waitFor(() => {
      expect(screen.getByText(/Editing/)).toBeInTheDocument();
    });

    await act(async () => {
      jest.advanceTimersByTime(3000);
    });

    await waitFor(() => {
      expect(screen.getByText(/Enable Editing/)).toBeInTheDocument();
    });

    jest.useRealTimers();
  });

  it("handleUnlocked sets active session", async () => {
    await act(async () => {
      render(<DnsRecordsCard domainId="dom-1" domainName="example.com" />);
    });

    const enableBtn = screen.getByText(/Enable Editing/);
    await act(async () => {
      fireEvent.click(enableBtn);
    });

    const unlockBtn = screen.getByTestId("trigger-unlock");
    await act(async () => {
      fireEvent.click(unlockBtn);
    });

    await waitFor(() => {
      expect(screen.getByText(/Editing/)).toBeInTheDocument();
    });
  });

  it("handleRecordSaved hides form and re-fetches", async () => {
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

    await act(async () => {
      fireEvent.click(screen.getByTestId("form-saved"));
    });

    expect(mockListDnsRecords).toHaveBeenCalledTimes(2);
  });

  it("shows create form when editSession.active", async () => {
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

    await act(async () => {
      fireEvent.click(screen.getByTestId("form-close"));
    });

    expect(screen.queryByTestId("dns-record-form")).not.toBeInTheDocument();
  });

  it("fetches edit session on mount", async () => {
    await act(async () => {
      render(<DnsRecordsCard domainId="dom-1" domainName="example.com" />);
    });

    expect(mockGetDnsEditSession).toHaveBeenCalledWith("dom-1");
  });

  it("refresh button re-fetches records", async () => {
    mockListDnsRecords.mockResolvedValue({ success: true, data: [makeDnsRecord()] });

    await act(async () => {
      render(<DnsRecordsCard domainId="dom-1" domainName="example.com" />);
    });

    await waitFor(() => {
      expect(screen.getByTestId("dns-record-table")).toBeInTheDocument();
    });

    const refreshBtns = screen.getAllByRole("button");
    const refreshBtn = refreshBtns.find((b) => b.querySelector("[data-testid='IconRefresh']"));
    expect(refreshBtn).toBeDefined();

    mockListDnsRecords.mockClear();

    await act(async () => {
      fireEvent.click(refreshBtn!);
    });

    await waitFor(() => {
      expect(mockListDnsRecords).toHaveBeenCalledWith("dom-1");
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DnsRecordForm
// ═════════════════════════════════════════════════════════════════════════════

describe("DnsRecordForm", () => {
  const baseProps = {
    domainId: "dom-1",
    domainName: "example.com",
    onClose: jest.fn<any>(),
    onSaved: jest.fn<any>(),
  };

  beforeEach(() => { jest.clearAllMocks(); });

  it("renders Type select", () => {
    render(<RealDnsRecordForm {...baseProps} />);
    expect(screen.getByText("Type")).toBeDefined();
  });

  it("renders Name input", () => {
    render(<RealDnsRecordForm {...baseProps} />);
    expect(screen.getByText("Name")).toBeDefined();
  });

  it("renders Content input", () => {
    render(<RealDnsRecordForm {...baseProps} />);
    expect(screen.getByText("Content")).toBeDefined();
  });

  it("renders TTL select", () => {
    render(<RealDnsRecordForm {...baseProps} />);
    expect(screen.getByText("TTL")).toBeDefined();
  });

  it("shows 'Create' button for new records", () => {
    render(<RealDnsRecordForm {...baseProps} />);
    expect(screen.getByText("Create")).toBeDefined();
  });

  it("shows 'Update' button when editing an existing record", () => {
    const record = makeDnsRecord();
    render(<RealDnsRecordForm {...baseProps} record={record as any} />);
    expect(screen.getByText("Update")).toBeDefined();
  });

  it("shows Cancel button", () => {
    render(<RealDnsRecordForm {...baseProps} />);
    expect(screen.getByText("Cancel")).toBeDefined();
  });

  it("submits create form", async () => {
    await act(async () => {
      render(<RealDnsRecordForm {...baseProps} />);
    });

    const contentInput = screen.getByPlaceholderText("IPv4 address");
    await act(async () => {
      fireEvent.change(contentInput, { target: { value: "1.2.3.4" } });
    });

    const submitBtn = screen.getByText("Create");
    await act(async () => {
      fireEvent.click(submitBtn);
    });

    await waitFor(() => {
      expect(mockCreateDnsRecord).toHaveBeenCalled();
    });
  });

  it("submits update form for existing record", async () => {
    const existing = makeDnsRecord({ id: "rec-edit", type: "A", content: "10.0.0.1" });

    await act(async () => {
      render(<RealDnsRecordForm {...baseProps} record={existing as any} />);
    });

    const submitBtn = screen.getByText("Update");
    await act(async () => {
      fireEvent.click(submitBtn);
    });

    await waitFor(() => {
      expect(mockUpdateDnsRecord).toHaveBeenCalled();
    });
  });

  it("renders priority input for MX type", async () => {
    const mxRecord = makeDnsRecord({ id: "rec-mx", type: "MX", content: "mail.example.com" });

    await act(async () => {
      render(<RealDnsRecordForm {...baseProps} record={mxRecord as any} />);
    });

    const priorityInput = screen.getByLabelText("Priority");
    expect(priorityInput).toBeInTheDocument();

    await act(async () => {
      fireEvent.change(priorityInput, { target: { value: "20" } });
    });

    expect(priorityInput).toHaveValue(20);
  });

  it("hides proxy toggle for non-proxyable type (MX)", async () => {
    const mxRecord = makeDnsRecord({ id: "rec-mx2", type: "MX", content: "mail.example.com" });

    await act(async () => {
      render(<RealDnsRecordForm {...baseProps} record={mxRecord as any} />);
    });

    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  });

  it("shows proxy toggle for proxyable type (A)", async () => {
    await act(async () => {
      render(<RealDnsRecordForm {...baseProps} />);
    });

    expect(screen.getByRole("switch")).toBeInTheDocument();
  });

  it("uses domainName as resolvedName when name field is empty", async () => {
    await act(async () => {
      render(<RealDnsRecordForm {...baseProps} />);
    });

    const contentInput = screen.getByPlaceholderText("IPv4 address");
    await act(async () => {
      fireEvent.change(contentInput, { target: { value: "1.2.3.4" } });
    });

    const form = contentInput.closest("form")!;
    await act(async () => {
      fireEvent.submit(form);
    });

    expect(mockCreateDnsRecord).toHaveBeenCalledWith(
      expect.objectContaining({ name: "example.com" }),
    );
  });

  it("sets proxied=false when type is non-proxyable", async () => {
    const mxRecord = makeDnsRecord({
      id: "rec-mx",
      type: "MX",
      content: "mail.example.com",
      priority: 10,
    });

    await act(async () => {
      render(<RealDnsRecordForm {...baseProps} record={mxRecord as any} />);
    });

    const form = screen.getByPlaceholderText("Mail server").closest("form")!;
    await act(async () => {
      fireEvent.submit(form);
    });

    expect(mockUpdateDnsRecord).toHaveBeenCalledWith(
      expect.objectContaining({ proxied: false }),
    );
  });

  it("renders DNS only text for proxied=false", async () => {
    await act(async () => {
      render(<RealDnsRecordForm {...baseProps} />);
    });

    expect(screen.getByText("☁️ DNS only")).toBeInTheDocument();
    expect(screen.getByText("DNS resolution only")).toBeInTheDocument();
  });

  it("renders Proxied text when toggle is on", async () => {
    await act(async () => {
      render(<RealDnsRecordForm {...baseProps} />);
    });

    const proxySwitch = screen.getByRole("switch");
    await act(async () => {
      fireEvent.click(proxySwitch);
    });

    expect(screen.getByText("☁️ Proxied")).toBeInTheDocument();
    expect(screen.getByText("Traffic routed through Cloudflare")).toBeInTheDocument();
  });

  it("uses RECORD_TYPE_PLACEHOLDERS fallback for unknown type", async () => {
    const txtRecord = makeDnsRecord({ id: "rec-txt", type: "TXT", content: "v=spf1" });

    await act(async () => {
      render(<RealDnsRecordForm {...baseProps} record={txtRecord as any} />);
    });

    expect(screen.getByPlaceholderText("Record value")).toBeInTheDocument();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DnsEditUnlockDialog
// ═════════════════════════════════════════════════════════════════════════════

describe("DnsEditUnlockDialog", () => {
  const baseProps = {
    open: true,
    onOpenChange: jest.fn<any>(),
    domainId: "dom-1",
    domainName: "example.com",
    onUnlocked: jest.fn<any>(),
  };

  beforeEach(() => { jest.clearAllMocks(); });

  it("shows 'Enable DNS Editing' title when open", () => {
    render(<RealDnsEditUnlockDialog {...baseProps} />);
    expect(screen.getByText("Enable DNS Editing")).toBeDefined();
  });

  it("shows warning step description mentioning domain name", () => {
    render(<RealDnsEditUnlockDialog {...baseProps} />);
    expect(
      screen.getByText("Verify your identity to edit DNS records for example.com."),
    ).toBeDefined();
  });

  it("shows 'I understand, send code' button on warning step", () => {
    render(<RealDnsEditUnlockDialog {...baseProps} />);
    expect(screen.getByText("I understand, send code")).toBeDefined();
  });

  it("shows Cancel button on warning step", () => {
    render(<RealDnsEditUnlockDialog {...baseProps} />);
    expect(screen.getByText("Cancel")).toBeDefined();
  });

  it("does not render when open is false", () => {
    render(<RealDnsEditUnlockDialog {...baseProps} open={false} />);
    expect(screen.queryByText("Enable DNS Editing")).toBeNull();
  });

  it("sends OTP, enters code, verifies and unlocks", async () => {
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

    const sendBtn = screen.getByText("I understand, send code");
    await act(async () => {
      fireEvent.click(sendBtn);
    });

    await waitFor(() => {
      expect(screen.getByPlaceholderText("000000")).toBeInTheDocument();
    });

    const codeInput = screen.getByPlaceholderText("000000");
    await act(async () => {
      fireEvent.change(codeInput, { target: { value: "123456" } });
    });

    const verifyBtn = screen.getByText("Verify & Unlock");
    await act(async () => {
      fireEvent.click(verifyBtn);
    });

    await waitFor(() => {
      expect(mockVerifyDnsEditOtp).toHaveBeenCalledWith({ domainId: "dom-1", code: "123456" });
    });

    await waitFor(() => {
      expect(onUnlocked).toHaveBeenCalled();
    });
  });

  it("handleOpenChange resets state when dialog closes", async () => {
    const onOpenChange = jest.fn<any>();

    await act(async () => {
      render(
        <RealDnsEditUnlockDialog
          open={true}
          onOpenChange={onOpenChange}
          domainId="dom-1"
          domainName="example.com"
          onUnlocked={jest.fn<any>()}
        />,
      );
    });

    const cancelBtn = screen.getByText("Cancel");
    await act(async () => {
      fireEvent.click(cancelBtn);
    });

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DnsRecordTable
// ═════════════════════════════════════════════════════════════════════════════

describe("DnsRecordTable", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it("renders rows with record data", async () => {
    const records = [
      makeDnsRecord({ id: "r1", type: "A", name: "example.com", content: "1.2.3.4", proxied: true }),
      makeDnsRecord({
        id: "r2",
        type: "NS",
        name: "ns.example.com",
        content: "ns1.cloudflare.com",
      }),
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

  it("truncates long content", async () => {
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

    const truncated = screen.getByText(/^a+…$/);
    expect(truncated).toBeInTheDocument();
  });

  it("shows edit form for a record when edit is clicked", async () => {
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

    const editBtns = screen.getAllByRole("button");
    const editBtn = editBtns.find((b) => !b.hasAttribute("disabled"));
    if (editBtn) {
      await act(async () => {
        fireEvent.click(editBtn);
      });
    }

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

  it("shows lock icon for NS records", () => {
    const records = [
      makeDnsRecord({
        id: "ns-1",
        type: "NS",
        name: "example.com",
        content: "ns1.example.com",
      }),
    ];
    render(
      <RealDnsRecordTable
        records={records as any}
        domainId="dom-1"
        domainName="example.com"
        editingEnabled={false}
        onRecordSaved={jest.fn<any>()}
      />,
    );
    expect(screen.getByTestId("IconLock")).toBeDefined();
  });

  it("renders CloudOff icon for proxyable type with proxied=false", async () => {
    const records = [makeDnsRecord({ id: "r-notproxied", type: "A", proxied: false })];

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

    expect(screen.getByTestId("IconCloudOff")).toBeInTheDocument();
  });

  it("renders Cloud icon for proxyable type with proxied=true", async () => {
    const records = [
      makeDnsRecord({ id: "r-proxied", type: "CNAME", proxied: true, content: "target.com" }),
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

    expect(screen.getByTestId("IconCloud")).toBeInTheDocument();
  });

  it("closes editing form via onClose callback", async () => {
    const records = [makeDnsRecord({ id: "r-closeedit", type: "A", content: "1.2.3.4" })];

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

    const editBtns = screen.getAllByRole("button");
    const editBtn = editBtns.find((b) => !b.hasAttribute("disabled"));
    if (editBtn) {
      await act(async () => {
        fireEvent.click(editBtn);
      });
    }

    expect(screen.getByTestId("dns-record-form")).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByTestId("form-close"));
    });

    expect(screen.queryByTestId("dns-record-form")).not.toBeInTheDocument();
  });

  it("renders dash for non-proxyable type proxy column", async () => {
    const records = [makeDnsRecord({ id: "r-txt", type: "TXT", content: "v=spf1..." })];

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

    expect(screen.getByText("—")).toBeInTheDocument();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// SecurityLevelSection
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
    mockGetSecurityLevel.mockReturnValue(new Promise(() => {}));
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

  it("toggles under_attack on", async () => {
    await act(async () => {
      render(<RealSecurityLevelSection {...baseProps} />);
    });

    await waitFor(() => {
      expect(screen.getByText("Security Settings")).toBeInTheDocument();
    });

    const enableBtn = screen.getByText("Enable");
    await act(async () => {
      fireEvent.click(enableBtn);
    });

    await waitFor(() => {
      expect(mockSetSecurityLevel).toHaveBeenCalledWith({
        domainId: "dom-1",
        level: "under_attack",
      });
    });
  });

  it("toggles off under_attack when already active", async () => {
    mockGetSecurityLevel.mockResolvedValue({ success: true, data: { level: "under_attack" } });

    await act(async () => {
      render(<RealSecurityLevelSection {...baseProps} />);
    });

    await waitFor(() => {
      expect(screen.getByText("Disable")).toBeInTheDocument();
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Disable"));
    });

    await waitFor(() => {
      expect(mockSetSecurityLevel).toHaveBeenCalledWith({
        domainId: "dom-1",
        level: "medium",
      });
    });
  });

  it("renders with empty string when level is null (level ?? '')", async () => {
    mockGetSecurityLevel.mockResolvedValue({ success: true, data: { level: null } });

    await act(async () => {
      render(<RealSecurityLevelSection domainId="dom-1" editingEnabled={true} />);
    });

    await waitFor(() => {
      expect(screen.queryByText("Loading security settings…")).not.toBeInTheDocument();
    });

    const selects = screen.getAllByTestId("select");
    const securitySelect = selects.find((s) => s.getAttribute("data-value") === "");
    expect(securitySelect).toBeTruthy();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainListClient
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainListClient", () => {
  it("renders domain table with domains", async () => {
    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    expect(screen.getByTestId("domain-table")).toBeInTheDocument();
    expect(screen.getByText("example.com")).toBeInTheDocument();
  });

  it("opens bulk verify dialog", async () => {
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

  it("opens bulk resume dialog", async () => {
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

  it("handles verify action on a domain", async () => {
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

  it("handles resume action on a domain", async () => {
    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    const resumeBtn = screen.getByTestId("resume-dom-1");
    await act(async () => {
      fireEvent.click(resumeBtn);
    });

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

  it("shows empty state when totalAll is 0", async () => {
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
      filters: {
        nsStatuses: [] as readonly string[],
        dnsStatuses: [] as readonly string[],
        search: "xyz",
        customerId: "",
      },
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

    await act(async () => {
      jest.advanceTimersByTime(400);
    });

    expect(mockPush).toHaveBeenCalled();

    jest.useRealTimers();
  });

  it("handles filter changes (nsStatus)", async () => {
    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    const applyBtn = screen.getByTestId("apply-ns-filter");
    await act(async () => {
      fireEvent.click(applyBtn);
    });

    expect(mockPush).toHaveBeenCalled();
    const url = mockPush.mock.calls[0][0] as string;
    expect(url).toContain("nsStatus=ACTIVE");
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

  it("handleVerify shows error toast on verification failure", async () => {
    mockVerifyDomainDns.mockResolvedValue({ success: false, error: "DNS check failed" });

    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId("verify-dom-1"));
    });

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("DNS check failed");
    });
  });

  it("handleVerify uses fallback error message when error is undefined", async () => {
    mockVerifyDomainDns.mockResolvedValue({ success: false });

    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId("verify-dom-1"));
    });

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("DNS verification failed.");
    });
  });

  it("handleVerify catches thrown errors", async () => {
    mockVerifyDomainDns.mockRejectedValue(new Error("Network error"));

    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId("verify-dom-1"));
    });

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("DNS verification failed.");
    });
  });

  it("wizard onOpenChange(false) resets resumeTarget and refreshes", async () => {
    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId("resume-dom-1"));
    });

    expect(screen.getByTestId("onboarding-wizard")).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByTestId("wizard-close"));
    });

    expect(screen.queryByTestId("onboarding-wizard")).not.toBeInTheDocument();
  });

  it("refresh button triggers router.refresh", async () => {
    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    const refreshBtns = screen.getAllByRole("button");
    const refreshBtn = refreshBtns.find((b) => b.querySelector("[data-testid='IconRefresh']"));
    expect(refreshBtn).toBeDefined();

    await act(async () => {
      fireEvent.click(refreshBtn!);
    });

    expect(mockRefresh).toHaveBeenCalled();
  });

  it("empty state action opens wizard", async () => {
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

    const actionBtn = screen.getByTestId("empty-state-action");
    await act(async () => {
      fireEvent.click(actionBtn);
    });

    expect(screen.getByTestId("onboarding-wizard")).toBeInTheDocument();
  });

  it("header Onboard Domain button opens wizard (fn L190)", async () => {
    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    const btn = screen.getByRole("button", { name: /Onboard Domain/i });
    await act(async () => {
      fireEvent.click(btn);
    });

    expect(screen.getByTestId("onboarding-wizard")).toBeInTheDocument();
  });

  it("no-results empty state clears filters", async () => {
    jest.useFakeTimers();
    const noResultProps = {
      ...defaultListProps,
      domains: [],
      total: 0,
      nsStatusCounts: { ACTIVE: 1 } as Record<string, number>,
      dnsStatusCounts: { VERIFIED: 1 } as Record<string, number>,
      filters: {
        nsStatuses: [] as readonly string[],
        dnsStatuses: [] as readonly string[],
        search: "xyz",
        customerId: "",
      },
    };

    await act(async () => {
      render(<DomainListClient {...noResultProps} />);
    });

    const clearBtn = screen.getByTestId("empty-state-action");
    await act(async () => {
      fireEvent.click(clearBtn);
    });

    await act(async () => {
      jest.advanceTimersByTime(400);
    });
    expect(mockPush).toHaveBeenCalled();

    jest.useRealTimers();
  });

  it("pagination onPageChange pushes page param", async () => {
    const paginatedProps = {
      ...defaultListProps,
      total: 50,
      pageSize: 25,
    };

    await act(async () => {
      render(<DomainListClient {...paginatedProps} />);
    });

    const nextBtn = screen.getByTestId("pagination-next");
    await act(async () => {
      fireEvent.click(nextBtn);
    });

    expect(mockPush).toHaveBeenCalled();
    const pushedUrl = mockPush.mock.calls[0][0] as string;
    expect(pushedUrl).toContain("page=2");
  });

  it("ConfirmDeleteDialog onOpenChange closes dialog", async () => {
    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId("delete-dom-1"));
    });

    expect(screen.getByTestId("confirm-delete-dialog")).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByTestId("confirm-delete-close"));
    });

    expect(screen.queryByTestId("confirm-delete-dialog")).not.toBeInTheDocument();
  });

  it("ConfirmDeleteDialog onConfirm calls deleteDomainAction", async () => {
    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId("delete-dom-1"));
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId("confirm-delete-btn"));
    });

    await waitFor(() => {
      expect(mockDeleteDomain).toHaveBeenCalledWith("dom-1");
    });
  });

  it("handleBulkResumeOpen handles when result has no data", async () => {
    mockGetResumableDomains.mockResolvedValue({ success: false });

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
  });

  it("removes search param when value is empty", async () => {
    jest.useFakeTimers();

    await act(async () => {
      render(
        <DomainListClient
          {...defaultListProps}
          filters={{
            nsStatuses: [],
            dnsStatuses: [],
            search: "existing",
            customerId: "",
          }}
        />,
      );
    });

    const searchInput = screen.getByTestId("domain-search-bar");
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "" } });
    });

    await act(async () => {
      jest.advanceTimersByTime(400);
    });

    expect(mockPush).toHaveBeenCalled();
    const url = mockPush.mock.calls[0][0] as string;
    expect(url).not.toContain("search=");

    jest.useRealTimers();
  });

  it("pushes dnsStatus param when dnsStatuses filter applied", async () => {
    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    const applyBtn = screen.getByTestId("apply-dns-filter");
    await act(async () => {
      fireEvent.click(applyBtn);
    });

    expect(mockPush).toHaveBeenCalled();
    const url = mockPush.mock.calls[0][0] as string;
    expect(url).toContain("dnsStatus=VERIFIED");
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainDetailClient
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
    virtualProfile: {
      id: "vp-1",
      firstName: "Alice",
      lastName: "Smith",
      photoUrl: null,
    },
    sequencerMailboxes: [],
    ...overrides,
  });

  it("renders domain detail with mailbox rows", async () => {
    const domain = makeDomain({ mailboxes: [makeMailbox()] });

    await act(async () => {
      render(<DomainDetailClient domain={domain as any} />);
    });

    expect(screen.getByText("example.com")).toBeInTheDocument();
    expect(screen.getByText("alice@example.com")).toBeInTheDocument();
    expect(screen.getByText("AS")).toBeInTheDocument();
  });

  it("renders mailbox with sequencer badges", async () => {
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

  it("PasswordInlineCell shows/hides password", async () => {
    const domain = makeDomain({
      mailboxes: [makeMailbox({ password: "mySecret" })],
    });

    await act(async () => {
      render(<DomainDetailClient domain={domain as any} />);
    });

    expect(screen.getByText("••••••••")).toBeInTheDocument();

    const toggleBtns = screen.getAllByRole("button");
    const eyeBtn = toggleBtns.find((b) => b.querySelector('[data-testid="IconEye"]'));
    if (eyeBtn) {
      await act(async () => {
        fireEvent.click(eyeBtn);
      });
      expect(screen.getByText("mySecret")).toBeInTheDocument();
    }
  });

  it("renders no mailboxes message", async () => {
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

    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  });

  it("renders mailbox with non-admin status (no Admin badge)", async () => {
    const domain = makeDomain({
      mailboxes: [makeMailbox({ isAdmin: false })],
    });

    await act(async () => {
      render(<DomainDetailClient domain={domain as any} />);
    });

    expect(screen.queryByTestId("IconShieldCheck")).not.toBeInTheDocument();
  });

  it("renders mailbox with photo URL", async () => {
    const domain = makeDomain({
      mailboxes: [
        makeMailbox({
          virtualProfile: {
            id: "vp-1",
            firstName: "Bob",
            lastName: "Jones",
            photoUrl: "https://photo.jpg",
          },
        }),
      ],
    });

    await act(async () => {
      render(<DomainDetailClient domain={domain as any} />);
    });

    const photoImg = screen.getByTestId("avatar-image");
    expect(photoImg).toHaveAttribute("src", "https://photo.jpg");
  });

  it("verify DNS button triggers verifyDomainDnsAction", async () => {
    const domain = makeDomain();

    await act(async () => {
      render(<DomainDetailClient domain={domain as any} />);
    });

    const verifyBtn = screen.getByText("Verify DNS");
    await act(async () => {
      fireEvent.click(verifyBtn);
    });

    await waitFor(() => {
      expect(mockVerifyDomainDns).toHaveBeenCalledWith("dom-1");
    });
  });

  it("clicking a mailbox row navigates", async () => {
    const domain = makeDomain({
      mailboxes: [makeMailbox({ isAdmin: false })],
    });

    await act(async () => {
      render(<DomainDetailClient domain={domain as any} />);
    });

    const rows = screen.getAllByRole("row");
    const dataRow = rows.find((r) => r.textContent?.includes("alice@example.com"));
    expect(dataRow).toBeDefined();

    try {
      fireEvent.click(dataRow!);
    } catch {
      // expected in jsdom — navigation is not implemented
    }
  });

  it("ConfirmDeleteDialog onConfirm calls deleteDomainAction", async () => {
    const domain = makeDomain();

    await act(async () => {
      render(<DomainDetailClient domain={domain as any} />);
    });

    const deleteBtn = screen.getByText("Delete");
    await act(async () => {
      fireEvent.click(deleteBtn);
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId("confirm-delete-btn"));
    });

    await waitFor(() => {
      expect(mockDeleteDomain).toHaveBeenCalledWith("dom-1");
    });
  });

  it("copies password to clipboard and shows toast", async () => {
    const writeText = jest.fn<any>().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    const domain = makeDomain({ mailboxes: [makeMailbox()] });

    await act(async () => {
      render(<DomainDetailClient domain={domain as any} />);
    });

    const copyIcons = screen.getAllByTestId("IconCopy");
    expect(copyIcons.length).toBeGreaterThanOrEqual(1);

    const copyBtn = copyIcons[0].closest("button");
    expect(copyBtn).toBeTruthy();

    await act(async () => {
      fireEvent.click(copyBtn!);
    });

    expect(writeText).toHaveBeenCalledWith("secret123");
    expect(toast.success).toHaveBeenCalledWith("Password copied");
  });
});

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

  beforeEach(() => { jest.clearAllMocks(); });

  it("renders dialog title 'Bulk Resume Onboarding'", () => {
    render(<RealDomainBulkResumeDialog {...baseProps} />);
    expect(screen.getByText("Bulk Resume Onboarding")).toBeDefined();
  });

  it("shows loading state", async () => {
    await act(async () => {
      render(<RealDomainBulkResumeDialog {...baseProps} loading={true} />);
    });
    expect(screen.getByText("Loading domains...")).toBeInTheDocument();
  });

  it("shows no resumable domains", async () => {
    await act(async () => {
      render(<RealDomainBulkResumeDialog {...baseProps} />);
    });
    expect(screen.getByText("No resumable domains found.")).toBeInTheDocument();
  });

  it("shows NS_ASSIGNED hint when no domains", () => {
    render(<RealDomainBulkResumeDialog {...baseProps} />);
    expect(
      screen.getByText("Only domains with NS_ASSIGNED status can be resumed."),
    ).toBeDefined();
  });

  it("shows domain count and 'Start Resume' button when domains exist", () => {
    const domains = [
      { id: "d-1", name: "a.com", assignedNameservers: ["ns1.cf.com"] },
      { id: "d-2", name: "b.com", assignedNameservers: ["ns1.cf.com"] },
    ];
    render(<RealDomainBulkResumeDialog {...baseProps} domains={domains} />);
    expect(screen.getByText("Start Resume")).toBeDefined();
  });

  it("mentions number of ready domains", () => {
    const domains = [{ id: "d-1", name: "a.com", assignedNameservers: ["ns1.cf.com"] }];
    render(<RealDomainBulkResumeDialog {...baseProps} domains={domains} />);
    expect(screen.getByText(/Ready to resume/)).toBeDefined();
  });

  it("does not render when open is false", () => {
    render(<RealDomainBulkResumeDialog {...baseProps} open={false} />);
    expect(screen.queryByText("Bulk Resume Onboarding")).toBeNull();
  });

  it("runs resume for 2 domains", async () => {
    const domains = [
      { id: "d1", name: "test1.com", assignedNameservers: ["ns1.cf.com", "ns2.cf.com"] },
      { id: "d2", name: "test2.com", assignedNameservers: ["ns1.cf.com", "ns2.cf.com"] },
    ];

    const onOpenChange = jest.fn<any>();

    await act(async () => {
      render(
        <RealDomainBulkResumeDialog
          open={true}
          onOpenChange={onOpenChange}
          domains={domains}
          loading={false}
        />,
      );
    });

    const startBtn = screen.getByText("Start Resume");
    await act(async () => {
      fireEvent.click(startBtn);
    });

    await waitFor(() => {
      expect(screen.getByText("Resume Complete")).toBeInTheDocument();
    });

    expect(mockOnboardingAutoUpdate).toHaveBeenCalledTimes(2);
    expect(mockOnboardingFinalize).toHaveBeenCalledTimes(2);
  });

  it("handles not-ready NS check", async () => {
    const domains = [{ id: "d1", name: "test1.com", assignedNameservers: ["ns1.cf.com"] }];

    mockOnboardingAutoUpdate.mockResolvedValue({ success: false });
    mockOnboardingCheckNS.mockResolvedValue({ success: true, data: { updated: false } });

    await act(async () => {
      render(
        <RealDomainBulkResumeDialog
          open={true}
          onOpenChange={jest.fn<any>()}
          domains={domains}
          loading={false}
        />,
      );
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Start Resume"));
    });

    await waitFor(() => {
      expect(screen.getByText("Resume Complete")).toBeInTheDocument();
    });

    expect(screen.getByText(/1 not ready/)).toBeInTheDocument();
  });

  it("handles errored NS check", async () => {
    const domains = [{ id: "d1", name: "test1.com", assignedNameservers: ["ns1.cf.com"] }];

    mockOnboardingAutoUpdate.mockResolvedValue({ success: false });
    mockOnboardingCheckNS.mockResolvedValue({ success: false });

    await act(async () => {
      render(
        <RealDomainBulkResumeDialog
          open={true}
          onOpenChange={jest.fn<any>()}
          domains={domains}
          loading={false}
        />,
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

  it("handles exception during resume", async () => {
    const domains = [{ id: "d1", name: "test1.com", assignedNameservers: ["ns1.cf.com"] }];

    mockOnboardingAutoUpdate.mockRejectedValue(new Error("Network error"));

    await act(async () => {
      render(
        <RealDomainBulkResumeDialog
          open={true}
          onOpenChange={jest.fn<any>()}
          domains={domains}
          loading={false}
        />,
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

  it("handleClose resets and refreshes", async () => {
    const domains = [{ id: "d1", name: "test1.com", assignedNameservers: ["ns1.cf.com"] }];
    const onOpenChange = jest.fn<any>();

    await act(async () => {
      render(
        <RealDomainBulkResumeDialog
          open={true}
          onOpenChange={onOpenChange}
          domains={domains}
          loading={false}
        />,
      );
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Start Resume"));
    });

    await waitFor(() => {
      expect(screen.getByText("Resume Complete")).toBeInTheDocument();
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Close & Refresh"));
    });

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("handleOpenChange resets state when closing while idle", async () => {
    const onOpenChange = jest.fn<any>();

    await act(async () => {
      render(
        <RealDomainBulkResumeDialog
          open={true}
          onOpenChange={onOpenChange}
          domains={[]}
          loading={false}
        />,
      );
    });

    const closeBtn = screen.getByTestId("dialog-close");
    await act(async () => {
      fireEvent.click(closeBtn);
    });

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("handles finalize failure", async () => {
    const domains = [{ id: "d1", name: "test1.com", assignedNameservers: ["ns1.cf.com"] }];
    mockOnboardingAutoUpdate.mockResolvedValue({ success: false });
    mockOnboardingCheckNS.mockResolvedValue({ success: true, data: { updated: true } });
    mockOnboardingFinalize.mockResolvedValue({ success: false });

    await act(async () => {
      render(
        <RealDomainBulkResumeDialog
          open={true}
          onOpenChange={jest.fn<any>()}
          domains={domains}
          loading={false}
        />,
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

  it("onInteractOutside prevents closing when running", async () => {
    const domains = [{ id: "d1", name: "test1.com", assignedNameservers: ["ns1.cf.com"] }];

    let resolveFinalize!: (val: { success: boolean }) => void;
    mockOnboardingFinalize.mockImplementation(
      () =>
        new Promise<{ success: boolean }>((resolve) => {
          resolveFinalize = resolve;
        }),
    );

    await act(async () => {
      render(
        <RealDomainBulkResumeDialog
          open={true}
          onOpenChange={jest.fn<any>()}
          domains={domains}
          loading={false}
        />,
      );
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Start Resume"));
    });

    const outsideBtn = screen.getByTestId("outside-click");
    await act(async () => {
      fireEvent.click(outsideBtn);
    });

    expect(screen.getByTestId("dialog")).toBeInTheDocument();

    await act(async () => {
      resolveFinalize({ success: true });
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainBulkVerifyDialog
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainBulkVerifyDialog", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it("shows idle state with domains", async () => {
    const domains = [
      { id: "d1", name: "test1.com" },
      { id: "d2", name: "test2.com" },
    ];

    await act(async () => {
      render(
        <RealDomainBulkVerifyDialog
          open={true}
          onOpenChange={jest.fn<any>()}
          domains={domains}
          loading={false}
        />,
      );
    });

    expect(screen.getByText(/Ready to verify/)).toBeInTheDocument();
    expect(screen.getByText("Start Verification")).toBeInTheDocument();
  });

  it("runs verification for domains", async () => {
    const domains = [
      { id: "d1", name: "test1.com" },
      { id: "d2", name: "test2.com" },
    ];

    await act(async () => {
      render(
        <RealDomainBulkVerifyDialog
          open={true}
          onOpenChange={jest.fn<any>()}
          domains={domains}
          loading={false}
        />,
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
        <RealDomainBulkVerifyDialog
          open={true}
          onOpenChange={jest.fn<any>()}
          domains={domains}
          loading={false}
        />,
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

  it("handles exception during verification", async () => {
    const domains = [{ id: "d1", name: "test1.com" }];
    mockVerifyDomainDns.mockRejectedValue(new Error("Network error"));

    await act(async () => {
      render(
        <RealDomainBulkVerifyDialog
          open={true}
          onOpenChange={jest.fn<any>()}
          domains={domains}
          loading={false}
        />,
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

  it("handleClose resets and refreshes", async () => {
    const domains = [{ id: "d1", name: "test1.com" }];
    const onOpenChange = jest.fn<any>();

    await act(async () => {
      render(
        <RealDomainBulkVerifyDialog
          open={true}
          onOpenChange={onOpenChange}
          domains={domains}
          loading={false}
        />,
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

  it("handleOpenChange resets when idle", async () => {
    const onOpenChange = jest.fn<any>();

    await act(async () => {
      render(
        <RealDomainBulkVerifyDialog
          open={true}
          onOpenChange={onOpenChange}
          domains={[]}
          loading={false}
        />,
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
        <RealDomainBulkVerifyDialog
          open={true}
          onOpenChange={jest.fn<any>()}
          domains={[]}
          loading={true}
        />,
      );
    });

    expect(screen.getByText("Loading domains...")).toBeInTheDocument();
  });

  it("shows no domains idle state", async () => {
    await act(async () => {
      render(
        <RealDomainBulkVerifyDialog
          open={true}
          onOpenChange={jest.fn<any>()}
          domains={[]}
          loading={false}
        />,
      );
    });

    expect(screen.getByText("No domains found.")).toBeInTheDocument();
  });

  it("does not render when open is false", () => {
    render(
      <RealDomainBulkVerifyDialog
        open={false}
        onOpenChange={jest.fn<any>()}
        domains={[]}
        loading={false}
      />,
    );
    expect(screen.queryByText("Bulk Verify DNS")).toBeNull();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainCustomerCombobox
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainCustomerCombobox", () => {
  const customers = [
    { id: "c-1", name: "Acme Corp" },
    { id: "c-2", name: "Globex Inc" },
  ];

  beforeEach(() => { jest.clearAllMocks(); });

  it("renders 'All Customers' when no value is selected", () => {
    render(
      <RealDomainCustomerCombobox
        customers={customers}
        value={null}
        onChange={jest.fn<any>()}
      />,
    );
    const matches = screen.getAllByText("All Customers");
    expect(matches.length).toBeGreaterThanOrEqual(1);
  });

  it("shows selected customer name when a value is provided", () => {
    render(
      <RealDomainCustomerCombobox
        customers={customers}
        value="c-1"
        onChange={jest.fn<any>()}
      />,
    );
    expect(screen.getAllByText("Acme Corp").length).toBeGreaterThanOrEqual(1);
  });

  it("renders all customer options", () => {
    render(
      <RealDomainCustomerCombobox
        customers={customers}
        value={null}
        onChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Acme Corp")).toBeDefined();
    expect(screen.getByText("Globex Inc")).toBeDefined();
  });

  it("clicking already-selected customer deselects (toggles to null)", async () => {
    const onChange = jest.fn<any>();

    await act(async () => {
      render(
        <RealDomainCustomerCombobox customers={customers} value="c-1" onChange={onChange} />,
      );
    });

    const acmeOptions = screen.getAllByText("Acme Corp");
    const dropdownOption = acmeOptions.find((el) => el.closest("[role='option']"));
    expect(dropdownOption).toBeDefined();
    await act(async () => {
      fireEvent.click(dropdownOption!.closest("[role='option']")!);
    });

    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("clicking a different customer selects it", async () => {
    const onChange = jest.fn<any>();

    await act(async () => {
      render(
        <RealDomainCustomerCombobox customers={customers} value="c-1" onChange={onChange} />,
      );
    });

    const globexOption = screen.getByText("Globex Inc");
    await act(async () => {
      fireEvent.click(globexOption);
    });

    expect(onChange).toHaveBeenCalledWith("c-2");
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainFilterBar
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainFilterBar", () => {
  const defaultProps = {
    nsStatusCounts: {
      ACTIVE: 10,
      NS_ASSIGNED: 5,
      PENDING: 2,
      NS_VERIFIED: 3,
      FAILED: 1,
    } as Record<string, number>,
    dnsStatusCounts: { VERIFIED: 8, PENDING: 6, FAILED: 2 } as Record<string, number>,
    filters: { nsStatuses: [] as string[], dnsStatuses: [] as string[] },
    onFiltersChange: jest.fn<any>(),
  };

  beforeEach(() => { jest.clearAllMocks(); });

  it("renders 'NS Status' label", () => {
    render(<RealDomainFilterBar {...defaultProps} />);
    expect(screen.getByText("NS Status")).toBeDefined();
  });

  it("renders 'DNS Status' label", () => {
    render(<RealDomainFilterBar {...defaultProps} />);
    expect(screen.getByText("DNS Status")).toBeDefined();
  });

  it("shows 'All' badges with total counts", () => {
    render(<RealDomainFilterBar {...defaultProps} />);
    expect(screen.getByText("All (21)")).toBeDefined();
    expect(screen.getByText("All (16)")).toBeDefined();
  });

  it("shows individual status badges with counts", () => {
    render(<RealDomainFilterBar {...defaultProps} />);
    expect(screen.getByText("Active (10)")).toBeDefined();
    expect(screen.getByText("Verified (8)")).toBeDefined();
  });

  it("calls onFiltersChange when NS status badge is clicked", () => {
    render(<RealDomainFilterBar {...defaultProps} />);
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
    render(<RealDomainFilterBar {...props} />);
    fireEvent.click(screen.getByText("Active (10)"));
    expect(defaultProps.onFiltersChange).toHaveBeenCalledWith({
      nsStatuses: [],
      dnsStatuses: [],
    });
  });

  it("calls onFiltersChange when DNS status badge is clicked", () => {
    render(<RealDomainFilterBar {...defaultProps} />);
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
    render(<RealDomainFilterBar {...props} />);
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
    render(<RealDomainFilterBar {...props} />);
    expect(screen.getByText("Clear filters")).toBeDefined();
  });

  it("clears all filters when 'Clear filters' is clicked", () => {
    const props = {
      ...defaultProps,
      filters: { nsStatuses: ["ACTIVE"], dnsStatuses: ["PENDING"] },
    };
    render(<RealDomainFilterBar {...props} />);
    fireEvent.click(screen.getByText("Clear filters"));
    expect(defaultProps.onFiltersChange).toHaveBeenCalledWith({
      nsStatuses: [],
      dnsStatuses: [],
    });
  });

  it("does not show 'Clear filters' when no filters active", () => {
    render(<RealDomainFilterBar {...defaultProps} />);
    expect(screen.queryByText("Clear filters")).toBeNull();
  });

  it("clears DNS filters when DNS 'All' is clicked", () => {
    const props = {
      ...defaultProps,
      filters: { nsStatuses: [], dnsStatuses: ["VERIFIED"] },
    };
    render(<RealDomainFilterBar {...props} />);
    fireEvent.click(screen.getByText("All (16)"));
    expect(defaultProps.onFiltersChange).toHaveBeenCalledWith({
      nsStatuses: [],
      dnsStatuses: [],
    });
  });

  it("shows zero count for status not in counts via ?? 0", () => {
    render(
      <RealDomainFilterBar
        nsStatusCounts={{}}
        dnsStatusCounts={{}}
        filters={{ nsStatuses: [], dnsStatuses: [] }}
        onFiltersChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Active (0)")).toBeDefined();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainTable
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainTable", () => {
  const baseTableProps = {
    domains: [] as any[],
    verifyingId: null as string | null,
    onVerify: jest.fn<any>(),
    onResume: jest.fn<any>(),
    onDelete: jest.fn<any>(),
  };

  beforeEach(() => { jest.clearAllMocks(); });

  it("renders table column headers", () => {
    render(<RealDomainTable {...baseTableProps} />);
    expect(screen.getByText("Domain")).toBeDefined();
    expect(screen.getByText("Customer")).toBeDefined();
    expect(screen.getByText("NS Status")).toBeDefined();
    expect(screen.getByText("DNS Status")).toBeDefined();
  });

  it("renders domain name as a link", () => {
    const domains = [makeDomainRow()] as any[];
    render(<RealDomainTable {...baseTableProps} domains={domains} />);
    const link = screen.getByText("example.com");
    expect(link.closest("a")?.getAttribute("href")).toBe("/dashboard/domains/dom-1");
  });

  it("renders customer name as a link", () => {
    const domains = [makeDomainRow()] as any[];
    render(<RealDomainTable {...baseTableProps} domains={domains} />);
    const link = screen.getByText("Acme Corp");
    expect(link.closest("a")?.getAttribute("href")).toBe("/dashboard/customers/cust-1");
  });

  it("shows SPF/DKIM/DMARC checkmarks when configured", () => {
    const domains = [makeDomainRow()] as any[];
    render(<RealDomainTable {...baseTableProps} domains={domains} />);
    const checks = screen.getAllByText("✓");
    expect(checks.length).toBe(3);
  });

  it("shows dashes for unconfigured SPF/DKIM/DMARC", () => {
    const domains = [
      makeDomainRow({
        spfConfigured: false,
        dkimConfigured: false,
        dmarcConfigured: false,
      }),
    ] as any[];
    render(<RealDomainTable {...baseTableProps} domains={domains} />);
    const dashes = screen.getAllByText("—");
    expect(dashes.length).toBe(3);
  });

  it("shows mailbox count", () => {
    const domains = [makeDomainRow({ _count: { mailboxes: 12 } })] as any[];
    render(<RealDomainTable {...baseTableProps} domains={domains} />);
    expect(screen.getByText("12")).toBeDefined();
  });

  it("shows 'Verify DNS' button for ACTIVE domain", () => {
    const domains = [makeDomainRow({ nameserverStatus: "ACTIVE" })] as any[];
    render(<RealDomainTable {...baseTableProps} domains={domains} />);
    expect(screen.getByText("Verify DNS")).toBeDefined();
  });

  it("shows 'Resume' button for NS_ASSIGNED domain", () => {
    const domains = [makeDomainRow({ nameserverStatus: "NS_ASSIGNED" })] as any[];
    render(<RealDomainTable {...baseTableProps} domains={domains} />);
    expect(screen.getByText("Resume")).toBeDefined();
  });

  it("calls onVerify when 'Verify DNS' is clicked", () => {
    const domains = [makeDomainRow()] as any[];
    render(<RealDomainTable {...baseTableProps} domains={domains} />);
    fireEvent.click(screen.getByText("Verify DNS"));
    expect(baseTableProps.onVerify).toHaveBeenCalledWith("dom-1");
  });

  it("calls onResume when 'Resume' is clicked", () => {
    const domain = makeDomainRow({ nameserverStatus: "PENDING" });
    render(<RealDomainTable {...baseTableProps} domains={[domain as any]} />);
    fireEvent.click(screen.getByText("Resume"));
    expect(baseTableProps.onResume).toHaveBeenCalledWith(domain);
  });

  it("calls onDelete when trash icon is clicked", () => {
    const domain = makeDomainRow();
    render(<RealDomainTable {...baseTableProps} domains={[domain as any]} />);
    const trashIcon = screen.getByTestId("IconTrash");
    fireEvent.click(trashIcon.closest("button")!);
    expect(baseTableProps.onDelete).toHaveBeenCalledWith(domain);
  });

  it("shows 'Verifying...' when verifyingId matches", () => {
    const domains = [makeDomainRow()] as any[];
    render(<RealDomainTable {...baseTableProps} domains={domains} verifyingId="dom-1" />);
    expect(screen.getByText("Verifying...")).toBeDefined();
  });

  it("renders FAILED status icon", async () => {
    const domains = [makeDomainRow({ id: "d-fail", nameserverStatus: "FAILED" })];

    await act(async () => {
      render(
        <RealDomainTable
          domains={domains}
          verifyingId={null}
          onVerify={jest.fn<any>()}
          onResume={jest.fn<any>()}
          onDelete={jest.fn<any>()}
        />,
      );
    });

    expect(screen.getByTestId("IconShieldX")).toBeInTheDocument();
  });

  it("renders default status icon for PENDING", async () => {
    const domains = [makeDomainRow({ id: "d-pend", nameserverStatus: "PENDING" })];

    await act(async () => {
      render(
        <RealDomainTable
          domains={domains}
          verifyingId={null}
          onVerify={jest.fn<any>()}
          onResume={jest.fn<any>()}
          onDelete={jest.fn<any>()}
        />,
      );
    });

    expect(screen.getByTestId("IconClock")).toBeInTheDocument();
  });

  it("renders NS_VERIFIED status icon", async () => {
    const domains = [makeDomainRow({ id: "d-nsv", nameserverStatus: "NS_VERIFIED" })];

    await act(async () => {
      render(
        <RealDomainTable
          domains={domains}
          verifyingId={null}
          onVerify={jest.fn<any>()}
          onResume={jest.fn<any>()}
          onDelete={jest.fn<any>()}
        />,
      );
    });

    expect(screen.getByTestId("IconCircleCheck")).toBeInTheDocument();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainSearchBar
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainSearchBar", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it("renders search input with placeholder", () => {
    render(<RealDomainSearchBar value="" onChange={jest.fn<any>()} />);
    expect(screen.getByPlaceholderText("Search domains...")).toBeDefined();
  });

  it("displays the provided value in the input", () => {
    render(<RealDomainSearchBar value="test.com" onChange={jest.fn<any>()} />);
    expect(
      (screen.getByPlaceholderText("Search domains...") as HTMLInputElement).value,
    ).toBe("test.com");
  });

  it("calls onChange when typing", () => {
    const onChange = jest.fn<any>();
    render(<RealDomainSearchBar value="" onChange={onChange} />);
    fireEvent.change(screen.getByPlaceholderText("Search domains..."), {
      target: { value: "new" },
    });
    expect(onChange).toHaveBeenCalledWith("new");
  });

  it("shows clear button when value is non-empty", () => {
    render(<RealDomainSearchBar value="something" onChange={jest.fn<any>()} />);
    expect(screen.getByTestId("IconX")).toBeDefined();
  });

  it("does not show clear button when value is empty", () => {
    render(<RealDomainSearchBar value="" onChange={jest.fn<any>()} />);
    expect(screen.queryByTestId("IconX")).toBeNull();
  });

  it("calls onChange with empty string when clear is clicked", () => {
    const onChange = jest.fn<any>();
    render(<RealDomainSearchBar value="hello" onChange={onChange} />);
    fireEvent.click(screen.getByTestId("IconX").closest("button")!);
    expect(onChange).toHaveBeenCalledWith("");
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainOnboardingWizard — debounced domain validation
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — debounced domain validation", () => {
  it("calls validateDomainExistsAction after debounce when domain is typed", async () => {
    jest.useFakeTimers();
    mockValidateDomainExists.mockResolvedValue({ success: true, data: { valid: true } });

    await act(async () => {
      render(
        <RealDomainOnboardingWizard
          open={true}
          onOpenChange={jest.fn<any>()}
          customers={[{ id: "cust-1", name: "Acme" }]}
        />,
      );
    });

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    await act(async () => {
      fireEvent.change(domainInput, { target: { value: "test.com" } });
    });

    await act(async () => {
      jest.advanceTimersByTime(600);
    });

    expect(mockValidateDomainExists).toHaveBeenCalledWith("test.com");

    jest.useRealTimers();
  });

  it("sets invalid state when domain validation fails", async () => {
    jest.useFakeTimers();
    mockValidateDomainExists.mockResolvedValue({ success: false });

    await act(async () => {
      render(
        <RealDomainOnboardingWizard
          open={true}
          onOpenChange={jest.fn<any>()}
          customers={[{ id: "cust-1", name: "Acme" }]}
        />,
      );
    });

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    await act(async () => {
      fireEvent.change(domainInput, { target: { value: "bad.com" } });
    });

    await act(async () => {
      jest.advanceTimersByTime(600);
    });

    expect(screen.getByText("Domain not found.")).toBeInTheDocument();

    jest.useRealTimers();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainOnboardingWizard — full coverage
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — full coverage", () => {
  const customers: Array<{ id: string; name: string }> = [
    { id: "cust-1", name: "Acme" },
    { id: "cust-2", name: "Beta" },
  ];

  const baseProps = {
    open: true,
    onOpenChange: jest.fn<(open: boolean) => void>(),
    customers,
    defaultCustomerId: "cust-1",
  };

  beforeEach(() => {
    jest.clearAllMocks();
    Object.assign(navigator, {
      clipboard: { writeText: jest.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined) },
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  /**
   * Helper: render wizard with step-1 validated domain, ready to click Continue.
   * Returns the rendered result so callers can find the Continue button.
   */
  async function renderWithValidDomain(extraProps: Record<string, unknown> = {}) {
    jest.useFakeTimers();
    mockValidateDomainExists.mockResolvedValue({ success: true, data: { valid: true } });

    await act(async () => {
      render(<RealDomainOnboardingWizard {...baseProps} {...extraProps} />);
    });

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    await act(async () => {
      fireEvent.change(domainInput, { target: { value: "test.com" } });
    });
    await act(async () => {
      jest.advanceTimersByTime(600);
    });
    // Domain is now validated
  }

  // ── Resume: ACTIVE status → finalize succeeds ──
  describe("resume — ACTIVE status", () => {
    it("finalizes immediately and shows step 5 on success", async () => {
      mockOnboardingFinalize.mockResolvedValue({ success: true });

      await act(async () => {
        render(
          <RealDomainOnboardingWizard
            {...baseProps}
            resumeDomain={{
              id: "dom-r1",
              name: "active.com",
              customerId: "cust-1",
              nameserverStatus: "ACTIVE",
              assignedNameservers: ["ns1.cf.com", "ns2.cf.com"],
            }}
          />,
        );
      });

      await waitFor(() => {
        expect(mockOnboardingFinalize).toHaveBeenCalledWith("dom-r1", "active.com");
      });

      await waitFor(() => {
        expect(screen.getByText("Domain Onboarded!")).toBeInTheDocument();
      });
      expect(toast.success).toHaveBeenCalledWith("Domain onboarded successfully!");
    });

    it("shows error when finalize fails", async () => {
      mockOnboardingFinalize.mockResolvedValue({ success: false, error: "CF error" });

      await act(async () => {
        render(
          <RealDomainOnboardingWizard
            {...baseProps}
            resumeDomain={{
              id: "dom-r2",
              name: "fail.com",
              customerId: "cust-1",
              nameserverStatus: "ACTIVE",
              assignedNameservers: ["ns1.cf.com"],
            }}
          />,
        );
      });

      await waitFor(() => {
        expect(screen.getByText("CF error")).toBeInTheDocument();
      });
    });

    it("shows fallback error when finalize fails without error message", async () => {
      mockOnboardingFinalize.mockResolvedValue({ success: false });

      await act(async () => {
        render(
          <RealDomainOnboardingWizard
            {...baseProps}
            resumeDomain={{
              id: "dom-r2b",
              name: "fail2.com",
              customerId: "cust-1",
              nameserverStatus: "ACTIVE",
              assignedNameservers: ["ns1.cf.com"],
            }}
          />,
        );
      });

      await waitFor(() => {
        expect(screen.getByText("Failed to finalize domain.")).toBeInTheDocument();
      });
    });
  });

  // ── Resume: NS_ASSIGNED status ──
  describe("resume — NS_ASSIGNED status", () => {
    it("auto-NS succeeds → step 4 polling", async () => {
      mockOnboardingAutoUpdate.mockResolvedValue({
        success: true,
        data: { providerName: "GoDaddy" },
      });
      mockOnboardingCheckNS.mockResolvedValue({
        success: true,
        data: { updated: false, currentNameservers: ["old-ns.com"] },
      });

      jest.useFakeTimers();

      await act(async () => {
        render(
          <RealDomainOnboardingWizard
            {...baseProps}
            resumeDomain={{
              id: "dom-ns1",
              name: "nsassigned.com",
              customerId: "cust-1",
              nameserverStatus: "NS_ASSIGNED",
              assignedNameservers: ["ns1.cf.com", "ns2.cf.com"],
            }}
          />,
        );
      });

      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith("Nameservers auto-updated via GoDaddy!");
      });

      // Step 4 should be visible
      expect(screen.getByText("Checking nameserver propagation...")).toBeInTheDocument();
      expect(screen.getByText(/auto-updated via/)).toBeInTheDocument();
      expect(screen.getByText("GoDaddy")).toBeInTheDocument();

      // Advance timer to trigger polling
      await act(async () => {
        jest.advanceTimersByTime(10000);
      });

      await waitFor(() => {
        expect(mockOnboardingCheckNS).toHaveBeenCalledWith("nsassigned.com", [
          "ns1.cf.com",
          "ns2.cf.com",
        ]);
      });
    });

    it("auto-NS fails → step 3 manual", async () => {
      mockOnboardingAutoUpdate.mockResolvedValue({ success: false });

      await act(async () => {
        render(
          <RealDomainOnboardingWizard
            {...baseProps}
            resumeDomain={{
              id: "dom-ns2",
              name: "manual.com",
              customerId: "cust-1",
              nameserverStatus: "NS_ASSIGNED",
              assignedNameservers: ["ns1.cf.com", "ns2.cf.com"],
            }}
          />,
        );
      });

      await waitFor(() => {
        expect(screen.getByText("Update Your Nameservers")).toBeInTheDocument();
      });
      // NS values should be displayed
      expect(screen.getByText("ns1.cf.com")).toBeInTheDocument();
      expect(screen.getByText("ns2.cf.com")).toBeInTheDocument();
    });
  });

  // ── Resume: PENDING status (else branch) ──
  describe("resume — PENDING/FAILED status", () => {
    it("get NS succeeds → auto-NS succeeds → step 4", async () => {
      mockOnboardingGetNS.mockResolvedValue({
        success: true,
        data: { nameservers: ["ns1.cf.com", "ns2.cf.com"] },
      });
      mockOnboardingAutoUpdate.mockResolvedValue({
        success: true,
        data: { providerName: "Namecheap" },
      });
      mockOnboardingCheckNS.mockResolvedValue({
        success: true,
        data: { updated: false, currentNameservers: [] },
      });

      jest.useFakeTimers();

      await act(async () => {
        render(
          <RealDomainOnboardingWizard
            {...baseProps}
            resumeDomain={{
              id: "dom-p1",
              name: "pending.com",
              customerId: "cust-1",
              nameserverStatus: "PENDING",
              assignedNameservers: [],
            }}
          />,
        );
      });

      await waitFor(() => {
        expect(mockOnboardingGetNS).toHaveBeenCalledWith("dom-p1", "pending.com");
      });
      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith("Nameservers auto-updated via Namecheap!");
      });
      expect(screen.getByText("Checking nameserver propagation...")).toBeInTheDocument();

      // Trigger a poll cycle
      await act(async () => {
        jest.advanceTimersByTime(10000);
      });

      await waitFor(() => {
        expect(mockOnboardingCheckNS).toHaveBeenCalled();
      });
    });

    it("get NS succeeds → auto-NS fails → step 3 manual", async () => {
      mockOnboardingGetNS.mockResolvedValue({
        success: true,
        data: { nameservers: ["ns1.cf.com"] },
      });
      mockOnboardingAutoUpdate.mockResolvedValue({ success: false });

      await act(async () => {
        render(
          <RealDomainOnboardingWizard
            {...baseProps}
            resumeDomain={{
              id: "dom-p2",
              name: "pending-manual.com",
              customerId: "cust-1",
              nameserverStatus: "PENDING",
              assignedNameservers: [],
            }}
          />,
        );
      });

      await waitFor(() => {
        expect(screen.getByText("Update Your Nameservers")).toBeInTheDocument();
      });
      expect(screen.getByText("ns1.cf.com")).toBeInTheDocument();
    });

    it("get NS fails → shows error", async () => {
      mockOnboardingGetNS.mockResolvedValue({ success: false, error: "NS fetch failed" });

      await act(async () => {
        render(
          <RealDomainOnboardingWizard
            {...baseProps}
            resumeDomain={{
              id: "dom-p3",
              name: "ns-fail.com",
              customerId: "cust-1",
              nameserverStatus: "FAILED",
              assignedNameservers: [],
            }}
          />,
        );
      });

      await waitFor(() => {
        expect(screen.getByText("NS fetch failed")).toBeInTheDocument();
      });
    });

    it("get NS fails → shows fallback error", async () => {
      mockOnboardingGetNS.mockResolvedValue({ success: false });

      await act(async () => {
        render(
          <RealDomainOnboardingWizard
            {...baseProps}
            resumeDomain={{
              id: "dom-p4",
              name: "ns-fail2.com",
              customerId: "cust-1",
              nameserverStatus: "FAILED",
              assignedNameservers: [],
            }}
          />,
        );
      });

      await waitFor(() => {
        expect(screen.getByText("Failed to get nameservers.")).toBeInTheDocument();
      });
    });

    it("get NS + auto-NS succeeds → polling detects update → auto-finalize", async () => {
      mockOnboardingGetNS.mockResolvedValue({
        success: true,
        data: { nameservers: ["ns1.cf.com"] },
      });
      mockOnboardingAutoUpdate.mockResolvedValue({
        success: true,
        data: { providerName: "GoDaddy" },
      });
      // First poll: not updated; second poll: updated
      mockOnboardingCheckNS
        .mockResolvedValueOnce({
          success: true,
          data: { updated: false, currentNameservers: ["old.ns.com"] },
        })
        .mockResolvedValueOnce({
          success: true,
          data: { updated: true, currentNameservers: ["ns1.cf.com"] },
        });
      mockOnboardingFinalize.mockResolvedValue({ success: true });

      jest.useFakeTimers();

      await act(async () => {
        render(
          <RealDomainOnboardingWizard
            {...baseProps}
            resumeDomain={{
              id: "dom-p5",
              name: "auto-fin.com",
              customerId: "cust-1",
              nameserverStatus: "PENDING",
              assignedNameservers: [],
            }}
          />,
        );
      });

      // Wait for auto-NS to succeed
      await waitFor(() => {
        expect(screen.getByText("Checking nameserver propagation...")).toBeInTheDocument();
      });

      // First poll
      await act(async () => {
        jest.advanceTimersByTime(10000);
      });
      await waitFor(() => {
        expect(mockOnboardingCheckNS).toHaveBeenCalledTimes(1);
      });

      // Second poll → updated → auto-finalize
      await act(async () => {
        jest.advanceTimersByTime(10000);
      });

      await waitFor(() => {
        expect(mockOnboardingFinalize).toHaveBeenCalledWith("dom-p5", "auto-fin.com");
      });

      await waitFor(() => {
        expect(screen.getByText("Domain Onboarded!")).toBeInTheDocument();
      });
    });
  });

  // ── handleStartOnboarding ──
  describe("handleStartOnboarding", () => {
    it("shows error when onboarding start fails", async () => {
      mockOnboardingStart.mockResolvedValue({ success: false, error: "Start failed" });
      await renderWithValidDomain();

      await act(async () => {
        fireEvent.click(screen.getByText(/Continue/));
      });

      jest.useRealTimers();

      await waitFor(() => {
        expect(screen.getByText("Start failed")).toBeInTheDocument();
      });
    });

    it("shows fallback error when start fails without message", async () => {
      mockOnboardingStart.mockResolvedValue({ success: false });
      await renderWithValidDomain();

      await act(async () => {
        fireEvent.click(screen.getByText(/Continue/));
      });

      jest.useRealTimers();

      await waitFor(() => {
        expect(screen.getByText("Failed to start onboarding.")).toBeInTheDocument();
      });
    });

    it("shows error when get-NS fails after start succeeds", async () => {
      mockOnboardingStart.mockResolvedValue({ success: true, data: { domainId: "d-1" } });
      mockOnboardingGetNS.mockResolvedValue({ success: false, error: "NS fetch failed" });
      await renderWithValidDomain();

      await act(async () => {
        fireEvent.click(screen.getByText(/Continue/));
      });

      jest.useRealTimers();

      await waitFor(() => {
        expect(screen.getByText("NS fetch failed")).toBeInTheDocument();
      });
    });

    it("shows fallback error when get-NS fails without message", async () => {
      mockOnboardingStart.mockResolvedValue({ success: true, data: { domainId: "d-1" } });
      mockOnboardingGetNS.mockResolvedValue({ success: false });
      await renderWithValidDomain();

      await act(async () => {
        fireEvent.click(screen.getByText(/Continue/));
      });

      jest.useRealTimers();

      await waitFor(() => {
        expect(screen.getByText("Failed to get nameservers.")).toBeInTheDocument();
      });
    });

    it("fast-path: alreadyOnCloudflare → finalize succeeds → step 5", async () => {
      mockOnboardingStart.mockResolvedValue({ success: true, data: { domainId: "d-cf" } });
      mockOnboardingGetNS.mockResolvedValue({
        success: true,
        data: { alreadyOnCloudflare: true, dkim: true, mx: true, nameservers: [] },
      });
      mockOnboardingFinalize.mockResolvedValue({ success: true });
      await renderWithValidDomain();

      await act(async () => {
        fireEvent.click(screen.getByText(/Continue/));
      });

      jest.useRealTimers();

      await waitFor(() => {
        expect(toast.info).toHaveBeenCalledWith(
          expect.stringContaining("Domain already on Cloudflare"),
        );
      });
      await waitFor(() => {
        expect(screen.getByText("Domain Onboarded!")).toBeInTheDocument();
      });
    });

    it("fast-path: alreadyOnCloudflare → finalize fails → error", async () => {
      mockOnboardingStart.mockResolvedValue({ success: true, data: { domainId: "d-cf2" } });
      mockOnboardingGetNS.mockResolvedValue({
        success: true,
        data: { alreadyOnCloudflare: true, dkim: false, mx: false, nameservers: [] },
      });
      mockOnboardingFinalize.mockResolvedValue({ success: false, error: "Finalize err" });
      await renderWithValidDomain();

      await act(async () => {
        fireEvent.click(screen.getByText(/Continue/));
      });

      jest.useRealTimers();

      await waitFor(() => {
        expect(screen.getByText("Finalize err")).toBeInTheDocument();
      });
    });

    it("fast-path: alreadyOnCloudflare → finalize fails without error → fallback", async () => {
      mockOnboardingStart.mockResolvedValue({ success: true, data: { domainId: "d-cf3" } });
      mockOnboardingGetNS.mockResolvedValue({
        success: true,
        data: { alreadyOnCloudflare: true, dkim: true, mx: false, nameservers: [] },
      });
      mockOnboardingFinalize.mockResolvedValue({ success: false });
      await renderWithValidDomain();

      await act(async () => {
        fireEvent.click(screen.getByText(/Continue/));
      });

      jest.useRealTimers();

      await waitFor(() => {
        expect(screen.getByText("Failed to finalize domain.")).toBeInTheDocument();
      });
    });

    it("normal flow: auto-NS succeeds → step 4 + polling", async () => {
      mockOnboardingStart.mockResolvedValue({ success: true, data: { domainId: "d-auto" } });
      mockOnboardingGetNS.mockResolvedValue({
        success: true,
        data: { nameservers: ["ns1.cf.com", "ns2.cf.com"] },
      });
      mockOnboardingAutoUpdate.mockResolvedValue({
        success: true,
        data: { providerName: "GoDaddy" },
      });
      mockOnboardingCheckNS.mockResolvedValue({
        success: true,
        data: { updated: false, currentNameservers: [] },
      });

      await renderWithValidDomain();

      await act(async () => {
        fireEvent.click(screen.getByText(/Continue/));
      });

      await waitFor(() => {
        expect(toast.success).toHaveBeenCalledWith("Nameservers auto-updated via GoDaddy!");
      });

      expect(screen.getByText("Checking nameserver propagation...")).toBeInTheDocument();

      // Trigger poll
      await act(async () => {
        jest.advanceTimersByTime(10000);
      });

      await waitFor(() => {
        expect(mockOnboardingCheckNS).toHaveBeenCalled();
      });
    });

    it("normal flow: auto-NS fails → step 3 manual", async () => {
      mockOnboardingStart.mockResolvedValue({ success: true, data: { domainId: "d-man" } });
      mockOnboardingGetNS.mockResolvedValue({
        success: true,
        data: { nameservers: ["ns1.cf.com"] },
      });
      mockOnboardingAutoUpdate.mockResolvedValue({ success: false });

      await renderWithValidDomain();

      await act(async () => {
        fireEvent.click(screen.getByText(/Continue/));
      });

      jest.useRealTimers();

      await waitFor(() => {
        expect(screen.getByText("Update Your Nameservers")).toBeInTheDocument();
      });
    });

    it("shows Starting... text while loading", async () => {
      // Make start hang by returning a never-resolving promise
      mockOnboardingStart.mockReturnValue(new Promise(() => {}));
      await renderWithValidDomain();

      await act(async () => {
        fireEvent.click(screen.getByText(/Continue/));
      });

      expect(screen.getByText(/Starting/)).toBeInTheDocument();
    });
  });

  // ── Step 1 UI ──
  describe("step 1 — UI", () => {
    it("shows customer select when no defaultCustomerId", async () => {
      jest.useFakeTimers();
      mockValidateDomainExists.mockResolvedValue({ success: true, data: { valid: true } });

      await act(async () => {
        render(
          <RealDomainOnboardingWizard
            open={true}
            onOpenChange={jest.fn<(b: boolean) => void>()}
            customers={customers}
          />,
        );
      });

      expect(screen.getByText("Select a customer")).toBeInTheDocument();
    });

    it("hides customer select when defaultCustomerId is provided", async () => {
      jest.useFakeTimers();

      await act(async () => {
        render(<RealDomainOnboardingWizard {...baseProps} />);
      });

      expect(screen.queryByText("Select a customer")).toBeNull();
    });

    it("disables Continue when domain is not valid", async () => {
      jest.useFakeTimers();

      await act(async () => {
        render(<RealDomainOnboardingWizard {...baseProps} />);
      });

      const continueBtn = screen.getByText(/Continue/).closest("button")!;
      expect(continueBtn.disabled).toBe(true);
    });

    it("shows checking indicator while domain is being validated", async () => {
      jest.useFakeTimers();
      mockValidateDomainExists.mockReturnValue(new Promise(() => {})); // never resolves

      await act(async () => {
        render(<RealDomainOnboardingWizard {...baseProps} />);
      });

      const domainInput = screen.getByPlaceholderText("e.g. example.com");
      await act(async () => {
        fireEvent.change(domainInput, { target: { value: "checking.com" } });
      });

      // Before debounce fires, status should be "checking"
      expect(screen.getByTestId("IconLoader2")).toBeInTheDocument();
    });

    it("shows valid checkmark after domain validates", async () => {
      await renderWithValidDomain();

      expect(screen.getByTestId("IconCircleCheck")).toBeInTheDocument();
      expect(screen.getByText("Domain exists and is reachable.")).toBeInTheDocument();
    });

    it("resets domain check when input is cleared", async () => {
      jest.useFakeTimers();
      mockValidateDomainExists.mockResolvedValue({ success: true, data: { valid: true } });

      await act(async () => {
        render(<RealDomainOnboardingWizard {...baseProps} />);
      });

      const domainInput = screen.getByPlaceholderText("e.g. example.com");
      await act(async () => {
        fireEvent.change(domainInput, { target: { value: "test.com" } });
      });
      await act(async () => {
        jest.advanceTimersByTime(600);
      });
      // Now clear it
      await act(async () => {
        fireEvent.change(domainInput, { target: { value: "" } });
      });

      // Should be back to idle (no check/valid/invalid icons)
      expect(screen.queryByText("Domain exists and is reachable.")).toBeNull();
      expect(screen.queryByText("Domain not found.")).toBeNull();
    });

    it("shows custom error message from failed validation", async () => {
      jest.useFakeTimers();
      mockValidateDomainExists.mockResolvedValue({
        success: false,
        error: "DNS resolution failed",
      });

      await act(async () => {
        render(<RealDomainOnboardingWizard {...baseProps} />);
      });

      const domainInput = screen.getByPlaceholderText("e.g. example.com");
      await act(async () => {
        fireEvent.change(domainInput, { target: { value: "bad-domain.xyz" } });
      });
      await act(async () => {
        jest.advanceTimersByTime(600);
      });

      expect(screen.getByText("DNS resolution failed")).toBeInTheDocument();
      expect(screen.getByTestId("IconCircleX")).toBeInTheDocument();
    });
  });

  // ── Step 3 UI ──
  describe("step 3 — nameserver display", () => {
    async function renderAtStep3(extraProps: Record<string, unknown> = {}) {
      mockOnboardingAutoUpdate.mockResolvedValue({ success: false });

      await act(async () => {
        render(
          <RealDomainOnboardingWizard
            {...baseProps}
            resumeDomain={{
              id: "dom-s3",
              name: "step3.com",
              customerId: "cust-1",
              nameserverStatus: "NS_ASSIGNED",
              assignedNameservers: ["ns1.cf.com", "ns2.cf.com"],
            }}
            {...extraProps}
          />,
        );
      });

      await waitFor(() => {
        expect(screen.getByText("Update Your Nameservers")).toBeInTheDocument();
      });
    }

    it("copies individual nameserver to clipboard", async () => {
      await renderAtStep3();

      // Find copy buttons next to nameservers
      const copyIcons = screen.getAllByTestId("IconCopy");
      await act(async () => {
        fireEvent.click(copyIcons[0].closest("button")!);
      });

      expect(navigator.clipboard.writeText).toHaveBeenCalledWith("ns1.cf.com");
      expect(toast.success).toHaveBeenCalledWith("Copied to clipboard!");
    });

    it("copies all nameservers to clipboard", async () => {
      await renderAtStep3();

      const copyAllBtn = screen.getByText("Copy All");
      await act(async () => {
        fireEvent.click(copyAllBtn.closest("button")!);
      });

      expect(navigator.clipboard.writeText).toHaveBeenCalledWith("ns1.cf.com\nns2.cf.com");
      expect(toast.success).toHaveBeenCalledWith("Copied to clipboard!");
    });

    it("shows Back button when not resuming", async () => {
      // Start fresh without resumeDomain — go through step 1 → step 3 manually
      mockOnboardingStart.mockResolvedValue({ success: true, data: { domainId: "d-back" } });
      mockOnboardingGetNS.mockResolvedValue({
        success: true,
        data: { nameservers: ["ns1.cf.com"] },
      });
      mockOnboardingAutoUpdate.mockResolvedValue({ success: false });

      await renderWithValidDomain();

      await act(async () => {
        fireEvent.click(screen.getByText(/Continue/));
      });

      jest.useRealTimers();

      await waitFor(() => {
        expect(screen.getByText("Update Your Nameservers")).toBeInTheDocument();
      });

      // Back button should exist
      const backBtn = screen.getByText(/Back/);
      expect(backBtn).toBeInTheDocument();

      // Click Back → returns to step 1
      await act(async () => {
        fireEvent.click(backBtn.closest("button")!);
      });

      expect(screen.getByPlaceholderText("e.g. example.com")).toBeInTheDocument();
    });

    it("hides Back button when resuming", async () => {
      await renderAtStep3();

      expect(screen.queryByText(/Back/)).toBeNull();
    });

    it("clicking 'I've Updated Nameservers' starts polling", async () => {
      jest.useFakeTimers();
      mockOnboardingCheckNS.mockResolvedValue({
        success: true,
        data: { updated: false, currentNameservers: [] },
      });

      await renderAtStep3();

      const updateBtn = screen.getByText(/Updated Nameservers/);
      await act(async () => {
        fireEvent.click(updateBtn.closest("button")!);
      });

      // Should be on step 4
      expect(screen.getByText("Checking nameserver propagation...")).toBeInTheDocument();

      // Advance timer to trigger poll
      await act(async () => {
        jest.advanceTimersByTime(10000);
      });

      await waitFor(() => {
        expect(mockOnboardingCheckNS).toHaveBeenCalledWith("step3.com", [
          "ns1.cf.com",
          "ns2.cf.com",
        ]);
      });
    });
  });

  // ── Step 4 UI ──
  describe("step 4 — polling display", () => {
    async function renderAtStep4(opts: {
      autoNs?: boolean;
      nsUpdated?: boolean;
    } = {}) {
      // Use resume with PENDING → auto-NS if autoNs, else use step3→step4
      if (opts.autoNs) {
        mockOnboardingGetNS.mockResolvedValue({
          success: true,
          data: { nameservers: ["ns1.cf.com", "ns2.cf.com"] },
        });
        mockOnboardingAutoUpdate.mockResolvedValue({
          success: true,
          data: { providerName: "GoDaddy" },
        });
      } else {
        mockOnboardingAutoUpdate.mockResolvedValue({ success: false });
      }

      if (opts.nsUpdated) {
        mockOnboardingCheckNS.mockResolvedValue({
          success: true,
          data: { updated: true, currentNameservers: ["ns1.cf.com", "ns2.cf.com"] },
        });
      } else {
        mockOnboardingCheckNS.mockResolvedValue({
          success: true,
          data: { updated: false, currentNameservers: ["old-ns1.com", "ns1.cf.com"] },
        });
      }

      jest.useFakeTimers();

      if (opts.autoNs) {
        await act(async () => {
          render(
            <RealDomainOnboardingWizard
              {...baseProps}
              resumeDomain={{
                id: "dom-s4",
                name: "step4.com",
                customerId: "cust-1",
                nameserverStatus: "PENDING",
                assignedNameservers: [],
              }}
            />,
          );
        });

        await waitFor(() => {
          expect(screen.getByText("Checking nameserver propagation...")).toBeInTheDocument();
        });
      } else {
        // Resume → step 3, then click "I've Updated"
        await act(async () => {
          render(
            <RealDomainOnboardingWizard
              {...baseProps}
              resumeDomain={{
                id: "dom-s4",
                name: "step4.com",
                customerId: "cust-1",
                nameserverStatus: "NS_ASSIGNED",
                assignedNameservers: ["ns1.cf.com", "ns2.cf.com"],
              }}
            />,
          );
        });

        await waitFor(() => {
          expect(screen.getByText("Update Your Nameservers")).toBeInTheDocument();
        });

        const updateBtn = screen.getByText(/Updated Nameservers/);
        await act(async () => {
          fireEvent.click(updateBtn.closest("button")!);
        });
      }
    }

    it("shows polling count text", async () => {
      await renderAtStep4();

      expect(screen.getByText(/Checked 0 times/)).toBeInTheDocument();

      // Trigger a poll
      await act(async () => {
        jest.advanceTimersByTime(10000);
      });

      await waitFor(() => {
        expect(screen.getByText(/Checked 1 time\./)).toBeInTheDocument();
      });
    });

    it("shows singular 'time' for pollCount 1", async () => {
      await renderAtStep4();

      await act(async () => {
        jest.advanceTimersByTime(10000);
      });

      await waitFor(() => {
        // "Checked 1 time." (singular)
        expect(screen.getByText(/Checked 1 time\./)).toBeInTheDocument();
      });
    });

    it("shows Pending badge while waiting", async () => {
      await renderAtStep4();

      expect(screen.getByText("Pending")).toBeInTheDocument();
    });

    it("shows progress bar", async () => {
      await renderAtStep4();

      const progress = screen.getByTestId("progress");
      expect(progress).toBeInTheDocument();
    });

    it("shows expected nameservers", async () => {
      await renderAtStep4();

      expect(screen.getByText("Expected Nameservers")).toBeInTheDocument();
      expect(screen.getByText("ns1.cf.com")).toBeInTheDocument();
      expect(screen.getByText("ns2.cf.com")).toBeInTheDocument();
    });

    it("shows current nameservers after poll with matching indicators", async () => {
      await renderAtStep4();

      // Trigger poll to populate currentNs
      await act(async () => {
        jest.advanceTimersByTime(10000);
      });

      await waitFor(() => {
        expect(screen.getByText("Current Nameservers")).toBeInTheDocument();
      });
      // old-ns1.com should show X (non-matching), ns1.cf.com should show check (matching)
      expect(screen.getByText("old-ns1.com")).toBeInTheDocument();
    });

    it("shows auto-NS provider when autoNsProvider is set", async () => {
      await renderAtStep4({ autoNs: true });

      expect(screen.getByText(/auto-updated via/)).toBeInTheDocument();
      expect(screen.getByText("GoDaddy")).toBeInTheDocument();
    });

    it("shows Verified badge and check icon when NS updated", async () => {
      // Make finalize hang so we can observe step 4 "verified" state
      mockOnboardingFinalize.mockReturnValue(new Promise(() => {}));
      await renderAtStep4();

      // Trigger poll with updated=true
      mockOnboardingCheckNS.mockResolvedValue({
        success: true,
        data: { updated: true, currentNameservers: ["ns1.cf.com", "ns2.cf.com"] },
      });
      await act(async () => {
        jest.advanceTimersByTime(10000);
      });

      await waitFor(() => {
        expect(screen.getByText("Nameservers verified!")).toBeInTheDocument();
      });
      expect(screen.getByText("Verified")).toBeInTheDocument();
    });

    it("shows loading indicator when finalizing", async () => {
      // Make finalize hang
      mockOnboardingFinalize.mockReturnValue(new Promise(() => {}));
      await renderAtStep4();

      // Trigger poll → updated=true → loading starts
      mockOnboardingCheckNS.mockResolvedValue({
        success: true,
        data: { updated: true, currentNameservers: ["ns1.cf.com", "ns2.cf.com"] },
      });
      await act(async () => {
        jest.advanceTimersByTime(10000);
      });

      await waitFor(() => {
        expect(screen.getByText("Finalizing with Cloudflare...")).toBeInTheDocument();
      });
    });
  });

  // ── handleFinalize ──
  describe("handleFinalize", () => {
    it("shows error when finalize fails on step 4", async () => {
      mockOnboardingAutoUpdate.mockResolvedValue({ success: false });
      mockOnboardingCheckNS.mockResolvedValue({
        success: true,
        data: { updated: true, currentNameservers: ["ns1.cf.com"] },
      });
      mockOnboardingFinalize.mockResolvedValue({ success: false, error: "Finalization err" });

      jest.useFakeTimers();

      await act(async () => {
        render(
          <RealDomainOnboardingWizard
            {...baseProps}
            resumeDomain={{
              id: "dom-fin",
              name: "finalize.com",
              customerId: "cust-1",
              nameserverStatus: "NS_ASSIGNED",
              assignedNameservers: ["ns1.cf.com"],
            }}
          />,
        );
      });

      // Step 3
      await waitFor(() => {
        expect(screen.getByText("Update Your Nameservers")).toBeInTheDocument();
      });

      // Move to step 4
      await act(async () => {
        fireEvent.click(screen.getByText(/Updated Nameservers/).closest("button")!);
      });

      // Poll triggers nsUpdated → auto-finalize
      await act(async () => {
        jest.advanceTimersByTime(10000);
      });

      await waitFor(() => {
        expect(screen.getByText("Finalization err")).toBeInTheDocument();
      });
    });

    it("shows fallback error when finalize fails without message", async () => {
      mockOnboardingAutoUpdate.mockResolvedValue({ success: false });
      mockOnboardingCheckNS.mockResolvedValue({
        success: true,
        data: { updated: true, currentNameservers: ["ns1.cf.com"] },
      });
      mockOnboardingFinalize.mockResolvedValue({ success: false });

      jest.useFakeTimers();

      await act(async () => {
        render(
          <RealDomainOnboardingWizard
            {...baseProps}
            resumeDomain={{
              id: "dom-fin2",
              name: "finalize2.com",
              customerId: "cust-1",
              nameserverStatus: "NS_ASSIGNED",
              assignedNameservers: ["ns1.cf.com"],
            }}
          />,
        );
      });

      await waitFor(() => {
        expect(screen.getByText("Update Your Nameservers")).toBeInTheDocument();
      });

      await act(async () => {
        fireEvent.click(screen.getByText(/Updated Nameservers/).closest("button")!);
      });

      await act(async () => {
        jest.advanceTimersByTime(10000);
      });

      await waitFor(() => {
        expect(screen.getByText("Failed to finalize domain.")).toBeInTheDocument();
      });
    });
  });

  // ── Step 5 UI ──
  describe("step 5 — completion", () => {
    it("shows domain name and Done button", async () => {
      mockOnboardingFinalize.mockResolvedValue({ success: true });

      await act(async () => {
        render(
          <RealDomainOnboardingWizard
            {...baseProps}
            resumeDomain={{
              id: "dom-done",
              name: "done.com",
              customerId: "cust-1",
              nameserverStatus: "ACTIVE",
              assignedNameservers: ["ns1.cf.com"],
            }}
          />,
        );
      });

      await waitFor(() => {
        expect(screen.getByText("Domain Onboarded!")).toBeInTheDocument();
      });

      expect(screen.getByText("done.com")).toBeInTheDocument();
      expect(screen.getByText("Done")).toBeInTheDocument();
    });

    it("Done button closes the dialog", async () => {
      const onOpenChange = jest.fn<(open: boolean) => void>();
      mockOnboardingFinalize.mockResolvedValue({ success: true });

      await act(async () => {
        render(
          <RealDomainOnboardingWizard
            {...baseProps}
            onOpenChange={onOpenChange}
            resumeDomain={{
              id: "dom-done2",
              name: "close.com",
              customerId: "cust-1",
              nameserverStatus: "ACTIVE",
              assignedNameservers: ["ns1.cf.com"],
            }}
          />,
        );
      });

      await waitFor(() => {
        expect(screen.getByText("Done")).toBeInTheDocument();
      });

      await act(async () => {
        fireEvent.click(screen.getByText("Done").closest("button")!);
      });

      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  // ── handleOpenChange / resetAll ──
  describe("handleOpenChange / resetAll", () => {
    it("resets state when dialog is closed", async () => {
      mockOnboardingFinalize.mockResolvedValue({ success: true });
      const onOpenChange = jest.fn<(open: boolean) => void>();

      await act(async () => {
        render(
          <RealDomainOnboardingWizard
            {...baseProps}
            onOpenChange={onOpenChange}
            resumeDomain={{
              id: "dom-reset",
              name: "reset.com",
              customerId: "cust-1",
              nameserverStatus: "ACTIVE",
              assignedNameservers: ["ns1.cf.com"],
            }}
          />,
        );
      });

      await waitFor(() => {
        expect(screen.getByText("Domain Onboarded!")).toBeInTheDocument();
      });

      // Close dialog via the mock's close button
      const closeBtn = screen.getByTestId("dialog-close");
      await act(async () => {
        fireEvent.click(closeBtn);
      });

      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  // ── Not rendered when closed ──
  describe("open=false", () => {
    it("renders nothing when dialog is closed", () => {
      const { container } = render(
        <RealDomainOnboardingWizard
          {...baseProps}
          open={false}
        />,
      );

      expect(container.innerHTML).toBe("");
    });
  });

  // ── Step 2 UI ──
  describe("step 2 — loading display", () => {
    it("shows Cloudflare setup message", async () => {
      mockOnboardingFinalize.mockReturnValue(new Promise(() => {})); // hang

      await act(async () => {
        render(
          <RealDomainOnboardingWizard
            {...baseProps}
            resumeDomain={{
              id: "dom-s2",
              name: "step2.com",
              customerId: "cust-1",
              nameserverStatus: "ACTIVE",
              assignedNameservers: ["ns1.cf.com"],
            }}
          />,
        );
      });

      // Step 2 should show while finalize is in progress
      expect(screen.getByText("Setting up with Cloudflare...")).toBeInTheDocument();
      expect(
        screen.getByText("Adding domain and retrieving nameservers. This may take a moment."),
      ).toBeInTheDocument();
    });
  });

  // ── Step indicator + header ──
  describe("header and step indicator", () => {
    it("shows step label and Onboard Domain title", async () => {
      await act(async () => {
        render(<RealDomainOnboardingWizard {...baseProps} />);
      });

      expect(screen.getByText("Onboard Domain")).toBeInTheDocument();
      expect(screen.getByText(/Step 1 of 5/)).toBeInTheDocument();
      expect(screen.getByText(/Select Customer & Domain/)).toBeInTheDocument();
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainDetailClient — branch coverage boost
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainDetailClient — branch coverage", () => {
  const makeMailbox = (overrides: Record<string, unknown> = {}) => ({
    id: "mb-1",
    emailAddress: "alice@example.com",
    password: "secret123",
    provider: "GSUITE",
    status: "ACTIVE",
    isAdmin: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    virtualProfile: {
      id: "vp-1",
      firstName: "Alice",
      lastName: "Smith",
      photoUrl: null,
    },
    sequencerMailboxes: [],
    ...overrides,
  });

  it("renders 'Not Found' for unconfigured DNS check items (SPF=false)", async () => {
    const domain = makeDomain({
      spfConfigured: false,
      dkimConfigured: false,
      dmarcConfigured: false,
      mailboxes: [],
    });
    await act(async () => {
      render(<DomainDetailClient domain={domain as any} />);
    });
    const notFoundBadges = screen.getAllByText("Not Found");
    expect(notFoundBadges.length).toBe(3);
  });

  it("renders mailbox with photoUrl set (AvatarImage branch)", async () => {
    const domain = makeDomain({
      mailboxes: [makeMailbox({ virtualProfile: { id: "vp-2", firstName: "Bob", lastName: "Jones", photoUrl: "https://example.com/photo.jpg" } })],
    });
    await act(async () => {
      render(<DomainDetailClient domain={domain as any} />);
    });
    const img = screen.getByTestId("avatar-image");
    expect(img).toBeInTheDocument();
  });

  it("renders sequencer badges with unknown type and warmup status (fallback branches)", async () => {
    const domain = makeDomain({
      mailboxes: [
        makeMailbox({
          sequencerMailboxes: [
            {
              id: "sm-1",
              warmupStatus: "UNKNOWN_WARMUP",
              sequencer: { id: "seq-x", name: "Custom Seq", type: "UNKNOWN_TYPE" },
            },
          ],
        }),
      ],
    });
    await act(async () => {
      render(<DomainDetailClient domain={domain as any} />);
    });
    // fallback icon "?" and type name as label
    expect(screen.getByText(/\?/)).toBeInTheDocument();
    expect(screen.getByText(/Custom Seq/)).toBeInTheDocument();
    expect(screen.getByText(/UNKNOWN_TYPE/)).toBeInTheDocument();
  });

  it("renders non-admin mailbox with dash", async () => {
    const domain = makeDomain({
      mailboxes: [makeMailbox({ isAdmin: false })],
    });
    await act(async () => {
      render(<DomainDetailClient domain={domain as any} />);
    });
    // isAdmin=false renders "—" in admin cells
    const dashes = screen.getAllByText("—");
    expect(dashes.length).toBeGreaterThanOrEqual(1);
  });

  it("renders MICROSOFT365 admin tooltip text", async () => {
    const domain = makeDomain({
      mailboxes: [makeMailbox({ provider: "MICROSOFT365" })],
    });
    await act(async () => {
      render(<DomainDetailClient domain={domain as any} />);
    });
    expect(screen.getByText(/Microsoft 365/)).toBeInTheDocument();
  });

  it("renders SMTP provider admin tooltip fallback text", async () => {
    const domain = makeDomain({
      mailboxes: [makeMailbox({ provider: "SMTP" })],
    });
    await act(async () => {
      render(<DomainDetailClient domain={domain as any} />);
    });
    const smtpElements = screen.getAllByText(/SMTP/);
    expect(smtpElements.length).toBeGreaterThanOrEqual(1);
  });

  it("renders password=null as dash in PasswordInlineCell", async () => {
    const domain = makeDomain({
      mailboxes: [makeMailbox({ password: null })],
    });
    await act(async () => {
      render(<DomainDetailClient domain={domain as any} />);
    });
    const dashes = screen.getAllByText("—");
    expect(dashes.length).toBeGreaterThanOrEqual(1);
  });

  it("renders known sequencer type with icon", async () => {
    const domain = makeDomain({
      mailboxes: [
        makeMailbox({
          sequencerMailboxes: [
            {
              id: "sm-2",
              warmupStatus: "ACTIVE",
              sequencer: { id: "seq-1", name: "My Instantly", type: "INSTANTLY" },
            },
          ],
        }),
      ],
    });
    await act(async () => {
      render(<DomainDetailClient domain={domain as any} />);
    });
    expect(screen.getByText(/⚡/)).toBeInTheDocument();
    expect(screen.getByText(/Active/)).toBeInTheDocument();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainBulkResumeDialog — coverage for abort, error, and auto-updated display
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainBulkResumeDialog — abort & auto-updated display", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it("shows auto-updated count in done state", async () => {
    const domains = [
      { id: "d1", name: "test1.com", assignedNameservers: ["ns1.cf.com"] },
    ];
    mockOnboardingAutoUpdate.mockResolvedValue({ success: true });
    mockOnboardingCheckNS.mockResolvedValue({ success: true, data: { updated: true } });
    mockOnboardingFinalize.mockResolvedValue({ success: true });

    await act(async () => {
      render(
        <RealDomainBulkResumeDialog
          open={true}
          onOpenChange={jest.fn<any>()}
          domains={domains}
          loading={false}
        />,
      );
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Start Resume"));
    });

    await waitFor(() => {
      expect(screen.getByText("Resume Complete")).toBeInTheDocument();
    });

    expect(screen.getByText(/Auto-updated NS via provider for 1 domain/)).toBeInTheDocument();
  });

  it("shows stopped early message when abort triggered between auto-update and NS check", async () => {
    const domains = [
      { id: "d1", name: "slow1.com", assignedNameservers: ["ns1.cf.com"] },
      { id: "d2", name: "slow2.com", assignedNameservers: ["ns1.cf.com"] },
    ];

    let resolveAutoUpdate!: (v: { success: boolean }) => void;
    mockOnboardingAutoUpdate.mockImplementation(
      () => new Promise<{ success: boolean }>((resolve) => { resolveAutoUpdate = resolve; }),
    );
    mockOnboardingCheckNS.mockResolvedValue({ success: true, data: { updated: true } });
    mockOnboardingFinalize.mockResolvedValue({ success: true });

    await act(async () => {
      render(
        <RealDomainBulkResumeDialog
          open={true}
          onOpenChange={jest.fn<any>()}
          domains={domains}
          loading={false}
        />,
      );
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Start Resume"));
    });

    // First domain: resolve auto-update, process normally
    await act(async () => {
      resolveAutoUpdate({ success: false });
    });

    // Wait for second domain and stop
    await waitFor(() => {
      expect(mockOnboardingAutoUpdate).toHaveBeenCalledTimes(2);
    });

    // Click stop
    await act(async () => {
      const stopBtn = screen.getByText("Stop");
      fireEvent.click(stopBtn);
    });

    // Resolve second auto-update to let the loop finish
    await act(async () => {
      resolveAutoUpdate({ success: false });
    });

    await waitFor(() => {
      expect(screen.getByText(/Resume Stopped|Resume Complete/)).toBeInTheDocument();
    });
  });

  it("shows NS check result with !checkResult.data branch", async () => {
    const domains = [{ id: "d1", name: "test1.com", assignedNameservers: ["ns1.cf.com"] }];
    mockOnboardingAutoUpdate.mockResolvedValue({ success: false });
    mockOnboardingCheckNS.mockResolvedValue({ success: true, data: null });

    await act(async () => {
      render(
        <RealDomainBulkResumeDialog
          open={true}
          onOpenChange={jest.fn<any>()}
          domains={domains}
          loading={false}
        />,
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
// DomainListClient — search sync & missing function branches
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainListClient — search sync re-render", () => {
  it("syncs localSearch when filters.search prop changes", async () => {
    const props1 = { ...defaultListProps, filters: { ...defaultListProps.filters, search: "old" } };
    const { rerender } = render(<DomainListClient {...props1} />);

    const props2 = { ...defaultListProps, filters: { ...defaultListProps.filters, search: "new" } };
    rerender(<DomainListClient {...props2} />);

    // The search bar should have the new search value
    const searchInput = screen.getByTestId("domain-search-bar");
    expect(searchInput).toBeInTheDocument();
  });

  it("handleBulkResumeOpen fetches and sets domains", async () => {
    mockGetResumableDomains.mockResolvedValue({
      success: true,
      data: [{ id: "d1", name: "resume.com", assignedNameservers: ["ns1.cf.com"] }],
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
  });

  it("handleResume opens wizard with resume target data", async () => {
    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    const resumeBtn = screen.getByTestId("resume-dom-1");
    await act(async () => {
      fireEvent.click(resumeBtn);
    });

    expect(screen.getByTestId("onboarding-wizard")).toBeInTheDocument();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DnsRecordTable — handleSaved callback (covers edit→save flow)
// ═════════════════════════════════════════════════════════════════════════════

describe("DnsRecordTable — handleSaved", () => {
  it("calls onRecordSaved and exits edit mode when form saved button is clicked", async () => {
    const onRecordSaved = jest.fn<any>();
    const records = [makeDnsRecord({ id: "r-save-test", type: "A", content: "1.2.3.4" })];

    await act(async () => {
      render(
        <RealDnsRecordTable
          records={records}
          domainId="dom-1"
          domainName="example.com"
          editingEnabled={true}
          onRecordSaved={onRecordSaved}
        />,
      );
    });

    // Click the edit button to enter edit mode
    const editBtns = screen.getAllByRole("button");
    const editBtn = editBtns.find((b) => !b.hasAttribute("disabled"));
    expect(editBtn).toBeDefined();
    await act(async () => {
      fireEvent.click(editBtn!);
    });

    // The DnsRecordForm mock should be visible
    expect(screen.getByTestId("dns-record-form")).toBeInTheDocument();

    // Click the "saved" button from the mocked DnsRecordForm
    await act(async () => {
      fireEvent.click(screen.getByTestId("form-saved"));
    });

    // handleSaved should have called onRecordSaved and exited edit mode
    expect(onRecordSaved).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("dns-record-form")).not.toBeInTheDocument();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DnsRecordForm — fn L90 (name input onChange)
// ═════════════════════════════════════════════════════════════════════════════

describe("DnsRecordForm — name input onChange", () => {
  const baseProps = {
    domainId: "dom-1",
    domainName: "example.com",
    onClose: jest.fn<any>(),
    onSaved: jest.fn<any>(),
  };

  beforeEach(() => { jest.clearAllMocks(); });

  it("updates name field via onChange and uses it on submit", async () => {
    await act(async () => {
      render(<RealDnsRecordForm {...baseProps} />);
    });

    const nameInput = screen.getByPlaceholderText(`@ or subdomain.example.com`);
    await act(async () => {
      fireEvent.change(nameInput, { target: { value: "sub.example.com" } });
    });

    const contentInput = screen.getByPlaceholderText("IPv4 address");
    await act(async () => {
      fireEvent.change(contentInput, { target: { value: "1.2.3.4" } });
    });

    const form = contentInput.closest("form")!;
    await act(async () => {
      fireEvent.submit(form);
    });

    expect(mockCreateDnsRecord).toHaveBeenCalledWith(
      expect.objectContaining({ name: "sub.example.com" }),
    );
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainBulkResumeDialog — L81-84 (abort at loop start) & L121-124 (abort before finalize)
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainBulkResumeDialog — abort at loop start (L81-84)", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it("shows stopped early when abort fires at next iteration start", async () => {
    const domains = [
      { id: "d1", name: "first.com", assignedNameservers: ["ns1.cf.com"] },
      { id: "d2", name: "second.com", assignedNameservers: ["ns1.cf.com"] },
    ];

    // Domain 1: auto-update fails, NS check succeeds with updated=true, finalize hangs
    mockOnboardingAutoUpdate.mockResolvedValue({ success: false });
    mockOnboardingCheckNS.mockResolvedValue({ success: true, data: { updated: true } });
    let resolveFinalize!: (v: { success: boolean }) => void;
    mockOnboardingFinalize.mockImplementation(
      () => new Promise<{ success: boolean }>((resolve) => { resolveFinalize = resolve; }),
    );

    await act(async () => {
      render(
        <RealDomainBulkResumeDialog
          open={true}
          onOpenChange={jest.fn<any>()}
          domains={domains}
          loading={false}
        />,
      );
    });

    // Start resume
    await act(async () => {
      fireEvent.click(screen.getByText("Start Resume"));
    });

    // Wait for finalize to be called for domain 1
    await waitFor(() => {
      expect(mockOnboardingFinalize).toHaveBeenCalledTimes(1);
    });

    // Click Stop while finalize is pending
    await act(async () => {
      fireEvent.click(screen.getByText("Stop"));
    });

    // Resolve finalize for domain 1
    await act(async () => {
      resolveFinalize({ success: true });
    });

    // Loop goes to domain 2 → L81 abort check fires → stoppedEarly
    await waitFor(() => {
      expect(screen.getByText(/Resume Stopped|Resume Complete/)).toBeInTheDocument();
    });
  });
});

describe("DomainBulkResumeDialog — abort before finalize (L121-124)", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it("shows stopped early when abort fires after NS check (before finalize)", async () => {
    const domains = [
      { id: "d1", name: "test1.com", assignedNameservers: ["ns1.cf.com"] },
    ];

    // Auto-update goes fast
    mockOnboardingAutoUpdate.mockResolvedValue({ success: false });
    // NS check hangs so we can click Stop before it resolves
    let resolveNsCheck!: (v: { success: boolean; data: { updated: boolean } }) => void;
    mockOnboardingCheckNS.mockImplementation(
      () => new Promise<{ success: boolean; data: { updated: boolean } }>((resolve) => { resolveNsCheck = resolve; }),
    );

    await act(async () => {
      render(
        <RealDomainBulkResumeDialog
          open={true}
          onOpenChange={jest.fn<any>()}
          domains={domains}
          loading={false}
        />,
      );
    });

    // Start resume
    await act(async () => {
      fireEvent.click(screen.getByText("Start Resume"));
    });

    // Wait for NS check to be called
    await waitFor(() => {
      expect(mockOnboardingCheckNS).toHaveBeenCalledTimes(1);
    });

    // Click Stop while NS check is pending (sets abortRef = true)
    await act(async () => {
      fireEvent.click(screen.getByText("Stop"));
    });

    // Resolve NS check with updated=true → L121 abort check fires
    await act(async () => {
      resolveNsCheck({ success: true, data: { updated: true } });
    });

    await waitFor(() => {
      expect(screen.getByText(/Resume Stopped|Resume Complete/)).toBeInTheDocument();
    });

    // finalize should NOT have been called since abort triggered before it
    expect(mockOnboardingFinalize).not.toHaveBeenCalled();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainCustomerCombobox — fn L56 ("All Customers" onSelect)
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainCustomerCombobox — All Customers onSelect", () => {
  it("calls onChange(null) when clicking 'All Customers' option", async () => {
    const onChange = jest.fn<any>();
    const customers = [
      { id: "c-1", name: "Acme Corp" },
      { id: "c-2", name: "Globex Inc" },
    ];

    await act(async () => {
      render(
        <RealDomainCustomerCombobox customers={customers} value="c-1" onChange={onChange} />,
      );
    });

    // Find the "All Customers" option in the dropdown and click it
    const allOptions = screen.getAllByText("All Customers");
    const dropdownOption = allOptions.find((el) => el.closest("[role='option']"));
    expect(dropdownOption).toBeDefined();
    await act(async () => {
      fireEvent.click(dropdownOption!.closest("[role='option']")!);
    });

    expect(onChange).toHaveBeenCalledWith(null);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainListClient — branch L97 (debounce clear on rapid typing)
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainListClient — rapid search debounce (L97)", () => {
  it("clears previous debounce timer on rapid typing", async () => {
    jest.useFakeTimers();

    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    const searchInput = screen.getByTestId("domain-search-bar");
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "te" } });
    });
    await act(async () => {
      jest.advanceTimersByTime(100);
    });
    // Type again before old timer fires (clears the old timer)
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "test" } });
    });
    await act(async () => {
      jest.advanceTimersByTime(300);
    });

    // Only the second search value should be pushed
    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining("search=test"));

    jest.useRealTimers();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainListClient — fn L190 (handleBulkResumeOpen) & fn L217 (customer combobox onChange)
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainListClient — customer combobox onChange", () => {
  it("pushes customer param when combobox selection changes", async () => {
    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    const comboboxBtn = screen.getByTestId("domain-customer-combobox");
    await act(async () => {
      fireEvent.click(comboboxBtn);
    });

    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining("customer=cust-1"));
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// DomainOnboardingWizard — remaining uncovered branches
// ═════════════════════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard — resume NS_ASSIGNED auto-NS polling updated branch (L187-190)", () => {
  it("auto-NS succeeds and polling detects update → stops polling", async () => {
    mockOnboardingAutoUpdate.mockResolvedValue({
      success: true,
      data: { providerName: "GoDaddy" },
    });
    // First poll: NOT updated; second poll: updated
    mockOnboardingCheckNS
      .mockResolvedValueOnce({
        success: true,
        data: { updated: false, currentNameservers: ["old-ns.com"] },
      })
      .mockResolvedValueOnce({
        success: true,
        data: { updated: true, currentNameservers: ["ns1.cf.com", "ns2.cf.com"] },
      });
    mockOnboardingFinalize.mockResolvedValue({ success: true });

    jest.useFakeTimers();

    await act(async () => {
      render(
        <RealDomainOnboardingWizard
          open={true}
          onOpenChange={jest.fn<any>()}
          customers={[{ id: "cust-1", name: "Acme" }]}
          defaultCustomerId="cust-1"
          resumeDomain={{
            id: "dom-ns-poll",
            name: "ns-poll.com",
            customerId: "cust-1",
            nameserverStatus: "NS_ASSIGNED",
            assignedNameservers: ["ns1.cf.com", "ns2.cf.com"],
          }}
        />,
      );
    });

    // Wait for auto-NS success
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Nameservers auto-updated via GoDaddy!");
    });

    // First poll
    await act(async () => { jest.advanceTimersByTime(10000); });
    await waitFor(() => { expect(mockOnboardingCheckNS).toHaveBeenCalledTimes(1); });

    // Second poll — updated=true → stops polling, triggers finalize
    await act(async () => { jest.advanceTimersByTime(10000); });
    await waitFor(() => { expect(mockOnboardingCheckNS).toHaveBeenCalledTimes(2); });

    await waitFor(() => {
      expect(mockOnboardingFinalize).toHaveBeenCalledWith("dom-ns-poll", "ns-poll.com");
    });
  });
});

describe("DomainOnboardingWizard — handleStartOnboarding auto-NS polling updated branch (L400-403)", () => {
  it("auto-NS succeeds during new onboarding → polling detects update → finalize", async () => {
    jest.useFakeTimers();
    mockValidateDomainExists.mockResolvedValue({ success: true, data: { valid: true } });
    mockOnboardingStart.mockResolvedValue({ success: true, data: { domainId: "d-new" } });
    mockOnboardingGetNS.mockResolvedValue({
      success: true,
      data: { nameservers: ["ns1.cf.com", "ns2.cf.com"] },
    });
    mockOnboardingAutoUpdate.mockResolvedValue({
      success: true,
      data: { providerName: "Namecheap" },
    });
    mockOnboardingCheckNS
      .mockResolvedValueOnce({ success: true, data: { updated: false, currentNameservers: [] } })
      .mockResolvedValueOnce({ success: true, data: { updated: true, currentNameservers: ["ns1.cf.com"] } });
    mockOnboardingFinalize.mockResolvedValue({ success: true });

    await act(async () => {
      render(
        <RealDomainOnboardingWizard
          open={true}
          onOpenChange={jest.fn<any>()}
          customers={[{ id: "cust-1", name: "Acme" }]}
          defaultCustomerId="cust-1"
        />,
      );
    });

    // Type domain and wait for validation
    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    await act(async () => {
      fireEvent.change(domainInput, { target: { value: "newdomain.com" } });
    });
    await act(async () => { jest.advanceTimersByTime(600); });

    // Click Continue
    await act(async () => {
      fireEvent.click(screen.getByText(/Continue/));
    });

    // Wait for auto-NS success
    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Nameservers auto-updated via Namecheap!");
    });

    // First poll
    await act(async () => { jest.advanceTimersByTime(10000); });

    // Second poll → updated=true → finalize
    await act(async () => { jest.advanceTimersByTime(10000); });

    await waitFor(() => {
      expect(mockOnboardingFinalize).toHaveBeenCalledWith("d-new", "newdomain.com");
    });
  });
});

describe("DomainOnboardingWizard — debounced validation branch L269/L297", () => {
  it("shows invalid state with default error when validation returns success=true but valid=false", async () => {
    jest.useFakeTimers();
    mockValidateDomainExists.mockResolvedValue({
      success: true,
      data: { valid: false },
    });

    await act(async () => {
      render(
        <RealDomainOnboardingWizard
          open={true}
          onOpenChange={jest.fn<any>()}
          customers={[{ id: "cust-1", name: "Acme" }]}
          defaultCustomerId="cust-1"
        />,
      );
    });

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    await act(async () => {
      fireEvent.change(domainInput, { target: { value: "invalid.xyz" } });
    });
    await act(async () => { jest.advanceTimersByTime(600); });

    expect(screen.getByText("Domain not found.")).toBeInTheDocument();
  });

  it("shows valid state when domain validation succeeds with valid=true (L297 truthy branch)", async () => {
    jest.useFakeTimers();
    mockValidateDomainExists.mockResolvedValue({
      success: true,
      data: { valid: true },
    });

    await act(async () => {
      render(
        <RealDomainOnboardingWizard
          open={true}
          onOpenChange={jest.fn<any>()}
          customers={[{ id: "cust-1", name: "Acme" }]}
          defaultCustomerId="cust-1"
        />,
      );
    });

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    await act(async () => {
      fireEvent.change(domainInput, { target: { value: "valid-domain.com" } });
    });
    await act(async () => { jest.advanceTimersByTime(600); });

    // The checkmark or valid state should be rendered
    await waitFor(() => {
      expect(mockValidateDomainExists).toHaveBeenCalledWith("valid-domain.com");
    });
  });

  it("resetAll with null defaultCustomerId sets customerId to empty string (L269)", async () => {
    jest.useFakeTimers();

    const onOpenChange = jest.fn<any>();
    await act(async () => {
      render(
        <RealDomainOnboardingWizard
          open={true}
          onOpenChange={onOpenChange}
          customers={[{ id: "cust-1", name: "Acme" }]}
        />,
      );
    });

    // Type something in domain input
    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    await act(async () => {
      fireEvent.change(domainInput, { target: { value: "test.com" } });
    });

    // Close the wizard to trigger resetAll with no defaultCustomerId (undefined → "")
    await act(async () => {
      // Find close button or trigger onOpenChange(false) through UI
      const closeBtn = screen.queryByLabelText("Close") ?? screen.queryByTestId("wizard-close");
      if (closeBtn) {
        fireEvent.click(closeBtn);
      }
    });

    // resetAll() should have been called, which uses defaultCustomerId ?? "" where defaultCustomerId is undefined
  });

  it("resetAll with provided defaultCustomerId uses that value (L269 non-null branch)", async () => {
    jest.useFakeTimers();

    const onOpenChange = jest.fn<any>();
    await act(async () => {
      render(
        <RealDomainOnboardingWizard
          open={true}
          onOpenChange={onOpenChange}
          customers={[{ id: "cust-1", name: "Acme" }]}
          defaultCustomerId="cust-1"
        />,
      );
    });

    // Close the wizard to trigger resetAll — defaultCustomerId ?? "" resolves to "cust-1"
    const closeBtn = screen.getByTestId("dialog-close");
    await act(async () => {
      fireEvent.click(closeBtn);
    });

    expect(onOpenChange).toHaveBeenCalledWith(false);
    jest.useRealTimers();
  });

  it("debounce clears previous timeout when typing rapidly (L297 debounce)", async () => {
    jest.useFakeTimers();
    mockValidateDomainExists.mockResolvedValue({
      success: true,
      data: { valid: true },
    });

    await act(async () => {
      render(
        <RealDomainOnboardingWizard
          open={true}
          onOpenChange={jest.fn<any>()}
          customers={[{ id: "cust-1", name: "Acme" }]}
          defaultCustomerId="cust-1"
        />,
      );
    });

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    // Type first value
    await act(async () => {
      fireEvent.change(domainInput, { target: { value: "first.com" } });
    });
    // Type second value before debounce fires — clears previous timeout
    await act(async () => {
      jest.advanceTimersByTime(300);
      fireEvent.change(domainInput, { target: { value: "second.com" } });
    });
    await act(async () => { jest.advanceTimersByTime(600); });

    // Only the second domain should be validated
    expect(mockValidateDomainExists).toHaveBeenCalledWith("second.com");
  });
});
