import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";

// ── Navigation mocks ──────────────────────────────────────────
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: jest.fn<any>(), push: jest.fn<any>() }),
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
  Button: ({ children, onClick, disabled, asChild, type, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} type={type} {...props}>{children}</button>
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
jest.mock("@/components/ui/input", () => ({
  Input: (props: any) => <input {...props} />,
}));
jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...props }: any) => <label {...props}>{children}</label>,
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children }: any) => <div data-testid="select">{children}</div>,
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: () => <span />,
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
    <div role="option" aria-selected={false} onClick={onSelect}>{children}</div>
  ),
  CommandList: ({ children }: any) => <div>{children}</div>,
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
jest.mock("@/components/ui/alert-dialog", () => ({
  AlertDialog: ({ children }: any) => <div data-testid="alert-dialog">{children}</div>,
  AlertDialogAction: ({ children, onClick, ...props }: any) => (
    <button onClick={onClick} {...props}>{children}</button>
  ),
  AlertDialogCancel: ({ children }: any) => <button>{children}</button>,
  AlertDialogContent: ({ children }: any) => <div>{children}</div>,
  AlertDialogDescription: ({ children }: any) => <p>{children}</p>,
  AlertDialogFooter: ({ children }: any) => <div>{children}</div>,
  AlertDialogHeader: ({ children }: any) => <div>{children}</div>,
  AlertDialogTitle: ({ children }: any) => <h2>{children}</h2>,
  AlertDialogTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: any) => <div>{children}</div>,
  TooltipContent: ({ children }: any) => <div>{children}</div>,
  TooltipTrigger: ({ children }: any) => <div>{children}</div>,
  TooltipProvider: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children }: any) => <div data-testid="avatar">{children}</div>,
  AvatarFallback: ({ children }: any) => <span>{children}</span>,
  AvatarImage: ({ src }: any) => (src ? <img src={src} alt="" /> : null),
}));
jest.mock("@/components/ui/checkbox", () => ({
  Checkbox: ({ checked, onCheckedChange, ...props }: any) => (
    <input type="checkbox" checked={checked} onChange={() => onCheckedChange?.()} {...props} data-testid="checkbox" />
  ),
}));
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table>{children}</table>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableCell: ({ children, ...props }: any) => <td {...props}>{children}</td>,
  TableHead: ({ children, ...props }: any) => <th {...props}>{children}</th>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableRow: ({ children, ...props }: any) => <tr {...props}>{children}</tr>,
}));


// ── Icon mocks ───────────────────────────────────────────────
jest.mock("@tabler/icons-react", () => ({
  IconArrowLeft: () => <svg data-testid="icon-arrow-left" />,
  IconShieldCheck: () => <svg data-testid="icon-shield-check" />,
  IconCopy: () => <svg data-testid="icon-copy" />,
  IconEye: () => <svg data-testid="icon-eye" />,
  IconEyeOff: () => <svg data-testid="icon-eye-off" />,
  IconServer: () => <svg data-testid="icon-server" />,
  IconUser: () => <svg data-testid="icon-user" />,
  IconLock: () => <svg data-testid="icon-lock" />,
  IconKey: () => <svg data-testid="icon-key" />,
  IconPencil: () => <svg data-testid="icon-pencil" />,
  IconPlugConnected: () => <svg data-testid="icon-plug-connected" />,
  IconLoader2: () => <svg data-testid="icon-loader" />,
  IconCircleCheck: () => <svg data-testid="icon-circle-check" />,
  IconCircleX: () => <svg data-testid="icon-circle-x" />,
  IconBan: () => <svg data-testid="icon-ban" />,
  IconPlayerPlay: () => <svg data-testid="icon-player-play" />,
  IconRefresh: () => <svg data-testid="icon-refresh" />,
  IconMail: () => <svg data-testid="icon-mail" />,
  IconUserCircle: () => <svg data-testid="icon-user-circle" />,
  IconWorld: () => <svg data-testid="icon-world" />,
  IconCheck: () => <svg data-testid="icon-check" />,
  IconAlertTriangle: () => <svg data-testid="icon-alert-triangle" />,
  IconSelector: () => <svg data-testid="icon-selector" />,
  IconPlus: () => <svg data-testid="icon-plus" />,
  IconMailOff: () => <svg data-testid="icon-mail-off" />,
  IconSearch: () => <svg data-testid="icon-search" />,
  IconX: () => <svg data-testid="icon-x" />,
  IconBolt: () => <svg data-testid="icon-bolt" />,
}));

// ── Shared component mocks ───────────────────────────────────
jest.mock("@/components/shared", () => ({
  StatusBadge: ({ status }: any) => <span data-testid="status-badge">{status}</span>,
  ProviderBadge: ({ provider }: any) => <span data-testid="provider-badge">{provider}</span>,
  EmptyState: ({ title, onAction, actionLabel }: any) => (
    <div data-testid="empty-state">
      <p>{title}</p>
      {onAction && <button onClick={onAction}>{actionLabel}</button>}
    </div>
  ),
  ConfirmDeleteDialog: ({ open, onConfirm }: any) =>
    open ? (
      <div data-testid="delete-dialog">
        <button onClick={onConfirm}>Confirm</button>
      </div>
    ) : null,
}));
jest.mock("@/components/shared/status-badges", () => ({
  StatusDot: ({ status }: any) => <span data-testid="status-dot">{status}</span>,
  StatusBadge: ({ status }: any) => <span data-testid="status-badge">{status}</span>,
  ProviderBadge: ({ provider }: any) => <span data-testid="provider-badge">{provider}</span>,
}));

// ── sonner ────────────────────────────────────────────────────
jest.mock("sonner", () => ({
  toast: { success: jest.fn<any>(), error: jest.fn<any>() },
}));

// ── Hooks ─────────────────────────────────────────────────────
const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({ execute: mockExecute, isPending: false }),
}));

// ── Lib mocks ─────────────────────────────────────────────────
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
  generateSecurePassword: () => "GenPass123!",
}));
jest.mock("@/lib/ui-constants", () => ({
  MAILBOX_STATUS_CONFIG: {
    ACTIVE: { label: "Active", bg: "bg-green", color: "green" },
    PENDING: { label: "Pending", bg: "bg-yellow", color: "yellow" },
    SUSPENDED: { label: "Suspended", bg: "bg-red", color: "red" },
  },
  MAILBOX_STATUS_OPTIONS: ["ACTIVE", "PENDING", "SUSPENDED"],
  MAILBOX_PROVIDER_CONFIG: {
    GSUITE: { label: "Google Workspace", icon: "G" },
    MICROSOFT365: { label: "Microsoft 365", icon: "M" },
    SMTP: { label: "SMTP", icon: "S" },
  },
  MAILBOX_PROVIDER_OPTIONS: ["GSUITE", "MICROSOFT365", "SMTP"],
}));
jest.mock("@/lib/totp", () => ({
  generateTotpCode: () => ({
    code: "123456",
    remainingSeconds: 20,
  }),
}));

// ── Action mocks ──────────────────────────────────────────────
jest.mock("@/actions/mailbox.actions", () => ({
  updateMailboxPasswordAction: jest.fn<any>(),
  updateMailboxStatusAction: jest.fn<any>(),
  verifyMailboxConnectionAction: jest.fn<any>().mockResolvedValue({ success: false, error: "n/a" }),
  createMailboxAction: jest.fn<any>(),
  deleteMailboxAction: jest.fn<any>(),
  bulkUpdateMailboxStatusAction: jest.fn<any>(),
  checkMailboxUsernameAction: jest.fn<any>().mockResolvedValue({ success: true, data: { exists: false } }),
}));

// ── Child component mocks for MailboxDetailClient ─────────────
jest.mock("./mailbox-warmup-panel", () => ({
  MailboxWarmupPanel: () => <div data-testid="warmup-panel">Warmup Panel</div>,
}));

// ── Child component mocks for MailboxListEmbedded ─────────────
jest.mock("./mailbox-status-pills", () => ({
  MailboxStatusPills: ({ statusCounts, onFilterChange }: any) => (
    <div data-testid="real-status-pills">
      {Object.entries(statusCounts as Record<string, number>).map(([s, c]) => (
        <button key={s} data-testid={`pill-${s}`} onClick={() => onFilterChange(s)}>
          {s} ({c})
        </button>
      ))}
    </div>
  ),
}));
jest.mock("./mailbox-bulk-bar", () => ({
  MailboxBulkBar: () => <div data-testid="bulk-bar" />,
}));
jest.mock("./mailbox-table", () => ({
  MailboxTable: ({ mailboxes }: any) => (
    <div data-testid="mailbox-table">
      {mailboxes.map((m: any) => (
        <div key={m.id} data-testid={`table-row-${m.id}`}>{m.emailAddress}</div>
      ))}
    </div>
  ),
}));
jest.mock("./create-mailbox-form", () => ({
  CreateMailboxForm: ({ onSubmit, isPending }: any) => (
    <div data-testid="stub-create-form">
      <button
        data-testid="stub-submit"
        disabled={isPending}
        onClick={() => onSubmit({
          emailAddress: "new@test.com",
          password: "pw",
          provider: "GSUITE",
          domainId: "d1",
          virtualProfileId: "vp1",
        })}
      >
        Submit
      </button>
    </div>
  ),
}));
jest.mock("./create-mailbox-success", () => ({
  CreateMailboxSuccess: () => <div data-testid="create-success">Success</div>,
}));

// ══════════════════════════════════════════════════════════════
// Imports after mocks
// ══════════════════════════════════════════════════════════════
import { MailboxDetailClient } from "./mailbox-detail-client";

// Re-require the real components we want to test in later suites.
// For CreateMailboxForm, MailboxStatusPills, MailboxSearchBar, MailboxProfileCombobox
// we import the REAL implementations via requireActual since the mocks above
// are only needed for MailboxListEmbedded's child stubs.
const { CreateMailboxForm: RealCreateMailboxForm } = jest.requireActual("./create-mailbox-form") as any;
const { MailboxStatusPills: RealMailboxStatusPills } = jest.requireActual("./mailbox-status-pills") as any;
const { MailboxSearchBar: RealMailboxSearchBar } = jest.requireActual("./mailbox-search-bar") as any;
const { MailboxProfileCombobox: RealMailboxProfileCombobox } = jest.requireActual("./mailbox-profile-combobox") as any;
const { MailboxListEmbedded } = jest.requireActual("./mailbox-list-embedded") as any;

// ══════════════════════════════════════════════════════════════
// Test Helpers
// ══════════════════════════════════════════════════════════════

function makeMailboxDetail(overrides: Record<string, any> = {}) {
  return {
    id: "mb-1",
    emailAddress: "alice@acme.com",
    password: "s3cret!",
    provider: "GSUITE",
    status: "ACTIVE",
    isAdmin: false,
    smtpHost: "smtp.google.com",
    smtpPort: 587,
    smtpUsername: "alice@acme.com",
    smtpPassword: "smtpPass",
    imapHost: "imap.google.com",
    imapPort: 993,
    imapUsername: "alice@acme.com",
    imapPassword: "imapPass",
    appPassword: "appP@ss",
    totpSecret: null,
    adminConfirmed: false,
    adminConfirmedAt: null,
    adminNotes: null,
    createdAt: "2025-06-01T00:00:00Z",
    updatedAt: "2025-06-15T00:00:00Z",
    domain: {
      id: "dom-1",
      name: "acme.com",
      customerId: "cust-1",
      customer: { id: "cust-1", name: "Acme Corp" },
    },
    virtualProfile: {
      id: "vp-1",
      firstName: "Alice",
      lastName: "Smith",
      photoUrl: null,
      gender: "female",
      age: 30,
    },
    sequencerMailboxes: [],
    ...overrides,
  };
}

function makeMailboxRow(overrides: Record<string, any> = {}) {
  return {
    id: "mb-1",
    emailAddress: "john@example.com",
    password: "pass",
    provider: "GSUITE",
    status: "ACTIVE",
    isAdmin: false,
    domainId: "dom-1",
    virtualProfileId: "vp-1",
    smtpHost: null,
    smtpPort: null,
    smtpUsername: null,
    createdAt: "2025-01-01T00:00:00Z",
    domain: { id: "dom-1", name: "example.com" },
    virtualProfile: {
      id: "vp-1",
      firstName: "John",
      lastName: "Doe",
      photoUrl: null,
    },
    sequencerMailboxes: [],
    ...overrides,
  };
}

const defaultCustomers = [
  { id: "cust-1", name: "Acme Corp" },
  { id: "cust-2", name: "Globex Inc" },
];
const defaultDomains = [
  { id: "dom-1", name: "acme.com", customerId: "cust-1" },
  { id: "dom-2", name: "globex.com", customerId: "cust-2" },
];
const defaultProfiles = [
  { id: "vp-1", name: "Alice Smith", customerId: "cust-1" },
  { id: "vp-2", name: "Bob Jones", customerId: "cust-2" },
];

// ══════════════════════════════════════════════════════════════
// Global beforeEach
// ══════════════════════════════════════════════════════════════

beforeEach(() => {
  jest.clearAllMocks();
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 1. MailboxDetailClient
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

describe("MailboxDetailClient", () => {
  it("renders email address in the header", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    const matches = screen.getAllByText("alice@acme.com");
    expect(matches.length).toBeGreaterThan(0);
  });

  it("renders the full name from virtual profile", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    expect(screen.getByText("Alice Smith")).toBeDefined();
  });

  it("shows provider badge", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    const providerBadges = screen.getAllByTestId("provider-badge");
    expect(providerBadges.length).toBeGreaterThan(0);
    expect(providerBadges[0].textContent).toBe("GSUITE");
  });

  it("shows status badge", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    const statusBadges = screen.getAllByTestId("status-badge");
    expect(statusBadges.length).toBeGreaterThan(0);
    expect(statusBadges[0].textContent).toBe("ACTIVE");
  });

  it("shows Account Details card with domain link", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    expect(screen.getByText("Account Details")).toBeDefined();
    const domainLinks = screen.getAllByText("acme.com");
    expect(domainLinks.length).toBeGreaterThanOrEqual(1);
  });

  it("shows Account Details card with customer link", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    const customerLinks = screen.getAllByText("Acme Corp");
    expect(customerLinks.length).toBeGreaterThanOrEqual(1);
  });

  it("shows Passwords & Security card", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    expect(screen.getByText("Passwords & Security")).toBeDefined();
  });

  it("shows masked password by default with toggle", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    // Passwords are masked by default as ••••••••
    const masked = screen.getAllByText("••••••••");
    expect(masked.length).toBeGreaterThan(0);
  });

  it("toggles password visibility on click", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    // Find eye icons to toggle visibility
    const eyeIcons = screen.getAllByTestId("icon-eye");
    expect(eyeIcons.length).toBeGreaterThan(0);
    // Click first eye icon
    const toggleBtn = eyeIcons[0].closest("button");
    if (toggleBtn) fireEvent.click(toggleBtn);
    // After toggle, the value should be visible
    expect(screen.getByText("s3cret!")).toBeDefined();
  });

  it("shows TotpDisplay when totpSecret exists", () => {
    const mb = makeMailboxDetail({ totpSecret: "JBSWY3DPEHPK3PXP" });
    render(<MailboxDetailClient mailbox={mb} />);
    expect(screen.getByText("Two-Factor Authentication")).toBeDefined();
    expect(screen.getByText("123456")).toBeDefined();
  });

  it("does not show TOTP section when totpSecret is null", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    expect(screen.queryByText("Two-Factor Authentication")).toBeNull();
  });

  it("shows Admin badge when isAdmin is true", () => {
    const mb = makeMailboxDetail({ isAdmin: true });
    render(<MailboxDetailClient mailbox={mb} />);
    const adminBadges = screen.getAllByText("Admin");
    expect(adminBadges.length).toBeGreaterThanOrEqual(1);
  });

  it("does not show Admin badge when isAdmin is false", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail({ isAdmin: false })} />);
    expect(screen.queryByText("Admin")).toBeNull();
  });

  it("shows Suspend button for ACTIVE mailbox", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail({ status: "ACTIVE" })} />);
    expect(screen.getByText("Suspend")).toBeDefined();
  });

  it("shows Reactivate button for SUSPENDED mailbox", () => {
    const mb = makeMailboxDetail({ status: "SUSPENDED" });
    render(<MailboxDetailClient mailbox={mb} />);
    expect(screen.getByText("Reactivate")).toBeDefined();
  });

  it("shows Test Connection button", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    expect(screen.getByText("Test Connection")).toBeDefined();
  });

  it("shows Server Configuration card with SMTP/IMAP details", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    expect(screen.getByText("Server Configuration")).toBeDefined();
    expect(screen.getByText("Outgoing (SMTP)")).toBeDefined();
    expect(screen.getByText("Incoming (IMAP)")).toBeDefined();
  });

  it("renders SMTP host and port", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    expect(screen.getByText("smtp.google.com")).toBeDefined();
    expect(screen.getByText("587")).toBeDefined();
  });

  it("renders IMAP host and port", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    expect(screen.getByText("imap.google.com")).toBeDefined();
    expect(screen.getByText("993")).toBeDefined();
  });

  it("shows password edit button for PENDING mailbox", () => {
    const mb = makeMailboxDetail({ status: "PENDING" });
    render(<MailboxDetailClient mailbox={mb} />);
    // With PENDING status, the edit icon should appear in the password dialog trigger
    const pencilIcons = screen.getAllByTestId("icon-pencil");
    expect(pencilIcons.length).toBeGreaterThan(0);
  });

  it("shows password update dialog content for PENDING mailbox", () => {
    const mb = makeMailboxDetail({ status: "PENDING" });
    render(<MailboxDetailClient mailbox={mb} />);
    expect(screen.getByText("Update Mailbox Password")).toBeDefined();
  });

  it("does not show password edit icon for ACTIVE mailbox", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail({ status: "ACTIVE" })} />);
    expect(screen.queryByTestId("icon-pencil")).toBeNull();
  });

  it("renders warmup panel section", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    expect(screen.getByTestId("warmup-panel")).toBeDefined();
  });

  it("shows avatar fallback initials (first letters of first/last name)", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    // "A" from Alice, "S" from Smith
    expect(screen.getByText("AS")).toBeDefined();
  });

  it("renders back link to mailboxes list", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    const backLink = screen.getByTestId("icon-arrow-left").closest("a");
    expect(backLink?.getAttribute("href")).toBe("/dashboard/mailboxes");
  });

  it("shows admin notes when present", () => {
    const mb = makeMailboxDetail({ adminNotes: "Important admin note" });
    render(<MailboxDetailClient mailbox={mb} />);
    expect(screen.getByText("Important admin note")).toBeDefined();
  });

  it("shows Created and Last Updated dates", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    expect(screen.getByText("Created")).toBeDefined();
    expect(screen.getByText("Last Updated")).toBeDefined();
  });
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 2. CreateMailboxForm (real component via requireActual)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

describe("CreateMailboxForm", () => {
  const defaultFormProps = {
    customers: defaultCustomers,
    domains: defaultDomains,
    profiles: defaultProfiles,
    isPending: false,
    onSubmit: jest.fn<any>(),
  };

  it("renders without crashing", () => {
    render(<RealCreateMailboxForm {...defaultFormProps} />);
    expect(screen.getByText("Provider")).toBeDefined();
  });

  it("renders provider selection options", () => {
    render(<RealCreateMailboxForm {...defaultFormProps} />);
    expect(screen.getByText("Google Workspace")).toBeDefined();
    expect(screen.getByText("Microsoft 365")).toBeDefined();
    expect(screen.getByText("SMTP")).toBeDefined();
  });

  it("renders Customer dropdown when no defaultCustomerId", () => {
    render(<RealCreateMailboxForm {...defaultFormProps} />);
    expect(screen.getByText("Customer")).toBeDefined();
    expect(screen.getByText("Select a customer...")).toBeDefined();
  });

  it("hides Customer dropdown when defaultCustomerId is set", () => {
    render(<RealCreateMailboxForm {...defaultFormProps} defaultCustomerId="cust-1" />);
    expect(screen.queryByText("Select a customer...")).toBeNull();
  });

  it("renders Virtual Profile dropdown", () => {
    render(<RealCreateMailboxForm {...defaultFormProps} />);
    expect(screen.getByText("Virtual Profile")).toBeDefined();
  });

  it("renders Domain dropdown", () => {
    render(<RealCreateMailboxForm {...defaultFormProps} />);
    expect(screen.getByText("Domain")).toBeDefined();
  });

  it("renders email address username input", () => {
    render(<RealCreateMailboxForm {...defaultFormProps} />);
    expect(screen.getByText("Email Address")).toBeDefined();
    expect(screen.getByPlaceholderText("john.doe")).toBeDefined();
  });

  it("renders password field", () => {
    render(<RealCreateMailboxForm {...defaultFormProps} />);
    expect(screen.getByPlaceholderText("Enter or generate a password")).toBeDefined();
  });

  it("shows generate password button", () => {
    render(<RealCreateMailboxForm {...defaultFormProps} />);
    expect(screen.getByText("Generate password")).toBeDefined();
  });

  it("fills password with generated value when generate button is clicked", () => {
    render(<RealCreateMailboxForm {...defaultFormProps} />);
    const genBtn = screen.getByTestId("icon-refresh").closest("button");
    expect(genBtn).toBeDefined();
    fireEvent.click(genBtn!);
    const pwInput = screen.getByPlaceholderText("Enter or generate a password") as HTMLInputElement;
    expect(pwInput.value).toBe("GenPass123!");
  });

  it("shows Create Mailbox submit button", () => {
    render(<RealCreateMailboxForm {...defaultFormProps} />);
    expect(screen.getByText("Create Mailbox")).toBeDefined();
  });

  it("shows domain suffix placeholder when no domain selected", () => {
    render(<RealCreateMailboxForm {...defaultFormProps} />);
    expect(screen.getByText("@domain.com")).toBeDefined();
  });
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 3. MailboxListEmbedded (uses mocked children)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

describe("MailboxListEmbedded", () => {
  const defaultListProps = {
    mailboxes: [
      makeMailboxRow(),
      makeMailboxRow({
        id: "mb-2",
        emailAddress: "jane@example.com",
        status: "PENDING",
        virtualProfile: { id: "vp-2", firstName: "Jane", lastName: "Smith", photoUrl: null },
      }),
    ],
    customers: defaultCustomers,
    domains: defaultDomains,
    profiles: defaultProfiles,
  };

  it("renders with mailbox list showing title", () => {
    render(<MailboxListEmbedded {...defaultListProps} />);
    expect(screen.getByText("Mailboxes")).toBeDefined();
  });

  it("shows total count in description", () => {
    render(<MailboxListEmbedded {...defaultListProps} />);
    expect(screen.getByText("2 total")).toBeDefined();
  });

  it("renders Add Mailbox button", () => {
    render(<MailboxListEmbedded {...defaultListProps} />);
    // The button is inside a dialog trigger, dialog always renders children now
    const btns = screen.getAllByText("Add Mailbox");
    expect(btns.length).toBeGreaterThan(0);
  });

  it("renders empty state when no mailboxes", () => {
    render(
      <MailboxListEmbedded
        mailboxes={[]}
        customers={defaultCustomers}
        domains={defaultDomains}
        profiles={defaultProfiles}
      />,
    );
    expect(screen.getByTestId("empty-state")).toBeDefined();
    expect(screen.getByText("No mailboxes yet")).toBeDefined();
  });

  it("shows search input when mailboxes exist", () => {
    render(<MailboxListEmbedded {...defaultListProps} />);
    expect(screen.getByPlaceholderText("Search mailboxes...")).toBeDefined();
  });

  it("renders status pills when mailboxes exist", () => {
    render(<MailboxListEmbedded {...defaultListProps} />);
    expect(screen.getByTestId("real-status-pills")).toBeDefined();
  });

  it("renders mailbox table with correct rows", () => {
    render(<MailboxListEmbedded {...defaultListProps} />);
    expect(screen.getByTestId("mailbox-table")).toBeDefined();
    expect(screen.getByText("john@example.com")).toBeDefined();
    expect(screen.getByText("jane@example.com")).toBeDefined();
  });

  it("filters mailboxes by search query", () => {
    render(<MailboxListEmbedded {...defaultListProps} />);
    const searchInput = screen.getByPlaceholderText("Search mailboxes...");
    fireEvent.change(searchInput, { target: { value: "jane" } });
    // After filtering, only jane should be in the table
    expect(screen.getByText("jane@example.com")).toBeDefined();
    expect(screen.queryByTestId("table-row-mb-1")).toBeNull();
  });

  it("shows no results empty state when search matches nothing", () => {
    render(<MailboxListEmbedded {...defaultListProps} />);
    const searchInput = screen.getByPlaceholderText("Search mailboxes...");
    fireEvent.change(searchInput, { target: { value: "zzzzzzz" } });
    expect(screen.getByText("No results found")).toBeDefined();
  });
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 4. MailboxProfileCombobox (real via requireActual)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

describe("MailboxProfileCombobox", () => {
  const profiles = [
    { id: "p1", name: "Alice Profile" },
    { id: "p2", name: "Bob Profile" },
  ];
  const onChange = jest.fn<any>();

  it("renders without crashing", () => {
    render(<RealMailboxProfileCombobox profiles={profiles} value={null} onChange={onChange} />);
    const allProfiles = screen.getAllByText("All Profiles");
    expect(allProfiles.length).toBeGreaterThan(0);
  });

  it("shows selected profile name when value is set", () => {
    render(<RealMailboxProfileCombobox profiles={profiles} value="p1" onChange={onChange} />);
    const matches = screen.getAllByText("Alice Profile");
    expect(matches.length).toBeGreaterThan(0);
  });

  it("lists all profiles as options", () => {
    render(<RealMailboxProfileCombobox profiles={profiles} value={null} onChange={onChange} />);
    expect(screen.getByText("Alice Profile")).toBeDefined();
    expect(screen.getByText("Bob Profile")).toBeDefined();
  });

  it("calls onChange with profile id when option is clicked", () => {
    render(<RealMailboxProfileCombobox profiles={profiles} value={null} onChange={onChange} />);
    const option = screen.getByText("Bob Profile").closest("[role='option']");
    if (option) fireEvent.click(option);
    expect(onChange).toHaveBeenCalledWith("p2");
  });

  it("calls onChange with null when All Profiles option is clicked", () => {
    render(<RealMailboxProfileCombobox profiles={profiles} value="p1" onChange={onChange} />);
    // The "All Profiles" option is inside CommandItem
    const allOptions = screen.getAllByText("All Profiles");
    const option = allOptions.find((el) => el.closest("[role='option']"));
    if (option) fireEvent.click(option.closest("[role='option']")!);
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("shows search input for profiles", () => {
    render(<RealMailboxProfileCombobox profiles={profiles} value={null} onChange={onChange} />);
    expect(screen.getByPlaceholderText("Search profiles...")).toBeDefined();
  });
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 5. MailboxStatusPills (real via requireActual)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

describe("MailboxStatusPills", () => {
  const statusCounts = { ACTIVE: 5, PENDING: 3, SUSPENDED: 1 };
  const onFilterChange = jest.fn<any>();

  it("renders without crashing", () => {
    render(
      <RealMailboxStatusPills statusCounts={statusCounts} activeFilter="ALL" onFilterChange={onFilterChange} />,
    );
    expect(screen.getByText("Active (5)")).toBeDefined();
  });

  it("renders all status pills with counts", () => {
    render(
      <RealMailboxStatusPills statusCounts={statusCounts} activeFilter="ALL" onFilterChange={onFilterChange} />,
    );
    expect(screen.getByText("Active (5)")).toBeDefined();
    expect(screen.getByText("Pending (3)")).toBeDefined();
    expect(screen.getByText("Suspended (1)")).toBeDefined();
  });

  it("calls onFilterChange with status when pill is clicked", () => {
    render(
      <RealMailboxStatusPills statusCounts={statusCounts} activeFilter="ALL" onFilterChange={onFilterChange} />,
    );
    fireEvent.click(screen.getByText("Active (5)"));
    expect(onFilterChange).toHaveBeenCalledWith("ACTIVE");
  });

  it("calls onFilterChange with ALL when active pill is clicked again", () => {
    render(
      <RealMailboxStatusPills statusCounts={statusCounts} activeFilter="ACTIVE" onFilterChange={onFilterChange} />,
    );
    fireEvent.click(screen.getByText("Active (5)"));
    expect(onFilterChange).toHaveBeenCalledWith("ALL");
  });

  it("shows Clear filter button when activeFilter is not ALL", () => {
    render(
      <RealMailboxStatusPills statusCounts={statusCounts} activeFilter="ACTIVE" onFilterChange={onFilterChange} />,
    );
    expect(screen.getByText("Clear filter")).toBeDefined();
  });

  it("does not show Clear filter when activeFilter is ALL", () => {
    render(
      <RealMailboxStatusPills statusCounts={statusCounts} activeFilter="ALL" onFilterChange={onFilterChange} />,
    );
    expect(screen.queryByText("Clear filter")).toBeNull();
  });

  it("calls onFilterChange with ALL when Clear filter is clicked", () => {
    render(
      <RealMailboxStatusPills statusCounts={statusCounts} activeFilter="PENDING" onFilterChange={onFilterChange} />,
    );
    fireEvent.click(screen.getByText("Clear filter"));
    expect(onFilterChange).toHaveBeenCalledWith("ALL");
  });
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 6. MailboxSearchBar (real via requireActual)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

describe("MailboxSearchBar", () => {
  const onChange = jest.fn<any>();

  it("renders without crashing", () => {
    render(<RealMailboxSearchBar value="" onChange={onChange} />);
    expect(screen.getByPlaceholderText("Search mailboxes...")).toBeDefined();
  });

  it("displays current value in input", () => {
    render(<RealMailboxSearchBar value="test query" onChange={onChange} />);
    const input = screen.getByPlaceholderText("Search mailboxes...") as HTMLInputElement;
    expect(input.value).toBe("test query");
  });

  it("calls onChange when user types", () => {
    render(<RealMailboxSearchBar value="" onChange={onChange} />);
    const input = screen.getByPlaceholderText("Search mailboxes...");
    fireEvent.change(input, { target: { value: "hello" } });
    expect(onChange).toHaveBeenCalledWith("hello");
  });

  it("shows clear button when value is non-empty", () => {
    render(<RealMailboxSearchBar value="something" onChange={onChange} />);
    expect(screen.getByTestId("icon-x")).toBeDefined();
  });

  it("does not show clear button when value is empty", () => {
    render(<RealMailboxSearchBar value="" onChange={onChange} />);
    expect(screen.queryByTestId("icon-x")).toBeNull();
  });

  it("calls onChange with empty string when clear button is clicked", () => {
    render(<RealMailboxSearchBar value="something" onChange={onChange} />);
    const clearBtn = screen.getByTestId("icon-x").closest("button");
    expect(clearBtn).toBeDefined();
    fireEvent.click(clearBtn!);
    expect(onChange).toHaveBeenCalledWith("");
  });

  it("renders search icon", () => {
    render(<RealMailboxSearchBar value="" onChange={onChange} />);
    expect(screen.getByTestId("icon-search")).toBeDefined();
  });
});
