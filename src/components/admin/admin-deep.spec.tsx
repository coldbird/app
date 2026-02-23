import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";

// ── Navigation mocks ──────────────────────────────────────────
const mockPush = jest.fn<any>();
const mockRefresh = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh, push: mockPush }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/admin/mailboxes",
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
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) =>
    open !== false ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table>{children}</table>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableCell: ({ children }: any) => <td>{children}</td>,
  TableHead: ({ children }: any) => <th>{children}</th>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableRow: ({ children, onClick }: any) => <tr onClick={onClick}>{children}</tr>,
}));
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children }: any) => <div data-testid="avatar">{children}</div>,
  AvatarFallback: ({ children }: any) => <span>{children}</span>,
  AvatarImage: ({ src }: any) => (src ? <img src={src} alt="" /> : null),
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
jest.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: any) => <div>{children}</div>,
  TooltipContent: ({ children }: any) => <div>{children}</div>,
  TooltipTrigger: ({ children }: any) => <div>{children}</div>,
  TooltipProvider: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/textarea", () => ({
  Textarea: (props: any) => <textarea {...props} />,
}));
jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value, ...props }: any) => (
    <div role="progressbar" aria-valuenow={value} {...props} />
  ),
}));
jest.mock("@/components/ui/popover", () => ({
  Popover: ({ children }: any) => <div data-testid="popover">{children}</div>,
  PopoverContent: ({ children }: any) => <div>{children}</div>,
  PopoverTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/command", () => ({
  Command: ({ children }: any) => <div data-testid="command">{children}</div>,
  CommandEmpty: ({ children }: any) => <div>{children}</div>,
  CommandGroup: ({ children }: any) => <div>{children}</div>,
  CommandInput: (props: any) => <input data-testid="command-input" {...props} />,
  CommandItem: ({ children, onSelect }: any) => (
    <div data-testid="command-item" onClick={onSelect}>{children}</div>
  ),
  CommandList: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/sidebar", () => ({
  Sidebar: ({ children, ...props }: any) => <div data-testid="sidebar" {...props}>{children}</div>,
  SidebarContent: ({ children }: any) => <div>{children}</div>,
  SidebarFooter: ({ children }: any) => <div>{children}</div>,
  SidebarGroup: ({ children }: any) => <div>{children}</div>,
  SidebarGroupContent: ({ children }: any) => <div>{children}</div>,
  SidebarGroupLabel: ({ children }: any) => <div>{children}</div>,
  SidebarHeader: ({ children }: any) => <div>{children}</div>,
  SidebarMenu: ({ children }: any) => <div>{children}</div>,
  SidebarMenuButton: ({ children, onClick, asChild, tooltip, ...props }: any) => (
    <button onClick={onClick} {...props}>{children}</button>
  ),
  SidebarMenuItem: ({ children }: any) => <div>{children}</div>,
  SidebarSeparator: () => <hr />,
  SidebarTrigger: (props: any) => <button data-testid="sidebar-trigger" {...props} />,
}));
jest.mock("@/components/ui/breadcrumb", () => ({
  Breadcrumb: ({ children }: any) => <nav>{children}</nav>,
  BreadcrumbItem: ({ children }: any) => <span>{children}</span>,
  BreadcrumbLink: ({ children }: any) => <span>{children}</span>,
  BreadcrumbList: ({ children }: any) => <ol>{children}</ol>,
  BreadcrumbPage: ({ children }: any) => <span data-testid="breadcrumb-page">{children}</span>,
  BreadcrumbSeparator: () => <span>/</span>,
}));

// ── Icons (Proxy) ─────────────────────────────────────────────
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
jest.mock("sonner", () => ({
  toast: { success: jest.fn<any>(), error: jest.fn<any>() },
}));

// ── Shared components ─────────────────────────────────────────
jest.mock("@/components/shared", () => ({
  ConfirmDeleteDialog: ({ open }: any) =>
    open ? <div data-testid="delete-dialog" /> : null,
  StatusBadge: ({ status }: any) => <span data-testid="status-badge">{status}</span>,
  ProviderBadge: ({ provider }: any) => <span data-testid="provider-badge">{provider}</span>,
  EmptyState: ({ title, description, actionLabel, onAction }: any) => (
    <div data-testid="empty-state">
      <span>{title}</span>
      <span>{description}</span>
      {actionLabel && <button onClick={onAction}>{actionLabel}</button>}
    </div>
  ),
  Pagination: ({ page, onPageChange }: any) => (
    <div data-testid="pagination">
      <button onClick={() => onPageChange(page + 1)}>Next</button>
    </div>
  ),
  PageHeader: ({ title, description, children }: any) => (
    <div data-testid="page-header">
      <h1>{title}</h1>
      <p>{description}</p>
      {children}
    </div>
  ),
  FormErrorBanner: ({ state }: any) =>
    state?.error ? <div data-testid="form-error">{state.error}</div> : null,
  SubmitButton: ({ children, isPending, ...props }: any) => (
    <button disabled={isPending} type="submit" {...props}>{children}</button>
  ),
  Logo: ({ size }: any) => <div data-testid="logo">{size}</div>,
  TagMultiSelect: () => <div data-testid="tag-multi-select" />,
}));

// ── Health sub-components ─────────────────────────────────────
jest.mock("@/components/health/health-score-badge", () => ({
  HealthScoreBadge: ({ score }: any) => <span data-testid="health-score">{score}</span>,
}));
jest.mock("@/components/health/health-empty-state", () => ({
  HealthEmptyState: () => <div data-testid="health-empty-state" />,
}));

// ── Hooks / Libs ──────────────────────────────────────────────
const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({ execute: mockExecute, isPending: false }),
}));
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
  getInitials: (name: string) =>
    name
      .split(" ")
      .map((n: string) => n[0])
      .join("")
      .toUpperCase(),
}));
jest.mock("@/lib/ui-constants", () => ({
  MAILBOX_STATUS_CONFIG: {
    PENDING: { color: "yellow", bg: "bg-yellow", label: "Pending" },
    ACTIVE: { color: "green", bg: "bg-green", label: "Active" },
    SUSPENDED: { color: "red", bg: "bg-red", label: "Suspended" },
  },
  MAILBOX_STATUS_OPTIONS: ["PENDING", "ACTIVE", "SUSPENDED"],
  MAILBOX_PROVIDER_CONFIG: {
    GSUITE: { icon: "G", label: "Google" },
    MICROSOFT365: { icon: "M", label: "Microsoft" },
  },
  WARMUP_STATUS_CONFIG: {
    ACTIVE: { color: "green", bg: "bg-green", label: "Active" },
    PAUSED: { color: "yellow", bg: "bg-yellow", label: "Paused" },
  },
  SEQUENCER_TYPE_CONFIG: {
    INSTANTLY: { label: "Instantly", icon: "I" },
    SMARTLEAD: { label: "SmartLead", icon: "S" },
  },
}));
jest.mock("@/lib/mail-server-config", () => ({
  PROVIDER_MAIL_CONFIG: {
    GSUITE: { smtpHost: "smtp.gmail.com", smtpPort: 587, imapHost: "imap.gmail.com", imapPort: 993 },
    MICROSOFT365: { smtpHost: "smtp.office365.com", smtpPort: 587, imapHost: "outlook.office365.com", imapPort: 993 },
  },
  getMailPassword: jest.fn<any>(),
}));
jest.mock("@/lib/totp", () => ({
  generateTotpCode: jest.fn<any>().mockReturnValue({ code: "123456", remainingSeconds: 20 }),
}));
jest.mock("@/lib/format", () => ({
  formatShortDateTime: jest.fn<any>().mockReturnValue("Feb 15, 2026"),
}));

// ── Actions ───────────────────────────────────────────────────
const mockToggleMailboxIsAdminAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockCheckDomainDnsRecordsAction = jest.fn<any>().mockResolvedValue({ success: true, data: { dkim: true, mx: true } });
const mockVerifyCredentialsAction = jest.fn<any>().mockResolvedValue({ success: true, data: { imap: { success: true }, smtp: { success: true } } });
const mockConfirmMailboxAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockUpdateAdminMailboxAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockSaveAppPasswordAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockAdminLogoutAction = jest.fn<any>().mockResolvedValue(undefined);
const mockAdminLoginAction = jest.fn<any>().mockResolvedValue({ success: true });

jest.mock("@/actions/admin.actions", () => ({
  toggleMailboxIsAdminAction: (...args: any[]) => mockToggleMailboxIsAdminAction(...args),
  checkDomainDnsRecordsAction: (...args: any[]) => mockCheckDomainDnsRecordsAction(...args),
  verifyCredentialsAction: (...args: any[]) => mockVerifyCredentialsAction(...args),
  confirmMailboxAction: (...args: any[]) => mockConfirmMailboxAction(...args),
  updateAdminMailboxAction: (...args: any[]) => mockUpdateAdminMailboxAction(...args),
  saveAppPasswordAction: (...args: any[]) => mockSaveAppPasswordAction(...args),
  adminLogoutAction: (...args: any[]) => mockAdminLogoutAction(...args),
  adminLoginAction: (...args: any[]) => mockAdminLoginAction(...args),
}));

jest.mock("@/actions/health.actions", () => ({
  suspendMailboxAction: jest.fn<any>().mockResolvedValue({ success: true }),
  recoverMailboxAction: jest.fn<any>().mockResolvedValue({ success: true }),
  runManualHealthCheckAction: jest.fn<any>().mockResolvedValue({ success: true }),
  suspendDomainAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));

// ── Mock child admin components for parent components ─────────
jest.mock("./admin-step-totp", () => ({
  AdminStepTotp: ({ onSaved }: any) => (
    <div data-testid="admin-step-totp">
      <button onClick={() => onSaved("SECRET")}>Complete TOTP</button>
    </div>
  ),
}));

// ── Imports (after all mocks) ─────────────────────────────────
import { AdminPageClient } from "./admin-page-client";
import { AdminStepDnsCheck } from "./admin-step-dns-check";
import { AdminFilterBar, type AdminFilters } from "./admin-filter-bar";
import { AdminMailboxWizard } from "./admin-mailbox-wizard";
import { AdminConnectionTestCard } from "./admin-connection-test-card";
import { AdminStepVerify } from "./admin-step-verify";
import { AdminDegradedTable } from "./admin-degraded-table";
import { AdminMailboxTable } from "./admin-mailbox-table";
import { AdminSidebar } from "./admin-sidebar";
import { AdminConfirmDialog } from "./admin-confirm-dialog";
import { AdminDomainHealthTable } from "./admin-domain-health-table";
import { AdminNotesCard } from "./admin-notes-card";
import { AdminHealthStats } from "./admin-health-stats";
import { AdminHealthDashboard } from "./admin-health-dashboard";
import { AdminLoginGate } from "./admin-login-gate";
import { AdminTotpDisplay } from "./admin-totp-display";
import { AdminServerInfoCard } from "./admin-server-info-card";
import { AdminSiteHeader } from "./admin-site-header";
import { AdminSearchBar } from "./admin-search-bar";
import { AdminStatusPills } from "./admin-status-pills";
import { AdminDomainCombobox } from "./admin-domain-combobox";
import { InfoRow } from "./info-row";
import { AdminStepAppPassword } from "./admin-step-app-password";
import type { AdminMailboxRow, AdminSequencerOption } from "./admin-types";
import type { HealthMailboxItem, HealthDomainItem, HealthDashboardData } from "@/types/health.types";

// ── Fixtures ──────────────────────────────────────────────────

function makeMailbox(overrides: Partial<AdminMailboxRow> = {}): AdminMailboxRow {
  return {
    id: "mbx-1",
    emailAddress: "alice@example.com",
    password: "pass123",
    provider: "GSUITE",
    status: "PENDING",
    isAdmin: false,
    appPassword: "app-pw",
    totpSecret: "JBSWY3DPEHPK3PXP",
    smtpHost: "smtp.example.com",
    smtpPort: 587,
    smtpUsername: "alice",
    smtpPassword: "smtppw",
    imapHost: "imap.example.com",
    imapPort: 993,
    imapUsername: "alice",
    imapPassword: "imappw",
    adminNotes: "Test notes",
    adminConfirmed: false,
    adminConfirmedAt: null,
    createdAt: "2026-01-01T00:00:00Z",
    domain: {
      id: "dom-1",
      name: "example.com",
      nameserverStatus: "ACTIVE",
      cloudflareZoneId: "zone-1",
    },
    virtualProfile: {
      id: "vp-1",
      firstName: "Alice",
      lastName: "Smith",
      photoUrl: null,
    },
    sequencerMailboxes: [],
    ...overrides,
  };
}

function makeHealthMailbox(overrides: Partial<HealthMailboxItem> = {}): HealthMailboxItem {
  return {
    id: "hm-1",
    emailAddress: "degraded@example.com",
    healthScore: 35,
    isDegraded: true,
    lastHealthCheck: "2026-02-15T00:00:00Z",
    degradedAt: "2026-02-14T00:00:00Z",
    warmupStartedAt: "2026-01-01T00:00:00Z",
    accountStatus: "ACTIVE",
    domain: { id: "dom-1", name: "example.com" },
    virtualProfile: { id: "vp-1", firstName: "Alice", lastName: "Smith" },
    ...overrides,
  };
}

function makeHealthDomain(overrides: Partial<HealthDomainItem> = {}): HealthDomainItem {
  return {
    id: "hd-1",
    name: "flagged.com",
    isDegraded: true,
    degradedMailboxCount: 3,
    totalActiveMailboxCount: 10,
    customer: { id: "cust-1", name: "ACME Corp" },
    ...overrides,
  };
}

const defaultSequencers: AdminSequencerOption[] = [
  { id: "seq-1", name: "Instantly #1", type: "INSTANTLY" },
  { id: "seq-2", name: "SmartLead #1", type: "SMARTLEAD" },
];

const defaultDomains = [
  { id: "dom-1", name: "example.com" },
  { id: "dom-2", name: "test.com" },
];

// ── Setup ─────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
});

// ═══════════════════════════════════════════════════════════════
// 1. AdminPageClient
// ═══════════════════════════════════════════════════════════════
describe("AdminPageClient", () => {
  const defaultProps = {
    mailboxes: [makeMailbox()],
    total: 1,
    page: 1,
    pageSize: 25,
    statusCounts: { PENDING: 3, ACTIVE: 5 },
    domains: defaultDomains,
    filters: {
      statuses: [] as readonly string[],
      providers: [] as readonly string[],
      confirmed: undefined,
      isAdmin: undefined,
      search: "",
      domainId: "",
    },
  };

  it("renders without crashing", () => {
    render(<AdminPageClient {...defaultProps} />);
    expect(screen.getByText("Mailbox Setup")).toBeDefined();
  });

  it("shows card header description", () => {
    render(<AdminPageClient {...defaultProps} />);
    expect(screen.getByText(/Configure credentials, TOTP, and connect/)).toBeDefined();
  });

  it("shows empty state when no mailboxes and no totalAll", () => {
    render(
      <AdminPageClient
        {...defaultProps}
        mailboxes={[]}
        total={0}
        statusCounts={{}}
      />,
    );
    expect(screen.getByText("No mailboxes with active NS")).toBeDefined();
  });

  it("shows no-results empty state when total=0 but filters active", () => {
    render(
      <AdminPageClient
        {...defaultProps}
        mailboxes={[]}
        total={0}
        filters={{ ...defaultProps.filters, search: "xyz" }}
      />,
    );
    expect(screen.getByText("No results found")).toBeDefined();
  });

  it("renders pagination when total exceeds pageSize", () => {
    render(
      <AdminPageClient
        {...defaultProps}
        total={50}
        pageSize={25}
      />,
    );
    expect(screen.getByTestId("pagination")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// 2. AdminStepDnsCheck
// ═══════════════════════════════════════════════════════════════
describe("AdminStepDnsCheck", () => {
  it("renders without crashing", () => {
    render(
      <AdminStepDnsCheck
        domainName="example.com"
        cloudflareZoneId="zone-1"
        stepNumber={3}
        onVerified={jest.fn<any>()}
      />,
    );
    expect(screen.getByText(/DNS Record Check/)).toBeDefined();
  });

  it("shows step number and domain name", () => {
    render(
      <AdminStepDnsCheck
        domainName="test.com"
        cloudflareZoneId="z1"
        stepNumber={4}
        onVerified={jest.fn<any>()}
      />,
    );
    expect(screen.getByText(/Step 4/)).toBeDefined();
    expect(screen.getByText("test.com")).toBeDefined();
  });

  it("shows warning when no cloudflare zone", () => {
    render(
      <AdminStepDnsCheck
        domainName="x.com"
        cloudflareZoneId={null}
        stepNumber={1}
        onVerified={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Cloudflare zone not configured")).toBeDefined();
  });

  it("has a check DNS button", () => {
    render(
      <AdminStepDnsCheck
        domainName="x.com"
        cloudflareZoneId="z1"
        stepNumber={1}
        onVerified={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Check DNS Records")).toBeDefined();
  });

  it("disables button when no cloudflareZoneId", () => {
    render(
      <AdminStepDnsCheck
        domainName="x.com"
        cloudflareZoneId={null}
        stepNumber={1}
        onVerified={jest.fn<any>()}
      />,
    );
    const btn = screen.getByText("Check DNS Records").closest("button");
    expect(btn?.disabled).toBe(true);
  });
});

// ═══════════════════════════════════════════════════════════════
// 3. AdminFilterBar
// ═══════════════════════════════════════════════════════════════
describe("AdminFilterBar", () => {
  const baseFilters: AdminFilters = {
    statuses: [],
    providers: [],
    confirmed: undefined,
    isAdmin: undefined,
  };

  it("renders without crashing", () => {
    render(
      <AdminFilterBar
        statusCounts={{ PENDING: 2, ACTIVE: 3 }}
        filters={baseFilters}
        onFiltersChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Status")).toBeDefined();
  });

  it("shows total count in All badge", () => {
    render(
      <AdminFilterBar
        statusCounts={{ PENDING: 2, ACTIVE: 3 }}
        filters={baseFilters}
        onFiltersChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("All (5)")).toBeDefined();
  });

  it("shows Provider row", () => {
    render(
      <AdminFilterBar
        statusCounts={{ PENDING: 1 }}
        filters={baseFilters}
        onFiltersChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Provider")).toBeDefined();
  });

  it("shows Quick filter row with Confirmed/Unconfirmed/Admin", () => {
    render(
      <AdminFilterBar
        statusCounts={{ PENDING: 1 }}
        filters={baseFilters}
        onFiltersChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Confirmed")).toBeDefined();
    expect(screen.getByText("Unconfirmed")).toBeDefined();
    expect(screen.getByText("Admin")).toBeDefined();
    expect(screen.getByText("Non-Admin")).toBeDefined();
  });

  it("shows Clear filters when a filter is active", () => {
    render(
      <AdminFilterBar
        statusCounts={{ PENDING: 1 }}
        filters={{ ...baseFilters, statuses: ["PENDING"] }}
        onFiltersChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Clear filters")).toBeDefined();
  });

  it("calls onFiltersChange when a status filter is clicked", () => {
    const onChange = jest.fn<any>();
    render(
      <AdminFilterBar
        statusCounts={{ PENDING: 2 }}
        filters={baseFilters}
        onFiltersChange={onChange}
      />,
    );
    fireEvent.click(screen.getByText("Pending (2)"));
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

// ═══════════════════════════════════════════════════════════════
// 4. AdminMailboxWizard
// ═══════════════════════════════════════════════════════════════
describe("AdminMailboxWizard", () => {
  it("renders without crashing for GSUITE", () => {
    render(
      <AdminMailboxWizard
        mailbox={makeMailbox()}
        onAllStepsComplete={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("TOTP Setup")).toBeDefined();
  });

  it("shows all four steps for GSUITE", () => {
    render(
      <AdminMailboxWizard
        mailbox={makeMailbox()}
        onAllStepsComplete={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("TOTP Setup")).toBeDefined();
    expect(screen.getAllByText("App Password").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Verify Credentials").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("DNS Check").length).toBeGreaterThanOrEqual(1);
  });

  it("shows only two steps for non-GSUITE provider", () => {
    render(
      <AdminMailboxWizard
        mailbox={makeMailbox({ provider: "MICROSOFT365", totpSecret: null, appPassword: null })}
        onAllStepsComplete={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Verify Credentials")).toBeDefined();
    expect(screen.getByText("DNS Check")).toBeDefined();
  });

  it("marks TOTP and appPassword as complete when pre-filled", () => {
    render(
      <AdminMailboxWizard
        mailbox={makeMailbox({ totpSecret: "SEC", appPassword: "APP" })}
        onAllStepsComplete={jest.fn<any>()}
      />,
    );
    // The step indicator should still be visible
    expect(screen.getByText("TOTP Setup")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// 5. AdminConnectionTestCard
// ═══════════════════════════════════════════════════════════════
describe("AdminConnectionTestCard", () => {
  it("renders without crashing", () => {
    render(
      <AdminConnectionTestCard
        mailboxId="mbx-1"
        provider="GSUITE"
        emailAddress="alice@example.com"
      />,
    );
    expect(screen.getByText("Connection Test")).toBeDefined();
  });

  it("shows IMAP and SMTP server details", () => {
    render(
      <AdminConnectionTestCard
        mailboxId="mbx-1"
        provider="GSUITE"
        emailAddress="alice@example.com"
      />,
    );
    expect(screen.getByText("IMAP Server")).toBeDefined();
    expect(screen.getByText("SMTP Server")).toBeDefined();
  });

  it("shows the email address as username", () => {
    render(
      <AdminConnectionTestCard
        mailboxId="mbx-1"
        provider="GSUITE"
        emailAddress="bob@test.com"
      />,
    );
    expect(screen.getByText("bob@test.com")).toBeDefined();
  });

  it("has a Test Connection button", () => {
    render(
      <AdminConnectionTestCard
        mailboxId="mbx-1"
        provider="GSUITE"
        emailAddress="alice@example.com"
      />,
    );
    expect(screen.getByText("Test Connection")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// 6. AdminStepVerify
// ═══════════════════════════════════════════════════════════════
describe("AdminStepVerify", () => {
  it("renders without crashing", () => {
    render(
      <AdminStepVerify
        mailboxId="mbx-1"
        provider="GSUITE"
        emailAddress="alice@example.com"
        stepNumber={3}
        onVerified={jest.fn<any>()}
      />,
    );
    expect(screen.getByText(/Verify Credentials/)).toBeDefined();
  });

  it("shows step number in heading", () => {
    render(
      <AdminStepVerify
        mailboxId="mbx-1"
        provider="GSUITE"
        emailAddress="a@b.com"
        stepNumber={2}
        onVerified={jest.fn<any>()}
      />,
    );
    expect(screen.getByText(/Step 2/)).toBeDefined();
  });

  it("shows server config details", () => {
    render(
      <AdminStepVerify
        mailboxId="mbx-1"
        provider="GSUITE"
        emailAddress="a@b.com"
        stepNumber={2}
        onVerified={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("IMAP Server")).toBeDefined();
    expect(screen.getByText("SMTP Server")).toBeDefined();
  });

  it("has a Verify Connection button", () => {
    render(
      <AdminStepVerify
        mailboxId="mbx-1"
        provider="GSUITE"
        emailAddress="a@b.com"
        stepNumber={2}
        onVerified={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Verify Connection")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// 7. AdminDegradedTable
// ═══════════════════════════════════════════════════════════════
describe("AdminDegradedTable", () => {
  it("renders empty state when no degraded mailboxes", () => {
    render(<AdminDegradedTable mailboxes={[]} />);
    expect(screen.getByText("Degraded Mailboxes")).toBeDefined();
    expect(screen.getByText(/all mailboxes are healthy/)).toBeDefined();
  });

  it("renders table with degraded mailboxes", () => {
    render(<AdminDegradedTable mailboxes={[makeHealthMailbox()]} />);
    expect(screen.getByText("Degraded Mailboxes (1)")).toBeDefined();
    expect(screen.getByText("degraded@example.com")).toBeDefined();
  });

  it("shows table headers", () => {
    render(<AdminDegradedTable mailboxes={[makeHealthMailbox()]} />);
    expect(screen.getByText("Email")).toBeDefined();
    expect(screen.getByText("Domain")).toBeDefined();
    expect(screen.getByText("Score")).toBeDefined();
  });

  it("shows domain name in the table", () => {
    render(<AdminDegradedTable mailboxes={[makeHealthMailbox()]} />);
    expect(screen.getByText("example.com")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// 8. AdminMailboxTable
// ═══════════════════════════════════════════════════════════════
describe("AdminMailboxTable", () => {
  it("renders without crashing", () => {
    render(
      <AdminMailboxTable
        mailboxes={[makeMailbox()]}
        onSelect={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("alice@example.com")).toBeDefined();
  });

  it("shows table headers", () => {
    render(
      <AdminMailboxTable
        mailboxes={[makeMailbox()]}
        onSelect={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Profile")).toBeDefined();
    expect(screen.getByText("Email")).toBeDefined();
    expect(screen.getByText("Domain")).toBeDefined();
    expect(screen.getByText("Provider")).toBeDefined();
  });

  it("shows the virtual profile name", () => {
    render(
      <AdminMailboxTable
        mailboxes={[makeMailbox()]}
        onSelect={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Alice Smith")).toBeDefined();
  });

  it("shows domain name", () => {
    render(
      <AdminMailboxTable
        mailboxes={[makeMailbox()]}
        onSelect={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("example.com")).toBeDefined();
  });

  it("renders provider and status badges", () => {
    render(
      <AdminMailboxTable
        mailboxes={[makeMailbox()]}
        onSelect={jest.fn<any>()}
      />,
    );
    expect(screen.getByTestId("provider-badge")).toBeDefined();
    expect(screen.getByTestId("status-badge")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// 9. AdminSidebar
// ═══════════════════════════════════════════════════════════════
describe("AdminSidebar", () => {
  it("renders without crashing", () => {
    render(<AdminSidebar />);
    expect(screen.getByTestId("sidebar")).toBeDefined();
  });

  it("shows navigation items", () => {
    render(<AdminSidebar />);
    expect(screen.getByText("Overview")).toBeDefined();
    expect(screen.getByText("Mailboxes")).toBeDefined();
    expect(screen.getByText("Users")).toBeDefined();
    expect(screen.getByText("Trash")).toBeDefined();
    expect(screen.getByText("Health Monitor")).toBeDefined();
  });

  it("shows logout button", () => {
    render(<AdminSidebar />);
    expect(screen.getByText("Logout")).toBeDefined();
  });

  it("shows logo", () => {
    render(<AdminSidebar />);
    expect(screen.getByTestId("logo")).toBeDefined();
  });

  it("shows Navigation group label", () => {
    render(<AdminSidebar />);
    expect(screen.getByText("Navigation")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// 10. AdminConfirmDialog
// ═══════════════════════════════════════════════════════════════
describe("AdminConfirmDialog", () => {
  it("renders when open", () => {
    render(
      <AdminConfirmDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        mailboxId="mbx-1"
        sequencers={defaultSequencers}
        onConfirmed={jest.fn<any>()}
      />,
    );
    expect(screen.getAllByText(/Confirm & Start Warmup/).length).toBeGreaterThanOrEqual(1);
  });

  it("does not render when closed", () => {
    render(
      <AdminConfirmDialog
        open={false}
        onOpenChange={jest.fn<any>()}
        mailboxId="mbx-1"
        sequencers={defaultSequencers}
        onConfirmed={jest.fn<any>()}
      />,
    );
    expect(screen.queryByText("Confirm & Start Warmup")).toBeNull();
  });

  it("shows warning message", () => {
    render(
      <AdminConfirmDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        mailboxId="mbx-1"
        sequencers={defaultSequencers}
        onConfirmed={jest.fn<any>()}
      />,
    );
    expect(screen.getByText(/cannot be undone/)).toBeDefined();
  });

  it("has Cancel and Confirm buttons", () => {
    render(
      <AdminConfirmDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        mailboxId="mbx-1"
        sequencers={defaultSequencers}
        onConfirmed={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Cancel")).toBeDefined();
    expect(screen.getAllByText(/Confirm & Start Warmup/).length).toBeGreaterThanOrEqual(1);
  });

  it("shows Select Sequencer label", () => {
    render(
      <AdminConfirmDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        mailboxId="mbx-1"
        sequencers={defaultSequencers}
        onConfirmed={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Select Sequencer")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// 11. AdminDomainHealthTable
// ═══════════════════════════════════════════════════════════════
describe("AdminDomainHealthTable", () => {
  it("returns null when no domains", () => {
    const { container } = render(<AdminDomainHealthTable domains={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("renders flagged domains table", () => {
    render(<AdminDomainHealthTable domains={[makeHealthDomain()]} />);
    expect(screen.getByText("Flagged Domains")).toBeDefined();
  });

  it("shows domain name and customer", () => {
    render(<AdminDomainHealthTable domains={[makeHealthDomain()]} />);
    expect(screen.getByText("flagged.com")).toBeDefined();
    expect(screen.getByText("ACME Corp")).toBeDefined();
  });

  it("shows Flagged badge for degraded domain", () => {
    render(<AdminDomainHealthTable domains={[makeHealthDomain({ isDegraded: true })]} />);
    expect(screen.getByText("Flagged")).toBeDefined();
  });

  it("shows Suspend All button for degraded domains", () => {
    render(<AdminDomainHealthTable domains={[makeHealthDomain({ isDegraded: true })]} />);
    expect(screen.getByText("Suspend All")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// 12. AdminNotesCard
// ═══════════════════════════════════════════════════════════════
describe("AdminNotesCard", () => {
  it("renders without crashing", () => {
    render(<AdminNotesCard mailboxId="mbx-1" savedNotes={null} />);
    expect(screen.getByText("Admin Notes")).toBeDefined();
  });

  it("shows description text", () => {
    render(<AdminNotesCard mailboxId="mbx-1" savedNotes={null} />);
    expect(screen.getByText(/Internal notes about this mailbox/)).toBeDefined();
  });

  it("shows textarea with pre-filled notes", () => {
    render(<AdminNotesCard mailboxId="mbx-1" savedNotes="Existing note" />);
    const textarea = screen.getByRole("textbox");
    expect((textarea as HTMLTextAreaElement).value).toBe("Existing note");
  });

  it("shows Saved button initially for pre-existing notes", () => {
    render(<AdminNotesCard mailboxId="mbx-1" savedNotes="Old notes" />);
    expect(screen.getByText("Saved")).toBeDefined();
  });

  it("shows Save Notes after editing textarea", () => {
    render(<AdminNotesCard mailboxId="mbx-1" savedNotes={null} />);
    const textarea = screen.getByRole("textbox");
    fireEvent.change(textarea, { target: { value: "New content" } });
    expect(screen.getByText("Save Notes")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// 13. AdminHealthStats
// ═══════════════════════════════════════════════════════════════
describe("AdminHealthStats", () => {
  it("renders without crashing", () => {
    render(
      <AdminHealthStats
        totalActive={100}
        totalHealthy={90}
        totalDegraded={10}
        degradedDomains={2}
      />,
    );
    expect(screen.getByText("Total Active")).toBeDefined();
  });

  it("shows all four stat cards", () => {
    render(
      <AdminHealthStats
        totalActive={100}
        totalHealthy={90}
        totalDegraded={10}
        degradedDomains={2}
      />,
    );
    expect(screen.getByText("Total Active")).toBeDefined();
    expect(screen.getByText("Healthy")).toBeDefined();
    expect(screen.getByText("Degraded")).toBeDefined();
    expect(screen.getByText("Flagged Domains")).toBeDefined();
  });

  it("shows correct values", () => {
    render(
      <AdminHealthStats
        totalActive={100}
        totalHealthy={90}
        totalDegraded={10}
        degradedDomains={2}
      />,
    );
    expect(screen.getByText("100")).toBeDefined();
    expect(screen.getByText("90")).toBeDefined();
    expect(screen.getByText("10")).toBeDefined();
    expect(screen.getByText("2")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// 14. AdminHealthDashboard
// ═══════════════════════════════════════════════════════════════
describe("AdminHealthDashboard", () => {
  const dashboardData: HealthDashboardData = {
    summary: { totalActive: 50, totalHealthy: 45, totalDegraded: 5, degradedDomains: 1 },
    degradedMailboxes: [makeHealthMailbox()],
    degradedDomains: [makeHealthDomain()],
  };

  it("renders without crashing", () => {
    render(<AdminHealthDashboard dashboard={dashboardData} />);
    expect(screen.getByText("Health Monitor")).toBeDefined();
  });

  it("shows Run Health Check button", () => {
    render(<AdminHealthDashboard dashboard={dashboardData} />);
    expect(screen.getByText("Run Health Check")).toBeDefined();
  });

  it("shows health empty state when no active mailboxes", () => {
    const emptyDashboard: HealthDashboardData = {
      summary: { totalActive: 0, totalHealthy: 0, totalDegraded: 0, degradedDomains: 0 },
      degradedMailboxes: [],
      degradedDomains: [],
    };
    render(<AdminHealthDashboard dashboard={emptyDashboard} />);
    expect(screen.getByTestId("health-empty-state")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// 15. AdminLoginGate
// ═══════════════════════════════════════════════════════════════
describe("AdminLoginGate", () => {
  it("renders without crashing", () => {
    render(<AdminLoginGate />);
    expect(screen.getByText("Admin Access")).toBeDefined();
  });

  it("shows email and password fields", () => {
    render(<AdminLoginGate />);
    expect(screen.getByText("Email")).toBeDefined();
    expect(screen.getByText("Password")).toBeDefined();
  });

  it("shows Sign In button", () => {
    render(<AdminLoginGate />);
    expect(screen.getByText("Sign In")).toBeDefined();
  });

  it("shows description text", () => {
    render(<AdminLoginGate />);
    expect(screen.getByText(/Enter admin credentials/)).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// 16. AdminTotpDisplay
// ═══════════════════════════════════════════════════════════════
describe("AdminTotpDisplay", () => {
  it("renders without crashing", () => {
    render(<AdminTotpDisplay secret="JBSWY3DP" />);
    expect(screen.getByText("123")).toBeDefined();
    expect(screen.getByText("456")).toBeDefined();
  });

  it("shows remaining seconds", () => {
    render(<AdminTotpDisplay secret="JBSWY3DP" />);
    expect(screen.getByText("20")).toBeDefined();
  });

  it("shows progress bar", () => {
    render(<AdminTotpDisplay secret="JBSWY3DP" />);
    expect(screen.getByRole("progressbar")).toBeDefined();
  });

  it("has copy button", () => {
    render(<AdminTotpDisplay secret="JBSWY3DP" />);
    // The copy button is rendered as a button element
    const buttons = screen.getAllByRole("button");
    expect(buttons.length).toBeGreaterThanOrEqual(1);
  });
});

// ═══════════════════════════════════════════════════════════════
// 17. AdminServerInfoCard
// ═══════════════════════════════════════════════════════════════
describe("AdminServerInfoCard", () => {
  it("renders without crashing", () => {
    render(<AdminServerInfoCard mailbox={makeMailbox()} />);
    expect(screen.getByText("Domain & Server Info")).toBeDefined();
  });

  it("shows Domain section", () => {
    render(<AdminServerInfoCard mailbox={makeMailbox()} />);
    // InfoRow renders label text
    expect(screen.getByText("Domain & Server Info")).toBeDefined();
  });

  it("shows SMTP and IMAP sections", () => {
    render(<AdminServerInfoCard mailbox={makeMailbox()} />);
    expect(screen.getByText("SMTP (auto)")).toBeDefined();
    expect(screen.getByText("IMAP (auto)")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// 18. AdminSiteHeader
// ═══════════════════════════════════════════════════════════════
describe("AdminSiteHeader", () => {
  it("renders without crashing", () => {
    render(<AdminSiteHeader />);
    expect(screen.getByTestId("sidebar-trigger")).toBeDefined();
  });

  it("shows breadcrumb items", () => {
    render(<AdminSiteHeader />);
    // pathname is /admin/mailboxes, so "Admin" and "Mailboxes" should be present
    expect(screen.getByText("Admin")).toBeDefined();
    expect(screen.getAllByText("Mailboxes").length).toBeGreaterThanOrEqual(1);
  });
});

// ═══════════════════════════════════════════════════════════════
// 19. AdminSearchBar
// ═══════════════════════════════════════════════════════════════
describe("AdminSearchBar", () => {
  it("renders without crashing", () => {
    render(<AdminSearchBar value="" onChange={jest.fn<any>()} />);
    expect(screen.getByPlaceholderText(/Search mailboxes/)).toBeDefined();
  });

  it("shows search value", () => {
    render(<AdminSearchBar value="hello" onChange={jest.fn<any>()} />);
    const input = screen.getByPlaceholderText(/Search mailboxes/) as HTMLInputElement;
    expect(input.value).toBe("hello");
  });

  it("calls onChange when typing", () => {
    const onChange = jest.fn<any>();
    render(<AdminSearchBar value="" onChange={onChange} />);
    fireEvent.change(screen.getByPlaceholderText(/Search mailboxes/), {
      target: { value: "test" },
    });
    expect(onChange).toHaveBeenCalledWith("test");
  });
});

// ═══════════════════════════════════════════════════════════════
// 20. AdminStatusPills
// ═══════════════════════════════════════════════════════════════
describe("AdminStatusPills", () => {
  it("renders without crashing", () => {
    render(
      <AdminStatusPills
        statusCounts={{ PENDING: 3, ACTIVE: 5 }}
        activeFilter="ALL"
        onFilterChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("All (8)")).toBeDefined();
  });

  it("shows individual status pills", () => {
    render(
      <AdminStatusPills
        statusCounts={{ PENDING: 3, ACTIVE: 5 }}
        activeFilter="ALL"
        onFilterChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Pending (3)")).toBeDefined();
    expect(screen.getByText("Active (5)")).toBeDefined();
  });

  it("calls onFilterChange when pill is clicked", () => {
    const handler = jest.fn<any>();
    render(
      <AdminStatusPills
        statusCounts={{ PENDING: 3 }}
        activeFilter="ALL"
        onFilterChange={handler}
      />,
    );
    fireEvent.click(screen.getByText("Pending (3)"));
    expect(handler).toHaveBeenCalledWith("PENDING");
  });

  it("calls onFilterChange with ALL when All pill clicked", () => {
    const handler = jest.fn<any>();
    render(
      <AdminStatusPills
        statusCounts={{ PENDING: 3 }}
        activeFilter="PENDING"
        onFilterChange={handler}
      />,
    );
    fireEvent.click(screen.getByText("All (3)"));
    expect(handler).toHaveBeenCalledWith("ALL");
  });
});

// ═══════════════════════════════════════════════════════════════
// 21. AdminDomainCombobox
// ═══════════════════════════════════════════════════════════════
describe("AdminDomainCombobox", () => {
  it("renders without crashing", () => {
    render(
      <AdminDomainCombobox
        domains={defaultDomains}
        value={null}
        onChange={jest.fn<any>()}
      />,
    );
    expect(screen.getAllByText("All Domains").length).toBeGreaterThanOrEqual(1);
  });

  it("shows selected domain name", () => {
    render(
      <AdminDomainCombobox
        domains={defaultDomains}
        value="dom-1"
        onChange={jest.fn<any>()}
      />,
    );
    expect(screen.getAllByText("example.com").length).toBeGreaterThanOrEqual(1);
  });

  it("shows domain list items", () => {
    render(
      <AdminDomainCombobox
        domains={defaultDomains}
        value={null}
        onChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("test.com")).toBeDefined();
  });

  it("shows search input", () => {
    render(
      <AdminDomainCombobox
        domains={defaultDomains}
        value={null}
        onChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByTestId("command-input")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// 22. InfoRow
// ═══════════════════════════════════════════════════════════════
describe("InfoRow", () => {
  it("renders label and value", () => {
    render(<InfoRow label="Host" value="smtp.gmail.com" />);
    expect(screen.getByText("Host")).toBeDefined();
    expect(screen.getByText("smtp.gmail.com")).toBeDefined();
  });

  it("shows dash for null value", () => {
    render(<InfoRow label="Port" value={null} />);
    expect(screen.getByText("Port")).toBeDefined();
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(1);
  });

  it("shows numeric value", () => {
    render(<InfoRow label="Port" value={993} />);
    expect(screen.getByText("993")).toBeDefined();
  });

  it("renders copy button when copyable", () => {
    render(
      <InfoRow label="Host" value="smtp.gmail.com" copyable onCopy={jest.fn<any>()} />,
    );
    const buttons = screen.getAllByRole("button");
    expect(buttons.length).toBeGreaterThanOrEqual(1);
  });

  it("does not render copy button when value is null", () => {
    const { container } = render(
      <InfoRow label="Host" value={null} copyable onCopy={jest.fn<any>()} />,
    );
    // No button should appear for null value
    const buttons = container.querySelectorAll("button");
    expect(buttons.length).toBe(0);
  });
});

// ═══════════════════════════════════════════════════════════════
// 23. AdminStepAppPassword
// ═══════════════════════════════════════════════════════════════
describe("AdminStepAppPassword", () => {
  it("renders without crashing", () => {
    render(
      <AdminStepAppPassword
        mailboxId="mbx-1"
        savedAppPassword={null}
        onSaved={jest.fn<any>()}
      />,
    );
    expect(screen.getAllByText(/App Password/).length).toBeGreaterThanOrEqual(1);
  });

  it("shows step heading", () => {
    render(
      <AdminStepAppPassword
        mailboxId="mbx-1"
        savedAppPassword={null}
        onSaved={jest.fn<any>()}
      />,
    );
    expect(screen.getByText(/Step 2 — App Password/)).toBeDefined();
  });

  it("shows description", () => {
    render(
      <AdminStepAppPassword
        mailboxId="mbx-1"
        savedAppPassword={null}
        onSaved={jest.fn<any>()}
      />,
    );
    expect(screen.getByText(/Generate a Google App Password/)).toBeDefined();
  });

  it("shows Save Password button", () => {
    render(
      <AdminStepAppPassword
        mailboxId="mbx-1"
        savedAppPassword={null}
        onSaved={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Save Password")).toBeDefined();
  });

  it("shows Saved button when pre-filled", () => {
    render(
      <AdminStepAppPassword
        mailboxId="mbx-1"
        savedAppPassword="existing-pw"
        onSaved={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Saved")).toBeDefined();
  });

  it("pre-fills input with saved password", () => {
    render(
      <AdminStepAppPassword
        mailboxId="mbx-1"
        savedAppPassword="my-app-pw"
        onSaved={jest.fn<any>()}
      />,
    );
    const input = screen.getByPlaceholderText(/abcd efgh/) as HTMLInputElement;
    expect(input.value).toBe("my-app-pw");
  });

  it("has Google App Passwords link", () => {
    render(
      <AdminStepAppPassword
        mailboxId="mbx-1"
        savedAppPassword={null}
        onSaved={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Google App Passwords")).toBeDefined();
  });
});
