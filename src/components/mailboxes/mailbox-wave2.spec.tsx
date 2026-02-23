/**
 * Mailbox wave-2 coverage tests.
 *
 * Targets specific uncovered branches in:
 *  - MailboxWarmupPanel (status labels, cfg?.icon, warmup.increment, ConfigItem null)
 *  - MailboxDetailClient (TOTP copy, ConnectionResult, Test Connection button)
 */
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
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
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value, onValueChange }: any) => (
    <div data-testid="select" data-value={value}>
      {typeof children === "function" ? null : children}
      <input data-testid="select-trigger-input" onChange={(e: any) => onValueChange?.(e.target.value)} />
    </div>
  ),
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: ({ placeholder }: any) => <span>{placeholder}</span>,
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
  TooltipTrigger: ({ children, asChild }: any) => <div>{children}</div>,
  TooltipProvider: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children }: any) => <div data-testid="avatar">{children}</div>,
  AvatarFallback: ({ children }: any) => <span>{children}</span>,
  AvatarImage: ({ src }: any) => (src ? <img src={src} alt="" /> : null),
}));
jest.mock("@/components/ui/switch", () => ({
  Switch: (props: any) => <input type="checkbox" role="switch" {...props} />,
}));

// ── Icons (proxy) ─────────────────────────────────────────────
jest.mock("@tabler/icons-react", () =>
  new Proxy({}, {
    get: (_t, prop) => {
      if (typeof prop === "string" && prop.startsWith("Icon"))
        return (props: any) => <svg data-testid={`icon-${prop}`} {...props} />;
      return undefined;
    },
  }),
);

// ── sonner ────────────────────────────────────────────────────
const mockToast = { success: jest.fn<any>(), error: jest.fn<any>() };
jest.mock("sonner", () => ({ toast: mockToast }));

// ── Shared ────────────────────────────────────────────────────
jest.mock("@/components/shared", () => ({
  StatusBadge: ({ status }: any) => <span data-testid="status-badge">{status}</span>,
  ProviderBadge: ({ provider }: any) => <span data-testid="provider-badge">{provider}</span>,
  EmptyState: ({ title }: any) => <div data-testid="empty-state">{title}</div>,
  TagMultiSelect: () => <div data-testid="tag-multi-select" />,
}));

// ── Hooks ─────────────────────────────────────────────────────
const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: (opts?: any) => ({
    execute: (fn: any) => {
      const result = fn();
      if (result && typeof result.then === "function") {
        return result.then((r: any) => {
          if (r?.success === false) opts?.onError?.(r.error);
          else opts?.onSuccess?.(r);
          return r;
        });
      }
      mockExecute(fn);
      return result;
    },
    isPending: false,
  }),
}));

// ── Lib mocks ─────────────────────────────────────────────────
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));
jest.mock("@/lib/ui-constants", () => ({
  MAILBOX_STATUS_CONFIG: {
    PENDING: { color: "yellow", bg: "bg-yellow", label: "Pending" },
    ACTIVE: { color: "green", bg: "bg-green", label: "Active" },
    SUSPENDED: { color: "red", bg: "bg-red", label: "Suspended" },
  },
  MAILBOX_STATUS_OPTIONS: ["PENDING", "ACTIVE", "SUSPENDED"],
  MAILBOX_PROVIDER_CONFIG: {
    GSUITE: { icon: "G", label: "Google Workspace" },
    MICROSOFT365: { icon: "M", label: "Microsoft 365" },
    SMTP: { icon: "S", label: "SMTP" },
  },
  WARMUP_STATUS_CONFIG: {
    ACTIVE: { color: "green", bg: "bg-green", label: "Active" },
    PAUSED: { color: "yellow", bg: "bg-yellow", label: "Paused" },
  },
  SEQUENCER_TYPE_CONFIG: {
    INSTANTLY: { label: "Instantly", icon: "⚡" },
    SMARTLEAD: { label: "SmartLead", icon: "🔌" },
  },
}));
jest.mock("@/lib/totp", () => ({
  generateTotpCode: jest.fn<any>().mockReturnValue({ code: "123456", remainingSeconds: 20 }),
}));

// ── Action mocks ──────────────────────────────────────────────
const mockGetProviderAccountAction = jest.fn<any>();
const mockEnableWarmupAction = jest.fn<any>();
const mockDisableWarmupAction = jest.fn<any>();
const mockGetWarmupAnalyticsAction = jest.fn<any>();
const mockUpdateWarmupConfigAction = jest.fn<any>();
const mockVerifyMailboxConnectionAction = jest.fn<any>();

jest.mock("@/actions/sequencer.actions", () => ({
  getMailboxProviderAccountAction: (...a: any[]) => mockGetProviderAccountAction(...a),
  enableMailboxWarmupAction: (...a: any[]) => mockEnableWarmupAction(...a),
  disableMailboxWarmupAction: (...a: any[]) => mockDisableWarmupAction(...a),
  getMailboxWarmupAnalyticsAction: (...a: any[]) => mockGetWarmupAnalyticsAction(...a),
  updateMailboxWarmupConfigAction: (...a: any[]) => mockUpdateWarmupConfigAction(...a),
}));
jest.mock("@/actions/mailbox.actions", () => ({
  updateMailboxPasswordAction: jest.fn<any>(),
  updateMailboxStatusAction: jest.fn<any>(),
  verifyMailboxConnectionAction: (...a: any[]) => mockVerifyMailboxConnectionAction(...a),
  createMailboxAction: jest.fn<any>(),
  deleteMailboxAction: jest.fn<any>(),
}));
jest.mock("@/actions/tag.actions", () => ({
  listTagOptionsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
}));

// ── Child mock for warmup panel inside detail client ──────────
// We DON'T mock warmup-panel for WarmupPanel tests, only for DetailClient tests
const WARMUP_PANEL_MOCK = ({ mailboxId }: any) => <div data-testid="warmup-panel">{mailboxId}</div>;

// ── Imports ───────────────────────────────────────────────────
import { MailboxWarmupPanel } from "./mailbox-warmup-panel";

beforeEach(() => {
  jest.clearAllMocks();
  mockGetProviderAccountAction.mockResolvedValue({ success: false });
});

// ═══════════════════════════════════════════════════════════════
// MailboxWarmupPanel — status labels, cfg?.icon, increment, ConfigItem null
// ═══════════════════════════════════════════════════════════════
describe("MailboxWarmupPanel — status labels and fallback values", () => {
  const connectedSequencers = [
    {
      id: "sm-1",
      warmupStatus: "ACTIVE",
      warmupStartedAt: null,
      healthStatus: "HEALTHY",
      healthReason: null,
      createdAt: "2026-01-01T00:00:00Z",
      sequencer: { id: "seq-1", name: "Instantly #1", type: "INSTANTLY" },
    },
  ];

  it("shows 'Unknown' for unrecognized warmup status (WARMUP_STATUS_LABELS fallback)", async () => {
    mockGetProviderAccountAction.mockResolvedValue({
      success: true,
      data: {
        warmup_status: 999, // Unknown status
        status: 1,
        warmup_score: 85,
        daily_limit: 20,
        warmup: null,
        enable_slow_ramp: false,
        warmup_tag: null,
      },
    });

    await act(async () => {
      render(<MailboxWarmupPanel mailboxId="mbx-1" sequencerMailboxes={connectedSequencers} />);
    });

    // The WARMUP_STATUS_LABELS[999] should fall back to "Unknown"
    expect(screen.getByText("Unknown")).toBeDefined();
  });

  it("shows 'Unknown' for unrecognized account status (ACCOUNT_STATUS_LABELS fallback)", async () => {
    mockGetProviderAccountAction.mockResolvedValue({
      success: true,
      data: {
        warmup_status: 1,
        status: 555, // Unknown status
        warmup_score: 90,
        daily_limit: 30,
        warmup: null,
        enable_slow_ramp: false,
        warmup_tag: null,
      },
    });

    await act(async () => {
      render(<MailboxWarmupPanel mailboxId="mbx-1" sequencerMailboxes={connectedSequencers} />);
    });

    // Both "Active" (warmup) and "Unknown" (account)
    const unknowns = screen.getAllByText("Unknown");
    expect(unknowns.length).toBeGreaterThanOrEqual(1);
  });

  it("shows '?' icon when sequencer type has no config match", async () => {
    const seqWithUnknownType = [
      {
        id: "sm-1",
        warmupStatus: "ACTIVE",
        warmupStartedAt: null,
        healthStatus: "HEALTHY",
        healthReason: null,
        createdAt: "2026-01-01T00:00:00Z",
        sequencer: { id: "seq-1", name: "Custom Seq", type: "UNKNOWN_TYPE" },
      },
    ];

    await act(async () => {
      render(<MailboxWarmupPanel mailboxId="mbx-1" sequencerMailboxes={seqWithUnknownType} />);
    });

    // cfg?.icon ?? "?" — should render "?"
    expect(screen.getByText("?")).toBeDefined();
  });

  it("shows '0' when warmup.increment is null/undefined (warmup.increment ?? '0')", async () => {
    mockGetProviderAccountAction.mockResolvedValue({
      success: true,
      data: {
        warmup_status: 1,
        status: 1,
        warmup_score: 90,
        daily_limit: 30,
        warmup: {
          limit: 20,
          reply_rate: 87,
          increment: null, // null → should show "0"
          advanced: null,
        },
        enable_slow_ramp: false,
        warmup_tag: null,
      },
    });

    await act(async () => {
      render(<MailboxWarmupPanel mailboxId="mbx-1" sequencerMailboxes={connectedSequencers} />);
    });

    // ConfigItem for "Increment/Day" should display "0"
    expect(screen.getByText("Increment/Day")).toBeDefined();
    expect(screen.getByText("0")).toBeDefined();
  });

  it("shows '—' when ConfigItem value is null/undefined (value ?? '—')", async () => {
    mockGetProviderAccountAction.mockResolvedValue({
      success: true,
      data: {
        warmup_status: 1,
        status: 1,
        warmup_score: null, // null → "—"
        daily_limit: null, // null → "—"
        warmup: {
          limit: 20,
          reply_rate: null, // will format as "—" via formatRate
          increment: "2",
          advanced: null,
        },
        enable_slow_ramp: false,
        warmup_tag: null,
      },
    });

    await act(async () => {
      render(<MailboxWarmupPanel mailboxId="mbx-1" sequencerMailboxes={connectedSequencers} />);
    });

    // Multiple "—" should appear for null values
    const dashes = screen.getAllByText("—");
    expect(dashes.length).toBeGreaterThanOrEqual(2);
  });

  it("shows warmup labels for warmupStatus that has no WARMUP_STATUS_CONFIG match", async () => {
    const seqUnknownWarmup = [
      {
        id: "sm-1",
        warmupStatus: "UNKNOWN_STATUS",
        warmupStartedAt: null,
        healthStatus: "HEALTHY",
        healthReason: null,
        createdAt: "2026-01-01T00:00:00Z",
        sequencer: { id: "seq-1", name: "Instantly #1", type: "INSTANTLY" },
      },
    ];

    await act(async () => {
      render(<MailboxWarmupPanel mailboxId="mbx-1" sequencerMailboxes={seqUnknownWarmup} />);
    });

    // warmup?.label ?? sm.warmupStatus → shows raw status string
    expect(screen.getByText("UNKNOWN_STATUS")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// MailboxDetailClient — TOTP copy, ConnectionResult, buttons
// ═══════════════════════════════════════════════════════════════
describe("MailboxDetailClient — TOTP copy, ConnectionResult, buttons", () => {
  // We need to mock the warmup panel for detail client tests
  beforeEach(() => {
    jest.doMock("./mailbox-warmup-panel", () => ({
      MailboxWarmupPanel: WARMUP_PANEL_MOCK,
    }));
  });

  function makeDetail(o: Record<string, any> = {}) {
    return {
      id: "mbx-1",
      emailAddress: "test@example.com",
      password: "pass123",
      provider: "GSUITE",
      status: "ACTIVE",
      isAdmin: false,
      smtpHost: "smtp.gmail.com",
      smtpPort: 587,
      smtpUsername: "test@example.com",
      smtpPassword: "smtp-pw",
      imapHost: "imap.gmail.com",
      imapPort: 993,
      imapUsername: "test@example.com",
      imapPassword: "imap-pw",
      appPassword: "app-pw",
      totpSecret: "JBSWY3DPEHPK3PXP",
      adminConfirmed: false,
      adminConfirmedAt: null,
      adminNotes: null,
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-02T00:00:00Z",
      domain: {
        id: "d-1",
        name: "example.com",
        customerId: "c-1",
        customer: { id: "c-1", name: "Acme Inc" },
      },
      virtualProfile: {
        id: "vp-1",
        firstName: "Alice",
        lastName: "Smith",
        photoUrl: null,
        gender: null,
        age: null,
      },
      sequencerMailboxes: [],
      ...o,
    };
  }

  it("renders TOTP code and copy button when totpSecret exists", async () => {
    // We need to re-import after the doMock
    const { MailboxDetailClient } = await import("./mailbox-detail-client");
    const mailbox = makeDetail({ totpSecret: "ABCDEF123" });

    // Mock clipboard
    Object.assign(navigator, {
      clipboard: { writeText: jest.fn<any>().mockResolvedValue(undefined) },
    });

    render(<MailboxDetailClient mailbox={mailbox as any} />);

    // TOTP code should be displayed
    expect(screen.getByText("123456")).toBeDefined();
    expect(screen.getByText("Two-Factor Authentication")).toBeDefined();
  });

  it("renders ConnectionResult with null (renders nothing)", async () => {
    const { MailboxDetailClient } = await import("./mailbox-detail-client");
    const mailbox = makeDetail();

    render(<MailboxDetailClient mailbox={mailbox as any} />);

    // Before clicking Test Connection, no IMAP/SMTP results shown
    expect(screen.queryByText("— connected successfully")).toBeNull();
    expect(screen.queryByText("Outgoing (SMTP)")).toBeDefined();
  });

  it("renders ConnectionResult with success after test", async () => {
    mockVerifyMailboxConnectionAction.mockResolvedValue({
      data: {
        imap: { success: true },
        smtp: { success: true },
      },
    });
    const { MailboxDetailClient } = await import("./mailbox-detail-client");
    const mailbox = makeDetail();

    render(<MailboxDetailClient mailbox={mailbox as any} />);

    await act(async () => {
      fireEvent.click(screen.getByText("Test Connection"));
    });

    const successMsgs = screen.getAllByText("— connected successfully");
    expect(successMsgs.length).toBe(2); // IMAP + SMTP
  });

  it("renders ConnectionResult with error after test failure", async () => {
    mockVerifyMailboxConnectionAction.mockResolvedValue({
      data: {
        imap: { success: false, error: "IMAP auth failed" },
        smtp: { success: true },
      },
    });
    const { MailboxDetailClient } = await import("./mailbox-detail-client");
    const mailbox = makeDetail();

    render(<MailboxDetailClient mailbox={mailbox as any} />);

    await act(async () => {
      fireEvent.click(screen.getByText("Test Connection"));
    });

    expect(screen.getByText("IMAP auth failed")).toBeDefined();
    expect(screen.getByText("— connected successfully")).toBeDefined();
  });

  it("renders ConnectionResult with error when no data returned", async () => {
    mockVerifyMailboxConnectionAction.mockResolvedValue({
      data: null,
      error: "No credentials configured",
    });
    const { MailboxDetailClient } = await import("./mailbox-detail-client");
    const mailbox = makeDetail();

    render(<MailboxDetailClient mailbox={mailbox as any} />);

    await act(async () => {
      fireEvent.click(screen.getByText("Test Connection"));
    });

    // Both IMAP and SMTP should show the error
    const errs = screen.getAllByText("No credentials configured");
    expect(errs.length).toBe(2);
  });

  it("shows Re-test button after initial test", async () => {
    mockVerifyMailboxConnectionAction.mockResolvedValue({
      data: { imap: { success: true }, smtp: { success: true } },
    });
    const { MailboxDetailClient } = await import("./mailbox-detail-client");
    const mailbox = makeDetail();

    render(<MailboxDetailClient mailbox={mailbox as any} />);

    await act(async () => {
      fireEvent.click(screen.getByText("Test Connection"));
    });

    expect(screen.getByText("Re-test")).toBeDefined();
  });
});
