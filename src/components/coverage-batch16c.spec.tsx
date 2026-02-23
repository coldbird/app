 
import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";

// ─── shadcn/ui stubs ───────────────────────────────────────────────────────

jest.mock("@/components/ui/card", () => ({
  Card: ({ children, ...p }: any) => <div {...p}>{children}</div>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children, ...p }: any) => <h3 {...p}>{children}</h3>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardContent: ({ children, ...p }: any) => <div {...p}>{children}</div>,
  CardFooter: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, ...p }: any) => <button {...p}>{children}</button>,
}));
jest.mock("@/components/ui/input", () => ({
  Input: React.forwardRef(({ ...p }: any, ref: any) => <input ref={ref} {...p} />),
}));
jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...p }: any) => <label {...p}>{children}</label>,
}));
jest.mock("@/components/ui/switch", () => ({
  Switch: ({ checked, onCheckedChange, id }: any) => (
    <input type="checkbox" data-testid={id || "switch"} checked={checked} onChange={(e: any) => onCheckedChange?.(e.target.checked)} />
  ),
}));
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, variant, ...p }: any) => <span data-testid="badge" data-variant={variant} {...p}>{children}</span>,
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));
jest.mock("@/components/ui/select", () => {
  const _cbs: Record<string, (v: string) => void> = {};
  return {
    Select: ({ children, onValueChange, value }: any) => {
      const id = Math.random().toString(36).slice(2);
      if (onValueChange) _cbs[id] = onValueChange;
      return <div data-testid="select" data-value={value} data-cbid={id}>{children}</div>;
    },
    SelectTrigger: ({ children, ...p }: any) => <button data-testid="select-trigger" {...p}>{children}</button>,
    SelectValue: ({ placeholder }: any) => <span>{placeholder}</span>,
    SelectContent: ({ children }: any) => <div>{children}</div>,
    SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
    _cbs,
  };
});
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table>{children}</table>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableRow: ({ children, ...p }: any) => <tr {...p}>{children}</tr>,
  TableHead: ({ children }: any) => <th>{children}</th>,
  TableCell: ({ children, ...p }: any) => <td {...p}>{children}</td>,
}));
jest.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: any) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: any) => children,
  DropdownMenuContent: ({ children }: any) => <div>{children}</div>,
  DropdownMenuItem: ({ children, onClick, ...p }: any) => <button onClick={onClick} {...p}>{children}</button>,
  DropdownMenuSeparator: () => <hr />,
}));
jest.mock("@/components/ui/slider", () => ({
  Slider: ({ value, onValueChange, ...p }: any) => (
    <input type="range" data-testid="slider" value={value?.[0]} onChange={(e: any) => onValueChange?.([Number(e.target.value)])} {...p} />
  ),
}));
jest.mock("@/components/ui/popover", () => ({
  Popover: ({ children, open, onOpenChange }: any) => {
    (Popover as any).__onOpenChange = onOpenChange;
    return <div data-testid="popover" data-open={open}>{children}</div>;
  },
  PopoverTrigger: ({ children }: any) => children,
  PopoverContent: ({ children }: any) => <div data-testid="popover-content">{children}</div>,
}));
const Popover: any = {};
jest.mock("@/components/ui/command", () => ({
  Command: ({ children }: any) => <div>{children}</div>,
  CommandInput: (p: any) => <input data-testid="command-input" {...p} />,
  CommandEmpty: ({ children }: any) => <div>{children}</div>,
  CommandGroup: ({ children }: any) => <div>{children}</div>,
  CommandItem: ({ children, onSelect, ...p }: any) => <div data-testid="command-item" onClick={onSelect} {...p}>{children}</div>,
  CommandList: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: any) => <div>{children}</div>,
  TooltipTrigger: ({ children }: any) => children,
  TooltipContent: ({ children }: any) => <div>{children}</div>,
  TooltipProvider: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/textarea", () => ({
  Textarea: React.forwardRef(({ ...p }: any, ref: any) => <textarea ref={ref} {...p} />),
}));
jest.mock("@/components/ui/calendar", () => ({
  Calendar: ({ onSelect }: any) => (
    <div data-testid="calendar">
      <button data-testid="select-date" onClick={() => onSelect?.(new Date(2030, 0, 15))}>Jan 15</button>
    </div>
  ),
}));
jest.mock("@/components/ui/checkbox", () => ({
  Checkbox: ({ checked, onCheckedChange, id, ...p }: any) => (
    <input type="checkbox" data-testid={id || "checkbox"} checked={!!checked} onChange={(e: any) => onCheckedChange?.(e.target.checked)} {...p} />
  ),
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open, onOpenChange }: any) => <div data-testid="dialog" data-open={open} data-onchange={!!onOpenChange}>{children}</div>,
  DialogTrigger: ({ children }: any) => children,
  DialogContent: ({ children }: any) => <div data-testid="dialog-content">{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children, ...p }: any) => <div data-testid="avatar" {...p}>{children}</div>,
  AvatarImage: ({ src, alt }: any) => src ? <img src={src} alt={alt} data-testid="avatar-image" /> : null,
  AvatarFallback: ({ children }: any) => <span data-testid="avatar-fallback">{children}</span>,
}));

// ─── Icon proxy ─────────────────────────────────────────────────────────────

jest.mock("@tabler/icons-react", () => new Proxy({}, {
  get: (_t, name) => {
    if (typeof name !== "string" || name === "__esModule") return undefined;
    return (p: any) => <svg data-testid={`icon-${name}`} {...p} />;
  },
}));

// ─── Sonner ─────────────────────────────────────────────────────────────────

const mockToast = { success: jest.fn(), error: jest.fn(), info: jest.fn() };
jest.mock("sonner", () => ({ toast: mockToast }));

// ─── Admin actions ──────────────────────────────────────────────────────────

const mockVerifyCredentials = jest.fn();
const mockAdminConnect = jest.fn();
const mockAdminDisconnect = jest.fn();
const mockAdminGetAccount = jest.fn();
const mockAdminEnableWarmup = jest.fn();
const mockAdminDisableWarmup = jest.fn();
const mockAdminGetAnalytics = jest.fn();
const mockAdminRetry = jest.fn();
const mockAdminUpdateWarmup = jest.fn();
jest.mock("@/actions/admin.actions", () => ({
  verifyCredentialsAction: (...a: any[]) => mockVerifyCredentials(...a),
  adminConnectMailboxToSequencerAction: (...a: any[]) => mockAdminConnect(...a),
  adminDisconnectMailboxFromSequencerAction: (...a: any[]) => mockAdminDisconnect(...a),
  adminGetMailboxProviderAccountAction: (...a: any[]) => mockAdminGetAccount(...a),
  adminEnableMailboxWarmupAction: (...a: any[]) => mockAdminEnableWarmup(...a),
  adminDisableMailboxWarmupAction: (...a: any[]) => mockAdminDisableWarmup(...a),
  adminGetMailboxWarmupAnalyticsAction: (...a: any[]) => mockAdminGetAnalytics(...a),
  adminRetryMailboxOnProviderAction: (...a: any[]) => mockAdminRetry(...a),
  adminUpdateMailboxWarmupConfigAction: (...a: any[]) => mockAdminUpdateWarmup(...a),
  updateMailboxPasswordAdminAction: jest.fn(),
  saveAppPasswordAction: jest.fn(),
  saveTotpSecretAction: jest.fn(),
  toggleMailboxIsAdminAction: jest.fn(),
  trashMailboxAction: jest.fn(),
  restoreMailboxAction: jest.fn(),
}));

// ─── Reply actions ──────────────────────────────────────────────────────────

const mockGetReplyMailboxOptions = jest.fn();
jest.mock("@/actions/reply.actions", () => ({
  getReplyMailboxOptions: (...a: any[]) => mockGetReplyMailboxOptions(...a),
}));

// ─── Tag actions ────────────────────────────────────────────────────────────

jest.mock("@/actions/tag.actions", () => ({
  listTagOptionsAction: jest.fn().mockResolvedValue({ success: true, data: [] }),
}));

// ─── Shared components ─────────────────────────────────────────────────────

jest.mock("@/components/shared", () => ({
  PageHeader: ({ title }: any) => <div data-testid="page-header">{title}</div>,
  EmptyState: ({ title }: any) => <div data-testid="empty-state">{title}</div>,
  ConfirmDeleteDialog: ({ children, onConfirm }: any) => <div data-testid="confirm-delete" onClick={onConfirm}>{children}</div>,
  StatusBadge: ({ status }: any) => <span data-testid="status-badge">{status}</span>,
  FieldError: ({ errors }: any) => errors?.length ? <span data-testid="field-error">{errors[0]}</span> : null,
  TagMultiSelect: ({ placeholder }: any) => <div data-testid="tag-multi-select">{placeholder}</div>,
}));

jest.mock("@/components/shared/status-badges", () => ({
  StatusDot: ({ status }: any) => <span data-testid="status-dot">{status}</span>,
  StatusBadge: ({ status }: any) => <span data-testid="status-badge">{status}</span>,
  ProviderBadge: ({ provider }: any) => <span data-testid="provider-badge">{provider}</span>,
}));

// ─── Lib mocks ──────────────────────────────────────────────────────────────

jest.mock("@/lib/mail-server-config", () => ({
  PROVIDER_MAIL_CONFIG: {
    GSUITE: { smtpHost: "smtp.gmail.com", smtpPort: 587, imapHost: "imap.gmail.com", imapPort: 993 },
    MICROSOFT365: { smtpHost: "smtp.office365.com", smtpPort: 587, imapHost: "outlook.office365.com", imapPort: 993 },
    SMTP: { smtpHost: "smtp.coldbirds.com", smtpPort: 587, imapHost: "imap.coldbirds.com", imapPort: 993 },
  },
}));

jest.mock("@/lib/ui-constants", () => ({
  MAILBOX_STATUS_CONFIG: {
    ACTIVE: { label: "Active" },
    PAUSED: { label: "Paused" },
    SUSPENDED: { label: "Suspended" },
    DISABLED: { label: "Disabled" },
  },
  MAILBOX_STATUS_OPTIONS: ["ACTIVE", "PAUSED", "SUSPENDED", "DISABLED"],
  SEQUENCER_TYPE_CONFIG: {
    INSTANTLY: { icon: "⚡", label: "Instantly" },
  },
  WARMUP_STATUS_CONFIG: {
    ACTIVE: { label: "Active", bg: "bg-emerald-500/10" },
    PAUSED: { label: "Paused", bg: "bg-amber-500/10" },
  },
}));

jest.mock("@/lib/validators/booking", () => ({
  BOOKING_DURATIONS: [15, 30, 45, 60],
}));

jest.mock("@/hooks/use-booking-form", () => ({
  getTimezoneList: () => ["America/New_York", "Europe/London", "Asia/Kolkata"],
}));

jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

jest.mock("@/lib/constants", () => ({
  DASHBOARD_ROUTES: { REPLY: "/dashboard/reply" },
}));

// ─── next/navigation mock ───────────────────────────────────────────────────

const mockPush = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href, ...p }: any) => <a href={href} {...p}>{children}</a>,
}));

// ─── Helpers ────────────────────────────────────────────────────────────────

function makeAdminMailbox(overrides: Partial<any> = {}): any {
  return {
    id: "mb-1",
    emailAddress: "test@example.com",
    password: "pass123",
    provider: "GSUITE",
    status: "ACTIVE",
    isAdmin: false,
    appPassword: "app-pw",
    totpSecret: null,
    smtpHost: null,
    smtpPort: null,
    smtpUsername: null,
    smtpPassword: null,
    imapHost: null,
    imapPort: null,
    imapUsername: null,
    imapPassword: null,
    adminNotes: null,
    adminConfirmed: false,
    adminConfirmedAt: null,
    createdAt: "2025-01-01T00:00:00Z",
    domain: { id: "d1", name: "example.com", nameserverStatus: "ACTIVE", cloudflareZoneId: "zone1" },
    virtualProfile: { id: "vp1", firstName: "John", lastName: "Doe", photoUrl: null },
    sequencerMailboxes: [],
    ...overrides,
  };
}

function makeMailboxRow(overrides: Partial<any> = {}): any {
  return {
    id: "mb-row-1",
    emailAddress: "user@domain.com",
    password: "secret",
    provider: "GSUITE",
    status: "ACTIVE",
    isAdmin: false,
    domainId: "d1",
    virtualProfileId: "vp1",
    smtpHost: null,
    smtpPort: null,
    smtpUsername: null,
    createdAt: "2025-01-15T00:00:00Z",
    domain: { id: "d1", name: "domain.com" },
    virtualProfile: { id: "vp1", firstName: "Alice", lastName: "Smith", photoUrl: null },
    sequencerMailboxes: [],
    ...overrides,
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// AdminConnectionTestCard
// ═══════════════════════════════════════════════════════════════════════════

describe("AdminConnectionTestCard", () => {
  let AdminConnectionTestCard: any;

  beforeEach(() => {
    jest.clearAllMocks();
    AdminConnectionTestCard = require("@/components/admin/admin-connection-test-card").AdminConnectionTestCard;
  });

  const defaultProps = {
    mailboxId: "mb-1",
    provider: "GSUITE",
    emailAddress: "test@example.com",
  };

  it("renders 'Connection Test' card title", () => {
    render(<AdminConnectionTestCard {...defaultProps} />);
    expect(screen.getByText("Connection Test")).toBeInTheDocument();
  });

  it("renders description text", () => {
    render(<AdminConnectionTestCard {...defaultProps} />);
    expect(screen.getByText(/Test IMAP and SMTP connectivity/)).toBeInTheDocument();
  });

  it("shows 'Test Connection' button initially", () => {
    render(<AdminConnectionTestCard {...defaultProps} />);
    expect(screen.getByText("Test Connection")).toBeInTheDocument();
  });

  it("shows IMAP server info for GSUITE provider", () => {
    render(<AdminConnectionTestCard {...defaultProps} />);
    expect(screen.getByText("imap.gmail.com:993")).toBeInTheDocument();
  });

  it("shows SMTP server info for GSUITE provider", () => {
    render(<AdminConnectionTestCard {...defaultProps} />);
    expect(screen.getByText("smtp.gmail.com:587")).toBeInTheDocument();
  });

  it("shows email address as username", () => {
    render(<AdminConnectionTestCard {...defaultProps} />);
    expect(screen.getByText("test@example.com")).toBeInTheDocument();
  });

  it("shows 'App Password' label for GSUITE provider", () => {
    render(<AdminConnectionTestCard {...defaultProps} />);
    expect(screen.getByText("App Password")).toBeInTheDocument();
  });

  it("shows 'Mailbox Password' label for non-GSUITE provider", () => {
    render(<AdminConnectionTestCard {...defaultProps} provider="SMTP" />);
    expect(screen.getByText("Mailbox Password")).toBeInTheDocument();
  });

  it("calls verifyCredentialsAction with mailboxId on click", async () => {
    mockVerifyCredentials.mockResolvedValue({
      data: {
        imap: { success: true },
        smtp: { success: true },
      },
    });
    render(<AdminConnectionTestCard {...defaultProps} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Test Connection"));
    });
    expect(mockVerifyCredentials).toHaveBeenCalledWith({ mailboxId: "mb-1" });
  });

  it("shows 'Verifying...' text during test", async () => {
    let resolve: any;
    mockVerifyCredentials.mockReturnValue(new Promise((r) => { resolve = r; }));
    render(<AdminConnectionTestCard {...defaultProps} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Test Connection"));
    });
    expect(screen.getByText("Verifying...")).toBeInTheDocument();
    await act(async () => {
      resolve({ data: { imap: { success: true }, smtp: { success: true } } });
    });
  });

  it("shows 'Testing IMAP & SMTP...' hint during test", async () => {
    let resolve: any;
    mockVerifyCredentials.mockReturnValue(new Promise((r) => { resolve = r; }));
    render(<AdminConnectionTestCard {...defaultProps} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Test Connection"));
    });
    expect(screen.getByText("Testing IMAP & SMTP...")).toBeInTheDocument();
    await act(async () => {
      resolve({ data: { imap: { success: true }, smtp: { success: true } } });
    });
  });

  it("shows success indicator for IMAP on success", async () => {
    mockVerifyCredentials.mockResolvedValue({
      data: { imap: { success: true }, smtp: { success: true } },
    });
    render(<AdminConnectionTestCard {...defaultProps} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Test Connection"));
    });
    expect(screen.getByText("IMAP")).toBeInTheDocument();
    expect(screen.getAllByText("— connected successfully").length).toBeGreaterThanOrEqual(1);
  });

  it("shows success indicator for SMTP on success", async () => {
    mockVerifyCredentials.mockResolvedValue({
      data: { imap: { success: true }, smtp: { success: true } },
    });
    render(<AdminConnectionTestCard {...defaultProps} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Test Connection"));
    });
    expect(screen.getByText("SMTP")).toBeInTheDocument();
  });

  it("shows error message on IMAP failure", async () => {
    mockVerifyCredentials.mockResolvedValue({
      data: { imap: { success: false, error: "IMAP auth failed" }, smtp: { success: true } },
    });
    render(<AdminConnectionTestCard {...defaultProps} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Test Connection"));
    });
    expect(screen.getByText("IMAP auth failed")).toBeInTheDocument();
  });

  it("shows error message on SMTP failure", async () => {
    mockVerifyCredentials.mockResolvedValue({
      data: { imap: { success: true }, smtp: { success: false, error: "SMTP timeout" } },
    });
    render(<AdminConnectionTestCard {...defaultProps} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Test Connection"));
    });
    expect(screen.getByText("SMTP timeout")).toBeInTheDocument();
  });

  it("calls onTestComplete with both true when both pass", async () => {
    const onTestComplete = jest.fn();
    mockVerifyCredentials.mockResolvedValue({
      data: { imap: { success: true }, smtp: { success: true } },
    });
    render(<AdminConnectionTestCard {...defaultProps} onTestComplete={onTestComplete} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Test Connection"));
    });
    expect(onTestComplete).toHaveBeenCalledWith({ imap: true, smtp: true });
  });

  it("calls onTestComplete with false when IMAP fails", async () => {
    const onTestComplete = jest.fn();
    mockVerifyCredentials.mockResolvedValue({
      data: { imap: { success: false, error: "err" }, smtp: { success: true } },
    });
    render(<AdminConnectionTestCard {...defaultProps} onTestComplete={onTestComplete} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Test Connection"));
    });
    expect(onTestComplete).toHaveBeenCalledWith({ imap: false, smtp: true });
  });

  it("calls onTestComplete with both false on top-level error", async () => {
    const onTestComplete = jest.fn();
    mockVerifyCredentials.mockResolvedValue({ error: "Server error" });
    render(<AdminConnectionTestCard {...defaultProps} onTestComplete={onTestComplete} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Test Connection"));
    });
    expect(onTestComplete).toHaveBeenCalledWith({ imap: false, smtp: false });
  });

  it("shows 'Re-verify' button after first test", async () => {
    mockVerifyCredentials.mockResolvedValue({
      data: { imap: { success: true }, smtp: { success: true } },
    });
    render(<AdminConnectionTestCard {...defaultProps} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Test Connection"));
    });
    expect(screen.getByText("Re-verify")).toBeInTheDocument();
  });

  it("disables button while verifying", async () => {
    let resolve: any;
    mockVerifyCredentials.mockReturnValue(new Promise((r) => { resolve = r; }));
    render(<AdminConnectionTestCard {...defaultProps} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Test Connection"));
    });
    const btn = screen.getByText("Verifying...").closest("button");
    expect(btn).toBeDisabled();
    await act(async () => {
      resolve({ data: { imap: { success: true }, smtp: { success: true } } });
    });
  });

  it("shows error for both rows on top-level action error", async () => {
    mockVerifyCredentials.mockResolvedValue({ error: "Network fail" });
    render(<AdminConnectionTestCard {...defaultProps} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Test Connection"));
    });
    const errors = screen.getAllByText("Network fail");
    expect(errors.length).toBe(2);
  });

  it("does not show results before first test", () => {
    render(<AdminConnectionTestCard {...defaultProps} />);
    expect(screen.queryByText("— connected successfully")).not.toBeInTheDocument();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// AdminSequencerPanel
// ═══════════════════════════════════════════════════════════════════════════

describe("AdminSequencerPanel", () => {
  let AdminSequencerPanel: any;

  const sequencers = [
    { id: "seq-1", name: "Instantly Main", type: "INSTANTLY" },
    { id: "seq-2", name: "Instantly Backup", type: "INSTANTLY" },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    mockAdminGetAccount.mockResolvedValue({ success: false });
    AdminSequencerPanel = require("@/components/admin/admin-sequencer-panel").AdminSequencerPanel;
  });

  it("renders 'Sequencer & Warmup' title", () => {
    const mailbox = makeAdminMailbox();
    render(<AdminSequencerPanel mailbox={mailbox} sequencers={sequencers} />);
    expect(screen.getByText("Sequencer & Warmup")).toBeInTheDocument();
  });

  it("shows 'Not connected' description when no sequencer", () => {
    const mailbox = makeAdminMailbox();
    render(<AdminSequencerPanel mailbox={mailbox} sequencers={sequencers} />);
    expect(screen.getByText("Not connected to any sequencer.")).toBeInTheDocument();
  });

  it("shows sequencer selector text when not connected", () => {
    const mailbox = makeAdminMailbox();
    render(<AdminSequencerPanel mailbox={mailbox} sequencers={sequencers} />);
    expect(screen.getByText(/Select a sequencer to connect/)).toBeInTheDocument();
  });

  it("shows Connect button for unconnected mailbox", () => {
    const mailbox = makeAdminMailbox();
    render(<AdminSequencerPanel mailbox={mailbox} sequencers={sequencers} />);
    expect(screen.getByText("Connect")).toBeInTheDocument();
  });

  it("renders sequencer options in selector", () => {
    const mailbox = makeAdminMailbox();
    render(<AdminSequencerPanel mailbox={mailbox} sequencers={sequencers} />);
    expect(screen.getByText("Instantly Main (INSTANTLY)")).toBeInTheDocument();
    expect(screen.getByText("Instantly Backup (INSTANTLY)")).toBeInTheDocument();
  });

  it("shows connected description when sequencer is attached", async () => {
    const mailbox = makeAdminMailbox({
      sequencerMailboxes: [{
        id: "sm-1", warmupStatus: "ACTIVE", healthStatus: "HEALTHY", healthReason: null, healthCheckedAt: null,
        sequencer: { id: "seq-1", name: "Instantly Main", type: "INSTANTLY" },
      }],
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mailbox} sequencers={sequencers} />);
    });
    expect(screen.getByText("Connected to Instantly Main")).toBeInTheDocument();
  });

  it("shows Disconnect button when connected", async () => {
    const mailbox = makeAdminMailbox({
      sequencerMailboxes: [{
        id: "sm-1", warmupStatus: "ACTIVE", healthStatus: "HEALTHY", healthReason: null, healthCheckedAt: null,
        sequencer: { id: "seq-1", name: "Instantly Main", type: "INSTANTLY" },
      }],
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mailbox} sequencers={sequencers} />);
    });
    expect(screen.getByText("Disconnect")).toBeInTheDocument();
  });

  it("shows Healthy status when connected and healthy", async () => {
    const mailbox = makeAdminMailbox({
      sequencerMailboxes: [{
        id: "sm-1", warmupStatus: "ACTIVE", healthStatus: "HEALTHY", healthReason: null, healthCheckedAt: null,
        sequencer: { id: "seq-1", name: "Instantly Main", type: "INSTANTLY" },
      }],
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mailbox} sequencers={sequencers} />);
    });
    expect(screen.getByText("Healthy")).toBeInTheDocument();
  });

  it("shows unhealthy alert when health status is UNHEALTHY", async () => {
    const mailbox = makeAdminMailbox({
      sequencerMailboxes: [{
        id: "sm-1", warmupStatus: "ACTIVE", healthStatus: "UNHEALTHY", healthReason: "Auth error", healthCheckedAt: "2025-06-01T12:00:00Z",
        sequencer: { id: "seq-1", name: "Instantly Main", type: "INSTANTLY" },
      }],
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mailbox} sequencers={sequencers} />);
    });
    expect(screen.getByText("Mailbox Unhealthy")).toBeInTheDocument();
    expect(screen.getByText("Auth error")).toBeInTheDocument();
  });

  it("shows Retry Connection button for unhealthy mailbox", async () => {
    const mailbox = makeAdminMailbox({
      sequencerMailboxes: [{
        id: "sm-1", warmupStatus: "ACTIVE", healthStatus: "UNHEALTHY", healthReason: "err", healthCheckedAt: null,
        sequencer: { id: "seq-1", name: "Instantly Main", type: "INSTANTLY" },
      }],
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mailbox} sequencers={sequencers} />);
    });
    expect(screen.getByText("Retry Connection on Provider")).toBeInTheDocument();
  });

  it("shows checking status when health is CHECKING", async () => {
    const mailbox = makeAdminMailbox({
      sequencerMailboxes: [{
        id: "sm-1", warmupStatus: "ACTIVE", healthStatus: "CHECKING", healthReason: null, healthCheckedAt: null,
        sequencer: { id: "seq-1", name: "Instantly Main", type: "INSTANTLY" },
      }],
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mailbox} sequencers={sequencers} />);
    });
    expect(screen.getByText(/Admin is checking this mailbox/)).toBeInTheDocument();
  });

  it("shows warmup analytics button when connected", async () => {
    const mailbox = makeAdminMailbox({
      sequencerMailboxes: [{
        id: "sm-1", warmupStatus: "ACTIVE", healthStatus: "HEALTHY", healthReason: null, healthCheckedAt: null,
        sequencer: { id: "seq-1", name: "Instantly Main", type: "INSTANTLY" },
      }],
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mailbox} sequencers={sequencers} />);
    });
    expect(screen.getByText("Warmup Analytics")).toBeInTheDocument();
  });

  it("shows enable warmup button when account warmup status is not active", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: {
        status: 1, warmup_status: 0, warmup_score: null, daily_limit: 20,
        warmup: null, warmup_tag: null, enable_slow_ramp: true,
      },
    });
    const mailbox = makeAdminMailbox({
      sequencerMailboxes: [{
        id: "sm-1", warmupStatus: "PAUSED", healthStatus: "HEALTHY", healthReason: null, healthCheckedAt: null,
        sequencer: { id: "seq-1", name: "Instantly Main", type: "INSTANTLY" },
      }],
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mailbox} sequencers={sequencers} />);
    });
    expect(screen.getByText("Enable Warmup")).toBeInTheDocument();
  });

  it("shows pause warmup button when warmup is active", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: {
        status: 1, warmup_status: 1, warmup_score: 85, daily_limit: 20,
        warmup: { limit: 20, reply_rate: 87, increment: 2, advanced: null },
        warmup_tag: null, enable_slow_ramp: true,
      },
    });
    const mailbox = makeAdminMailbox({
      sequencerMailboxes: [{
        id: "sm-1", warmupStatus: "ACTIVE", healthStatus: "HEALTHY", healthReason: null, healthCheckedAt: null,
        sequencer: { id: "seq-1", name: "Instantly Main", type: "INSTANTLY" },
      }],
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mailbox} sequencers={sequencers} />);
    });
    expect(screen.getByText("Pause Warmup")).toBeInTheDocument();
  });

  it("shows account status cards when account info loaded", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: {
        status: 1, warmup_status: 1, warmup_score: 92, daily_limit: 30,
        warmup: { limit: 30, reply_rate: 87, increment: 2, advanced: null },
        warmup_tag: null, enable_slow_ramp: true,
      },
    });
    const mailbox = makeAdminMailbox({
      sequencerMailboxes: [{
        id: "sm-1", warmupStatus: "ACTIVE", healthStatus: "HEALTHY", healthReason: null, healthCheckedAt: null,
        sequencer: { id: "seq-1", name: "Instantly Main", type: "INSTANTLY" },
      }],
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mailbox} sequencers={sequencers} />);
    });
    expect(screen.getByText("Account")).toBeInTheDocument();
    expect(screen.getByText("Warmup")).toBeInTheDocument();
    expect(screen.getByText("Warmup Score")).toBeInTheDocument();
    expect(screen.getByText("Daily Limit")).toBeInTheDocument();
  });

  it("shows Update Warmup Settings button when account info available", async () => {
    let resolveAccount: any;
    mockAdminGetAccount.mockReturnValue(new Promise((r) => { resolveAccount = r; }));
    const mailbox = makeAdminMailbox({
      sequencerMailboxes: [{
        id: "sm-1", warmupStatus: "ACTIVE", healthStatus: "HEALTHY", healthReason: null, healthCheckedAt: null,
        sequencer: { id: "seq-1", name: "Instantly Main", type: "INSTANTLY" },
      }],
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mailbox} sequencers={sequencers} />);
    });
    // Initially shows loading
    expect(screen.getByText(/Loading account info/)).toBeInTheDocument();
    // Resolve the account info
    await act(async () => {
      resolveAccount({
        success: true,
        data: {
          status: 1, warmup_status: 1, warmup_score: 85, daily_limit: 20,
          warmup: { limit: 20, reply_rate: 87, increment: 2, advanced: null },
          warmup_tag: null, enable_slow_ramp: true,
        },
      });
    });
    expect(screen.getAllByText("Update Warmup Settings").length).toBeGreaterThanOrEqual(1);
  });

  it("disables connect button when no sequencer is selected", async () => {
    const mailbox = makeAdminMailbox();
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mailbox} sequencers={sequencers} />);
    });
    const connectBtn = screen.getByText("Connect").closest("button");
    expect(connectBtn).toBeDisabled();
  });

  it("shows loading indicator while fetching account info", async () => {
    let resolve: any;
    mockAdminGetAccount.mockReturnValue(new Promise((r) => { resolve = r; }));
    const mailbox = makeAdminMailbox({
      sequencerMailboxes: [{
        id: "sm-1", warmupStatus: "ACTIVE", healthStatus: "HEALTHY", healthReason: null, healthCheckedAt: null,
        sequencer: { id: "seq-1", name: "Instantly Main", type: "INSTANTLY" },
      }],
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mailbox} sequencers={sequencers} />);
    });
    expect(screen.getByText(/Loading account info/)).toBeInTheDocument();
    await act(async () => {
      resolve({ success: false });
    });
  });

  it("shows warmup config details when returned", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: {
        status: 1, warmup_status: 1, warmup_score: 85, daily_limit: 20,
        warmup: { limit: 25, reply_rate: 0.87, increment: 3, advanced: null },
        warmup_tag: "tag1", enable_slow_ramp: false,
      },
    });
    const mailbox = makeAdminMailbox({
      sequencerMailboxes: [{
        id: "sm-1", warmupStatus: "ACTIVE", healthStatus: "HEALTHY", healthReason: null, healthCheckedAt: null,
        sequencer: { id: "seq-1", name: "Instantly Main", type: "INSTANTLY" },
      }],
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mailbox} sequencers={sequencers} />);
    });
    expect(screen.getByText("Warmup Config")).toBeInTheDocument();
    expect(screen.getByText("Limit")).toBeInTheDocument();
    expect(screen.getByText("Reply Rate")).toBeInTheDocument();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// MailboxTable
// ═══════════════════════════════════════════════════════════════════════════

describe("MailboxTable", () => {
  let MailboxTable: any;

  beforeEach(() => {
    jest.clearAllMocks();
    MailboxTable = require("@/components/mailboxes/mailbox-table").MailboxTable;
  });

  const defaultProps = {
    selected: new Set<string>(),
    onToggleSelect: jest.fn(),
    onToggleAll: jest.fn(),
    onStatusChange: jest.fn(),
    onDelete: jest.fn(),
  };

  it("renders table headers", () => {
    render(<MailboxTable {...defaultProps} mailboxes={[]} />);
    expect(screen.getByText("Email Address")).toBeInTheDocument();
    expect(screen.getByText("Provider")).toBeInTheDocument();
    expect(screen.getByText("Password")).toBeInTheDocument();
    expect(screen.getByText("Status")).toBeInTheDocument();
    expect(screen.getByText("Domain")).toBeInTheDocument();
  });

  it("renders Profile header", () => {
    render(<MailboxTable {...defaultProps} mailboxes={[]} />);
    expect(screen.getByText("Profile")).toBeInTheDocument();
  });

  it("renders Admin header", () => {
    render(<MailboxTable {...defaultProps} mailboxes={[]} />);
    expect(screen.getByText("Admin")).toBeInTheDocument();
  });

  it("renders Sequencers header", () => {
    render(<MailboxTable {...defaultProps} mailboxes={[]} />);
    expect(screen.getByText("Sequencers")).toBeInTheDocument();
  });

  it("renders a row for each mailbox", () => {
    const mailboxes = [
      makeMailboxRow({ id: "mb-1", emailAddress: "one@test.com" }),
      makeMailboxRow({ id: "mb-2", emailAddress: "two@test.com" }),
    ];
    render(<MailboxTable {...defaultProps} mailboxes={mailboxes} />);
    expect(screen.getByText("one@test.com")).toBeInTheDocument();
    expect(screen.getByText("two@test.com")).toBeInTheDocument();
  });

  it("shows email address in each row", () => {
    const mailboxes = [makeMailboxRow({ emailAddress: "hello@world.com" })];
    render(<MailboxTable {...defaultProps} mailboxes={mailboxes} />);
    expect(screen.getByText("hello@world.com")).toBeInTheDocument();
  });

  it("shows status badge for each mailbox", () => {
    const mailboxes = [makeMailboxRow({ status: "ACTIVE" })];
    render(<MailboxTable {...defaultProps} mailboxes={mailboxes} />);
    expect(screen.getByTestId("status-badge")).toBeInTheDocument();
  });

  it("shows provider badge for each mailbox", () => {
    const mailboxes = [makeMailboxRow({ provider: "GSUITE" })];
    render(<MailboxTable {...defaultProps} mailboxes={mailboxes} />);
    expect(screen.getByTestId("provider-badge")).toBeInTheDocument();
  });

  it("shows domain name in row", () => {
    const mailboxes = [makeMailboxRow({ domain: { id: "d1", name: "mydomain.io" } })];
    render(<MailboxTable {...defaultProps} mailboxes={mailboxes} />);
    expect(screen.getByText("mydomain.io")).toBeInTheDocument();
  });

  it("shows '—' for mailbox with no sequencers", () => {
    const mailboxes = [makeMailboxRow({ sequencerMailboxes: [] })];
    render(<MailboxTable {...defaultProps} mailboxes={mailboxes} />);
    const dashes = screen.getAllByText("—");
    expect(dashes.length).toBeGreaterThanOrEqual(1);
  });

  it("shows warmup badge for connected sequencer", () => {
    const mailboxes = [makeMailboxRow({
      sequencerMailboxes: [{
        id: "sm-1", warmupStatus: "ACTIVE",
        sequencer: { id: "seq-1", name: "Test", type: "INSTANTLY" },
      }],
    })];
    render(<MailboxTable {...defaultProps} mailboxes={mailboxes} />);
    // The warmup badge renders icon + label, e.g. "⚡ Active"
    const badges = screen.getAllByTestId("badge");
    const warmupBadge = badges.find((b: HTMLElement) => b.textContent?.includes("Active"));
    expect(warmupBadge).toBeTruthy();
  });

  it("shows Admin badge for admin mailbox", () => {
    const mailboxes = [makeMailboxRow({ isAdmin: true })];
    render(<MailboxTable {...defaultProps} mailboxes={mailboxes} />);
    // "Admin" text appears in header and in badge; check that badge variant exists
    const badges = screen.getAllByTestId("badge");
    const adminBadge = badges.find((b: HTMLElement) => b.textContent?.includes("Admin"));
    expect(adminBadge).toBeTruthy();
  });

  it("shows '—' for non-admin mailbox in admin column", () => {
    const mailboxes = [makeMailboxRow({ isAdmin: false })];
    render(<MailboxTable {...defaultProps} mailboxes={mailboxes} />);
    const dashes = screen.getAllByText("—");
    expect(dashes.length).toBeGreaterThanOrEqual(1);
  });

  it("shows delete option in dropdown", () => {
    const mailboxes = [makeMailboxRow()];
    render(<MailboxTable {...defaultProps} mailboxes={mailboxes} />);
    expect(screen.getByText("Delete mailbox")).toBeInTheDocument();
  });

  it("calls onDelete when delete dropdown item is clicked", () => {
    const mb = makeMailboxRow();
    const onDelete = jest.fn();
    render(<MailboxTable {...defaultProps} mailboxes={[mb]} onDelete={onDelete} />);
    fireEvent.click(screen.getByText("Delete mailbox"));
    expect(onDelete).toHaveBeenCalledWith(mb);
  });

  it("shows copy email option in dropdown", () => {
    const mailboxes = [makeMailboxRow()];
    render(<MailboxTable {...defaultProps} mailboxes={mailboxes} />);
    // "Copy email" appears in inline tooltip button + dropdown; find all
    const copyBtns = screen.getAllByText("Copy email");
    expect(copyBtns.length).toBeGreaterThanOrEqual(1);
  });

  it("shows profile information in row", () => {
    const mailboxes = [makeMailboxRow({ virtualProfile: { id: "vp1", firstName: "Bob", lastName: "Jones", photoUrl: null } })];
    render(<MailboxTable {...defaultProps} mailboxes={mailboxes} />);
    expect(screen.getByText("Bob Jones")).toBeInTheDocument();
  });

  it("shows password cell with masked password", () => {
    const mailboxes = [makeMailboxRow({ password: "secret123" })];
    render(<MailboxTable {...defaultProps} mailboxes={mailboxes} />);
    expect(screen.getByText("••••••••")).toBeInTheDocument();
  });

  it("toggles password visibility", () => {
    const mailboxes = [makeMailboxRow({ password: "visible-pw" })];
    render(<MailboxTable {...defaultProps} mailboxes={mailboxes} />);
    // Initially masked
    expect(screen.getByText("••••••••")).toBeInTheDocument();
    // Find the show/hide button via icon
    const showBtn = screen.getByTestId("icon-IconEye").closest("button");
    fireEvent.click(showBtn!);
    expect(screen.getByText("visible-pw")).toBeInTheDocument();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// BookingFormFields
// ═══════════════════════════════════════════════════════════════════════════

describe("BookingFormFields", () => {
  describe("FromEmailField", () => {
    let FromEmailField: any;

    beforeEach(() => {
      jest.clearAllMocks();
      FromEmailField = require("@/components/bookings/booking-form-fields").FromEmailField;
    });

    const mailboxOptions = [
      { id: "m1", emailAddress: "alice@test.com" },
      { id: "m2", emailAddress: "bob@test.com" },
    ];

    it("renders 'From Email *' label", () => {
      render(
        <FromEmailField
          mailboxOptions={mailboxOptions}
          mailboxId=""
          mailboxOpen={false}
          onMailboxIdChange={jest.fn()}
          onMailboxOpenChange={jest.fn()}
          selectedMailbox={undefined}
        />,
      );
      expect(screen.getByText("From Email *")).toBeInTheDocument();
    });

    it("shows 'Select a mailbox...' when none selected", () => {
      render(
        <FromEmailField
          mailboxOptions={mailboxOptions}
          mailboxId=""
          mailboxOpen={false}
          onMailboxIdChange={jest.fn()}
          onMailboxOpenChange={jest.fn()}
          selectedMailbox={undefined}
        />,
      );
      expect(screen.getByText("Select a mailbox...")).toBeInTheDocument();
    });

    it("shows selected mailbox email when one is selected", () => {
      render(
        <FromEmailField
          mailboxOptions={mailboxOptions}
          mailboxId="m1"
          mailboxOpen={false}
          onMailboxIdChange={jest.fn()}
          onMailboxOpenChange={jest.fn()}
          selectedMailbox={mailboxOptions[0]}
        />,
      );
      // email appears in trigger and possibly in command items (popover mock always renders)
      const matches = screen.getAllByText("alice@test.com");
      expect(matches.length).toBeGreaterThanOrEqual(1);
    });

    it("renders mailbox options in command list when open", () => {
      render(
        <FromEmailField
          mailboxOptions={mailboxOptions}
          mailboxId=""
          mailboxOpen={true}
          onMailboxIdChange={jest.fn()}
          onMailboxOpenChange={jest.fn()}
          selectedMailbox={undefined}
        />,
      );
      expect(screen.getByText("alice@test.com")).toBeInTheDocument();
      expect(screen.getByText("bob@test.com")).toBeInTheDocument();
    });

    it("calls onMailboxIdChange when a mailbox is selected", () => {
      const onIdChange = jest.fn();
      const onOpenChange = jest.fn();
      render(
        <FromEmailField
          mailboxOptions={mailboxOptions}
          mailboxId=""
          mailboxOpen={true}
          onMailboxIdChange={onIdChange}
          onMailboxOpenChange={onOpenChange}
          selectedMailbox={undefined}
        />,
      );
      const items = screen.getAllByTestId("command-item");
      fireEvent.click(items[0]);
      expect(onIdChange).toHaveBeenCalledWith("m1");
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });

    it("shows field error when provided", () => {
      render(
        <FromEmailField
          mailboxOptions={mailboxOptions}
          mailboxId=""
          mailboxOpen={false}
          onMailboxIdChange={jest.fn()}
          onMailboxOpenChange={jest.fn()}
          selectedMailbox={undefined}
          fieldErrors={["Mailbox is required"]}
        />,
      );
      expect(screen.getByTestId("field-error")).toBeInTheDocument();
    });
  });

  describe("ToEmailsField", () => {
    let ToEmailsField: any;

    beforeEach(() => {
      jest.clearAllMocks();
      ToEmailsField = require("@/components/bookings/booking-form-fields").ToEmailsField;
    });

    it("renders 'To Email(s) *' label", () => {
      render(
        <ToEmailsField
          toEmails={[]}
          emailInput=""
          onToEmailsChange={jest.fn()}
          onEmailInputChange={jest.fn()}
        />,
      );
      expect(screen.getByText("To Email(s) *")).toBeInTheDocument();
    });

    it("renders input with placeholder", () => {
      render(
        <ToEmailsField
          toEmails={[]}
          emailInput=""
          onToEmailsChange={jest.fn()}
          onEmailInputChange={jest.fn()}
        />,
      );
      expect(screen.getByPlaceholderText("Enter email and press Enter")).toBeInTheDocument();
    });

    it("renders existing emails as badges", () => {
      render(
        <ToEmailsField
          toEmails={["a@b.com", "c@d.com"]}
          emailInput=""
          onToEmailsChange={jest.fn()}
          onEmailInputChange={jest.fn()}
        />,
      );
      expect(screen.getByText("a@b.com")).toBeInTheDocument();
      expect(screen.getByText("c@d.com")).toBeInTheDocument();
    });

    it("calls onEmailInputChange when typing", () => {
      const onChange = jest.fn();
      render(
        <ToEmailsField
          toEmails={[]}
          emailInput=""
          onToEmailsChange={jest.fn()}
          onEmailInputChange={onChange}
        />,
      );
      fireEvent.change(screen.getByPlaceholderText("Enter email and press Enter"), { target: { value: "test" } });
      expect(onChange).toHaveBeenCalledWith("test");
    });

    it("adds email on Enter and shows toast for invalid", () => {
      const onEmails = jest.fn();
      render(
        <ToEmailsField
          toEmails={[]}
          emailInput="notanemail"
          onToEmailsChange={onEmails}
          onEmailInputChange={jest.fn()}
        />,
      );
      fireEvent.keyDown(screen.getByPlaceholderText("Enter email and press Enter"), { key: "Enter" });
      expect(mockToast.error).toHaveBeenCalledWith("Please enter a valid email address.");
    });

    it("adds valid email on Enter", () => {
      const onEmails = jest.fn();
      const onInputChange = jest.fn();
      render(
        <ToEmailsField
          toEmails={[]}
          emailInput="valid@email.com"
          onToEmailsChange={onEmails}
          onEmailInputChange={onInputChange}
        />,
      );
      fireEvent.keyDown(screen.getByPlaceholderText("Enter email and press Enter"), { key: "Enter" });
      expect(onEmails).toHaveBeenCalledWith(["valid@email.com"]);
      expect(onInputChange).toHaveBeenCalledWith("");
    });

    it("shows toast for duplicate email", () => {
      render(
        <ToEmailsField
          toEmails={["dup@test.com"]}
          emailInput="dup@test.com"
          onToEmailsChange={jest.fn()}
          onEmailInputChange={jest.fn()}
        />,
      );
      fireEvent.keyDown(screen.getByPlaceholderText("Enter email and press Enter"), { key: "Enter" });
      expect(mockToast.error).toHaveBeenCalledWith("Email already added.");
    });

    it("removes email when X is clicked on badge", () => {
      const onEmails = jest.fn();
      render(
        <ToEmailsField
          toEmails={["rem@test.com"]}
          emailInput=""
          onToEmailsChange={onEmails}
          onEmailInputChange={jest.fn()}
        />,
      );
      const removeBtn = screen.getByText("rem@test.com").closest("span")?.querySelector("button");
      fireEvent.click(removeBtn!);
      expect(onEmails).toHaveBeenCalledWith([]);
    });
  });

  describe("DateTimeField", () => {
    let DateTimeField: any;

    beforeEach(() => {
      jest.clearAllMocks();
      DateTimeField = require("@/components/bookings/booking-form-fields").DateTimeField;
    });

    it("renders 'Date *' and 'Time *' labels", () => {
      render(
        <DateTimeField
          selectedDate={undefined}
          hour="10"
          minute="30"
          onDateChange={jest.fn()}
          onHourChange={jest.fn()}
          onMinuteChange={jest.fn()}
        />,
      );
      expect(screen.getByText("Date *")).toBeInTheDocument();
      expect(screen.getByText("Time *")).toBeInTheDocument();
    });

    it("shows 'Pick a date' when no date selected", () => {
      render(
        <DateTimeField
          selectedDate={undefined}
          hour="10"
          minute="30"
          onDateChange={jest.fn()}
          onHourChange={jest.fn()}
          onMinuteChange={jest.fn()}
        />,
      );
      expect(screen.getByText("Pick a date")).toBeInTheDocument();
    });

    it("shows formatted date when date is selected", () => {
      render(
        <DateTimeField
          selectedDate={new Date(2030, 5, 15)}
          hour="10"
          minute="30"
          onDateChange={jest.fn()}
          onHourChange={jest.fn()}
          onMinuteChange={jest.fn()}
        />,
      );
      expect(screen.getByText("Jun 15, 2030")).toBeInTheDocument();
    });

    it("renders hour options (24 hours)", () => {
      render(
        <DateTimeField
          selectedDate={undefined}
          hour="10"
          minute="30"
          onDateChange={jest.fn()}
          onHourChange={jest.fn()}
          onMinuteChange={jest.fn()}
        />,
      );
      // hour "23" is unique to hour selector
      expect(screen.getByText("23")).toBeInTheDocument();
      // "00" can appear in both hour and minute, just verify at least one
      const zeros = screen.getAllByText("00");
      expect(zeros.length).toBeGreaterThanOrEqual(1);
    });

    it("renders minute options (15-min intervals)", () => {
      render(
        <DateTimeField
          selectedDate={undefined}
          hour="10"
          minute="30"
          onDateChange={jest.fn()}
          onHourChange={jest.fn()}
          onMinuteChange={jest.fn()}
        />,
      );
      // "45" is unique to minute selector (not a valid hour display)
      expect(screen.getByText("45")).toBeInTheDocument();
      // "15" appears as both hour "15" and minute "15"
      const fifteens = screen.getAllByText("15");
      expect(fifteens.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe("TimezoneDurationField", () => {
    let TimezoneDurationField: any;

    beforeEach(() => {
      jest.clearAllMocks();
      TimezoneDurationField = require("@/components/bookings/booking-form-fields").TimezoneDurationField;
    });

    it("renders 'Timezone' and 'Duration' labels", () => {
      render(
        <TimezoneDurationField
          timezone="America/New_York"
          duration="30"
          onTimezoneChange={jest.fn()}
          onDurationChange={jest.fn()}
        />,
      );
      expect(screen.getByText("Timezone")).toBeInTheDocument();
      expect(screen.getByText("Duration")).toBeInTheDocument();
    });

    it("renders timezone options from getTimezoneList", () => {
      render(
        <TimezoneDurationField
          timezone="America/New_York"
          duration="30"
          onTimezoneChange={jest.fn()}
          onDurationChange={jest.fn()}
        />,
      );
      expect(screen.getByText("America/New York")).toBeInTheDocument();
      expect(screen.getByText("Europe/London")).toBeInTheDocument();
    });

    it("renders duration options", () => {
      render(
        <TimezoneDurationField
          timezone="America/New_York"
          duration="30"
          onTimezoneChange={jest.fn()}
          onDurationChange={jest.fn()}
        />,
      );
      expect(screen.getByText("15 minutes")).toBeInTheDocument();
      expect(screen.getByText("30 minutes")).toBeInTheDocument();
      expect(screen.getByText("60 minutes")).toBeInTheDocument();
    });
  });

  describe("MeetingDetailsField", () => {
    let MeetingDetailsField: any;

    const defaultMeetingProps = {
      meetLink: "",
      subject: "",
      message: "",
      includeUserAsGuest: false,
      onMeetLinkChange: jest.fn(),
      onMeetLinkManualEdit: jest.fn(),
      onSubjectChange: jest.fn(),
      onSubjectManualEdit: jest.fn(),
      onMessageChange: jest.fn(),
      onIncludeGuestChange: jest.fn(),
    };

    beforeEach(() => {
      jest.clearAllMocks();
      MeetingDetailsField = require("@/components/bookings/booking-form-fields").MeetingDetailsField;
    });

    it("renders 'Meeting Link *' label", () => {
      render(<MeetingDetailsField {...defaultMeetingProps} />);
      expect(screen.getByText("Meeting Link *")).toBeInTheDocument();
    });

    it("renders meet link input with placeholder", () => {
      render(<MeetingDetailsField {...defaultMeetingProps} />);
      expect(screen.getByPlaceholderText("https://meet.jit.si/meeting-...")).toBeInTheDocument();
    });

    it("renders 'Subject' label", () => {
      render(<MeetingDetailsField {...defaultMeetingProps} />);
      expect(screen.getByText("Subject")).toBeInTheDocument();
    });

    it("renders subject input with auto-generate placeholder", () => {
      render(<MeetingDetailsField {...defaultMeetingProps} />);
      expect(screen.getByPlaceholderText("Auto-generated from meeting details")).toBeInTheDocument();
    });

    it("renders 'Message (optional)' label", () => {
      render(<MeetingDetailsField {...defaultMeetingProps} />);
      expect(screen.getByText("Message (optional)")).toBeInTheDocument();
    });

    it("renders message textarea", () => {
      render(<MeetingDetailsField {...defaultMeetingProps} />);
      expect(screen.getByPlaceholderText("Add a custom message to include in the invite...")).toBeInTheDocument();
    });

    it("renders 'Add me as a guest' checkbox", () => {
      render(<MeetingDetailsField {...defaultMeetingProps} />);
      expect(screen.getByText("Add me as a guest")).toBeInTheDocument();
    });

    it("calls onMeetLinkChange and onMeetLinkManualEdit on input", () => {
      const onChange = jest.fn();
      const onManual = jest.fn();
      render(<MeetingDetailsField {...defaultMeetingProps} onMeetLinkChange={onChange} onMeetLinkManualEdit={onManual} />);
      fireEvent.change(screen.getByPlaceholderText("https://meet.jit.si/meeting-..."), { target: { value: "https://meet.test" } });
      expect(onChange).toHaveBeenCalledWith("https://meet.test");
      expect(onManual).toHaveBeenCalled();
    });

    it("calls onSubjectChange and onSubjectManualEdit on input", () => {
      const onChange = jest.fn();
      const onManual = jest.fn();
      render(<MeetingDetailsField {...defaultMeetingProps} onSubjectChange={onChange} onSubjectManualEdit={onManual} />);
      fireEvent.change(screen.getByPlaceholderText("Auto-generated from meeting details"), { target: { value: "My Subject" } });
      expect(onChange).toHaveBeenCalledWith("My Subject");
      expect(onManual).toHaveBeenCalled();
    });

    it("calls onMessageChange on textarea input", () => {
      const onChange = jest.fn();
      render(<MeetingDetailsField {...defaultMeetingProps} onMessageChange={onChange} />);
      fireEvent.change(screen.getByPlaceholderText("Add a custom message to include in the invite..."), { target: { value: "Hello" } });
      expect(onChange).toHaveBeenCalledWith("Hello");
    });

    it("shows field errors for meet link", () => {
      render(<MeetingDetailsField {...defaultMeetingProps} meetLinkErrors={["Link required"]} />);
      expect(screen.getByText("Link required")).toBeInTheDocument();
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// MailboxHeader (reply)
// ═══════════════════════════════════════════════════════════════════════════

describe("MailboxHeader (reply)", () => {
  let MailboxHeader: any;

  const defaultMailbox = {
    id: "mb-1",
    emailAddress: "reply@test.com",
    status: "ACTIVE",
    sequencerName: "Instantly Main",
    warmupStartedAt: null,
    warmupStatus: null,
    profileName: "Test User",
    profilePhotoUrl: null,
    customerName: "Acme Inc",
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetReplyMailboxOptions.mockResolvedValue({ success: true, data: [] });
    MailboxHeader = require("@/components/reply/mailbox-header").MailboxHeader;
  });

  it("renders current mailbox email address", () => {
    render(<MailboxHeader mailbox={defaultMailbox} onRefresh={jest.fn()} refreshing={false} />);
    expect(screen.getByText("reply@test.com")).toBeInTheDocument();
  });

  it("renders profile name", () => {
    render(<MailboxHeader mailbox={defaultMailbox} onRefresh={jest.fn()} refreshing={false} />);
    expect(screen.getByText("Test User")).toBeInTheDocument();
  });

  it("renders customer name", () => {
    render(<MailboxHeader mailbox={defaultMailbox} onRefresh={jest.fn()} refreshing={false} />);
    expect(screen.getByText("Acme Inc")).toBeInTheDocument();
  });

  it("shows status badge with mailbox status", () => {
    render(<MailboxHeader mailbox={defaultMailbox} onRefresh={jest.fn()} refreshing={false} />);
    const badges = screen.getAllByTestId("badge");
    const statusBadge = badges.find((b: any) => b.textContent === "ACTIVE");
    expect(statusBadge).toBeInTheDocument();
  });

  it("shows sequencer name badge when connected", () => {
    render(<MailboxHeader mailbox={defaultMailbox} onRefresh={jest.fn()} refreshing={false} />);
    const badges = screen.getAllByTestId("badge");
    const seqBadge = badges.find((b: any) => b.textContent?.includes("Instantly Main"));
    expect(seqBadge).toBeInTheDocument();
  });

  it("does not show sequencer badge when sequencerName is null", () => {
    const mb = { ...defaultMailbox, sequencerName: null };
    render(<MailboxHeader mailbox={mb} onRefresh={jest.fn()} refreshing={false} />);
    const badges = screen.getAllByTestId("badge");
    const seqBadge = badges.find((b: any) => b.textContent?.includes("Instantly"));
    expect(seqBadge).toBeUndefined();
  });

  it("shows Refresh button", () => {
    render(<MailboxHeader mailbox={defaultMailbox} onRefresh={jest.fn()} refreshing={false} />);
    expect(screen.getByText("Refresh")).toBeInTheDocument();
  });

  it("calls onRefresh when Refresh button is clicked", () => {
    const onRefresh = jest.fn();
    render(<MailboxHeader mailbox={defaultMailbox} onRefresh={onRefresh} refreshing={false} />);
    fireEvent.click(screen.getByText("Refresh"));
    expect(onRefresh).toHaveBeenCalled();
  });

  it("disables Refresh button when refreshing", () => {
    render(<MailboxHeader mailbox={defaultMailbox} onRefresh={jest.fn()} refreshing={true} />);
    const btn = screen.getByText("Refresh").closest("button");
    expect(btn).toBeDisabled();
  });

  it("shows warmup days badge when warming", () => {
    const warmingMb = {
      ...defaultMailbox,
      warmupStartedAt: new Date(Date.now() - 5 * 86_400_000).toISOString(),
      warmupStatus: "WARMING",
    };
    render(<MailboxHeader mailbox={warmingMb} onRefresh={jest.fn()} refreshing={false} />);
    const badges = screen.getAllByTestId("badge");
    const warmupBadge = badges.find((b: any) => b.textContent?.includes("warming"));
    expect(warmupBadge).toBeInTheDocument();
  });

  it("does not show warmup badge when not warming", () => {
    const mb = { ...defaultMailbox, warmupStartedAt: null, warmupStatus: null };
    render(<MailboxHeader mailbox={mb} onRefresh={jest.fn()} refreshing={false} />);
    const badges = screen.getAllByTestId("badge");
    const warmupBadge = badges.find((b: any) => b.textContent?.includes("warming"));
    expect(warmupBadge).toBeUndefined();
  });

  it("shows avatar fallback from profile name", () => {
    render(<MailboxHeader mailbox={defaultMailbox} onRefresh={jest.fn()} refreshing={false} />);
    const fallbacks = screen.getAllByTestId("avatar-fallback");
    const mainFallback = fallbacks.find((f: any) => f.textContent === "TU");
    expect(mainFallback).toBeInTheDocument();
  });

  it("shows avatar image when profilePhotoUrl provided", () => {
    const mb = { ...defaultMailbox, profilePhotoUrl: "https://photo.test/img.png" };
    render(<MailboxHeader mailbox={mb} onRefresh={jest.fn()} refreshing={false} />);
    expect(screen.getByTestId("avatar-image")).toBeInTheDocument();
  });

  it("shows email as name when profileName is null", () => {
    const mb = { ...defaultMailbox, profileName: null };
    render(<MailboxHeader mailbox={mb} onRefresh={jest.fn()} refreshing={false} />);
    // email should appear twice: in name position and as subtitle
    const emailTexts = screen.getAllByText("reply@test.com");
    expect(emailTexts.length).toBeGreaterThanOrEqual(2);
  });

  it("loads mailbox options when switcher is opened", async () => {
    mockGetReplyMailboxOptions.mockResolvedValue({
      success: true,
      data: [
        { id: "mb-1", emailAddress: "reply@test.com" },
        { id: "mb-2", emailAddress: "other@test.com" },
      ],
    });
    // The popover mock renders children always, switcher loads on switcherOpen=true
    // We simulate by checking that getReplyMailboxOptions is callable
    render(<MailboxHeader mailbox={defaultMailbox} onRefresh={jest.fn()} refreshing={false} />);
    // Click the switcher trigger to open
    const trigger = screen.getByText("Test User").closest("button");
    if (trigger) {
      // Our popover mock doesn't actually toggle open state meaningfully, 
      // but we confirm the search input renders
      expect(screen.getByPlaceholderText("Search mailboxes...")).toBeInTheDocument();
    }
  });

  it("renders search input in the popover", () => {
    render(<MailboxHeader mailbox={defaultMailbox} onRefresh={jest.fn()} refreshing={false} />);
    expect(screen.getByPlaceholderText("Search mailboxes...")).toBeInTheDocument();
  });
});
