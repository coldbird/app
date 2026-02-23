import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import React from "react";

// ── Navigation mocks ──────────────────────────────────────────
const mockPush = jest.fn<any>();
const mockRefresh = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh, push: mockPush }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/dashboard/mailboxes",
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));

// ── UI component mocks ───────────────────────────────────────
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...props }: any) => (
    <span data-testid="badge" {...props}>{children}</span>
  ),
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, asChild, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} {...props}>{children}</button>
  ),
}));
jest.mock("@/components/ui/card", () => ({
  Card: ({ children, ...props }: any) => <div data-testid="card" {...props}>{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
  CardAction: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/input", () => ({
  Input: (props: any) => <input {...props} />,
}));
jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...props }: any) => <label {...props}>{children}</label>,
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value }: any) => (
    <div data-testid="select" data-value={value}>
      {typeof children === "function" ? null : children}
    </div>
  ),
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: ({ placeholder }: any) => <span>{placeholder}</span>,
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));
jest.mock("@/components/ui/switch", () => ({
  Switch: ({ checked, onCheckedChange, ...props }: any) => (
    <input type="checkbox" role="switch" checked={checked} onChange={() => onCheckedChange?.(!checked)} {...props} />
  ),
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children }: any) => <div data-testid="dialog">{children}</div>,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/tooltip", () => ({
  TooltipProvider: ({ children }: any) => <div>{children}</div>,
  Tooltip: ({ children }: any) => <div>{children}</div>,
  TooltipContent: ({ children }: any) => <div>{children}</div>,
  TooltipTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/checkbox", () => ({
  Checkbox: ({ checked, onCheckedChange, onClick, ...props }: any) => (
    <input
      type="checkbox"
      checked={checked}
      onChange={(e: any) => onCheckedChange?.(e.target.checked)}
      onClick={onClick}
      {...props}
    />
  ),
}));

// ── Icons ─────────────────────────────────────────────────────
jest.mock("@tabler/icons-react", () =>
  new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (typeof prop === "string" && prop.startsWith("Icon")) {
          return (props: any) => <svg data-testid={`icon-${prop}`} {...props} />;
        }
        return undefined;
      },
    },
  ),
);

// ── Third-party libs ──────────────────────────────────────────
const mockToastSuccess = jest.fn<any>();
const mockToastError = jest.fn<any>();
jest.mock("sonner", () => ({
  toast: { success: mockToastSuccess, error: mockToastError },
}));

// ── Shared components ─────────────────────────────────────────
jest.mock("@/components/shared", () => ({
  TagMultiSelect: ({ onChange }: any) => (
    <div data-testid="tag-multi-select" onClick={() => onChange?.(["tag-1"])} />
  ),
  ConfirmDeleteDialog: ({ open, onConfirm, title }: any) =>
    open ? (
      <div data-testid="delete-dialog">
        <span>{title}</span>
        <button onClick={onConfirm}>Confirm Delete</button>
      </div>
    ) : null,
  EmptyState: ({ title, description, actionLabel, onAction }: any) => (
    <div data-testid="empty-state">
      <span>{title}</span>
      <span>{description}</span>
      {actionLabel && <button onClick={onAction}>{actionLabel}</button>}
    </div>
  ),
  Pagination: ({ page, onPageChange }: any) => (
    <div data-testid="pagination">
      <button onClick={() => onPageChange(page + 1)}>Next Page</button>
    </div>
  ),
}));

// ── Hooks / Libs ──────────────────────────────────────────────
const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: ({ onSuccess }: any = {}) => ({
    execute: (fn: any) => {
      mockExecute(fn);
      const result = fn();
      if (result && typeof result.then === "function") {
        return result.then((res: any) => {
          if (res?.success !== false) onSuccess?.();
          return res;
        });
      }
      onSuccess?.();
      return result;
    },
    isPending: false,
  }),
}));
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));
jest.mock("@/lib/ui-constants", () => ({
  WARMUP_STATUS_CONFIG: {
    ACTIVE: { color: "green", bg: "bg-green", label: "Active" },
    PAUSED: { color: "yellow", bg: "bg-yellow", label: "Paused" },
  },
  SEQUENCER_TYPE_CONFIG: {
    INSTANTLY: { label: "Instantly", icon: "⚡" },
    SMARTLEAD: { label: "SmartLead", icon: "🚀" },
  },
}));

// ── Actions ───────────────────────────────────────────────────
const mockGetProviderAccountAction = jest.fn<any>().mockResolvedValue({ success: true, data: null });
const mockEnableWarmupAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockDisableWarmupAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockGetAnalyticsAction = jest.fn<any>().mockResolvedValue({ success: true, data: [] });
const mockUpdateWarmupConfigAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockListTagOptionsAction = jest.fn<any>().mockResolvedValue({
  success: true,
  data: [{ id: "tag-1", label: "Tag1" }],
});

jest.mock("@/actions/sequencer.actions", () => ({
  getMailboxProviderAccountAction: (...args: any[]) => mockGetProviderAccountAction(...args),
  enableMailboxWarmupAction: (...args: any[]) => mockEnableWarmupAction(...args),
  disableMailboxWarmupAction: (...args: any[]) => mockDisableWarmupAction(...args),
  getMailboxWarmupAnalyticsAction: (...args: any[]) => mockGetAnalyticsAction(...args),
  updateMailboxWarmupConfigAction: (...args: any[]) => mockUpdateWarmupConfigAction(...args),
}));

jest.mock("@/actions/tag.actions", () => ({
  listTagOptionsAction: (...args: any[]) => mockListTagOptionsAction(...args),
}));

const mockCreateMailboxAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockDeleteMailboxAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockUpdateMailboxStatusAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockBulkUpdateMailboxStatusAction = jest.fn<any>().mockResolvedValue({ success: true });

jest.mock("@/actions/mailbox.actions", () => ({
  createMailboxAction: (...args: any[]) => mockCreateMailboxAction(...args),
  deleteMailboxAction: (...args: any[]) => mockDeleteMailboxAction(...args),
  updateMailboxStatusAction: (...args: any[]) => mockUpdateMailboxStatusAction(...args),
  bulkUpdateMailboxStatusAction: (...args: any[]) => mockBulkUpdateMailboxStatusAction(...args),
}));

// ── Sub-component mocks ──────────────────────────────────────
jest.mock("./mailbox-filter-bar", () => ({
  MailboxFilterBar: ({ onFiltersChange }: any) => (
    <div data-testid="filter-bar">
      <button onClick={() => onFiltersChange({ statuses: ["ACTIVE"], providers: [], isAdmin: null })}>
        Filter Active
      </button>
    </div>
  ),
}));
jest.mock("./mailbox-search-bar", () => ({
  MailboxSearchBar: ({ value, onChange }: any) => (
    <input data-testid="search-bar" value={value} onChange={(e: any) => onChange(e.target.value)} />
  ),
}));
jest.mock("./mailbox-domain-combobox", () => ({
  MailboxDomainCombobox: ({ onChange }: any) => (
    <button data-testid="domain-combobox" onClick={() => onChange("dom-1")}>Domain</button>
  ),
}));
jest.mock("./mailbox-customer-combobox", () => ({
  MailboxCustomerCombobox: ({ onChange }: any) => (
    <button data-testid="customer-combobox" onClick={() => onChange("cust-1")}>Customer</button>
  ),
}));
jest.mock("./mailbox-profile-combobox", () => ({
  MailboxProfileCombobox: ({ onChange }: any) => (
    <button data-testid="profile-combobox" onClick={() => onChange("prof-1")}>Profile</button>
  ),
}));
jest.mock("./mailbox-bulk-bar", () => ({
  MailboxBulkBar: ({ selectedCount, onApply, onClear }: any) => (
    <div data-testid="bulk-bar">
      <span>{selectedCount} selected</span>
      <button onClick={onApply}>Apply Bulk</button>
      <button onClick={onClear}>Clear</button>
    </div>
  ),
}));
jest.mock("./mailbox-table", () => ({
  MailboxTable: ({ mailboxes, onToggleSelect, onToggleAll, onStatusChange, onDelete }: any) => (
    <div data-testid="mailbox-table">
      {mailboxes.map((m: any) => (
        <div key={m.id} data-testid={`row-${m.id}`}>
          <span>{m.emailAddress}</span>
          <button onClick={() => onToggleSelect(m.id)}>Select</button>
          <button onClick={() => onStatusChange(m.id, "ACTIVE")}>Activate</button>
          <button onClick={() => onDelete(m)}>Delete</button>
        </div>
      ))}
      <button onClick={onToggleAll}>Toggle All</button>
    </div>
  ),
}));
jest.mock("./create-mailbox-form", () => ({
  CreateMailboxForm: ({ onSubmit }: any) => (
    <div data-testid="create-form">
      <button onClick={() => onSubmit({
        emailAddress: "new@example.com",
        password: "pw",
        provider: "GSUITE",
        domainId: "dom-1",
        virtualProfileId: "vp-1",
      })}>Submit Form</button>
    </div>
  ),
}));
jest.mock("./create-mailbox-success", () => ({
  CreateMailboxSuccess: ({ createdEmail, onClose }: any) => (
    <div data-testid="create-success">
      <span>{createdEmail}</span>
      <button onClick={onClose}>Close Success</button>
    </div>
  ),
}));

// ── Imports after mocks ───────────────────────────────────────
import { MailboxWarmupPanel } from "./mailbox-warmup-panel";
import { MailboxListClient } from "./mailbox-list-client";
import type { MailboxRow, CustomerOption, DomainOption, ProfileOption } from "@/types";

// ── Fixtures ──────────────────────────────────────────────────
function makeMailboxRow(overrides: Partial<MailboxRow> = {}): MailboxRow {
  return {
    id: "mbx-1",
    emailAddress: "alice@example.com",
    password: "pass123",
    provider: "GSUITE",
    status: "ACTIVE",
    isAdmin: false,
    domainId: "dom-1",
    virtualProfileId: "vp-1",
    smtpHost: "smtp.example.com",
    smtpPort: 587,
    smtpUsername: "alice",
    createdAt: "2026-01-01T00:00:00Z",
    domain: { id: "dom-1", name: "example.com" },
    virtualProfile: { id: "vp-1", firstName: "Alice", lastName: "Smith", photoUrl: null },
    sequencerMailboxes: [{ id: "sm-1", warmupStatus: "ACTIVE", sequencer: { id: "seq-1", name: "Instantly", type: "INSTANTLY" } }],
    ...overrides,
  };
}

const defaultMailboxes = [
  makeMailboxRow(),
  makeMailboxRow({ id: "mbx-2", emailAddress: "bob@test.com" }),
];

const defaultCustomers: CustomerOption[] = [{ id: "cust-1", name: "ACME" }];
const defaultDomains: DomainOption[] = [{ id: "dom-1", name: "example.com", customerId: "cust-1" }];
const defaultProfiles: ProfileOption[] = [{ id: "prof-1", name: "Alice Smith", customerId: "cust-1" }];

const defaultFilters = {
  statuses: [] as readonly string[],
  providers: [] as readonly string[],
  search: "",
  domainId: "",
  customerId: "",
  profileId: "",
  isAdmin: null as boolean | null,
};

beforeEach(() => {
  jest.clearAllMocks();
  mockGetProviderAccountAction.mockResolvedValue({ success: true, data: null });
});

// =====================================================================
// MailboxWarmupPanel — Interaction Tests
// =====================================================================
describe("MailboxWarmupPanel interactions", () => {
  const connectedLinks = [{
    id: "sm-1",
    warmupStatus: "ACTIVE",
    warmupStartedAt: "2026-01-01T00:00:00Z",
    healthStatus: "HEALTHY",
    healthReason: null,
    createdAt: "2026-01-01T00:00:00Z",
    sequencer: { id: "seq-1", name: "Instantly #1", type: "INSTANTLY" },
  }];

  it("shows not connected message when no sequencers", () => {
    render(<MailboxWarmupPanel mailboxId="mbx-1" sequencerMailboxes={[]} />);
    expect(screen.getByText(/No sequencers connected/i)).toBeDefined();
  });

  it("shows enable warmup button when connected and warmup off", async () => {
    mockGetProviderAccountAction.mockResolvedValue({
      success: true,
      data: { email: "alice@example.com", status: 1, warmup_status: 0, warmup_score: null, daily_limit: 20 },
    });
    render(<MailboxWarmupPanel mailboxId="mbx-1" sequencerMailboxes={connectedLinks} />);
    await waitFor(() => {
      expect(screen.getByText("Enable Warmup")).toBeDefined();
    });
  });

  it("calls enable warmup action", async () => {
    mockGetProviderAccountAction.mockResolvedValue({
      success: true,
      data: { email: "alice@example.com", status: 1, warmup_status: 0, warmup_score: null, daily_limit: 20 },
    });
    render(<MailboxWarmupPanel mailboxId="mbx-1" sequencerMailboxes={connectedLinks} />);
    await waitFor(() => screen.getByText("Enable Warmup"));
    fireEvent.click(screen.getByText("Enable Warmup"));
    await waitFor(() => {
      expect(mockEnableWarmupAction).toHaveBeenCalledWith("mbx-1");
    });
  });

  it("shows pause button when warmup active", async () => {
    mockGetProviderAccountAction.mockResolvedValue({
      success: true,
      data: { email: "alice@example.com", status: 1, warmup_status: 1, warmup_score: 80, daily_limit: 20 },
    });
    render(<MailboxWarmupPanel mailboxId="mbx-1" sequencerMailboxes={connectedLinks} />);
    await waitFor(() => {
      expect(screen.getByText("Pause")).toBeDefined();
    });
  });

  it("calls disable warmup on pause click", async () => {
    mockGetProviderAccountAction.mockResolvedValue({
      success: true,
      data: { email: "alice@example.com", status: 1, warmup_status: 1, warmup_score: 80, daily_limit: 20 },
    });
    render(<MailboxWarmupPanel mailboxId="mbx-1" sequencerMailboxes={connectedLinks} />);
    await waitFor(() => screen.getByText("Pause"));
    fireEvent.click(screen.getByText("Pause"));
    await waitFor(() => {
      expect(mockDisableWarmupAction).toHaveBeenCalledWith("mbx-1");
    });
  });

  it("loads analytics on button click", async () => {
    mockGetAnalyticsAction.mockResolvedValue({
      success: true,
      data: [{ date: "2026-02-01", email: "a@b.com", sent: 10, landed_inbox: 8, landed_spam: 1, replied: 2, health_score: 90 }],
    });
    render(<MailboxWarmupPanel mailboxId="mbx-1" sequencerMailboxes={connectedLinks} />);
    fireEvent.click(screen.getByText("View Analytics"));
    await waitFor(() => {
      expect(mockGetAnalyticsAction).toHaveBeenCalledWith("mbx-1");
    });
  });

  it("shows analytics table with data", async () => {
    mockGetAnalyticsAction.mockResolvedValue({
      success: true,
      data: [{ date: "2026-02-01", email: "a@b.com", sent: 10, landed_inbox: 8, landed_spam: 1, replied: 2, health_score: 90 }],
    });
    render(<MailboxWarmupPanel mailboxId="mbx-1" sequencerMailboxes={connectedLinks} />);
    fireEvent.click(screen.getByText("View Analytics"));
    await waitFor(() => {
      expect(screen.getByText("2026-02-01")).toBeDefined();
      expect(screen.getByText("90%")).toBeDefined();
    });
  });

  it("shows empty analytics message", async () => {
    mockGetAnalyticsAction.mockResolvedValue({ success: true, data: [] });
    render(<MailboxWarmupPanel mailboxId="mbx-1" sequencerMailboxes={connectedLinks} />);
    fireEvent.click(screen.getByText("View Analytics"));
    await waitFor(() => {
      expect(screen.getByText(/No warmup analytics/i)).toBeDefined();
    });
  });

  it("shows analytics error toast", async () => {
    mockGetAnalyticsAction.mockResolvedValue({ success: false, error: "API error" });
    render(<MailboxWarmupPanel mailboxId="mbx-1" sequencerMailboxes={connectedLinks} />);
    fireEvent.click(screen.getByText("View Analytics"));
    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith("API error");
    });
  });

  it("displays warmup status cards", async () => {
    mockGetProviderAccountAction.mockResolvedValue({
      success: true,
      data: {
        email: "alice@example.com", status: 1, warmup_status: 1, warmup_score: 82, daily_limit: 25,
        warmup: { limit: 25, reply_rate: 87, increment: "3" },
      },
    });
    render(<MailboxWarmupPanel mailboxId="mbx-1" sequencerMailboxes={connectedLinks} />);
    await waitFor(() => {
      expect(screen.getByText("82%")).toBeDefined();
    });
  });

  it("shows loading state for account info", () => {
    mockGetProviderAccountAction.mockImplementation(() => new Promise(() => {}));
    render(<MailboxWarmupPanel mailboxId="mbx-1" sequencerMailboxes={connectedLinks} />);
    expect(screen.getByText("Loading warmup status…")).toBeDefined();
  });

  it("displays connected sequencer cards", () => {
    render(<MailboxWarmupPanel mailboxId="mbx-1" sequencerMailboxes={connectedLinks} />);
    expect(screen.getByText("Instantly #1")).toBeDefined();
  });

  it("shows unhealthy badge for unhealthy sequencer link", () => {
    const unhealthyLinks = [{
      ...connectedLinks[0],
      healthStatus: "UNHEALTHY",
      healthReason: "Connection failed",
    }];
    render(<MailboxWarmupPanel mailboxId="mbx-1" sequencerMailboxes={unhealthyLinks} />);
    expect(screen.getByText("Connection failed")).toBeDefined();
  });

  it("shows warmup config when available", async () => {
    mockGetProviderAccountAction.mockResolvedValue({
      success: true,
      data: {
        email: "a@b.com", status: 1, warmup_status: 1, warmup_score: 80, daily_limit: 20,
        warmup: {
          limit: 20, reply_rate: 87, increment: "2",
          advanced: { open_rate: 87, spam_protection_rate: 100, mark_important_rate: 36, weekday_only: false, read_emulation: true, warm_custom_tracking_domain: false },
        },
      },
    });
    render(<MailboxWarmupPanel mailboxId="mbx-1" sequencerMailboxes={connectedLinks} />);
    await waitFor(() => {
      expect(screen.getByText("Warmup Settings")).toBeDefined();
    });
  });

  it("refresh button reloads account info", async () => {
    mockGetProviderAccountAction.mockResolvedValue({
      success: true,
      data: { email: "a@b.com", status: 1, warmup_status: 0, warmup_score: null, daily_limit: 20 },
    });
    render(<MailboxWarmupPanel mailboxId="mbx-1" sequencerMailboxes={connectedLinks} />);
    // Wait for initial load to complete
    await waitFor(() => screen.getByText("Enable Warmup"));
    // find the ghost refresh button via the icon testid parent
    const refreshIcon = screen.getByTestId("icon-IconRefresh");
    const refreshBtn = refreshIcon.closest("button");
    if (refreshBtn) fireEvent.click(refreshBtn);
    await waitFor(() => {
      // Called on mount + on click
      expect(mockGetProviderAccountAction.mock.calls.length).toBeGreaterThanOrEqual(2);
    });
  });
});

// =====================================================================
// MailboxListClient — Interaction Tests
// =====================================================================
describe("MailboxListClient interactions", () => {
  const defaultProps = {
    mailboxes: defaultMailboxes,
    total: 2,
    page: 1,
    pageSize: 20,
    statusCounts: { ACTIVE: 2 } as Record<string, number>,
    filters: defaultFilters,
    customers: defaultCustomers,
    domains: defaultDomains,
    profiles: defaultProfiles,
  };

  it("renders the mailbox table with rows", () => {
    render(<MailboxListClient {...defaultProps} />);
    expect(screen.getByTestId("mailbox-table")).toBeDefined();
    expect(screen.getByText("alice@example.com")).toBeDefined();
  });

  it("shows Add Mailbox button", () => {
    render(<MailboxListClient {...defaultProps} />);
    expect(screen.getByText(/Add Mailbox/)).toBeDefined();
  });

  it("pushes filter params on filter change", () => {
    render(<MailboxListClient {...defaultProps} />);
    fireEvent.click(screen.getByText("Filter Active"));
    expect(mockPush).toHaveBeenCalled();
    const pushArg = mockPush.mock.calls[0]?.[0] as string;
    expect(pushArg).toContain("status=ACTIVE");
  });

  it("pushes search params on search input", () => {
    jest.useFakeTimers();
    render(<MailboxListClient {...defaultProps} />);
    const searchInput = screen.getByTestId("search-bar");
    fireEvent.change(searchInput, { target: { value: "alice" } });
    act(() => { jest.advanceTimersByTime(400); });
    expect(mockPush).toHaveBeenCalled();
    jest.useRealTimers();
  });

  it("pushes domain filter params", () => {
    render(<MailboxListClient {...defaultProps} />);
    fireEvent.click(screen.getByTestId("domain-combobox"));
    expect(mockPush).toHaveBeenCalled();
  });

  it("pushes customer filter params", () => {
    render(<MailboxListClient {...defaultProps} />);
    fireEvent.click(screen.getByTestId("customer-combobox"));
    expect(mockPush).toHaveBeenCalled();
  });

  it("pushes profile filter params", () => {
    render(<MailboxListClient {...defaultProps} />);
    fireEvent.click(screen.getByTestId("profile-combobox"));
    expect(mockPush).toHaveBeenCalled();
  });

  it("handles pagination", () => {
    render(<MailboxListClient {...defaultProps} total={50} pageSize={20} />);
    fireEvent.click(screen.getByText("Next Page"));
    expect(mockPush).toHaveBeenCalled();
    const pushArg = mockPush.mock.calls[0]?.[0] as string;
    expect(pushArg).toContain("page=2");
  });

  it("toggles row selection", () => {
    render(<MailboxListClient {...defaultProps} />);
    const selectBtns = screen.getAllByText("Select");
    fireEvent.click(selectBtns[0]);
    expect(screen.getByText("1 selected")).toBeDefined();
  });

  it("toggles all selection", () => {
    render(<MailboxListClient {...defaultProps} />);
    fireEvent.click(screen.getByText("Toggle All"));
    expect(screen.getByText("2 selected")).toBeDefined();
  });

  it("deselects all when toggling all twice", () => {
    render(<MailboxListClient {...defaultProps} />);
    fireEvent.click(screen.getByText("Toggle All"));
    fireEvent.click(screen.getByText("Toggle All"));
    expect(screen.getByText("0 selected")).toBeDefined();
  });

  it("clears selection on Clear button", () => {
    render(<MailboxListClient {...defaultProps} />);
    fireEvent.click(screen.getByText("Toggle All"));
    fireEvent.click(screen.getByText("Clear"));
    expect(screen.getByText("0 selected")).toBeDefined();
  });

  it("shows empty state when no mailboxes and no filters", () => {
    render(
      <MailboxListClient {...defaultProps} mailboxes={[]} total={0} statusCounts={{}} />,
    );
    expect(screen.getByTestId("empty-state")).toBeDefined();
    expect(screen.getByText("No mailboxes yet")).toBeDefined();
  });

  it("shows no results state when search returns nothing", () => {
    render(
      <MailboxListClient
        {...defaultProps}
        mailboxes={[]}
        total={0}
        statusCounts={{ ACTIVE: 1 }}
        filters={{ ...defaultFilters, search: "xyz" }}
      />,
    );
    expect(screen.getByText("No results found")).toBeDefined();
  });

  it("opens delete confirmation when Delete clicked", () => {
    render(<MailboxListClient {...defaultProps} />);
    const deleteBtns = screen.getAllByText("Delete");
    fireEvent.click(deleteBtns[0]);
    expect(screen.getByTestId("delete-dialog")).toBeDefined();
  });

  it("calls create mailbox flow", () => {
    render(<MailboxListClient {...defaultProps} />);
    // Dialog mock always renders children so form is visible
    const submitBtn = screen.getByText("Submit Form");
    fireEvent.click(submitBtn);
    expect(mockExecute).toHaveBeenCalled();
  });

  it("shows mailbox count in description", () => {
    render(<MailboxListClient {...defaultProps} />);
    expect(screen.getByText("2 total")).toBeDefined();
  });

  it("hides filter bar when no mailboxes exist", () => {
    render(
      <MailboxListClient {...defaultProps} mailboxes={[]} total={0} statusCounts={{}} />,
    );
    expect(screen.queryByTestId("filter-bar")).toBeNull();
  });

  it("clears domain filter when customer changes and domain doesn't belong", () => {
    render(
      <MailboxListClient
        {...defaultProps}
        filters={{ ...defaultFilters, domainId: "dom-99", customerId: "" }}
        domains={[
          { id: "dom-1", name: "example.com", customerId: "cust-1" },
          { id: "dom-99", name: "other.com", customerId: "cust-2" },
        ]}
      />,
    );
    fireEvent.click(screen.getByTestId("customer-combobox"));
    // Should push params clearing the domain filter
    expect(mockPush).toHaveBeenCalled();
  });
});
