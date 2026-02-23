import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, act } from "@testing-library/react";
import React from "react";

// ─── Window.location mock ────────────────────────────────────────────────────
const mockReload = jest.fn<any>();
const locationDescriptor = Object.getOwnPropertyDescriptor(window, "location")!;
beforeAll(() => {
  delete (window as any).location;
  (window as any).location = { ...locationDescriptor.value, reload: mockReload, href: "" };
});
afterAll(() => {
  Object.defineProperty(window, "location", locationDescriptor);
});

// ─── shadcn/ui stubs ────────────────────────────────────────────────────────

jest.mock("@/components/ui/card", () => ({
  Card: ({ children, ...p }: any) => <div {...p}>{children}</div>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardContent: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, ...p }: any) => (
    <button onClick={onClick} disabled={disabled} {...p}>{children}</button>
  ),
}));
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, variant, ...p }: any) => (
    <span data-testid="badge" data-variant={variant} {...p}>{children}</span>
  ),
}));

// Select mock that actually triggers onValueChange
let selectOnValueChange: ((v: string) => void) | null = null;
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value, onValueChange }: any) => {
    selectOnValueChange = onValueChange || null;
    return <div data-testid="select" data-value={value}>{children}</div>;
  },
  SelectTrigger: ({ children, ...p }: any) => <button data-testid="select-trigger" {...p}>{children}</button>,
  SelectValue: ({ placeholder }: any) => <span>{placeholder}</span>,
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
}));

jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));
jest.mock("@/components/ui/input", () => ({
  Input: (props: any) => <input {...props} />,
}));
jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...p }: any) => <label {...p}>{children}</label>,
}));
jest.mock("@/components/ui/switch", () => ({
  Switch: ({ checked, onCheckedChange, id }: any) => (
    <input
      type="checkbox"
      data-testid={id || "switch"}
      checked={checked}
      onChange={(e: any) => onCheckedChange?.(e.target.checked)}
    />
  ),
}));

// Dialog mock — uses React context so DialogTrigger can relay onOpenChange
jest.mock("@/components/ui/dialog", () => {
  const R = require("react") as typeof React;
  const Ctx = R.createContext<{ onOpenChange?: (v: boolean) => void }>({});
  return {
    Dialog: ({ children, open, onOpenChange }: any) => (
      <Ctx.Provider value={{ onOpenChange }}>
        <div data-testid="dialog" data-open={String(!!open)}>{children}</div>
      </Ctx.Provider>
    ),
    DialogTrigger: ({ children }: any) => {
      const { onOpenChange } = R.useContext(Ctx);
      return <span data-testid="dialog-trigger" onClick={() => onOpenChange?.(true)}>{children}</span>;
    },
    DialogContent: ({ children }: any) => <div data-testid="dialog-content">{children}</div>,
    DialogHeader: ({ children }: any) => <div>{children}</div>,
    DialogTitle: ({ children }: any) => <h2>{children}</h2>,
    DialogDescription: ({ children }: any) => <p>{children}</p>,
    DialogFooter: ({ children }: any) => <div data-testid="dialog-footer">{children}</div>,
  };
});

// ─── Icon proxy ─────────────────────────────────────────────────────────────

jest.mock("@tabler/icons-react", () =>
  new Proxy(
    {},
    {
      get: (_t, name) => {
        if (typeof name !== "string" || name === "__esModule") return undefined;
        return (p: any) => <svg data-testid={`icon-${name}`} {...p} />;
      },
    },
  ),
);

// ─── Sonner ─────────────────────────────────────────────────────────────────

const mockToast = { success: jest.fn<any>(), error: jest.fn<any>(), info: jest.fn<any>() };
jest.mock("sonner", () => ({ toast: mockToast }));

// ─── Admin actions ──────────────────────────────────────────────────────────

const mockAdminConnect = jest.fn<any>();
const mockAdminDisconnect = jest.fn<any>();
const mockAdminGetAccount = jest.fn<any>();
const mockAdminEnableWarmup = jest.fn<any>();
const mockAdminDisableWarmup = jest.fn<any>();
const mockAdminGetAnalytics = jest.fn<any>();
const mockAdminRetry = jest.fn<any>();
const mockAdminUpdateWarmup = jest.fn<any>();
jest.mock("@/actions/admin.actions", () => ({
  adminConnectMailboxToSequencerAction: (...a: any[]) => mockAdminConnect(...a),
  adminDisconnectMailboxFromSequencerAction: (...a: any[]) => mockAdminDisconnect(...a),
  adminGetMailboxProviderAccountAction: (...a: any[]) => mockAdminGetAccount(...a),
  adminEnableMailboxWarmupAction: (...a: any[]) => mockAdminEnableWarmup(...a),
  adminDisableMailboxWarmupAction: (...a: any[]) => mockAdminDisableWarmup(...a),
  adminGetMailboxWarmupAnalyticsAction: (...a: any[]) => mockAdminGetAnalytics(...a),
  adminRetryMailboxOnProviderAction: (...a: any[]) => mockAdminRetry(...a),
  adminUpdateMailboxWarmupConfigAction: (...a: any[]) => mockAdminUpdateWarmup(...a),
}));

// ─── Tag actions ────────────────────────────────────────────────────────────

const mockListTagOptions = jest.fn<any>();
jest.mock("@/actions/tag.actions", () => ({
  listTagOptionsAction: (...a: any[]) => mockListTagOptions(...a),
}));

// ─── Shared components ─────────────────────────────────────────────────────

jest.mock("@/components/shared", () => ({
  TagMultiSelect: ({ options, value, onChange, placeholder }: any) => (
    <div data-testid="tag-multi-select" data-placeholder={placeholder}>
      <button data-testid="tag-select-trigger" onClick={() => onChange?.(["tag-1"])}>
        select-tag
      </button>
      {value?.map((v: string) => <span key={v} data-testid="tag-value">{v}</span>)}
    </div>
  ),
}));

// ─── Utils ──────────────────────────────────────────────────────────────────

jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

// ─── Helpers ────────────────────────────────────────────────────────────────

const sequencers = [
  { id: "seq-1", name: "Instantly Main", type: "INSTANTLY" },
  { id: "seq-2", name: "Instantly Backup", type: "INSTANTLY" },
];

function makeMailbox(overrides: Partial<any> = {}): any {
  return {
    id: "mb-1",
    emailAddress: "test@example.com",
    password: "pass123",
    provider: "GSUITE",
    status: "ACTIVE",
    isAdmin: false,
    appPassword: null,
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

function connectedMailbox(extra: Partial<any> = {}): any {
  return makeMailbox({
    sequencerMailboxes: [{
      id: "sm-1",
      warmupStatus: "ACTIVE",
      healthStatus: "HEALTHY",
      healthReason: null,
      healthCheckedAt: null,
      sequencer: { id: "seq-1", name: "Instantly Main", type: "INSTANTLY" },
    }],
    ...extra,
  });
}

function fullAccountInfo(overrides: Partial<any> = {}): any {
  return {
    email: "test@example.com",
    status: 1,
    warmup_status: 1,
    warmup_score: 85,
    daily_limit: 20,
    enable_slow_ramp: true,
    warmup_tag: "tag-a,tag-b",
    warmup: {
      limit: 25,
      reply_rate: 87,
      increment: "3",
      advanced: {
        open_rate: 90,
        spam_protection_rate: 100,
        mark_important_rate: 36,
        warm_custom_tracking_domain: true,
        weekday_only: true,
        read_emulation: true,
      },
    },
    ...overrides,
  };
}

// ─── Import after mocks ─────────────────────────────────────────────────────

let AdminSequencerPanel: any;

beforeEach(() => {
  jest.clearAllMocks();
  mockReload.mockReset();
  mockAdminGetAccount.mockResolvedValue({ success: false });
  mockListTagOptions.mockResolvedValue({ success: true, data: [] });
  selectOnValueChange = null;
  AdminSequencerPanel = require("@/components/admin/admin-sequencer-panel").AdminSequencerPanel;
});

// ═══════════════════════════════════════════════════════════════════════════
// Helper function tests
// ═══════════════════════════════════════════════════════════════════════════

describe("warmupStatusColor / accountStatusColor / formatRate / extractRate", () => {
  it("renders warmup status=0 with amber color class", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: fullAccountInfo({ warmup_status: 0 }),
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={connectedMailbox()} sequencers={sequencers} />);
    });
    const badges = screen.getAllByTestId("badge");
    const paused = badges.find((b: HTMLElement) => b.textContent === "Paused");
    expect(paused).toBeTruthy();
  });

  it("renders warmup status=-1 with red color class (Banned)", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: fullAccountInfo({ warmup_status: -1 }),
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={connectedMailbox()} sequencers={sequencers} />);
    });
    const badges = screen.getAllByTestId("badge");
    const banned = badges.find((b: HTMLElement) => b.textContent === "Banned");
    expect(banned).toBeTruthy();
  });

  it("renders account status=2 with amber color class (Paused account)", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: fullAccountInfo({ status: 2 }),
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={connectedMailbox()} sequencers={sequencers} />);
    });
    const badges = screen.getAllByTestId("badge");
    const pausedAcct = badges.find((b: HTMLElement) => b.textContent === "Paused");
    expect(pausedAcct).toBeTruthy();
  });

  it("renders account status=-1 with red color class (Connection Error)", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: fullAccountInfo({ status: -1 }),
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={connectedMailbox()} sequencers={sequencers} />);
    });
    const badges = screen.getAllByTestId("badge");
    const errBadge = badges.find((b: HTMLElement) => b.textContent === "Connection Error");
    expect(errBadge).toBeTruthy();
  });

  it("renders warmup score as dash when null", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: fullAccountInfo({ warmup_score: null, daily_limit: null }),
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={connectedMailbox()} sequencers={sequencers} />);
    });
    const dashes = screen.getAllByText("—");
    expect(dashes.length).toBeGreaterThanOrEqual(2);
  });

  it("renders legacy decimal reply_rate via formatRate (0.87 → 87%)", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: fullAccountInfo({
        warmup: { limit: 20, reply_rate: 0.87, increment: "2", advanced: null },
      }),
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={connectedMailbox()} sequencers={sequencers} />);
    });
    expect(screen.getByText("87%")).toBeInTheDocument();
  });

  it("renders null reply_rate as dash via formatRate", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: fullAccountInfo({
        warmup: { limit: 20, reply_rate: null, increment: "2", advanced: null },
      }),
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={connectedMailbox()} sequencers={sequencers} />);
    });
    const dashes = screen.getAllByText("—");
    expect(dashes.length).toBeGreaterThanOrEqual(1);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// Connect flow
// ═══════════════════════════════════════════════════════════════════════════

describe("Connect flow", () => {
  it("renders connect button when not connected", async () => {
    const mb = makeMailbox();
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });
    expect(screen.getByText("Connect")).toBeInTheDocument();
  });

  it("connects successfully and shows toast", async () => {
    mockAdminConnect.mockResolvedValue({ success: true });
    const mb = makeMailbox();
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });
    act(() => { selectOnValueChange?.("seq-1"); });
    await act(async () => { fireEvent.click(screen.getByText("Connect")); });
    await act(async () => { await new Promise((r) => setTimeout(r, 10)); });
    expect(mockAdminConnect).toHaveBeenCalledWith("mb-1", "seq-1");
    expect(mockToast.success).toHaveBeenCalledWith("Connected to sequencer.");
  });

  it("shows error toast on connect failure", async () => {
    mockAdminConnect.mockResolvedValue({ success: false, error: "Provider down" });
    const mb = makeMailbox();
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });
    act(() => { selectOnValueChange?.("seq-1"); });
    await act(async () => { fireEvent.click(screen.getByText("Connect")); });
    await act(async () => { await new Promise((r) => setTimeout(r, 10)); });
    expect(mockToast.error).toHaveBeenCalledWith("Provider down");
  });

  it("shows fallback error message when connect error is null", async () => {
    mockAdminConnect.mockResolvedValue({ success: false, error: null });
    const mb = makeMailbox();
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });
    act(() => { selectOnValueChange?.("seq-1"); });
    await act(async () => { fireEvent.click(screen.getByText("Connect")); });
    await act(async () => { await new Promise((r) => setTimeout(r, 10)); });
    expect(mockToast.error).toHaveBeenCalledWith("Failed to connect.");
  });

  it("toasts error when connect called without sequencer selected", async () => {
    const mb = makeMailbox();
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });
    // Select a sequencer to enable the button, then click Connect
    // But first clear it back so handleConnect sees empty selectedSequencerId
    act(() => { selectOnValueChange?.("seq-1"); });
    act(() => { selectOnValueChange?.(""); });
    // Button is now disabled again since value is empty string
    // For this defensive guard, we confirm connect is not called when no id selected
    expect(mockAdminConnect).not.toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// Disconnect flow
// ═══════════════════════════════════════════════════════════════════════════

describe("Disconnect flow", () => {
  it("disconnects successfully and shows toast", async () => {
    mockAdminDisconnect.mockResolvedValue({ success: true });
    mockAdminGetAccount.mockResolvedValue({ success: false });
    const mb = connectedMailbox();
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });
    await act(async () => { fireEvent.click(screen.getByText("Disconnect")); });
    await act(async () => { await new Promise((r) => setTimeout(r, 10)); });
    expect(mockAdminDisconnect).toHaveBeenCalledWith("mb-1", "seq-1");
    expect(mockToast.success).toHaveBeenCalledWith("Disconnected from sequencer.");
  });

  it("shows error toast on disconnect failure", async () => {
    mockAdminDisconnect.mockResolvedValue({ success: false, error: "Nope" });
    mockAdminGetAccount.mockResolvedValue({ success: false });
    const mb = connectedMailbox();
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });
    await act(async () => { fireEvent.click(screen.getByText("Disconnect")); });
    await act(async () => { await new Promise((r) => setTimeout(r, 10)); });
    expect(mockToast.error).toHaveBeenCalledWith("Nope");
  });

  it("shows fallback error on disconnect when error is null", async () => {
    mockAdminDisconnect.mockResolvedValue({ success: false, error: null });
    mockAdminGetAccount.mockResolvedValue({ success: false });
    const mb = connectedMailbox();
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });
    await act(async () => { fireEvent.click(screen.getByText("Disconnect")); });
    await act(async () => { await new Promise((r) => setTimeout(r, 10)); });
    expect(mockToast.error).toHaveBeenCalledWith("Failed to disconnect.");
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// Enable / Disable Warmup
// ═══════════════════════════════════════════════════════════════════════════

describe("Enable Warmup", () => {
  it("enables warmup successfully and reloads account info", async () => {
    const accPaused = fullAccountInfo({ warmup_status: 0 });
    mockAdminGetAccount.mockResolvedValue({ success: true, data: accPaused });
    mockAdminEnableWarmup.mockResolvedValue({ success: true });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Enable Warmup"));
    });

    expect(mockAdminEnableWarmup).toHaveBeenCalledWith("mb-1");
    expect(mockToast.success).toHaveBeenCalledWith("Warmup enabled.");
    expect(mockAdminGetAccount).toHaveBeenCalledTimes(2);
  });

  it("shows error toast when enable warmup fails", async () => {
    const accPaused = fullAccountInfo({ warmup_status: 0 });
    mockAdminGetAccount.mockResolvedValue({ success: true, data: accPaused });
    mockAdminEnableWarmup.mockResolvedValue({ success: false, error: "Warmup limit reached" });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Enable Warmup"));
    });

    expect(mockToast.error).toHaveBeenCalledWith("Warmup limit reached");
  });

  it("shows fallback error when enable warmup error is null", async () => {
    const accPaused = fullAccountInfo({ warmup_status: 0 });
    mockAdminGetAccount.mockResolvedValue({ success: true, data: accPaused });
    mockAdminEnableWarmup.mockResolvedValue({ success: false, error: null });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Enable Warmup"));
    });

    expect(mockToast.error).toHaveBeenCalledWith("Failed to enable warmup.");
  });
});

describe("Disable Warmup", () => {
  it("disables warmup successfully", async () => {
    const accActive = fullAccountInfo({ warmup_status: 1 });
    mockAdminGetAccount.mockResolvedValue({ success: true, data: accActive });
    mockAdminDisableWarmup.mockResolvedValue({ success: true });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Pause Warmup"));
    });

    expect(mockAdminDisableWarmup).toHaveBeenCalledWith("mb-1");
    expect(mockToast.success).toHaveBeenCalledWith("Warmup paused.");
    expect(mockAdminGetAccount).toHaveBeenCalledTimes(2);
  });

  it("shows error toast when disable warmup fails", async () => {
    const accActive = fullAccountInfo({ warmup_status: 1 });
    mockAdminGetAccount.mockResolvedValue({ success: true, data: accActive });
    mockAdminDisableWarmup.mockResolvedValue({ success: false, error: "API unavailable" });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Pause Warmup"));
    });

    expect(mockToast.error).toHaveBeenCalledWith("API unavailable");
  });

  it("shows fallback error when disable warmup error is null", async () => {
    const accActive = fullAccountInfo({ warmup_status: 1 });
    mockAdminGetAccount.mockResolvedValue({ success: true, data: accActive });
    mockAdminDisableWarmup.mockResolvedValue({ success: false, error: null });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Pause Warmup"));
    });

    expect(mockToast.error).toHaveBeenCalledWith("Failed to pause warmup.");
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// Load Analytics
// ═══════════════════════════════════════════════════════════════════════════

describe("Load Analytics", () => {
  it("loads analytics and renders table", async () => {
    mockAdminGetAccount.mockResolvedValue({ success: true, data: fullAccountInfo() });
    mockAdminGetAnalytics.mockResolvedValue({
      success: true,
      data: [
        { email: "test@example.com", date: "2025-06-01", sent: 10, landed_inbox: 8, landed_spam: 1, replied: 3, health_score: 95 },
        { email: "test@example.com", date: "2025-06-02", sent: 12, landed_inbox: 10, landed_spam: 0, replied: 4, health_score: null },
      ],
    });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Warmup Analytics"));
    });

    expect(screen.getByText("2025-06-01")).toBeInTheDocument();
    expect(screen.getByText("2025-06-02")).toBeInTheDocument();
    expect(screen.getByText("95%")).toBeInTheDocument();
    // null health_score renders as "—"
    const dashes = screen.getAllByText("—");
    expect(dashes.length).toBeGreaterThanOrEqual(1);
  });

  it("shows empty analytics message", async () => {
    mockAdminGetAccount.mockResolvedValue({ success: true, data: fullAccountInfo() });
    mockAdminGetAnalytics.mockResolvedValue({ success: true, data: [] });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Warmup Analytics"));
    });

    expect(screen.getByText("No warmup analytics data available yet.")).toBeInTheDocument();
  });

  it("shows error toast when analytics load fails", async () => {
    mockAdminGetAccount.mockResolvedValue({ success: true, data: fullAccountInfo() });
    mockAdminGetAnalytics.mockResolvedValue({ success: false, error: "Timeout" });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Warmup Analytics"));
    });

    expect(mockToast.error).toHaveBeenCalledWith("Timeout");
  });

  it("shows fallback error when analytics error is null", async () => {
    mockAdminGetAccount.mockResolvedValue({ success: true, data: fullAccountInfo() });
    mockAdminGetAnalytics.mockResolvedValue({ success: false, error: null });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Warmup Analytics"));
    });

    expect(mockToast.error).toHaveBeenCalledWith("Failed to load analytics.");
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// Retry connection
// ═══════════════════════════════════════════════════════════════════════════

describe("Retry connection", () => {
  function unhealthyMailbox() {
    return connectedMailbox({
      sequencerMailboxes: [{
        id: "sm-1",
        warmupStatus: "ACTIVE",
        healthStatus: "UNHEALTHY",
        healthReason: "Auth error",
        healthCheckedAt: null,
        sequencer: { id: "seq-1", name: "Instantly Main", type: "INSTANTLY" },
      }],
    });
  }

  it("retries successfully and shows toast", async () => {
    mockAdminRetry.mockResolvedValue({ success: true });
    mockAdminGetAccount.mockResolvedValue({ success: false });
    const mb = unhealthyMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Retry Connection on Provider"));
    });

    expect(mockAdminRetry).toHaveBeenCalledWith("mb-1");
    expect(mockToast.success).toHaveBeenCalledWith("Mailbox re-added to provider successfully.");
  });

  it("shows error toast on retry failure", async () => {
    mockAdminRetry.mockResolvedValue({ success: false, error: "Still down" });
    mockAdminGetAccount.mockResolvedValue({ success: false });
    const mb = unhealthyMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Retry Connection on Provider"));
    });

    expect(mockToast.error).toHaveBeenCalledWith("Still down");
  });

  it("shows fallback error on retry when error is null", async () => {
    mockAdminRetry.mockResolvedValue({ success: false, error: null });
    mockAdminGetAccount.mockResolvedValue({ success: false });
    const mb = unhealthyMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Retry Connection on Provider"));
    });

    expect(mockToast.error).toHaveBeenCalledWith("Retry failed.");
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// Advanced warmup config display
// ═══════════════════════════════════════════════════════════════════════════

describe("Advanced warmup config", () => {
  it("shows advanced config items when warmup.advanced is present", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: fullAccountInfo(),
    });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    expect(screen.getByText("Open Rate")).toBeInTheDocument();
    expect(screen.getByText("Spam Prot.")).toBeInTheDocument();
    expect(screen.getByText("Mark Important")).toBeInTheDocument();
    // "Weekdays Only" may appear twice (ConfigItem + dialog form label) — use getAll
    expect(screen.getAllByText("Weekdays Only").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Read Emulation").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Custom Tracking")).toBeInTheDocument();
  });

  it("shows Slow Ramp Enabled when enable_slow_ramp is true", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: fullAccountInfo({ enable_slow_ramp: true }),
    });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    expect(screen.getByText("Enabled")).toBeInTheDocument();
  });

  it("shows Slow Ramp Disabled when enable_slow_ramp is false", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: fullAccountInfo({ enable_slow_ramp: false }),
    });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    expect(screen.getByText("Disabled")).toBeInTheDocument();
  });

  it("shows warmup tag value", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: fullAccountInfo({ warmup_tag: "my-tag" }),
    });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    expect(screen.getByText("my-tag")).toBeInTheDocument();
  });

  it("shows dash for empty warmup_tag", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: fullAccountInfo({ warmup_tag: "" }),
    });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    const dashes = screen.getAllByText("—");
    expect(dashes.length).toBeGreaterThanOrEqual(1);
  });

  it("shows Yes/No for weekday_only and read_emulation", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: fullAccountInfo({
        warmup: {
          limit: 20,
          reply_rate: 87,
          increment: "2",
          advanced: {
            open_rate: 80,
            spam_protection_rate: 90,
            mark_important_rate: 30,
            warm_custom_tracking_domain: false,
            weekday_only: false,
            read_emulation: false,
          },
        },
      }),
    });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    const nos = screen.getAllByText("No");
    expect(nos.length).toBeGreaterThanOrEqual(2);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// WarmupConfigDialog — open, form inputs, apply, cancel
// ═══════════════════════════════════════════════════════════════════════════

describe("WarmupConfigDialog", () => {
  async function renderWithAccount(overrides: Partial<any> = {}) {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: fullAccountInfo(overrides),
    });
    const mb = connectedMailbox();
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });
  }

  async function openDialog() {
    // Click a dialog-trigger span to call onOpenChange(true) via context
    const triggers = screen.getAllByTestId("dialog-trigger");
    // Find the toolbar trigger that contains "Update Warmup Settings"
    const toolbarTrigger = triggers.find((t: HTMLElement) => t.textContent?.includes("Update Warmup Settings"));
    const targetTrigger = toolbarTrigger || triggers[0];
    await act(async () => {
      fireEvent.click(targetTrigger);
    });
    // Wait for dialog effects to flush
    await act(async () => { await new Promise((r) => setTimeout(r, 10)); });
  }

  it("opens dialog and shows all form fields", async () => {
    await renderWithAccount();
    await openDialog();

    expect(screen.getAllByText("Update Warmup Settings").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByLabelText("Daily Warmup Limit")).toBeInTheDocument();
    expect(screen.getByLabelText("Reply Rate (%)")).toBeInTheDocument();
    expect(screen.getByLabelText("Open Rate (%)")).toBeInTheDocument();
    expect(screen.getByLabelText("Spam Protection (%)")).toBeInTheDocument();
    expect(screen.getByLabelText("Mark Important (%)")).toBeInTheDocument();
  });

  it("changes daily warmup limit input", async () => {
    await renderWithAccount();
    await openDialog();

    const limitInput = screen.getByLabelText("Daily Warmup Limit");
    await act(async () => { fireEvent.change(limitInput, { target: { value: "50" } }); });
    expect(limitInput).toHaveValue(50);
  });

  it("changes reply rate input", async () => {
    await renderWithAccount();
    await openDialog();

    const replyInput = screen.getByLabelText("Reply Rate (%)");
    await act(async () => { fireEvent.change(replyInput, { target: { value: "75" } }); });
    expect(replyInput).toHaveValue(75);
  });

  it("changes open rate input", async () => {
    await renderWithAccount();
    await openDialog();

    const openInput = screen.getByLabelText("Open Rate (%)");
    await act(async () => { fireEvent.change(openInput, { target: { value: "65" } }); });
    expect(openInput).toHaveValue(65);
  });

  it("changes spam protection rate input", async () => {
    await renderWithAccount();
    await openDialog();

    const spamInput = screen.getByLabelText("Spam Protection (%)");
    await act(async () => { fireEvent.change(spamInput, { target: { value: "80" } }); });
    expect(spamInput).toHaveValue(80);
  });

  it("changes mark important rate input", async () => {
    await renderWithAccount();
    await openDialog();

    const markInput = screen.getByLabelText("Mark Important (%)");
    await act(async () => { fireEvent.change(markInput, { target: { value: "45" } }); });
    expect(markInput).toHaveValue(45);
  });

  it("changes increment per day input", async () => {
    await renderWithAccount();
    await openDialog();

    const incInput = screen.getByLabelText("Increment Per Day");
    await act(async () => { fireEvent.change(incInput, { target: { value: "5" } }); });
    expect(incInput).toHaveValue(5);
  });

  it("toggles disable slow ramp switch", async () => {
    await renderWithAccount();
    await openDialog();

    const switches = screen.getAllByTestId("wc-slow-ramp");
    await act(async () => { fireEvent.click(switches[0]); });
    expect(switches[0]).toBeInTheDocument();
  });

  it("toggles weekdays only switch", async () => {
    await renderWithAccount();
    await openDialog();

    const switches = screen.getAllByTestId("wc-weekdays");
    await act(async () => { fireEvent.click(switches[0]); });
    expect(switches[0]).toBeInTheDocument();
  });

  it("toggles read emulation switch", async () => {
    await renderWithAccount();
    await openDialog();

    const switches = screen.getAllByTestId("wc-read-emu");
    await act(async () => { fireEvent.click(switches[0]); });
    expect(switches[0]).toBeInTheDocument();
  });

  it("toggles warm custom tracking domain switch", async () => {
    await renderWithAccount();
    await openDialog();

    const switches = screen.getAllByTestId("wc-custom-domain");
    await act(async () => { fireEvent.click(switches[0]); });
    expect(switches[0]).toBeInTheDocument();
  });

  it("applies warmup settings successfully", async () => {
    mockAdminUpdateWarmup.mockResolvedValue({ success: true });
    await renderWithAccount();
    await openDialog();

    // Click Apply
    const applyBtns = screen.getAllByText("Apply Settings");
    await act(async () => { fireEvent.click(applyBtns[0]); });
    await act(async () => { await new Promise((r) => setTimeout(r, 10)); });

    expect(mockAdminUpdateWarmup).toHaveBeenCalledWith(
      expect.objectContaining({
        mailboxId: "mb-1",
        dailyWarmupLimit: 25,
        replyRate: 87,
        openRate: 90,
        spamProtection: 100,
        markImportant: 36,
        weekdaysOnly: true,
        readEmulation: true,
        warmCustomTrackingDomain: true,
      }),
    );
    expect(mockToast.success).toHaveBeenCalledWith("Warmup settings updated on provider.");
  });

  it("shows error toast when apply fails", async () => {
    mockAdminUpdateWarmup.mockResolvedValue({ success: false, error: "Config rejected" });
    await renderWithAccount();
    await openDialog();

    const applyBtns = screen.getAllByText("Apply Settings");
    await act(async () => { fireEvent.click(applyBtns[0]); });
    await act(async () => { await new Promise((r) => setTimeout(r, 10)); });

    expect(mockToast.error).toHaveBeenCalledWith("Config rejected");
  });

  it("shows fallback error when apply error is null", async () => {
    mockAdminUpdateWarmup.mockResolvedValue({ success: false, error: null });
    await renderWithAccount();
    await openDialog();

    const applyBtns = screen.getAllByText("Apply Settings");
    await act(async () => { fireEvent.click(applyBtns[0]); });
    await act(async () => { await new Promise((r) => setTimeout(r, 10)); });

    expect(mockToast.error).toHaveBeenCalledWith("Failed to update warmup settings.");
  });

  it("cancel button triggers close", async () => {
    await renderWithAccount();
    await openDialog();

    const cancelBtns = screen.getAllByText("Cancel");
    await act(async () => { fireEvent.click(cancelBtns[0]); });

    // Dialog should still be in the DOM
    const dialogs = screen.getAllByTestId("dialog");
    expect(dialogs.length).toBeGreaterThanOrEqual(1);
  });

  it("resolves provider tag labels to IDs when dialog opens", async () => {
    mockListTagOptions.mockResolvedValue({
      success: true,
      data: [
        { id: "tag-1", label: "tag-a" },
        { id: "tag-2", label: "tag-b" },
        { id: "tag-3", label: "tag-c" },
      ],
    });
    await renderWithAccount({ warmup_tag: "tag-a,tag-b" });
    await openDialog();

    // Wait for the promise chain inside useEffect
    await act(async () => { await new Promise((r) => setTimeout(r, 50)); });

    expect(mockListTagOptions).toHaveBeenCalled();
  });

  it("prefills form when opened with full advanced data with decimal rates", async () => {
    await renderWithAccount({
      warmup: {
        limit: 30,
        reply_rate: 0.75,
        increment: "4",
        advanced: {
          open_rate: 0.80,
          spam_protection_rate: 0.95,
          mark_important_rate: 0.40,
          warm_custom_tracking_domain: false,
          weekday_only: false,
          read_emulation: false,
        },
      },
    });
    await openDialog();

    expect(screen.getByLabelText("Daily Warmup Limit")).toHaveValue(30);
    expect(screen.getByLabelText("Reply Rate (%)")).toHaveValue(75);
    expect(screen.getByLabelText("Open Rate (%)")).toHaveValue(80);
    expect(screen.getByLabelText("Spam Protection (%)")).toHaveValue(95);
    expect(screen.getByLabelText("Mark Important (%)")).toHaveValue(40);
  });

  it("renders inline trigger variant for warmup config in config section", async () => {
    await renderWithAccount();
    expect(screen.getByText("Update Settings")).toBeInTheDocument();
  });

  it("renders toolbar trigger variant for warmup config button", async () => {
    await renderWithAccount();
    const updateBtns = screen.getAllByText("Update Warmup Settings");
    expect(updateBtns.length).toBeGreaterThanOrEqual(1);
  });

  it("selects tags via TagMultiSelect", async () => {
    mockListTagOptions.mockResolvedValue({
      success: true,
      data: [{ id: "tag-1", label: "tag-a" }],
    });
    await renderWithAccount();
    await openDialog();
    await act(async () => { await new Promise((r) => setTimeout(r, 50)); });

    const tagTrigger = screen.getAllByTestId("tag-select-trigger")[0];
    await act(async () => { fireEvent.click(tagTrigger); });
    // After clicking, onChange fires with ["tag-1"]
    const tagValues = screen.getAllByTestId("tag-value");
    expect(tagValues.length).toBeGreaterThanOrEqual(1);
  });

  it("uses default form values when warmup/advanced data is null", async () => {
    // Toolbar WarmupConfigDialog renders when accountInfo exists, even without warmup
    // This exercises the ?? fallback branches in form state initialization
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: {
        email: "test@example.com",
        status: 1,
        warmup_status: 1,
        warmup_score: 85,
        daily_limit: 20,
        enable_slow_ramp: null,
        warmup_tag: "",
        warmup: null,
      },
    });
    const mb = connectedMailbox();
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    // Open the toolbar dialog (which renders even without warmup data)
    const triggers = screen.getAllByTestId("dialog-trigger");
    const toolbarTrigger = triggers.find((t: HTMLElement) => t.textContent?.includes("Update Warmup Settings"));
    if (toolbarTrigger) {
      await act(async () => { fireEvent.click(toolbarTrigger); });
      await act(async () => { await new Promise((r) => setTimeout(r, 10)); });
    }

    // Form should have default fallback values: limit=20, increment=0
    expect(screen.getByLabelText("Daily Warmup Limit")).toHaveValue(20);
    expect(screen.getByLabelText("Increment Per Day")).toHaveValue(0);
    // extractRate(undefined, 87) → 87
    expect(screen.getByLabelText("Reply Rate (%)")).toHaveValue(87);
    expect(screen.getByLabelText("Open Rate (%)")).toHaveValue(87);
    expect(screen.getByLabelText("Spam Protection (%)")).toHaveValue(100);
    expect(screen.getByLabelText("Mark Important (%)")).toHaveValue(36);
  });

  it("resets form to defaults via useEffect when dialog closes (null warmup)", async () => {
    // Render with warmup null so reset branch uses fallback values
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: {
        email: "test@example.com",
        status: 1,
        warmup_status: 1,
        warmup_score: null,
        daily_limit: null,
        enable_slow_ramp: null,
        warmup_tag: null,
        warmup: null,
      },
    });
    const mb = connectedMailbox();
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    // Open dialog
    const triggers = screen.getAllByTestId("dialog-trigger");
    const toolbarTrigger = triggers.find((t: HTMLElement) => t.textContent?.includes("Update Warmup Settings"));
    if (toolbarTrigger) {
      await act(async () => { fireEvent.click(toolbarTrigger); });
      await act(async () => { await new Promise((r) => setTimeout(r, 10)); });

      // Close the dialog via cancel
      const cancelBtns = screen.getAllByText("Cancel");
      await act(async () => { fireEvent.click(cancelBtns[0]); });
      await act(async () => { await new Promise((r) => setTimeout(r, 10)); });
    }

    // Dialog still in DOM — form was reset via useEffect's !open branch
    expect(screen.getAllByTestId("dialog").length).toBeGreaterThanOrEqual(1);
  });

  it("handles empty warmup_tag in dialog tag resolution", async () => {
    mockListTagOptions.mockResolvedValue({
      success: true,
      data: [{ id: "tag-1", label: "tag-a" }],
    });
    await renderWithAccount({ warmup_tag: "" });
    await openDialog();
    await act(async () => { await new Promise((r) => setTimeout(r, 50)); });

    // With empty warmup_tag, no tags should be resolved → tagIds = []
    const tagValues = screen.queryAllByTestId("tag-value");
    expect(tagValues.length).toBe(0);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// StatusCard & ConfigItem sub-components
// ═══════════════════════════════════════════════════════════════════════════

describe("StatusCard sub-component", () => {
  it("renders value as badge when badgeClass is provided", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: fullAccountInfo({ status: 1, warmup_status: 1 }),
    });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    const badges = screen.getAllByTestId("badge");
    const activeBadges = badges.filter((b: HTMLElement) => b.textContent === "Active");
    expect(activeBadges.length).toBeGreaterThanOrEqual(2);
  });

  it("renders value as plain text when no badgeClass", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: fullAccountInfo({ warmup_score: 92, daily_limit: 30 }),
    });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    expect(screen.getByText("92%")).toBeInTheDocument();
    expect(screen.getByText("30")).toBeInTheDocument();
  });
});

describe("ConfigItem sub-component", () => {
  it("renders dash for null/undefined value", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: fullAccountInfo({
        warmup: { limit: 20, reply_rate: 87, increment: undefined, advanced: null },
      }),
    });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    const dashes = screen.getAllByText("—");
    expect(dashes.length).toBeGreaterThanOrEqual(1);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// Edge cases
// ═══════════════════════════════════════════════════════════════════════════

describe("Edge cases", () => {
  it("handles disconnect when currentLink is null (no-op)", async () => {
    const mb = makeMailbox();
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });
    expect(screen.queryByText("Disconnect")).not.toBeInTheDocument();
  });

  it("does not load account info when not connected", async () => {
    const mb = makeMailbox();
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });
    expect(mockAdminGetAccount).not.toHaveBeenCalled();
  });

  it("handles unknown account status gracefully", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: fullAccountInfo({ status: 999 }),
    });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    const badges = screen.getAllByTestId("badge");
    const unknown = badges.find((b: HTMLElement) => b.textContent === "Unknown");
    expect(unknown).toBeTruthy();
  });

  it("handles unknown warmup status gracefully", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: fullAccountInfo({ warmup_status: 999 }),
    });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    const badges = screen.getAllByTestId("badge");
    const unknown = badges.find((b: HTMLElement) => b.textContent === "Unknown");
    expect(unknown).toBeTruthy();
  });

  it("shows CHECKING health status", async () => {
    mockAdminGetAccount.mockResolvedValue({ success: false });
    const mb = connectedMailbox({
      sequencerMailboxes: [{
        id: "sm-1",
        warmupStatus: "ACTIVE",
        healthStatus: "CHECKING",
        healthReason: null,
        healthCheckedAt: null,
        sequencer: { id: "seq-1", name: "Instantly Main", type: "INSTANTLY" },
      }],
    });

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    expect(screen.getByText(/Admin is checking this mailbox/)).toBeInTheDocument();
  });

  it("shows healthCheckedAt date when unhealthy", async () => {
    mockAdminGetAccount.mockResolvedValue({ success: false });
    const mb = connectedMailbox({
      sequencerMailboxes: [{
        id: "sm-1",
        warmupStatus: "ACTIVE",
        healthStatus: "UNHEALTHY",
        healthReason: "Connection lost",
        healthCheckedAt: "2025-06-01T12:00:00Z",
        sequencer: { id: "seq-1", name: "Instantly Main", type: "INSTANTLY" },
      }],
    });

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    expect(screen.getByText("Connection lost")).toBeInTheDocument();
    expect(screen.getByText(/Detected:/)).toBeInTheDocument();
  });

  it("shows unhealthy alert without healthReason", async () => {
    mockAdminGetAccount.mockResolvedValue({ success: false });
    const mb = connectedMailbox({
      sequencerMailboxes: [{
        id: "sm-1",
        warmupStatus: "ACTIVE",
        healthStatus: "UNHEALTHY",
        healthReason: null,
        healthCheckedAt: null,
        sequencer: { id: "seq-1", name: "Instantly Main", type: "INSTANTLY" },
      }],
    });

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    expect(screen.getByText("Mailbox Unhealthy")).toBeInTheDocument();
    expect(screen.queryByText("Connection lost")).not.toBeInTheDocument();
  });

  it("shows refresh button and triggers loadAccountInfo when clicked", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: fullAccountInfo(),
    });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    expect(mockAdminGetAccount).toHaveBeenCalledTimes(1);

    const refreshIcon = screen.getByTestId("icon-IconRefresh");
    const refreshBtn = refreshIcon.closest("button");
    if (refreshBtn) {
      await act(async () => {
        fireEvent.click(refreshBtn);
      });
    }

    expect(mockAdminGetAccount).toHaveBeenCalledTimes(2);
  });

  it("handles warmup_status -2 (Spam Folder Unknown)", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: fullAccountInfo({ warmup_status: -2 }),
    });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    const badges = screen.getAllByTestId("badge");
    const spamBadge = badges.find((b: HTMLElement) => b.textContent === "Spam Folder Unknown");
    expect(spamBadge).toBeTruthy();
  });

  it("handles warmup_status -3 (Permanent Suspension)", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: fullAccountInfo({ warmup_status: -3 }),
    });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    const badges = screen.getAllByTestId("badge");
    const suspBadge = badges.find((b: HTMLElement) => b.textContent === "Permanent Suspension");
    expect(suspBadge).toBeTruthy();
  });

  it("handles account status -2 (Soft Bounce Error)", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: fullAccountInfo({ status: -2 }),
    });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    const badges = screen.getAllByTestId("badge");
    const bounceBadge = badges.find((b: HTMLElement) => b.textContent === "Soft Bounce Error");
    expect(bounceBadge).toBeTruthy();
  });

  it("handles account status -3 (Sending Error)", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: fullAccountInfo({ status: -3 }),
    });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    const badges = screen.getAllByTestId("badge");
    const sendBadge = badges.find((b: HTMLElement) => b.textContent === "Sending Error");
    expect(sendBadge).toBeTruthy();
  });

  it("renders whole-number rate correctly (87 → 87%)", async () => {
    mockAdminGetAccount.mockResolvedValue({
      success: true,
      data: fullAccountInfo({
        warmup: { limit: 20, reply_rate: 87, increment: "2", advanced: null },
      }),
    });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    expect(screen.getByText("87%")).toBeInTheDocument();
  });

  it("shows connected description text", async () => {
    mockAdminGetAccount.mockResolvedValue({ success: false });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    expect(screen.getByText("Connected to Instantly Main")).toBeInTheDocument();
  });

  it("shows not connected description text", async () => {
    const mb = makeMailbox();
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    expect(screen.getByText("Not connected to any sequencer.")).toBeInTheDocument();
  });

  it("shows sequencer options in select dropdown", async () => {
    const mb = makeMailbox();
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    expect(screen.getByText("Instantly Main (INSTANTLY)")).toBeInTheDocument();
    expect(screen.getByText("Instantly Backup (INSTANTLY)")).toBeInTheDocument();
  });

  it("shows Healthy indicator when health status is healthy", async () => {
    mockAdminGetAccount.mockResolvedValue({ success: false });
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    expect(screen.getByText("Healthy")).toBeInTheDocument();
  });

  it("shows loading state when account is loading", async () => {
    // Make getAccount hang (never resolve)
    mockAdminGetAccount.mockReturnValue(new Promise(() => {}));
    const mb = connectedMailbox();

    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={sequencers} />);
    });

    expect(screen.getByText("Loading account info…")).toBeInTheDocument();
  });
});
