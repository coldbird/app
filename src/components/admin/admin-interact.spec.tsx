import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import React from "react";

// ── Navigation mocks ──────────────────────────────────────────
const mockPush = jest.fn<any>();
const mockRefresh = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh, push: mockPush }),
  useSearchParams: () => new URLSearchParams(),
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
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value, onValueChange }: any) => (
    <div data-testid="select" data-value={value}>
      {typeof children === "function" ? null : children}
      {onValueChange && (
        <button data-testid="select-trigger" onClick={() => onValueChange("seq-1")}>
          Select
        </button>
      )}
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
  Switch: ({ checked, onCheckedChange, id, ...props }: any) => (
    <input
      type="checkbox"
      role="switch"
      id={id}
      checked={!!checked}
      onChange={() => onCheckedChange?.(!checked)}
      {...props}
    />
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
jest.mock("jsqr", () => jest.fn<any>());
jest.mock("sonner", () => ({
  toast: { success: jest.fn<any>(), error: jest.fn<any>(), info: jest.fn<any>() },
}));

// ── Shared components ─────────────────────────────────────────
jest.mock("@/components/shared", () => ({
  ConfirmDeleteDialog: ({ open }: any) =>
    open ? <div data-testid="delete-dialog" /> : null,
  StatusBadge: ({ status }: any) => <span data-testid="status-badge">{status}</span>,
  ProviderBadge: ({ provider }: any) => <span data-testid="provider-badge">{provider}</span>,
  TagMultiSelect: () => <div data-testid="tag-multi-select" />,
}));

// ── Hooks / Libs ──────────────────────────────────────────────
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
  getInitials: (name: string) =>
    name
      .split(" ")
      .map((n: string) => n[0])
      .join("")
      .toUpperCase(),
}));
jest.mock("@/lib/ui-constants", () => ({
  SEQUENCER_TYPE_CONFIG: {
    INSTANTLY: { label: "Instantly", icon: "I" },
    SMARTLEAD: { label: "SmartLead", icon: "S" },
  },
}));

// ── Mock child components ─────────────────────────────────────
jest.mock("./admin-totp-display", () => ({
  AdminTotpDisplay: ({ secret }: any) => (
    <div data-testid="admin-totp-display">TOTP: {secret}</div>
  ),
}));

// ── Actions ───────────────────────────────────────────────────
const mockConnectAction = jest.fn<any>();
const mockDisconnectAction = jest.fn<any>();
const mockGetProviderAccount = jest.fn<any>();
const mockEnableWarmup = jest.fn<any>();
const mockDisableWarmup = jest.fn<any>();
const mockGetAnalytics = jest.fn<any>();
const mockRetryProvider = jest.fn<any>();
const mockUpdateWarmupConfig = jest.fn<any>();
const mockUpdatePassword = jest.fn<any>();
const mockSaveAppPassword = jest.fn<any>();
const mockSaveTotpSecret = jest.fn<any>();
const mockVerifyCredentials = jest.fn<any>();
const mockUpdateAdminMailbox = jest.fn<any>();
const mockConfirmMailbox = jest.fn<any>();
const mockCheckDnsRecords = jest.fn<any>();

jest.mock("@/actions/admin.actions", () => ({
  adminConnectMailboxToSequencerAction: (...args: any[]) => mockConnectAction(...args),
  adminDisconnectMailboxFromSequencerAction: (...args: any[]) => mockDisconnectAction(...args),
  adminGetMailboxProviderAccountAction: (...args: any[]) => mockGetProviderAccount(...args),
  adminEnableMailboxWarmupAction: (...args: any[]) => mockEnableWarmup(...args),
  adminDisableMailboxWarmupAction: (...args: any[]) => mockDisableWarmup(...args),
  adminGetMailboxWarmupAnalyticsAction: (...args: any[]) => mockGetAnalytics(...args),
  adminRetryMailboxOnProviderAction: (...args: any[]) => mockRetryProvider(...args),
  adminUpdateMailboxWarmupConfigAction: (...args: any[]) => mockUpdateWarmupConfig(...args),
  updateMailboxPasswordAdminAction: (...args: any[]) => mockUpdatePassword(...args),
  saveAppPasswordAction: (...args: any[]) => mockSaveAppPassword(...args),
  saveTotpSecretAction: (...args: any[]) => mockSaveTotpSecret(...args),
  verifyCredentialsAction: (...args: any[]) => mockVerifyCredentials(...args),
  updateAdminMailboxAction: (...args: any[]) => mockUpdateAdminMailbox(...args),
  confirmMailboxAction: (...args: any[]) => mockConfirmMailbox(...args),
  checkDomainDnsRecordsAction: (...args: any[]) => mockCheckDnsRecords(...args),
}));
jest.mock("@/actions/tag.actions", () => ({
  listTagOptionsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
}));

// ── Imports (after mocks) ─────────────────────────────────────
import { AdminSequencerPanel } from "./admin-sequencer-panel";
import { AdminCredentialsCard } from "./admin-credentials-card";
import { AdminQuickActivate } from "./admin-quick-activate";
import { AdminStepTotp } from "./admin-step-totp";
import { AdminStepDnsCheck } from "./admin-step-dns-check";
import type { AdminMailboxRow, AdminSequencerOption } from "./admin-types";
import { toast } from "sonner";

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

const defaultSequencers: AdminSequencerOption[] = [
  { id: "seq-1", name: "Instantly #1", type: "INSTANTLY" },
  { id: "seq-2", name: "SmartLead #1", type: "SMARTLEAD" },
];

function makeConnectedMailbox(overrides: Partial<AdminMailboxRow> = {}): AdminMailboxRow {
  return makeMailbox({
    sequencerMailboxes: [
      {
        id: "sm-1",
        warmupStatus: "ACTIVE",
        healthStatus: "HEALTHY",
        healthReason: null,
        healthCheckedAt: null,
        sequencer: { id: "seq-1", name: "Instantly #1", type: "INSTANTLY" },
      },
    ],
    ...overrides,
  });
}

// ── Setup ─────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
  mockGetProviderAccount.mockResolvedValue({ success: false });
  mockConnectAction.mockResolvedValue({ success: true });
  mockDisconnectAction.mockResolvedValue({ success: true });
  mockEnableWarmup.mockResolvedValue({ success: true });
  mockDisableWarmup.mockResolvedValue({ success: true });
  mockUpdateWarmupConfig.mockResolvedValue({ success: true });
  mockRetryProvider.mockResolvedValue({ success: true });
  mockVerifyCredentials.mockResolvedValue({
    success: true,
    data: { imap: { success: true }, smtp: { success: true } },
  });
  mockUpdateAdminMailbox.mockResolvedValue({ success: true });
  mockConfirmMailbox.mockResolvedValue({ success: true });
  mockSaveAppPassword.mockResolvedValue({ success: true });
  mockSaveTotpSecret.mockResolvedValue({ success: true });
  mockUpdatePassword.mockResolvedValue({ success: true });
  mockCheckDnsRecords.mockResolvedValue({ success: true, data: { dkim: true, mx: true } });
});

// ═════════════════════════════════════════════════════════════════════════════
// AdminSequencerPanel — Connected State
// ═════════════════════════════════════════════════════════════════════════════

describe("AdminSequencerPanel — Connected State", () => {
  it("renders connected description with sequencer name", () => {
    render(<AdminSequencerPanel mailbox={makeConnectedMailbox()} sequencers={defaultSequencers} />);
    expect(screen.getByText(/Connected to Instantly #1/)).toBeDefined();
  });

  it("shows refresh button when connected", async () => {
    await act(async () => {
      render(<AdminSequencerPanel mailbox={makeConnectedMailbox()} sequencers={defaultSequencers} />);
    });
    expect(screen.getByTestId("icon-IconRefresh")).toBeDefined();
  });

  it("shows 'Healthy' label when health status is HEALTHY", () => {
    render(<AdminSequencerPanel mailbox={makeConnectedMailbox()} sequencers={defaultSequencers} />);
    expect(screen.getByText("Healthy")).toBeDefined();
  });

  it("shows disconnect button when connected", () => {
    render(<AdminSequencerPanel mailbox={makeConnectedMailbox()} sequencers={defaultSequencers} />);
    expect(screen.getByText("Disconnect")).toBeDefined();
  });

  it("shows warmup analytics button when connected", () => {
    render(<AdminSequencerPanel mailbox={makeConnectedMailbox()} sequencers={defaultSequencers} />);
    expect(screen.getByText("Warmup Analytics")).toBeDefined();
  });

  it("shows 'Mailbox Unhealthy' alert for UNHEALTHY status", () => {
    const mailbox = makeConnectedMailbox({
      sequencerMailboxes: [
        {
          id: "sm-1",
          warmupStatus: "ACTIVE",
          healthStatus: "UNHEALTHY",
          healthReason: "SMTP auth failed",
          healthCheckedAt: "2026-02-15T00:00:00Z",
          sequencer: { id: "seq-1", name: "Instantly #1", type: "INSTANTLY" },
        },
      ],
    });
    render(<AdminSequencerPanel mailbox={mailbox} sequencers={defaultSequencers} />);
    expect(screen.getByText("Mailbox Unhealthy")).toBeDefined();
    expect(screen.getByText("SMTP auth failed")).toBeDefined();
  });

  it("shows retry button for unhealthy mailbox", () => {
    const mailbox = makeConnectedMailbox({
      sequencerMailboxes: [
        {
          id: "sm-1",
          warmupStatus: "ACTIVE",
          healthStatus: "UNHEALTHY",
          healthReason: "Connection error",
          healthCheckedAt: null,
          sequencer: { id: "seq-1", name: "Instantly #1", type: "INSTANTLY" },
        },
      ],
    });
    render(<AdminSequencerPanel mailbox={mailbox} sequencers={defaultSequencers} />);
    expect(screen.getByText("Retry Connection on Provider")).toBeDefined();
  });

  it("shows checking state when health status is CHECKING", () => {
    const mailbox = makeConnectedMailbox({
      sequencerMailboxes: [
        {
          id: "sm-1",
          warmupStatus: "ACTIVE",
          healthStatus: "CHECKING",
          healthReason: null,
          healthCheckedAt: null,
          sequencer: { id: "seq-1", name: "Instantly #1", type: "INSTANTLY" },
        },
      ],
    });
    render(<AdminSequencerPanel mailbox={mailbox} sequencers={defaultSequencers} />);
    expect(screen.getByText(/Admin is checking this mailbox/)).toBeDefined();
  });

  it("calls disconnect action when Disconnect button is clicked", async () => {
    render(<AdminSequencerPanel mailbox={makeConnectedMailbox()} sequencers={defaultSequencers} />);

    await act(async () => {
      fireEvent.click(screen.getByText("Disconnect"));
    });

    expect(mockDisconnectAction).toHaveBeenCalledWith("mbx-1", "seq-1");
  });

  it("calls retry provider action when retry button is clicked", async () => {
    const mailbox = makeConnectedMailbox({
      sequencerMailboxes: [
        {
          id: "sm-1",
          warmupStatus: "ACTIVE",
          healthStatus: "UNHEALTHY",
          healthReason: "Error",
          healthCheckedAt: null,
          sequencer: { id: "seq-1", name: "Instantly #1", type: "INSTANTLY" },
        },
      ],
    });
    render(<AdminSequencerPanel mailbox={mailbox} sequencers={defaultSequencers} />);

    await act(async () => {
      fireEvent.click(screen.getByText("Retry Connection on Provider"));
    });

    expect(mockRetryProvider).toHaveBeenCalledWith("mbx-1");
  });

  it("shows toast on retry success", async () => {
    const mailbox = makeConnectedMailbox({
      sequencerMailboxes: [
        {
          id: "sm-1",
          warmupStatus: "ACTIVE",
          healthStatus: "UNHEALTHY",
          healthReason: "Error",
          healthCheckedAt: null,
          sequencer: { id: "seq-1", name: "Instantly #1", type: "INSTANTLY" },
        },
      ],
    });
    render(<AdminSequencerPanel mailbox={mailbox} sequencers={defaultSequencers} />);

    await act(async () => {
      fireEvent.click(screen.getByText("Retry Connection on Provider"));
    });

    await waitFor(() => {
      expect(toast.success).toHaveBeenCalledWith("Mailbox re-added to provider successfully.");
    });
  });

  it("loads analytics when Warmup Analytics button is clicked", async () => {
    const analyticsData = [
      { date: "2026-02-14", sent: 10, landed_inbox: 8, landed_spam: 1, replied: 3, health_score: 87 },
      { date: "2026-02-15", sent: 12, landed_inbox: 10, landed_spam: 0, replied: 5, health_score: 92 },
    ];
    mockGetAnalytics.mockResolvedValue({ success: true, data: analyticsData });
    render(<AdminSequencerPanel mailbox={makeConnectedMailbox()} sequencers={defaultSequencers} />);

    await act(async () => {
      fireEvent.click(screen.getByText("Warmup Analytics"));
    });

    await waitFor(() => {
      expect(screen.getByText("2026-02-14")).toBeDefined();
      expect(screen.getByText("2026-02-15")).toBeDefined();
    });
  });

  it("renders analytics table headers correctly", async () => {
    const analyticsData = [
      { date: "2026-02-14", sent: 10, landed_inbox: 8, landed_spam: 1, replied: 3, health_score: 87 },
    ];
    mockGetAnalytics.mockResolvedValue({ success: true, data: analyticsData });
    render(<AdminSequencerPanel mailbox={makeConnectedMailbox()} sequencers={defaultSequencers} />);

    await act(async () => {
      fireEvent.click(screen.getByText("Warmup Analytics"));
    });

    await waitFor(() => {
      expect(screen.getByText("Date")).toBeDefined();
      expect(screen.getByText("Sent")).toBeDefined();
      expect(screen.getByText("Inbox")).toBeDefined();
      expect(screen.getByText("Spam")).toBeDefined();
      expect(screen.getByText("Health")).toBeDefined();
    });
  });

  it("shows empty analytics message when no data", async () => {
    mockGetAnalytics.mockResolvedValue({ success: true, data: [] });
    render(<AdminSequencerPanel mailbox={makeConnectedMailbox()} sequencers={defaultSequencers} />);

    await act(async () => {
      fireEvent.click(screen.getByText("Warmup Analytics"));
    });

    await waitFor(() => {
      expect(screen.getByText("No warmup analytics data available yet.")).toBeDefined();
    });
  });

  it("shows toast error when analytics load fails", async () => {
    mockGetAnalytics.mockResolvedValue({ success: false, error: "Analytics unavailable" });
    render(<AdminSequencerPanel mailbox={makeConnectedMailbox()} sequencers={defaultSequencers} />);

    await act(async () => {
      fireEvent.click(screen.getByText("Warmup Analytics"));
    });

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("Analytics unavailable");
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// AdminSequencerPanel — Not Connected / Connect Flow
// ═════════════════════════════════════════════════════════════════════════════

describe("AdminSequencerPanel — Connect Flow", () => {
  it("shows connect UI when not connected", () => {
    render(<AdminSequencerPanel mailbox={makeMailbox()} sequencers={defaultSequencers} />);
    expect(screen.getByText(/Select a sequencer to connect/)).toBeDefined();
    expect(screen.getByText("Connect")).toBeDefined();
  });

  it("shows sequencer options in the select", () => {
    render(<AdminSequencerPanel mailbox={makeMailbox()} sequencers={defaultSequencers} />);
    expect(screen.getByText("Instantly #1 (INSTANTLY)")).toBeDefined();
    expect(screen.getByText("SmartLead #1 (SMARTLEAD)")).toBeDefined();
  });

  it("disables Connect button when no sequencer is selected", () => {
    render(<AdminSequencerPanel mailbox={makeMailbox()} sequencers={defaultSequencers} />);
    const connectBtn = screen.getByText("Connect").closest("button");
    expect(connectBtn?.disabled).toBe(true);
  });

  it("calls connect action after selecting a sequencer", async () => {
    render(<AdminSequencerPanel mailbox={makeMailbox()} sequencers={defaultSequencers} />);

    // Simulate selecting a sequencer via the mock trigger
    await act(async () => {
      fireEvent.click(screen.getAllByTestId("select-trigger")[0]);
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Connect"));
    });

    expect(mockConnectAction).toHaveBeenCalledWith("mbx-1", "seq-1");
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// AdminSequencerPanel — Warmup Controls
// ═════════════════════════════════════════════════════════════════════════════

describe("AdminSequencerPanel — Warmup Controls", () => {
  it("shows enable warmup button when warmup is not active", async () => {
    mockGetProviderAccount.mockResolvedValue({
      success: true,
      data: { status: 1, warmup_status: 0, warmup_score: null, daily_limit: 20, warmup: null },
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={makeConnectedMailbox()} sequencers={defaultSequencers} />);
    });

    await waitFor(() => {
      expect(screen.getByText("Enable Warmup")).toBeDefined();
    });
  });

  it("shows pause warmup button when warmup is active", async () => {
    mockGetProviderAccount.mockResolvedValue({
      success: true,
      data: { status: 1, warmup_status: 1, warmup_score: 85, daily_limit: 20, warmup: null },
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={makeConnectedMailbox()} sequencers={defaultSequencers} />);
    });

    await waitFor(() => {
      expect(screen.getByText("Pause Warmup")).toBeDefined();
    });
  });

  it("displays account status cards when account info is loaded", async () => {
    mockGetProviderAccount.mockResolvedValue({
      success: true,
      data: {
        status: 1,
        warmup_status: 1,
        warmup_score: 85,
        daily_limit: 20,
        warmup: { limit: 20, increment: 2, reply_rate: 87, advanced: null },
      },
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={makeConnectedMailbox()} sequencers={defaultSequencers} />);
    });

    await waitFor(() => {
      expect(screen.getByText("Account")).toBeDefined();
      expect(screen.getAllByText("Active").length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText("85%")).toBeDefined();
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// AdminQuickActivate — Credentials Gate
// ═════════════════════════════════════════════════════════════════════════════

describe("AdminQuickActivate — Credentials Gate", () => {
  it("shows GSUITE credentials warning when missing TOTP and app password", () => {
    const mailbox = makeMailbox({ totpSecret: null, appPassword: null });
    render(<AdminQuickActivate mailbox={mailbox} sequencers={defaultSequencers} />);
    expect(screen.getByText(/Set both TOTP secret and App Password/)).toBeDefined();
  });

  it("shows SMTP credentials warning when password missing", () => {
    const mailbox = makeMailbox({ provider: "SMTP", password: null });
    render(<AdminQuickActivate mailbox={mailbox} sequencers={defaultSequencers} />);
    expect(screen.getByText(/Ensure the mailbox password is set/)).toBeDefined();
  });

  it("enables activate button when GSUITE credentials are ready", () => {
    const mailbox = makeMailbox({ totpSecret: "SEC", appPassword: "APP" });
    render(<AdminQuickActivate mailbox={mailbox} sequencers={defaultSequencers} />);
    const buttons = screen.getAllByText("Quick Activate");
    expect(buttons.length).toBeGreaterThanOrEqual(2);
  });

  it("enables activate button when SMTP password is set", () => {
    const mailbox = makeMailbox({ provider: "SMTP", password: "pass" });
    render(<AdminQuickActivate mailbox={mailbox} sequencers={defaultSequencers} />);
    const buttons = screen.getAllByText("Quick Activate");
    expect(buttons.length).toBeGreaterThanOrEqual(2);
  });

  it("does not show GSUITE credentials warning for MICROSOFT with password set", () => {
    const mailbox = makeMailbox({ provider: "MICROSOFT", password: "pass" });
    render(<AdminQuickActivate mailbox={mailbox} sequencers={defaultSequencers} />);
    expect(screen.queryByText(/Set both TOTP secret/)).toBeNull();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// AdminQuickActivate — Activation Flow
// ═════════════════════════════════════════════════════════════════════════════

describe("AdminQuickActivate — Activation Flow", () => {
  it("runs activation and shows step labels", async () => {
    const mailbox = makeMailbox({ totpSecret: "SEC", appPassword: "APP" });
    render(<AdminQuickActivate mailbox={mailbox} sequencers={defaultSequencers} />);

    const activateButtons = screen.getAllByText("Quick Activate");
    await act(async () => {
      fireEvent.click(activateButtons[activateButtons.length - 1]);
    });

    await waitFor(() => {
      expect(screen.getByText("Test Connection")).toBeDefined();
      expect(screen.getByText("Save Admin Notes")).toBeDefined();
      expect(screen.getByText("Select Sequencer")).toBeDefined();
      expect(screen.getByText("Confirm & Connect")).toBeDefined();
      expect(screen.getByText("Push Warmup Config")).toBeDefined();
      expect(screen.getByText("Enable Warmup")).toBeDefined();
    });
  });

  it("calls verifyCredentialsAction during activation", async () => {
    const mailbox = makeMailbox({ totpSecret: "SEC", appPassword: "APP" });
    render(<AdminQuickActivate mailbox={mailbox} sequencers={defaultSequencers} />);

    const activateButtons = screen.getAllByText("Quick Activate");
    await act(async () => {
      fireEvent.click(activateButtons[activateButtons.length - 1]);
    });

    await waitFor(() => {
      expect(mockVerifyCredentials).toHaveBeenCalledWith({ mailboxId: "mbx-1" });
    });
  });

  it("shows failure when test connection IMAP fails", async () => {
    mockVerifyCredentials.mockResolvedValue({
      success: true,
      data: { imap: { success: false, error: "IMAP failed" }, smtp: { success: true } },
    });

    const mailbox = makeMailbox({ totpSecret: "SEC", appPassword: "APP" });
    render(<AdminQuickActivate mailbox={mailbox} sequencers={defaultSequencers} />);

    const activateButtons = screen.getAllByText("Quick Activate");
    await act(async () => {
      fireEvent.click(activateButtons[activateButtons.length - 1]);
    });

    await waitFor(() => {
      expect(screen.getByText(/IMAP: IMAP failed/)).toBeDefined();
    });
  });

  it("shows retry button when a step fails", async () => {
    mockVerifyCredentials.mockResolvedValue({
      success: true,
      data: { imap: { success: false, error: "timeout" }, smtp: { success: true } },
    });

    const mailbox = makeMailbox({ totpSecret: "SEC", appPassword: "APP" });
    render(<AdminQuickActivate mailbox={mailbox} sequencers={defaultSequencers} />);

    const activateButtons = screen.getAllByText("Quick Activate");
    await act(async () => {
      fireEvent.click(activateButtons[activateButtons.length - 1]);
    });

    await waitFor(() => {
      expect(screen.getByText("Retry from failed step")).toBeDefined();
    });
  });

  it("completes all steps successfully with single sequencer", async () => {
    mockUpdateWarmupConfig.mockResolvedValue({ success: true });
    mockEnableWarmup.mockResolvedValue({ success: true });

    const mailbox = makeMailbox({ totpSecret: "SEC", appPassword: "APP" });
    const singleSeq: AdminSequencerOption[] = [{ id: "seq-1", name: "Instantly #1", type: "INSTANTLY" }];

    render(<AdminQuickActivate mailbox={mailbox} sequencers={singleSeq} />);

    const activateButtons = screen.getAllByText("Quick Activate");
    await act(async () => {
      fireEvent.click(activateButtons[activateButtons.length - 1]);
    });

    await waitFor(() => {
      expect(screen.getByText(/All steps completed/)).toBeDefined();
    });
  });

  it("shows sequencer selector when multiple sequencers and none pre-selected", async () => {
    const mailbox = makeMailbox({ totpSecret: "SEC", appPassword: "APP" });

    render(<AdminQuickActivate mailbox={mailbox} sequencers={defaultSequencers} />);

    const activateButtons = screen.getAllByText("Quick Activate");
    await act(async () => {
      fireEvent.click(activateButtons[activateButtons.length - 1]);
    });

    await waitFor(() => {
      expect(screen.getByText("Continue")).toBeDefined();
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// AdminCredentialsCard — Interactive Tests
// ═════════════════════════════════════════════════════════════════════════════

describe("AdminCredentialsCard — Password Section", () => {
  it("displays the current password", () => {
    render(<AdminCredentialsCard mailbox={makeMailbox()} />);
    expect(screen.getByText("pass123")).toBeDefined();
  });

  it("shows dash when password is null", () => {
    render(<AdminCredentialsCard mailbox={makeMailbox({ password: null })} />);
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(1);
  });

  it("shows edit icon when status is PENDING", () => {
    render(<AdminCredentialsCard mailbox={makeMailbox({ status: "PENDING" })} />);
    expect(screen.getAllByTestId("icon-IconPencil").length).toBeGreaterThanOrEqual(1);
  });

  it("displays the Password label", () => {
    render(<AdminCredentialsCard mailbox={makeMailbox()} />);
    expect(screen.getByText("Password")).toBeDefined();
  });
});

describe("AdminCredentialsCard — App Password Section", () => {
  it("displays the current app password", () => {
    render(<AdminCredentialsCard mailbox={makeMailbox()} />);
    expect(screen.getByText("app-pw")).toBeDefined();
  });

  it("shows dash when no app password", () => {
    render(<AdminCredentialsCard mailbox={makeMailbox({ appPassword: null })} />);
    const dashes = screen.getAllByText("—");
    expect(dashes.length).toBeGreaterThanOrEqual(1);
  });

  it("shows app password label", () => {
    render(<AdminCredentialsCard mailbox={makeMailbox()} />);
    expect(screen.getAllByText("App Password").length).toBeGreaterThanOrEqual(1);
  });
});

describe("AdminCredentialsCard — TOTP Section", () => {
  it("shows TOTP section header", () => {
    render(<AdminCredentialsCard mailbox={makeMailbox()} />);
    expect(screen.getByText("TOTP / 2FA")).toBeDefined();
  });

  it("shows Update Secret button when TOTP secret exists", () => {
    render(<AdminCredentialsCard mailbox={makeMailbox({ totpSecret: "SEC" })} />);
    expect(screen.getByText("Update Secret")).toBeDefined();
  });

  it("shows Set Secret button when no TOTP secret", () => {
    render(<AdminCredentialsCard mailbox={makeMailbox({ totpSecret: null })} />);
    expect(screen.getByText("Set Secret")).toBeDefined();
  });

  it("renders TOTP display when secret exists", () => {
    render(<AdminCredentialsCard mailbox={makeMailbox({ totpSecret: "JBSWY3DP" })} />);
    expect(screen.getByTestId("admin-totp-display")).toBeDefined();
  });

  it("renders with onCredentialsSaved callback prop", () => {
    const callback = jest.fn<any>();
    render(<AdminCredentialsCard mailbox={makeMailbox()} onCredentialsSaved={callback} />);
    expect(screen.getByText("Credentials & 2FA")).toBeDefined();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// AdminStepTotp — Interactive Tests
// ═════════════════════════════════════════════════════════════════════════════

describe("AdminStepTotp — Manual Secret Entry", () => {
  it("renders the manual secret input", () => {
    render(<AdminStepTotp mailboxId="mbx-1" savedSecret={null} onSaved={jest.fn<any>()} />);
    expect(screen.getByPlaceholderText(/JBSWY3DPEHPK3PXP/)).toBeDefined();
  });

  it("shows Save Secret button", () => {
    render(<AdminStepTotp mailboxId="mbx-1" savedSecret={null} onSaved={jest.fn<any>()} />);
    expect(screen.getByText("Save Secret")).toBeDefined();
  });

  it("shows Saved button when secret is pre-saved", () => {
    render(<AdminStepTotp mailboxId="mbx-1" savedSecret="EXISTING" onSaved={jest.fn<any>()} />);
    expect(screen.getByText("Saved")).toBeDefined();
  });

  it("calls saveTotpSecretAction when save is clicked with a secret", async () => {
    const onSaved = jest.fn<any>();
    render(<AdminStepTotp mailboxId="mbx-1" savedSecret={null} onSaved={onSaved} />);

    const input = screen.getByPlaceholderText(/JBSWY3DPEHPK3PXP/);
    fireEvent.change(input, { target: { value: "NEWSECRET" } });

    await act(async () => {
      fireEvent.click(screen.getByText("Save Secret"));
    });

    await waitFor(() => {
      expect(mockSaveTotpSecret).toHaveBeenCalledWith({
        mailboxId: "mbx-1",
        totpSecret: "NEWSECRET",
      });
    });
  });

  it("calls onSaved callback after successful save", async () => {
    const onSaved = jest.fn<any>();
    render(<AdminStepTotp mailboxId="mbx-1" savedSecret={null} onSaved={onSaved} />);

    const input = screen.getByPlaceholderText(/JBSWY3DPEHPK3PXP/);
    fireEvent.change(input, { target: { value: "NEWSECRET" } });

    await act(async () => {
      fireEvent.click(screen.getByText("Save Secret"));
    });

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalledWith("NEWSECRET");
    });
  });

  it("shows error toast when save fails", async () => {
    mockSaveTotpSecret.mockResolvedValue({ success: false, error: "DB error" });

    render(<AdminStepTotp mailboxId="mbx-1" savedSecret={null} onSaved={jest.fn<any>()} />);

    const input = screen.getByPlaceholderText(/JBSWY3DPEHPK3PXP/);
    fireEvent.change(input, { target: { value: "NEWSECRET" } });

    await act(async () => {
      fireEvent.click(screen.getByText("Save Secret"));
    });

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("DB error");
    });
  });

  it("disables save button when secret is empty", () => {
    render(<AdminStepTotp mailboxId="mbx-1" savedSecret={null} onSaved={jest.fn<any>()} />);
    const saveBtn = screen.getByText("Save Secret");
    expect(saveBtn.closest("button")?.disabled).toBe(true);
  });

  it("shows the TOTP display after successful save", async () => {
    render(<AdminStepTotp mailboxId="mbx-1" savedSecret={null} onSaved={jest.fn<any>()} />);

    const input = screen.getByPlaceholderText(/JBSWY3DPEHPK3PXP/);
    fireEvent.change(input, { target: { value: "MYSECRET" } });

    await act(async () => {
      fireEvent.click(screen.getByText("Save Secret"));
    });

    await waitFor(() => {
      expect(screen.getByTestId("admin-totp-display")).toBeDefined();
    });
  });

  it("extracts secret from otpauth:// URI", async () => {
    const onSaved = jest.fn<any>();
    render(<AdminStepTotp mailboxId="mbx-1" savedSecret={null} onSaved={onSaved} />);

    const input = screen.getByPlaceholderText(/JBSWY3DPEHPK3PXP/);
    fireEvent.change(input, { target: { value: "otpauth://totp/test?secret=ABCDEF&issuer=Google" } });

    await act(async () => {
      fireEvent.click(screen.getByText("Save Secret"));
    });

    await waitFor(() => {
      expect(mockSaveTotpSecret).toHaveBeenCalledWith({
        mailboxId: "mbx-1",
        totpSecret: "ABCDEF",
      });
    });
  });
});

describe("AdminStepTotp — QR Upload", () => {
  it("shows QR upload area", () => {
    render(<AdminStepTotp mailboxId="mbx-1" savedSecret={null} onSaved={jest.fn<any>()} />);
    expect(screen.getByText("Upload QR Code")).toBeDefined();
  });

  it("shows drag and drop instructions", () => {
    render(<AdminStepTotp mailboxId="mbx-1" savedSecret={null} onSaved={jest.fn<any>()} />);
    expect(screen.getByText(/Drag & drop a QR image here/)).toBeDefined();
  });

  it("shows Choose File button", () => {
    render(<AdminStepTotp mailboxId="mbx-1" savedSecret={null} onSaved={jest.fn<any>()} />);
    expect(screen.getByText("Choose File")).toBeDefined();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// AdminStepDnsCheck — Rendering
// ═════════════════════════════════════════════════════════════════════════════

describe("AdminStepDnsCheck — Rendering", () => {
  it("renders the card with step number", () => {
    render(
      <AdminStepDnsCheck
        domainName="example.com"
        cloudflareZoneId="zone-1"
        stepNumber={3}
        onVerified={jest.fn<any>()}
      />,
    );
    expect(screen.getByText(/Step 3 — DNS Record Check/)).toBeDefined();
  });

  it("shows the domain name in description", () => {
    render(
      <AdminStepDnsCheck
        domainName="example.com"
        cloudflareZoneId="zone-1"
        stepNumber={3}
        onVerified={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("example.com")).toBeDefined();
  });

  it("shows Check DNS Records button", () => {
    render(
      <AdminStepDnsCheck
        domainName="example.com"
        cloudflareZoneId="zone-1"
        stepNumber={3}
        onVerified={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Check DNS Records")).toBeDefined();
  });

  it("disables button when no cloudflare zone ID", () => {
    render(
      <AdminStepDnsCheck
        domainName="example.com"
        cloudflareZoneId={null}
        stepNumber={3}
        onVerified={jest.fn<any>()}
      />,
    );
    const btn = screen.getByText("Check DNS Records");
    expect(btn.closest("button")?.disabled).toBe(true);
  });

  it("shows no-zone warning when cloudflareZoneId is null", () => {
    render(
      <AdminStepDnsCheck
        domainName="example.com"
        cloudflareZoneId={null}
        stepNumber={3}
        onVerified={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Cloudflare zone not configured")).toBeDefined();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// AdminStepDnsCheck — Check Flow
// ═════════════════════════════════════════════════════════════════════════════

describe("AdminStepDnsCheck — Check Flow", () => {
  it("calls checkDomainDnsRecordsAction when check button is clicked", async () => {
    render(
      <AdminStepDnsCheck
        domainName="example.com"
        cloudflareZoneId="zone-1"
        stepNumber={3}
        onVerified={jest.fn<any>()}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Check DNS Records"));
    });

    expect(mockCheckDnsRecords).toHaveBeenCalledWith("zone-1");
  });

  it("shows DKIM and MX results after check", async () => {
    mockCheckDnsRecords.mockResolvedValue({
      success: true,
      data: { dkim: true, mx: true },
    });

    render(
      <AdminStepDnsCheck
        domainName="example.com"
        cloudflareZoneId="zone-1"
        stepNumber={3}
        onVerified={jest.fn<any>()}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Check DNS Records"));
    });

    await waitFor(() => {
      expect(screen.getByText("DKIM Record")).toBeDefined();
      expect(screen.getByText("MX Record")).toBeDefined();
    });
  });

  it("shows success message when all DNS records pass", async () => {
    mockCheckDnsRecords.mockResolvedValue({
      success: true,
      data: { dkim: true, mx: true },
    });

    render(
      <AdminStepDnsCheck
        domainName="example.com"
        cloudflareZoneId="zone-1"
        stepNumber={3}
        onVerified={jest.fn<any>()}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Check DNS Records"));
    });

    await waitFor(() => {
      expect(screen.getByText(/DNS records verified/)).toBeDefined();
    });
  });

  it("calls onVerified callback when all records pass", async () => {
    mockCheckDnsRecords.mockResolvedValue({
      success: true,
      data: { dkim: true, mx: true },
    });

    const onVerified = jest.fn<any>();
    render(
      <AdminStepDnsCheck
        domainName="example.com"
        cloudflareZoneId="zone-1"
        stepNumber={3}
        onVerified={onVerified}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Check DNS Records"));
    });

    await waitFor(() => {
      expect(onVerified).toHaveBeenCalled();
    });
  });

  it("shows failure message when DKIM is missing", async () => {
    mockCheckDnsRecords.mockResolvedValue({
      success: true,
      data: { dkim: false, mx: true },
    });

    render(
      <AdminStepDnsCheck
        domainName="example.com"
        cloudflareZoneId="zone-1"
        stepNumber={3}
        onVerified={jest.fn<any>()}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Check DNS Records"));
    });

    await waitFor(() => {
      expect(screen.getByText("Missing DNS Records")).toBeDefined();
    });
  });

  it("shows toast error when DNS check fails", async () => {
    mockCheckDnsRecords.mockResolvedValue({
      success: false,
      error: "Zone not found",
    });

    render(
      <AdminStepDnsCheck
        domainName="example.com"
        cloudflareZoneId="zone-1"
        stepNumber={3}
        onVerified={jest.fn<any>()}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Check DNS Records"));
    });

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("Zone not found");
    });
  });

  it("shows Re-check button after successful check", async () => {
    mockCheckDnsRecords.mockResolvedValue({
      success: true,
      data: { dkim: true, mx: true },
    });

    render(
      <AdminStepDnsCheck
        domainName="example.com"
        cloudflareZoneId="zone-1"
        stepNumber={3}
        onVerified={jest.fn<any>()}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Check DNS Records"));
    });

    await waitFor(() => {
      expect(screen.getByText("Re-check")).toBeDefined();
    });
  });

  it("shows toast with missing records when MX fails", async () => {
    mockCheckDnsRecords.mockResolvedValue({
      success: true,
      data: { dkim: true, mx: false },
    });

    render(
      <AdminStepDnsCheck
        domainName="example.com"
        cloudflareZoneId="zone-1"
        stepNumber={3}
        onVerified={jest.fn<any>()}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Check DNS Records"));
    });

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("Missing DNS records: MX");
    });
  });
});
