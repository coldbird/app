import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import React from "react";

// ── Navigation mocks ──────────────────────────────────────────
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: jest.fn<any>(), push: jest.fn<any>() }),
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));

// ── UI mocks ──────────────────────────────────────────────────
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
  Card: ({ children }: any) => <div data-testid="card">{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
  CardAction: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/checkbox", () => ({
  Checkbox: ({ checked, onCheckedChange, ...props }: any) => (
    <input type="checkbox" checked={checked} onChange={() => onCheckedChange?.()} {...props} data-testid="checkbox" />
  ),
}));
jest.mock("@/components/ui/input", () => ({
  Input: (props: any) => <input {...props} />,
}));
jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...props }: any) => <label {...props}>{children}</label>,
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children }: any) => <div data-testid="select">{children}</div>,
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: () => <span />,
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));
jest.mock("@/components/ui/switch", () => ({
  Switch: (props: any) => <input type="checkbox" data-testid="switch" {...props} />,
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
  TableCell: ({ children, ...props }: any) => <td {...props}>{children}</td>,
  TableHead: ({ children, ...props }: any) => <th {...props}>{children}</th>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableRow: ({ children, ...props }: any) => <tr {...props}>{children}</tr>,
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
  AvatarImage: ({ src }: any) => <img src={src} alt="" />,
}));
jest.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: any) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: any) => <div>{children}</div>,
  DropdownMenuItem: ({ children, onClick }: any) => (
    <button onClick={onClick}>{children}</button>
  ),
  DropdownMenuSeparator: () => <hr />,
  DropdownMenuTrigger: ({ children }: any) => <div>{children}</div>,
}));

// ── Icons ─────────────────────────────────────────────────────
jest.mock("@tabler/icons-react", () => ({
  IconFlame: () => <svg data-testid="icon-flame" />,
  IconPlayerPause: () => <svg data-testid="icon-player-pause" />,
  IconChartBar: () => <svg data-testid="icon-chart-bar" />,
  IconRefresh: () => <svg data-testid="icon-refresh" />,
  IconLoader2: () => <svg data-testid="icon-loader" />,
  IconSettings: () => <svg data-testid="icon-settings" />,
  IconMail: () => <svg data-testid="icon-mail" />,
  IconCopy: () => <svg data-testid="icon-copy" />,
  IconTrash: () => <svg data-testid="icon-trash" />,
  IconDotsVertical: () => <svg data-testid="icon-dots" />,
  IconWorld: () => <svg data-testid="icon-world" />,
  IconEye: () => <svg data-testid="icon-eye" />,
  IconEyeOff: () => <svg data-testid="icon-eye-off" />,
  IconShieldCheck: () => <svg data-testid="icon-shield-check" />,
}));

// ── Shared components ─────────────────────────────────────────
jest.mock("@/components/shared", () => ({
  TagMultiSelect: () => <div data-testid="tag-multi-select" />,
}));
jest.mock("@/components/shared/status-badges", () => ({
  StatusDot: ({ status }: any) => <span data-testid="status-dot">{status}</span>,
  StatusBadge: ({ status }: any) => <span data-testid="status-badge">{status}</span>,
  ProviderBadge: ({ provider }: any) => (
    <span data-testid="provider-badge">{provider}</span>
  ),
}));

// ── Hooks / Libs ──────────────────────────────────────────────
jest.mock("sonner", () => ({ toast: { success: jest.fn<any>(), error: jest.fn<any>() } }));

jest.mock("@/lib/ui-constants", () => ({
  MAILBOX_STATUS_CONFIG: {
    ACTIVE: { label: "Active", bg: "" },
    PENDING: { label: "Pending", bg: "" },
    SUSPENDED: { label: "Suspended", bg: "" },
  },
  MAILBOX_STATUS_OPTIONS: ["ACTIVE", "PENDING", "SUSPENDED"],
  WARMUP_STATUS_CONFIG: {
    ENABLED: { label: "Enabled", bg: "" },
    DISABLED: { label: "Disabled", bg: "" },
  },
  SEQUENCER_TYPE_CONFIG: {
    INSTANTLY: { label: "Instantly", icon: "⚡" },
    SMARTLEAD: { label: "Smartlead", icon: "🧠" },
  },
}));

jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

// ── Actions ───────────────────────────────────────────────────
jest.mock("@/actions/sequencer.actions", () => ({
  getMailboxProviderAccountAction: jest.fn<any>().mockResolvedValue({ success: false }),
  enableMailboxWarmupAction: jest.fn<any>(),
  disableMailboxWarmupAction: jest.fn<any>(),
  getMailboxWarmupAnalyticsAction: jest.fn<any>(),
  updateMailboxWarmupConfigAction: jest.fn<any>(),
}));
jest.mock("@/actions/tag.actions", () => ({
  listTagOptionsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
}));

// ── Import components under test ──────────────────────────────
import { MailboxTable } from "./mailbox-table";
import { MailboxWarmupPanel } from "./mailbox-warmup-panel";

// ── Helpers ───────────────────────────────────────────────────

function makeMailboxRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "mb-1",
    emailAddress: "john@example.com",
    password: "secret123",
    provider: "GSUITE",
    status: "ACTIVE",
    isAdmin: false,
    domainId: "dom-1",
    virtualProfileId: "vp-1",
    smtpHost: null,
    smtpPort: null,
    smtpUsername: null,
    createdAt: "2025-01-01T00:00:00.000Z",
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

function makeMailboxRow2() {
  return makeMailboxRow({
    id: "mb-2",
    emailAddress: "jane@example.com",
    password: null,
    provider: "MICROSOFT365",
    isAdmin: true,
    virtualProfile: {
      id: "vp-2",
      firstName: "Jane",
      lastName: "Smith",
      photoUrl: null,
    },
  });
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// MailboxTable
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

describe("MailboxTable", () => {
  const defaultProps = {
    mailboxes: [makeMailboxRow(), makeMailboxRow2()] as any[],
    selected: new Set<string>(),
    onToggleSelect: jest.fn<any>(),
    onToggleAll: jest.fn<any>(),
    onStatusChange: jest.fn<any>(),
    onDelete: jest.fn<any>(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders without crashing", () => {
    render(<MailboxTable {...defaultProps} />);
    expect(screen.getByText("john@example.com")).toBeDefined();
  });

  it("shows table column headers", () => {
    render(<MailboxTable {...defaultProps} />);
    expect(screen.getByText("Email Address")).toBeDefined();
    expect(screen.getByText("Provider")).toBeDefined();
    expect(screen.getByText("Password")).toBeDefined();
    expect(screen.getByText("Status")).toBeDefined();
    expect(screen.getByText("Domain")).toBeDefined();
  });

  it("renders email addresses for all mailbox rows", () => {
    render(<MailboxTable {...defaultProps} />);
    expect(screen.getByText("john@example.com")).toBeDefined();
    expect(screen.getByText("jane@example.com")).toBeDefined();
  });

  it("shows profile names", () => {
    render(<MailboxTable {...defaultProps} />);
    expect(screen.getByText("John Doe")).toBeDefined();
    expect(screen.getByText("Jane Smith")).toBeDefined();
  });

  it("shows domain names for each row", () => {
    render(<MailboxTable {...defaultProps} />);
    const domainCells = screen.getAllByText("example.com");
    expect(domainCells.length).toBe(2);
  });

  it("shows Admin badge for admin mailboxes", () => {
    render(<MailboxTable {...defaultProps} />);
    const adminBadges = screen.getAllByText("Admin");
    expect(adminBadges.length).toBeGreaterThanOrEqual(1);
  });

  it("renders provider badges", () => {
    render(<MailboxTable {...defaultProps} />);
    const badges = screen.getAllByTestId("provider-badge");
    expect(badges.length).toBe(2);
  });

  it("renders checkboxes for row selection", () => {
    render(<MailboxTable {...defaultProps} />);
    const checkboxes = screen.getAllByTestId("checkbox");
    // 1 header checkbox + 2 row checkboxes
    expect(checkboxes.length).toBe(3);
  });

  it("renders empty table body when no mailboxes", () => {
    render(<MailboxTable {...defaultProps} mailboxes={[]} />);
    // Headers should still be present
    expect(screen.getByText("Email Address")).toBeDefined();
    // No email addresses
    expect(screen.queryByText("john@example.com")).toBeNull();
  });

  it("renders status badges for each mailbox", () => {
    render(<MailboxTable {...defaultProps} />);
    const statusBadges = screen.getAllByTestId("status-badge");
    expect(statusBadges.length).toBeGreaterThanOrEqual(2);
  });
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// MailboxWarmupPanel
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

describe("MailboxWarmupPanel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders without crashing", () => {
    render(
      <MailboxWarmupPanel mailboxId="mb-1" sequencerMailboxes={[]} />,
    );
    expect(screen.getByText("Email Warmup")).toBeDefined();
  });

  it("shows not-connected message when no sequencers", () => {
    render(
      <MailboxWarmupPanel mailboxId="mb-1" sequencerMailboxes={[]} />,
    );
    expect(screen.getByText("No sequencers connected to this mailbox.")).toBeDefined();
  });

  it("shows description for unconnected state", () => {
    render(
      <MailboxWarmupPanel mailboxId="mb-1" sequencerMailboxes={[]} />,
    );
    expect(
      screen.getByText("Connect a sequencer to start warming up this mailbox."),
    ).toBeDefined();
  });

  it("shows connected description when sequencers exist", () => {
    const sequencerMailboxes = [
      {
        id: "sm-1",
        warmupStatus: "ENABLED",
        warmupStartedAt: null,
        healthStatus: "HEALTHY",
        healthReason: null,
        createdAt: "2025-01-01T00:00:00.000Z",
        sequencer: { id: "seq-1", name: "Main Instantly", type: "INSTANTLY" },
      },
    ];
    render(
      <MailboxWarmupPanel mailboxId="mb-1" sequencerMailboxes={sequencerMailboxes as any} />,
    );
    expect(
      screen.getByText("Warming up your mailbox to improve deliverability."),
    ).toBeDefined();
  });

  it("shows Connected Sequencers section when sequencers exist", () => {
    const sequencerMailboxes = [
      {
        id: "sm-1",
        warmupStatus: "ENABLED",
        warmupStartedAt: null,
        healthStatus: "HEALTHY",
        healthReason: null,
        createdAt: "2025-01-01T00:00:00.000Z",
        sequencer: { id: "seq-1", name: "Main Instantly", type: "INSTANTLY" },
      },
    ];
    render(
      <MailboxWarmupPanel mailboxId="mb-1" sequencerMailboxes={sequencerMailboxes as any} />,
    );
    expect(screen.getByText("Connected Sequencers")).toBeDefined();
  });

  it("shows sequencer name when connected", () => {
    const sequencerMailboxes = [
      {
        id: "sm-1",
        warmupStatus: "ENABLED",
        warmupStartedAt: null,
        healthStatus: "HEALTHY",
        healthReason: null,
        createdAt: "2025-01-01T00:00:00.000Z",
        sequencer: { id: "seq-1", name: "Main Instantly", type: "INSTANTLY" },
      },
    ];
    render(
      <MailboxWarmupPanel mailboxId="mb-1" sequencerMailboxes={sequencerMailboxes as any} />,
    );
    expect(screen.getByText("Main Instantly")).toBeDefined();
  });

  it("renders the flame icon in the title", () => {
    render(
      <MailboxWarmupPanel mailboxId="mb-1" sequencerMailboxes={[]} />,
    );
    expect(screen.getByTestId("icon-flame")).toBeDefined();
  });
});
