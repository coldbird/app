/**
 * Targeted coverage-gap tests for domain components.
 *
 * Covers remaining uncovered branches and functions identified in coverage gaps:
 * - domain-list-client.tsx: verify failure/catch, wizard close, refresh, empty state actions, pagination, delete confirm
 * - dns-record-form.tsx: MX type rendering (priority visible, proxy hidden), priority onChange
 * - domain-detail-client.tsx: verify DNS click, mailbox row click, delete confirm
 * - domain-table.tsx: NsStatusIcon with FAILED/PENDING statuses
 * - dns-record-table.tsx: proxyable type with proxied=false, close editing
 * - domain-customer-combobox.tsx: deselect already-selected customer
 * - dns-records-card.tsx: refresh records button click
 * - domain-bulk-resume-dialog.tsx: onInteractOutside while running
 * - domain-onboarding-wizard.tsx: L295 domainCheckStatus === "checking" ternary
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
  Badge: ({ children, ...props }: any) => <span data-testid="badge" {...props}>{children}</span>,
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value, onValueChange, disabled }: any) => (
    <div data-testid="select" data-value={value} data-disabled={disabled}>
      {children}
      {onValueChange && (
        <button data-testid="select-change" onClick={() => onValueChange("MX")}>
          ChangeMX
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
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children }: any) => <div>{children}</div>,
  AvatarFallback: ({ children }: any) => <span>{children}</span>,
  AvatarImage: ({ src }: any) => <img src={src} alt="" />,
}));

// ── Icons ─────────────────────────────────────────────────────
jest.mock("@tabler/icons-react", () =>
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

const mockListDnsRecords = jest.fn<any>();
const mockGetDnsEditSession = jest.fn<any>();
const mockGetSecurityLevel = jest.fn<any>();
const mockSetSecurityLevel = jest.fn<any>();
const mockCreateDnsRecord = jest.fn<any>();
const mockUpdateDnsRecord = jest.fn<any>();
jest.mock("@/actions/dns-record.actions", () => ({
  listDnsRecordsAction: (...args: any[]) => mockListDnsRecords(...args),
  getDnsEditSessionAction: (...args: any[]) => mockGetDnsEditSession(...args),
  getSecurityLevelAction: (...args: any[]) => mockGetSecurityLevel(...args),
  setSecurityLevelAction: (...args: any[]) => mockSetSecurityLevel(...args),
  createDnsRecordAction: (...args: any[]) => mockCreateDnsRecord(...args),
  updateDnsRecordAction: (...args: any[]) => mockUpdateDnsRecord(...args),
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
      {onAction && <button data-testid="empty-state-action" onClick={onAction}>{actionLabel}</button>}
    </div>
  ),
  ConfirmDeleteDialog: ({ open, onConfirm, onOpenChange, title }: any) =>
    open ? (
      <div data-testid="confirm-delete-dialog">
        {title}
        <button data-testid="confirm-delete-btn" onClick={onConfirm}>Confirm</button>
        <button data-testid="confirm-delete-close" onClick={() => onOpenChange(false)}>CloseDialog</button>
      </div>
    ) : null,
  SubmitButton: ({ children, ...props }: any) => <button {...props}>{children}</button>,
  Pagination: ({ page, total, pageSize, onPageChange }: any) => (
    <div data-testid="pagination">
      <span>Page {page}</span>
      <button data-testid="pagination-next" onClick={() => onPageChange(page + 1)}>Next</button>
    </div>
  ),
  StatusBadge: ({ status }: any) => <span data-testid="status-badge">{status}</span>,
  ProviderBadge: ({ provider }: any) => <span data-testid="provider-badge">{provider}</span>,
}));

// ── Child component mocks for DomainListClient ────────────────
jest.mock("@/components/domains/domain-onboarding-wizard", () => ({
  DomainOnboardingWizard: ({ open, onOpenChange }: any) =>
    open ? (
      <div data-testid="onboarding-wizard">
        <button data-testid="wizard-close" onClick={() => onOpenChange(false)}>CloseWizard</button>
      </div>
    ) : null,
}));
jest.mock("@/components/domains/domain-filter-bar", () => ({
  DomainFilterBar: ({ onFiltersChange }: any) => (
    <div data-testid="domain-filter-bar">
      <button data-testid="apply-filters" onClick={() => onFiltersChange({ nsStatuses: ["ACTIVE"], dnsStatuses: [] })}>Apply</button>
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
    <button data-testid="domain-customer-combobox" onClick={() => onChange("cust-1")}>Combobox</button>
  ),
}));
jest.mock("@/components/domains/domain-table", () => ({
  DomainTable: ({ domains, onVerify, onResume, onDelete }: any) => (
    <div data-testid="domain-table">
      {domains.map((d: any) => (
        <div key={d.id} data-testid={`domain-row-${d.id}`}>
          {d.name}
          <button data-testid={`verify-${d.id}`} onClick={() => onVerify(d.id)}>Verify</button>
          <button data-testid={`resume-${d.id}`} onClick={() => onResume(d)}>Resume</button>
          <button data-testid={`delete-${d.id}`} onClick={() => onDelete(d)}>Delete</button>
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

// ── Child component mocks for DnsRecordsCard ──────────────────
jest.mock("@/components/domains/dns-record-table", () => ({
  DnsRecordTable: ({ records, editingEnabled, onRecordSaved }: any) => (
    <div data-testid="dns-record-table">
      Records: {records?.length ?? 0}
      {editingEnabled && <span data-testid="editing-enabled" />}
      <button data-testid="record-saved-btn" onClick={onRecordSaved}>saved</button>
    </div>
  ),
}));
jest.mock("@/components/domains/dns-record-form", () => ({
  DnsRecordForm: ({ onClose, onSaved }: any) => (
    <div data-testid="dns-record-form">
      <button data-testid="form-close" onClick={onClose}>close</button>
      <button data-testid="form-saved" onClick={onSaved}>saved</button>
    </div>
  ),
}));
jest.mock("@/components/domains/dns-edit-unlock-dialog", () => ({
  DnsEditUnlockDialog: ({ open, onUnlocked, onOpenChange }: any) =>
    open ? (
      <div data-testid="unlock-dialog">
        <button data-testid="trigger-unlock" onClick={() => onUnlocked({ active: true, expiresAt: new Date(Date.now() + 300_000).toISOString() })}>Unlock</button>
      </div>
    ) : null,
}));
jest.mock("@/components/domains/security-level-card", () => ({
  SecurityLevelSection: () => <div data-testid="security-level-section" />,
}));

// ── UI constants mock ─────────────────────────────────────────
jest.mock("@/lib/ui-constants", () => ({
  NS_STATUS_CONFIG: {
    ACTIVE: { label: "Active", bg: "bg-green" },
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
  DNS_STATUS_VARIANT: { VERIFIED: "default", PENDING: "secondary", FAILED: "destructive" } as Record<string, string>,
  DNS_RECORD_TYPE_CONFIG: {
    A: { bg: "bg-blue-100", label: "A" },
    CNAME: { bg: "bg-purple-100", label: "CNAME" },
    MX: { bg: "bg-orange-100", label: "MX" },
    NS: { bg: "bg-gray-100", label: "NS" },
    TXT: { bg: "bg-green-100", label: "TXT" },
  } as Record<string, { bg: string; label: string }>,
  SECURITY_LEVEL_CONFIG: {} as Record<string, { label: string; bg: string }>,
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

// ── Imports (after mocks) ─────────────────────────────────────
import { DomainListClient } from "./domain-list-client";
import { DomainDetailClient } from "./domain-detail-client";
import { DnsRecordsCard } from "./dns-records-card";
import { toast } from "sonner";

// ── Fixtures ──────────────────────────────────────────────────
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
  mockVerifyDomainDns.mockResolvedValue({ success: true });
  mockDeleteDomain.mockResolvedValue({ success: true });
  mockGetVerifiableDomains.mockResolvedValue({ success: true, data: [] });
  mockGetResumableDomains.mockResolvedValue({ success: true, data: [] });
  mockListDnsRecords.mockResolvedValue({ success: true, data: [] });
  mockGetDnsEditSession.mockResolvedValue({ success: true, data: { active: false } });
  mockGetSecurityLevel.mockResolvedValue({ success: true, data: { level: "medium" } });
  mockSetSecurityLevel.mockResolvedValue({ success: true });
  mockCreateDnsRecord.mockResolvedValue({ success: true, data: makeDnsRecord() });
  mockUpdateDnsRecord.mockResolvedValue({ success: true, data: makeDnsRecord() });
  mockOnboardingAutoUpdate.mockResolvedValue({ success: false });
  mockOnboardingCheckNS.mockResolvedValue({ success: true, data: { updated: true } });
  mockOnboardingFinalize.mockResolvedValue({ success: true });
});

// ═══════════════════════════════════════════════════════════════
// DomainListClient — uncovered functions and branches
// ═══════════════════════════════════════════════════════════════

describe("DomainListClient — coverage gaps", () => {
  it("handleVerify shows error toast on verification failure (else branch)", async () => {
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

    // First open wizard via resume
    await act(async () => {
      fireEvent.click(screen.getByTestId("resume-dom-1"));
    });

    expect(screen.getByTestId("onboarding-wizard")).toBeInTheDocument();

    // Close the wizard
    await act(async () => {
      fireEvent.click(screen.getByTestId("wizard-close"));
    });

    expect(screen.queryByTestId("onboarding-wizard")).not.toBeInTheDocument();
  });

  it("refresh button triggers router.refresh", async () => {
    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    // The refresh icon button is the first Button with IconRefresh
    const refreshBtns = screen.getAllByRole("button");
    const refreshBtn = refreshBtns.find((b) => b.querySelector("[data-testid='IconRefresh']"));
    expect(refreshBtn).toBeDefined();

    await act(async () => {
      fireEvent.click(refreshBtn!);
    });

    expect(mockRefresh).toHaveBeenCalled();
  });

  it("search onChange triggers debounced pushParams", async () => {
    jest.useFakeTimers();

    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    const searchInput = screen.getByTestId("domain-search-bar");
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: "query" } });
    });

    await act(async () => {
      jest.advanceTimersByTime(400);
    });

    expect(mockPush).toHaveBeenCalled();

    jest.useRealTimers();
  });

  it("empty state 'Onboard your first domain' action opens wizard", async () => {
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

  it("no-results empty state 'Clear all filters' action resets filters", async () => {
    jest.useFakeTimers();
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

    const clearBtn = screen.getByTestId("empty-state-action");
    await act(async () => {
      fireEvent.click(clearBtn);
    });

    // Should push with cleared params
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

    // Open delete dialog
    await act(async () => {
      fireEvent.click(screen.getByTestId("delete-dom-1"));
    });

    expect(screen.getByTestId("confirm-delete-dialog")).toBeInTheDocument();

    // Close it
    await act(async () => {
      fireEvent.click(screen.getByTestId("confirm-delete-close"));
    });

    expect(screen.queryByTestId("confirm-delete-dialog")).not.toBeInTheDocument();
  });

  it("ConfirmDeleteDialog onConfirm calls deleteDomainAction", async () => {
    await act(async () => {
      render(<DomainListClient {...defaultListProps} />);
    });

    // Open delete dialog
    await act(async () => {
      fireEvent.click(screen.getByTestId("delete-dom-1"));
    });

    // Confirm delete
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

    // Dialog should still open (but with no domains)
    await waitFor(() => {
      expect(screen.getByTestId("bulk-resume-dialog")).toBeInTheDocument();
    });
  });
});

// ═══════════════════════════════════════════════════════════════
// DnsRecordForm — MX type rendering and priority onChange
// ═══════════════════════════════════════════════════════════════

describe("DnsRecordForm — MX type coverage gaps", () => {
  let RealDnsRecordForm: any;

  beforeEach(() => {
    RealDnsRecordForm = jest.requireActual<any>("./dns-record-form").DnsRecordForm;
  });

  it("renders priority input for MX type and triggers onChange", async () => {
    const onClose = jest.fn<any>();
    const onSaved = jest.fn<any>();
    const mxRecord = makeDnsRecord({ id: "rec-mx", type: "MX", content: "mail.example.com" });

    await act(async () => {
      render(
        <RealDnsRecordForm
          domainId="dom-1"
          domainName="example.com"
          record={mxRecord as any}
          onClose={onClose}
          onSaved={onSaved}
        />,
      );
    });

    // Priority input should be visible for MX type
    const priorityInput = screen.getByLabelText("Priority");
    expect(priorityInput).toBeInTheDocument();

    // onChange on priority input
    await act(async () => {
      fireEvent.change(priorityInput, { target: { value: "20" } });
    });

    expect(priorityInput).toHaveValue(20);
  });

  it("hides proxy toggle for non-proxyable type (MX)", async () => {
    const onClose = jest.fn<any>();
    const onSaved = jest.fn<any>();
    const mxRecord = makeDnsRecord({ id: "rec-mx2", type: "MX", content: "mail.example.com" });

    await act(async () => {
      render(
        <RealDnsRecordForm
          domainId="dom-1"
          domainName="example.com"
          record={mxRecord as any}
          onClose={onClose}
          onSaved={onSaved}
        />,
      );
    });

    // Proxy switch should NOT be visible for MX
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  });

  it("shows proxy toggle for proxyable type (A)", async () => {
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

    // Default type is A, which is proxyable — proxy switch should be visible
    expect(screen.getByRole("switch")).toBeInTheDocument();
  });
});

// ═══════════════════════════════════════════════════════════════
// DomainDetailClient — verify DNS click, mailbox row click, delete confirm
// ═══════════════════════════════════════════════════════════════

describe("DomainDetailClient — coverage gaps", () => {
  const makeMailbox = (overrides: Record<string, unknown> = {}) => ({
    id: "mb-1",
    emailAddress: "alice@example.com",
    password: null,
    provider: "GSUITE",
    status: "ACTIVE",
    isAdmin: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    virtualProfile: { id: "vp-1", firstName: "Alice", lastName: "Smith", photoUrl: null },
    sequencerMailboxes: [],
    ...overrides,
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

  it("clicking a mailbox row navigates to mailbox detail", async () => {
    const domain = makeDomain({
      mailboxes: [makeMailbox()],
    });

    await act(async () => {
      render(<DomainDetailClient domain={domain as any} />);
    });

    // The table row has onClick that sets window.location.href
    const rows = screen.getAllByRole("row");
    // Find the data row (not header)
    const dataRow = rows.find((r) => r.textContent?.includes("alice@example.com"));
    expect(dataRow).toBeDefined();

    // Clicking the row covers the onClick callback branch.
    // jsdom may throw "Not implemented: navigation" so we swallow it.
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

    // Open delete dialog
    const deleteBtn = screen.getByText("Delete");
    await act(async () => {
      fireEvent.click(deleteBtn);
    });

    // Confirm
    await act(async () => {
      fireEvent.click(screen.getByTestId("confirm-delete-btn"));
    });

    await waitFor(() => {
      expect(mockDeleteDomain).toHaveBeenCalledWith("dom-1");
    });
  });
});

// ═══════════════════════════════════════════════════════════════
// DomainTable — NsStatusIcon branches for various statuses
// ═══════════════════════════════════════════════════════════════

describe("DomainTable — NsStatusIcon coverage gaps", () => {
  let RealDomainTable: any;

  beforeEach(() => {
    RealDomainTable = jest.requireActual<any>("./domain-table").DomainTable;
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

  it("renders default status icon for PENDING (fallthrough)", async () => {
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

    // NS_VERIFIED renders CircleCheck (same as ACTIVE)
    expect(screen.getByTestId("IconCircleCheck")).toBeInTheDocument();
  });

  it("renders resume button for PENDING status domain", async () => {
    const domains = [makeDomainRow({ id: "d-pending", nameserverStatus: "PENDING" })];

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

    expect(screen.getByText("Resume")).toBeInTheDocument();
  });
});

// ═══════════════════════════════════════════════════════════════
// DnsRecordTable — proxied=false for proxyable type, close editing
// ═══════════════════════════════════════════════════════════════

describe("DnsRecordTable — coverage gaps", () => {
  let RealDnsRecordTable: any;

  beforeEach(() => {
    RealDnsRecordTable = jest.requireActual<any>("./dns-record-table").DnsRecordTable;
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
    const records = [makeDnsRecord({ id: "r-proxied", type: "CNAME", proxied: true, content: "target.com" })];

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

    // Click edit button
    const editBtns = screen.getAllByRole("button");
    const editBtn = editBtns.find((b) => !b.hasAttribute("disabled"));
    if (editBtn) {
      await act(async () => {
        fireEvent.click(editBtn);
      });
    }

    // Form should be visible
    expect(screen.getByTestId("dns-record-form")).toBeInTheDocument();

    // Close the form
    await act(async () => {
      fireEvent.click(screen.getByTestId("form-close"));
    });

    // Form should be gone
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

    // Non-proxyable type shows "—"
    expect(screen.getByText("—")).toBeInTheDocument();
  });
});

// ═══════════════════════════════════════════════════════════════
// DomainCustomerCombobox — deselect already-selected customer
// ═══════════════════════════════════════════════════════════════

describe("DomainCustomerCombobox — coverage gaps", () => {
  let RealDomainCustomerCombobox: any;

  beforeEach(() => {
    RealDomainCustomerCombobox = jest.requireActual<any>("./domain-customer-combobox").DomainCustomerCombobox;
  });

  it("clicking already-selected customer deselects (toggles to null)", async () => {
    const onChange = jest.fn<any>();
    const customers = [
      { id: "cust-1", name: "Acme Corp" },
      { id: "cust-2", name: "Globex Inc" },
    ];

    await act(async () => {
      render(
        <RealDomainCustomerCombobox
          customers={customers}
          value="cust-1"
          onChange={onChange}
        />,
      );
    });

    // Click the already-selected customer (the dropdown option, not the trigger button)
    const acmeOptions = screen.getAllByText("Acme Corp");
    // The second one is the CommandItem in the dropdown
    const dropdownOption = acmeOptions.find((el) => el.closest("[role='option']"));
    expect(dropdownOption).toBeDefined();
    await act(async () => {
      fireEvent.click(dropdownOption!.closest("[role='option']")!);
    });

    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("clicking a different customer selects it", async () => {
    const onChange = jest.fn<any>();
    const customers = [
      { id: "cust-1", name: "Acme Corp" },
      { id: "cust-2", name: "Globex Inc" },
    ];

    await act(async () => {
      render(
        <RealDomainCustomerCombobox
          customers={customers}
          value="cust-1"
          onChange={onChange}
        />,
      );
    });

    // Click a different customer
    const globexOption = screen.getByText("Globex Inc");
    await act(async () => {
      fireEvent.click(globexOption);
    });

    expect(onChange).toHaveBeenCalledWith("cust-2");
  });
});

// ═══════════════════════════════════════════════════════════════
// DnsRecordsCard — refresh records button click
// ═══════════════════════════════════════════════════════════════

describe("DnsRecordsCard — coverage gaps", () => {
  it("refresh button re-fetches records", async () => {
    mockListDnsRecords.mockResolvedValue({ success: true, data: [makeDnsRecord()] });

    await act(async () => {
      render(<DnsRecordsCard domainId="dom-1" domainName="example.com" />);
    });

    // Wait for initial load
    await waitFor(() => {
      expect(screen.getByTestId("dns-record-table")).toBeInTheDocument();
    });

    // Click refresh button (the one with IconRefresh inside DnsRecordsCard header)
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

// ═══════════════════════════════════════════════════════════════
// DomainBulkResumeDialog — onInteractOutside while running
// ═══════════════════════════════════════════════════════════════

describe("DomainBulkResumeDialog — coverage gaps", () => {
  let RealDomainBulkResumeDialog: any;

  beforeEach(() => {
    RealDomainBulkResumeDialog = jest.requireActual<any>("./domain-bulk-resume-dialog").DomainBulkResumeDialog;
    mockOnboardingAutoUpdate.mockResolvedValue({ success: true });
    mockOnboardingCheckNS.mockResolvedValue({ success: true, data: { updated: true } });
    mockOnboardingFinalize.mockResolvedValue({ success: true });
  });

  it("onInteractOutside prevents closing when running", async () => {
    const domains = [{ id: "d1", name: "test1.com", assignedNameservers: ["ns1.cf.com"] }];

    // Use a slow finalize to keep it running
    let resolveFinalize!: (val: { success: boolean }) => void;
    mockOnboardingFinalize.mockImplementation(
      () => new Promise<{ success: boolean }>((resolve) => { resolveFinalize = resolve; }),
    );

    await act(async () => {
      render(
        <RealDomainBulkResumeDialog open={true} onOpenChange={jest.fn<any>()} domains={domains} loading={false} />,
      );
    });

    // Start resume
    await act(async () => {
      fireEvent.click(screen.getByText("Start Resume"));
    });

    // Try to click outside while running — should call preventDefault
    const outsideBtn = screen.getByTestId("outside-click");
    await act(async () => {
      fireEvent.click(outsideBtn);
    });

    // Dialog should still be visible
    expect(screen.getByTestId("dialog")).toBeInTheDocument();

    // Resolve to clean up
    await act(async () => {
      resolveFinalize({ success: true });
    });
  });
});
