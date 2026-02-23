/**
 * Admin wave-2 coverage tests.
 *
 * Targets specific uncovered branches in:
 *  - AdminPageClient (debounce, filters, toggle admin)
 *  - AdminSequencerPanel (connected vs not, healthCheckedAt, disconnect)
 *  - AdminStepTotp (extractSecret, save error, QR decode error)
 *  - AdminTrashClient (restore error, hard-delete error, deletedAt)
 *  - AdminConnectionTestCard (null results, ConnectionResultRow states)
 *  - AdminConfirmDialog (confirm error fallback)
 *  - AdminStepVerify (config?.imapHost display)
 *  - AdminQuickActivate (sequencer auto-select vs multiple)
 *  - AdminCredentialsCard (QR decode error in TotpSection)
 */
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import React from "react";

// ── Navigation ────────────────────────────────────────────────
const mockPush = jest.fn<any>();
const mockRefresh = jest.fn<any>();
const mockReplace = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh, push: mockPush, replace: mockReplace }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/admin/mailboxes",
}));

// ── UI mocks ──────────────────────────────────────────────────
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...p }: any) => <span data-testid="badge" {...p}>{children}</span>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, ...p }: any) => (
    <button onClick={onClick} disabled={disabled} {...p}>{children}</button>
  ),
}));
jest.mock("@/components/ui/card", () => ({
  Card: ({ children, ...p }: any) => <div data-testid="card" {...p}>{children}</div>,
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
  Label: ({ children, ...p }: any) => <label {...p}>{children}</label>,
}));
jest.mock("@/components/ui/textarea", () => ({
  Textarea: (props: any) => <textarea {...props} />,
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
  AlertDialogAction: ({ children, onClick }: any) => <button onClick={onClick}>{children}</button>,
  AlertDialogCancel: ({ children }: any) => <button>{children}</button>,
  AlertDialogContent: ({ children }: any) => <div>{children}</div>,
  AlertDialogDescription: ({ children }: any) => <p>{children}</p>,
  AlertDialogFooter: ({ children }: any) => <div>{children}</div>,
  AlertDialogHeader: ({ children }: any) => <div>{children}</div>,
  AlertDialogTitle: ({ children }: any) => <h2>{children}</h2>,
  AlertDialogTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table>{children}</table>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableCell: ({ children }: any) => <td>{children}</td>,
  TableHead: ({ children }: any) => <th>{children}</th>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableRow: ({ children, onClick }: any) => <tr onClick={onClick}>{children}</tr>,
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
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

// ── Third-party ───────────────────────────────────────────────
jest.mock("jsqr", () => jest.fn<any>());
const mockToast = { success: jest.fn<any>(), error: jest.fn<any>() };
jest.mock("sonner", () => ({ toast: mockToast }));

// ── Shared ────────────────────────────────────────────────────
jest.mock("@/components/shared", () => ({
  ConfirmDeleteDialog: ({ open, onConfirm }: any) =>
    open ? <div data-testid="delete-dialog"><button onClick={onConfirm}>Confirm Delete</button></div> : null,
  StatusBadge: ({ status }: any) => <span data-testid="status-badge">{status}</span>,
  ProviderBadge: ({ provider }: any) => <span data-testid="provider-badge">{provider}</span>,
  EmptyState: ({ title, description, actionLabel, onAction }: any) => (
    <div data-testid="empty-state">
      <span>{title}</span><span>{description}</span>
      {actionLabel && <button onClick={onAction}>{actionLabel}</button>}
    </div>
  ),
  Pagination: ({ page, onPageChange }: any) => (
    <div data-testid="pagination"><button onClick={() => onPageChange(page + 1)}>Next</button></div>
  ),
  PageHeader: ({ title, children }: any) => <div data-testid="page-header"><h1>{title}</h1>{children}</div>,
  TagMultiSelect: () => <div data-testid="tag-multi-select" />,
}));

// ── Hooks / Libs ──────────────────────────────────────────────
let mockIsPending = false;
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
    isPending: mockIsPending,
  }),
}));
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
    GSUITE: { icon: "G", label: "Google" },
    MICROSOFT365: { icon: "M", label: "Microsoft" },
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
jest.mock("@/lib/mail-server-config", () => ({
  PROVIDER_MAIL_CONFIG: {
    GSUITE: { smtpHost: "smtp.gmail.com", smtpPort: 587, imapHost: "imap.gmail.com", imapPort: 993 },
    MICROSOFT365: { smtpHost: "smtp.office365.com", smtpPort: 587, imapHost: "outlook.office365.com", imapPort: 993 },
  },
  getMailPassword: jest.fn<any>(),
}));

// ── Actions ───────────────────────────────────────────────────
const mockToggleMailboxIsAdminAction = jest.fn<any>();
const mockSaveTotpSecretAction = jest.fn<any>();
const mockVerifyCredentialsAction = jest.fn<any>();
const mockConfirmMailboxAction = jest.fn<any>();
const mockUpdateAdminMailboxAction = jest.fn<any>();
const mockAdminUpdateMailboxWarmupConfigAction = jest.fn<any>();
const mockAdminEnableMailboxWarmupAction = jest.fn<any>();
const mockAdminDisconnectAction = jest.fn<any>();
const mockAdminConnectAction = jest.fn<any>();
const mockAdminGetProviderAccountAction = jest.fn<any>();
const mockRestoreDomainAction = jest.fn<any>();
const mockRestoreMailboxAction = jest.fn<any>();
const mockHardDeleteDomainAction = jest.fn<any>();
const mockHardDeleteMailboxAction = jest.fn<any>();
const mockSaveAppPasswordAction = jest.fn<any>();
const mockUpdateMailboxPasswordAdminAction = jest.fn<any>();

jest.mock("@/actions/admin.actions", () => ({
  toggleMailboxIsAdminAction: (...a: any[]) => mockToggleMailboxIsAdminAction(...a),
  saveTotpSecretAction: (...a: any[]) => mockSaveTotpSecretAction(...a),
  verifyCredentialsAction: (...a: any[]) => mockVerifyCredentialsAction(...a),
  confirmMailboxAction: (...a: any[]) => mockConfirmMailboxAction(...a),
  updateAdminMailboxAction: (...a: any[]) => mockUpdateAdminMailboxAction(...a),
  adminUpdateMailboxWarmupConfigAction: (...a: any[]) => mockAdminUpdateMailboxWarmupConfigAction(...a),
  adminEnableMailboxWarmupAction: (...a: any[]) => mockAdminEnableMailboxWarmupAction(...a),
  adminDisconnectMailboxFromSequencerAction: (...a: any[]) => mockAdminDisconnectAction(...a),
  adminConnectMailboxToSequencerAction: (...a: any[]) => mockAdminConnectAction(...a),
  adminGetMailboxProviderAccountAction: (...a: any[]) => mockAdminGetProviderAccountAction(...a),
  adminEnableMailboxWarmupAction2: jest.fn<any>(),
  adminDisableMailboxWarmupAction: jest.fn<any>(),
  adminGetMailboxWarmupAnalyticsAction: jest.fn<any>(),
  adminRetryMailboxOnProviderAction: jest.fn<any>(),
  saveAppPasswordAction: (...a: any[]) => mockSaveAppPasswordAction(...a),
  updateMailboxPasswordAdminAction: (...a: any[]) => mockUpdateMailboxPasswordAdminAction(...a),
  restoreDomainAction: (...a: any[]) => mockRestoreDomainAction(...a),
  restoreMailboxAction: (...a: any[]) => mockRestoreMailboxAction(...a),
  hardDeleteDomainAction: (...a: any[]) => mockHardDeleteDomainAction(...a),
  hardDeleteMailboxAction: (...a: any[]) => mockHardDeleteMailboxAction(...a),
  adminLogoutAction: jest.fn<any>().mockResolvedValue(undefined),
}));
jest.mock("@/actions/tag.actions", () => ({
  listTagOptionsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
}));

// ── Child component mocks ─────────────────────────────────────
jest.mock("./admin-totp-display", () => ({
  AdminTotpDisplay: ({ secret }: any) => <div data-testid="admin-totp-display">{secret}</div>,
}));
jest.mock("./admin-mailbox-table", () => ({
  AdminMailboxTable: ({ mailboxes, onToggleAdmin, onSelect }: any) => (
    <div data-testid="admin-mailbox-table">
      {mailboxes?.map((m: any) => (
        <div key={m.id}>
          <span>{m.emailAddress}</span>
          <button data-testid={`toggle-admin-${m.id}`} onClick={() => onToggleAdmin(m.id, !m.isAdmin)}>Toggle</button>
          <button data-testid={`select-${m.id}`} onClick={() => onSelect(m.id)}>Select</button>
        </div>
      ))}
    </div>
  ),
}));
jest.mock("./admin-search-bar", () => ({
  AdminSearchBar: ({ value, onChange }: any) => (
    <input data-testid="admin-search-bar" value={value} onChange={(e: any) => onChange(e.target.value)} />
  ),
}));
jest.mock("./admin-filter-bar", () => ({
  AdminFilterBar: ({ onFiltersChange }: any) => (
    <div data-testid="admin-filter-bar">
      <button data-testid="apply-filters" onClick={() => onFiltersChange({ statuses: ["ACTIVE"], providers: ["GSUITE"], confirmed: true, isAdmin: true })}>
        Apply Filters
      </button>
      <button data-testid="clear-filters" onClick={() => onFiltersChange({ statuses: [], providers: [], confirmed: undefined, isAdmin: undefined })}>
        Clear Filters
      </button>
    </div>
  ),
}));
jest.mock("./admin-domain-combobox", () => ({
  AdminDomainCombobox: ({ onChange }: any) => (
    <div data-testid="admin-domain-combobox">
      <button data-testid="select-domain" onClick={() => onChange("d-1")}>Select Domain</button>
    </div>
  ),
}));

// ── Imports ───────────────────────────────────────────────────
import { AdminPageClient } from "./admin-page-client";
import { AdminSequencerPanel } from "./admin-sequencer-panel";
import { AdminStepTotp } from "./admin-step-totp";
import { AdminTrashClient } from "./admin-trash-client";
import { AdminConnectionTestCard } from "./admin-connection-test-card";
import { AdminConfirmDialog } from "./admin-confirm-dialog";
import { AdminStepVerify } from "./admin-step-verify";
import { AdminQuickActivate } from "./admin-quick-activate";
import { AdminCredentialsCard } from "./admin-credentials-card";
import type { AdminMailboxRow, AdminSequencerOption } from "./admin-types";

// ── Fixtures ──────────────────────────────────────────────────
function makeMailbox(o: Partial<AdminMailboxRow> = {}): AdminMailboxRow {
  return {
    id: "mbx-1",
    emailAddress: "test@example.com",
    password: "pass123",
    provider: "GSUITE",
    status: "PENDING",
    isAdmin: false,
    appPassword: "app-pw-123",
    totpSecret: "JBSWY3DPEHPK3PXP",
    smtpHost: "smtp.gmail.com",
    smtpPort: 587,
    smtpUsername: "test",
    smtpPassword: "smtp-pw",
    imapHost: "imap.gmail.com",
    imapPort: 993,
    imapUsername: "test",
    imapPassword: "imap-pw",
    adminNotes: null,
    adminConfirmed: false,
    adminConfirmedAt: null,
    createdAt: "2026-01-01T00:00:00Z",
    domain: { id: "d-1", name: "example.com", nameserverStatus: "ACTIVE", cloudflareZoneId: "z1" },
    virtualProfile: { id: "vp-1", firstName: "Alice", lastName: "Smith", photoUrl: null },
    sequencerMailboxes: [],
    ...o,
  } as AdminMailboxRow;
}

const seqs: AdminSequencerOption[] = [
  { id: "seq-1", name: "Instantly #1", type: "INSTANTLY" },
  { id: "seq-2", name: "SmartLead #1", type: "SMARTLEAD" },
];

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  mockIsPending = false;
  mockAdminGetProviderAccountAction.mockResolvedValue({ success: false });
});

afterEach(() => {
  jest.useRealTimers();
});

// ═══════════════════════════════════════════════════════════════
// AdminPageClient — search debounce, filters, toggle admin
// ═══════════════════════════════════════════════════════════════
describe("AdminPageClient — debounce, filters, toggleAdmin", () => {
  const defaultProps = {
    mailboxes: [makeMailbox()],
    total: 1,
    page: 1,
    pageSize: 25,
    statusCounts: { PENDING: 1 } as Record<string, number>,
    domains: [{ id: "d-1", name: "example.com" }],
    filters: {
      statuses: [] as readonly string[],
      providers: [] as readonly string[],
      confirmed: undefined as boolean | undefined,
      isAdmin: undefined as boolean | undefined,
      search: "",
      domainId: "",
    },
  };

  it("debounces search input and pushes params after 300ms", () => {
    render(<AdminPageClient {...defaultProps} />);
    const searchInput = screen.getByTestId("admin-search-bar");

    fireEvent.change(searchInput, { target: { value: "hello" } });
    // Not pushed yet (not enough time)
    expect(mockPush).not.toHaveBeenCalled();

    act(() => { jest.advanceTimersByTime(300); });
    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush.mock.calls[0][0]).toContain("search=hello");
  });

  it("clears debounce timer on rapid sequential changes", () => {
    render(<AdminPageClient {...defaultProps} />);
    const searchInput = screen.getByTestId("admin-search-bar");

    fireEvent.change(searchInput, { target: { value: "a" } });
    act(() => { jest.advanceTimersByTime(100); });
    fireEvent.change(searchInput, { target: { value: "ab" } });
    act(() => { jest.advanceTimersByTime(300); });

    // Should only push once with the final value
    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush.mock.calls[0][0]).toContain("search=ab");
  });

  it("handles filter changes via AdminFilterBar", () => {
    render(<AdminPageClient {...defaultProps} />);
    fireEvent.click(screen.getByTestId("apply-filters"));

    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush.mock.calls[0][0]).toContain("status=ACTIVE");
    expect(mockPush.mock.calls[0][0]).toContain("provider=GSUITE");
    expect(mockPush.mock.calls[0][0]).toContain("confirmed=true");
    expect(mockPush.mock.calls[0][0]).toContain("isAdmin=true");
  });

  it("clears filters (null values remove params)", () => {
    render(<AdminPageClient {...defaultProps} />);
    fireEvent.click(screen.getByTestId("clear-filters"));

    expect(mockPush).toHaveBeenCalledTimes(1);
    // Null values should be deleted from params → not present
    expect(mockPush.mock.calls[0][0]).not.toContain("status=");
  });

  it("calls toggleMailboxIsAdminAction and shows success toast", async () => {
    mockToggleMailboxIsAdminAction.mockResolvedValue({ success: true });
    render(<AdminPageClient {...defaultProps} />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("toggle-admin-mbx-1"));
    });

    expect(mockToggleMailboxIsAdminAction).toHaveBeenCalledWith("mbx-1", true);
    expect(mockToast.success).toHaveBeenCalledWith("Marked as admin");
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("calls toggleMailboxIsAdminAction error fallback (result.error undefined)", async () => {
    mockToggleMailboxIsAdminAction.mockResolvedValue({ success: false });
    render(<AdminPageClient {...defaultProps} />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("toggle-admin-mbx-1"));
    });

    expect(mockToast.error).toHaveBeenCalledWith("Failed to update");
  });

  it("calls toggleMailboxIsAdminAction with custom error message", async () => {
    mockToggleMailboxIsAdminAction.mockResolvedValue({ success: false, error: "Custom err" });
    render(<AdminPageClient {...defaultProps} />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("toggle-admin-mbx-1"));
    });

    expect(mockToast.error).toHaveBeenCalledWith("Custom err");
  });
});

// ═══════════════════════════════════════════════════════════════
// AdminSequencerPanel — connected vs not, healthCheckedAt, disconnect
// ═══════════════════════════════════════════════════════════════
describe("AdminSequencerPanel — isConnected, healthCheckedAt, disconnect", () => {
  it("renders 'Not connected' when sequencerMailboxes is empty", () => {
    const mb = makeMailbox({ sequencerMailboxes: [] });
    render(<AdminSequencerPanel mailbox={mb} sequencers={seqs} />);
    expect(screen.getByText("Not connected to any sequencer.")).toBeDefined();
  });

  it("renders connected state with sequencer name", async () => {
    const mb = makeMailbox({
      sequencerMailboxes: [{
        id: "sm-1",
        warmupStatus: "ACTIVE",
        healthStatus: "HEALTHY",
        healthReason: null,
        healthCheckedAt: null,
        sequencer: { id: "seq-1", name: "Instantly #1", type: "INSTANTLY" },
      }],
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={seqs} />);
    });
    expect(screen.getByText(/Connected to Instantly #1/)).toBeDefined();
  });

  it("renders healthCheckedAt date when UNHEALTHY", async () => {
    const mb = makeMailbox({
      sequencerMailboxes: [{
        id: "sm-1",
        warmupStatus: "ACTIVE",
        healthStatus: "UNHEALTHY",
        healthReason: "SMTP timeout",
        healthCheckedAt: "2026-02-01T12:00:00Z",
        sequencer: { id: "seq-1", name: "Instantly #1", type: "INSTANTLY" },
      }],
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={seqs} />);
    });
    expect(screen.getByText("Mailbox Unhealthy")).toBeDefined();
    expect(screen.getByText("SMTP timeout")).toBeDefined();
    expect(screen.getByText(/Detected:/)).toBeDefined();
  });

  it("does NOT render healthCheckedAt when it is null", async () => {
    const mb = makeMailbox({
      sequencerMailboxes: [{
        id: "sm-1",
        warmupStatus: "ACTIVE",
        healthStatus: "UNHEALTHY",
        healthReason: "Error",
        healthCheckedAt: null,
        sequencer: { id: "seq-1", name: "Instantly #1", type: "INSTANTLY" },
      }],
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={seqs} />);
    });
    expect(screen.queryByText(/Detected:/)).toBeNull();
  });

  it("calls disconnect action when disconnect button clicked", async () => {
    mockAdminDisconnectAction.mockResolvedValue({ success: true });
    // Mock window.location.reload — jsdom Location is special, delete + reassign with minimal mock
    const origLocation = window.location;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    delete (window as any).location;
    window.location = { reload: jest.fn(), href: "", origin: "", pathname: "" } as any;

    const mb = makeMailbox({
      sequencerMailboxes: [{
        id: "sm-1",
        warmupStatus: "ACTIVE",
        healthStatus: "HEALTHY",
        healthReason: null,
        healthCheckedAt: null,
        sequencer: { id: "seq-1", name: "Instantly #1", type: "INSTANTLY" },
      }],
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={seqs} />);
    });

    const disconnectBtn = screen.getByText("Disconnect");
    await act(async () => {
      fireEvent.click(disconnectBtn);
    });

    expect(mockAdminDisconnectAction).toHaveBeenCalledWith("mbx-1", "seq-1");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (window as any).location = origLocation;
  });

  it("shows error toast on disconnect failure", async () => {
    mockAdminDisconnectAction.mockResolvedValue({ success: false, error: "Disconnect failed" });
    const mb = makeMailbox({
      sequencerMailboxes: [{
        id: "sm-1",
        warmupStatus: "ACTIVE",
        healthStatus: "HEALTHY",
        healthReason: null,
        healthCheckedAt: null,
        sequencer: { id: "seq-1", name: "Instantly #1", type: "INSTANTLY" },
      }],
    });
    await act(async () => {
      render(<AdminSequencerPanel mailbox={mb} sequencers={seqs} />);
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Disconnect"));
    });

    expect(mockToast.error).toHaveBeenCalledWith("Disconnect failed");
  });
});

// ═══════════════════════════════════════════════════════════════
// AdminStepTotp — extractSecret, save error, QR decode error
// ═══════════════════════════════════════════════════════════════
describe("AdminStepTotp — extractSecret and error fallbacks", () => {
  it("extracts secret from otpauth:// URL when saving", async () => {
    mockSaveTotpSecretAction.mockResolvedValue({ success: true });
    const onSaved = jest.fn<any>();
    render(<AdminStepTotp mailboxId="mbx-1" savedSecret={null} onSaved={onSaved} />);

    const input = screen.getByPlaceholderText("e.g. JBSWY3DPEHPK3PXP or otpauth://...");
    fireEvent.change(input, { target: { value: "otpauth://totp/test?secret=ABCDEF&issuer=Google" } });

    const saveBtn = screen.getByText("Save Secret");
    await act(async () => { fireEvent.click(saveBtn); });

    expect(mockSaveTotpSecretAction).toHaveBeenCalledWith({
      mailboxId: "mbx-1",
      totpSecret: "ABCDEF",
    });
    expect(onSaved).toHaveBeenCalledWith("ABCDEF");
  });

  it("falls back to trimmed string when otpauth URL has no secret param", async () => {
    mockSaveTotpSecretAction.mockResolvedValue({ success: true });
    const onSaved = jest.fn<any>();
    render(<AdminStepTotp mailboxId="mbx-1" savedSecret={null} onSaved={onSaved} />);

    const input = screen.getByPlaceholderText("e.g. JBSWY3DPEHPK3PXP or otpauth://...");
    fireEvent.change(input, { target: { value: "otpauth://totp/test?issuer=Google" } });

    const saveBtn = screen.getByText("Save Secret");
    await act(async () => { fireEvent.click(saveBtn); });

    // Falls back to the full trimmed string when secret param is missing
    expect(mockSaveTotpSecretAction).toHaveBeenCalledWith({
      mailboxId: "mbx-1",
      totpSecret: "otpauth://totp/test?issuer=Google",
    });
  });

  it("uses plain text as-is when not an otpauth URL", async () => {
    mockSaveTotpSecretAction.mockResolvedValue({ success: true });
    const onSaved = jest.fn<any>();
    render(<AdminStepTotp mailboxId="mbx-1" savedSecret={null} onSaved={onSaved} />);

    const input = screen.getByPlaceholderText("e.g. JBSWY3DPEHPK3PXP or otpauth://...");
    fireEvent.change(input, { target: { value: "RAWSECRET" } });

    await act(async () => { fireEvent.click(screen.getByText("Save Secret")); });

    expect(mockSaveTotpSecretAction).toHaveBeenCalledWith({
      mailboxId: "mbx-1",
      totpSecret: "RAWSECRET",
    });
  });

  it("shows fallback error 'Failed to save TOTP secret.' when result.error is undefined", async () => {
    mockSaveTotpSecretAction.mockResolvedValue({ success: false });
    render(<AdminStepTotp mailboxId="mbx-1" savedSecret={null} onSaved={jest.fn<any>()} />);

    const input = screen.getByPlaceholderText("e.g. JBSWY3DPEHPK3PXP or otpauth://...");
    fireEvent.change(input, { target: { value: "SECRET" } });

    await act(async () => { fireEvent.click(screen.getByText("Save Secret")); });

    expect(mockToast.error).toHaveBeenCalledWith("Failed to save TOTP secret.");
  });

  it("shows custom error when result.error is defined", async () => {
    mockSaveTotpSecretAction.mockResolvedValue({ success: false, error: "Bad secret" });
    render(<AdminStepTotp mailboxId="mbx-1" savedSecret={null} onSaved={jest.fn<any>()} />);

    const input = screen.getByPlaceholderText("e.g. JBSWY3DPEHPK3PXP or otpauth://...");
    fireEvent.change(input, { target: { value: "SECRET" } });

    await act(async () => { fireEvent.click(screen.getByText("Save Secret")); });

    expect(mockToast.error).toHaveBeenCalledWith("Bad secret");
  });

  it("handles QR decode Error (err instanceof Error)", async () => {
    // Mock URL.createObjectURL
    const origCreateObjectURL = URL.createObjectURL;
    URL.createObjectURL = jest.fn<any>().mockReturnValue("blob:fake");

    // Mock FileReader to trigger an error
    const mockFileReader = {
      readAsDataURL: jest.fn<any>(),
      onload: null as any,
      onerror: null as any,
      result: null as any,
    };
    jest.spyOn(global, "FileReader" as any).mockImplementation(() => mockFileReader);

    render(<AdminStepTotp mailboxId="mbx-1" savedSecret={null} onSaved={jest.fn<any>()} />);

    const fileInput = document.querySelector("input[type='file']") as HTMLInputElement;
    expect(fileInput).toBeTruthy();

    const blob = new Blob(["fake-image"], { type: "image/png" });
    const file = new File([blob], "qr.png", { type: "image/png" });

    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [file] } });
    });

    // Trigger FileReader onerror (simulates a read failure)
    await act(async () => {
      if (mockFileReader.onerror) {
        mockFileReader.onerror(new Error("read fail"));
      }
    });

    // The component catches err instanceof Error and shows the error message
    expect(mockToast.error).toHaveBeenCalled();
    URL.createObjectURL = origCreateObjectURL;
    (global.FileReader as any).mockRestore?.();
  });
});

// ═══════════════════════════════════════════════════════════════
// AdminTrashClient — restore error, delete error, deletedAt display
// ═══════════════════════════════════════════════════════════════
describe("AdminTrashClient — errors and deletedAt display", () => {
  const deletedDomain = {
    id: "dom-1",
    name: "trash.com",
    dnsStatus: "FAILED",
    deletedAt: "2026-01-15T00:00:00Z",
    customer: { id: "c-1", name: "Jane" },
    _count: { mailboxes: 2 },
  };

  const deletedDomainNoDate = {
    ...deletedDomain,
    id: "dom-2",
    deletedAt: null,
  };

  const deletedMailbox = {
    id: "mail-1",
    emailAddress: "del@trash.com",
    provider: "GSUITE",
    status: "SUSPENDED",
    deletedAt: "2026-01-20T00:00:00Z",
    domain: { id: "dom-1", name: "trash.com" },
    virtualProfile: { id: "vp-1", firstName: "John", lastName: "Doe" },
  };

  const deletedMailboxNoDate = {
    ...deletedMailbox,
    id: "mail-2",
    deletedAt: null,
  };

  it("displays deletedAt date for domain that has one", () => {
    render(<AdminTrashClient domains={[deletedDomain]} mailboxes={[]} />);
    // deletedAt is rendered via toLocaleDateString — just verify it is not "—"
    const dateStr = new Date("2026-01-15T00:00:00Z").toLocaleDateString();
    expect(screen.getByText(dateStr)).toBeDefined();
  });

  it("displays '—' when domain deletedAt is null", () => {
    render(<AdminTrashClient domains={[deletedDomainNoDate]} mailboxes={[]} />);
    const cells = screen.getAllByText("—");
    expect(cells.length).toBeGreaterThanOrEqual(1);
  });

  it("displays '—' when mailbox deletedAt is null", () => {
    render(<AdminTrashClient domains={[]} mailboxes={[deletedMailboxNoDate]} />);
    const cells = screen.getAllByText("—");
    expect(cells.length).toBeGreaterThanOrEqual(1);
  });

  it("shows error toast on restore failure (domain) with fallback message", async () => {
    mockRestoreDomainAction.mockResolvedValue({ success: false });
    render(<AdminTrashClient domains={[deletedDomain]} mailboxes={[]} />);

    const restoreBtn = screen.getByTitle("Restore");
    await act(async () => { fireEvent.click(restoreBtn); });

    expect(mockToast.error).toHaveBeenCalledWith("Failed to restore.");
  });

  it("shows error toast on restore failure (mailbox) with custom error", async () => {
    mockRestoreMailboxAction.mockResolvedValue({ success: false, error: "Cannot restore" });
    render(<AdminTrashClient domains={[]} mailboxes={[deletedMailbox]} />);

    const restoreBtn = screen.getByTitle("Restore");
    await act(async () => { fireEvent.click(restoreBtn); });

    expect(mockToast.error).toHaveBeenCalledWith("Cannot restore");
  });

  it("shows error toast on hard-delete failure with fallback message", async () => {
    mockHardDeleteDomainAction.mockResolvedValue({ success: false });
    render(<AdminTrashClient domains={[deletedDomain]} mailboxes={[]} />);

    // Click permanently delete to open the confirm dialog
    const deleteBtn = screen.getByTitle("Permanently delete");
    fireEvent.click(deleteBtn);

    // Click confirm in the delete dialog
    const confirmBtn = screen.getByText("Confirm Delete");
    await act(async () => { fireEvent.click(confirmBtn); });

    expect(mockToast.error).toHaveBeenCalledWith("Failed to delete.");
  });

  it("shows custom error toast on hard-delete failure", async () => {
    mockHardDeleteMailboxAction.mockResolvedValue({ success: false, error: "Cannot delete" });
    render(<AdminTrashClient domains={[]} mailboxes={[deletedMailbox]} />);

    const deleteBtn = screen.getByTitle("Permanently delete");
    fireEvent.click(deleteBtn);
    const confirmBtn = screen.getByText("Confirm Delete");
    await act(async () => { fireEvent.click(confirmBtn); });

    expect(mockToast.error).toHaveBeenCalledWith("Cannot delete");
  });

  it("shows empty state when no items exist", () => {
    render(<AdminTrashClient domains={[]} mailboxes={[]} />);
    expect(screen.getByText("Trash is empty")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// AdminConnectionTestCard — null results, ConnectionResultRow
// ═══════════════════════════════════════════════════════════════
describe("AdminConnectionTestCard — allPassed and ConnectionResultRow", () => {
  it("renders without results initially (null imapResult/smtpResult)", () => {
    render(
      <AdminConnectionTestCard
        mailboxId="mbx-1"
        provider="GSUITE"
        emailAddress="test@example.com"
      />
    );
    // Button should say "Test Connection" initially
    expect(screen.getByText("Test Connection")).toBeDefined();
  });

  it("renders IMAP success and SMTP error after verify", async () => {
    mockVerifyCredentialsAction.mockResolvedValue({
      data: {
        imap: { success: true },
        smtp: { success: false, error: "SMTP auth failed" },
      },
    });

    render(
      <AdminConnectionTestCard
        mailboxId="mbx-1"
        provider="GSUITE"
        emailAddress="test@example.com"
      />
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Test Connection"));
    });

    expect(screen.getByText("IMAP")).toBeDefined();
    expect(screen.getByText("SMTP")).toBeDefined();
    expect(screen.getByText("SMTP auth failed")).toBeDefined();
    expect(screen.getByText("— connected successfully")).toBeDefined();
  });

  it("renders both results as error when no data returned", async () => {
    mockVerifyCredentialsAction.mockResolvedValue({
      data: null,
      error: "No credentials",
    });

    const onComplete = jest.fn<any>();
    render(
      <AdminConnectionTestCard
        mailboxId="mbx-1"
        provider="GSUITE"
        emailAddress="test@example.com"
        onTestComplete={onComplete}
      />
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Test Connection"));
    });

    expect(onComplete).toHaveBeenCalledWith({ imap: false, smtp: false });
    expect(screen.getByText("Re-verify")).toBeDefined();
  });

  it("shows config details for known provider", () => {
    render(
      <AdminConnectionTestCard
        mailboxId="mbx-1"
        provider="GSUITE"
        emailAddress="test@example.com"
      />
    );
    expect(screen.getByText(/imap.gmail.com/)).toBeDefined();
    expect(screen.getByText(/smtp.gmail.com/)).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// AdminConfirmDialog — result.error fallback
// ═══════════════════════════════════════════════════════════════
describe("AdminConfirmDialog — error fallback", () => {
  it("shows 'Failed to confirm.' when result.error is undefined", async () => {
    mockConfirmMailboxAction.mockResolvedValue({ success: false });
    render(
      <AdminConfirmDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        mailboxId="mbx-1"
        sequencers={seqs}
        onConfirmed={jest.fn<any>()}
      />
    );

    // Select a sequencer
    const selectInput = screen.getAllByTestId("select-trigger-input")[0];
    fireEvent.change(selectInput, { target: { value: "seq-1" } });

    // Click the button (not the heading) — use getAllByText and pick the button element
    const btns = screen.getAllByText("Confirm & Start Warmup");
    const confirmBtn = btns.find((el) => el.tagName === "BUTTON") ?? btns[btns.length - 1];
    await act(async () => {
      fireEvent.click(confirmBtn);
    });

    expect(mockToast.error).toHaveBeenCalledWith("Failed to confirm.");
  });

  it("shows custom error when result.error is defined", async () => {
    mockConfirmMailboxAction.mockResolvedValue({ success: false, error: "Seq not found" });
    render(
      <AdminConfirmDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        mailboxId="mbx-1"
        sequencers={seqs}
        onConfirmed={jest.fn<any>()}
      />
    );

    const selectInput = screen.getAllByTestId("select-trigger-input")[0];
    fireEvent.change(selectInput, { target: { value: "seq-1" } });

    const btns = screen.getAllByText("Confirm & Start Warmup");
    const confirmBtn = btns.find((el) => el.tagName === "BUTTON") ?? btns[btns.length - 1];
    await act(async () => {
      fireEvent.click(confirmBtn);
    });

    expect(mockToast.error).toHaveBeenCalledWith("Seq not found");
  });
});

// ═══════════════════════════════════════════════════════════════
// AdminStepVerify — config?.imapHost display
// ═══════════════════════════════════════════════════════════════
describe("AdminStepVerify — config display", () => {
  it("shows IMAP host when provider is known (GSUITE)", () => {
    render(
      <AdminStepVerify
        mailboxId="mbx-1"
        provider="GSUITE"
        emailAddress="test@example.com"
        onVerified={jest.fn<any>()}
        stepNumber={3}
      />
    );
    expect(screen.getByText(/imap.gmail.com/)).toBeDefined();
    expect(screen.getByText(/smtp.gmail.com/)).toBeDefined();
  });

  it("does not render config section when provider is unknown", () => {
    render(
      <AdminStepVerify
        mailboxId="mbx-1"
        provider="UNKNOWN_PROVIDER"
        emailAddress="test@example.com"
        onVerified={jest.fn<any>()}
        stepNumber={2}
      />
    );
    // No IMAP host should display
    expect(screen.queryByText(/imap.gmail.com/)).toBeNull();
    expect(screen.queryByText(/smtp.gmail.com/)).toBeNull();
  });

  it("shows connecting text with config.imapHost when verifying", async () => {
    mockVerifyCredentialsAction.mockReturnValue(new Promise(() => {})); // never resolves
    render(
      <AdminStepVerify
        mailboxId="mbx-1"
        provider="GSUITE"
        emailAddress="test@example.com"
        onVerified={jest.fn<any>()}
        stepNumber={3}
      />
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Verify Connection"));
    });

    expect(screen.getByText(/Connecting to imap.gmail.com/)).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// AdminQuickActivate — sequencer selection (1 vs >1)
// ═══════════════════════════════════════════════════════════════
describe("AdminQuickActivate — sequencer selection", () => {
  it("auto-selects the only sequencer when length is 1", async () => {
    const mb = makeMailbox({ provider: "GSUITE", totpSecret: "SECRET", appPassword: "appw" });
    const singleSeq: AdminSequencerOption[] = [{ id: "seq-1", name: "Instantly #1", type: "INSTANTLY" }];

    mockVerifyCredentialsAction.mockResolvedValue({
      data: { imap: { success: true }, smtp: { success: true } },
    });
    mockUpdateAdminMailboxAction.mockResolvedValue({ success: true });
    mockConfirmMailboxAction.mockResolvedValue({ success: true });
    mockAdminUpdateMailboxWarmupConfigAction.mockResolvedValue({ success: true });
    mockAdminEnableMailboxWarmupAction.mockResolvedValue({ success: true });

    render(<AdminQuickActivate mailbox={mb} sequencers={singleSeq} />);
    // "Quick Activate" appears in both title and button; find the button
    const allQA = screen.getAllByText("Quick Activate");
    const activateBtn = allQA.find((el) => el.tagName === "BUTTON") ?? allQA[allQA.length - 1];

    await act(async () => { fireEvent.click(activateBtn); });

    // The single-sequencer path auto-selects seq-1 and passes through
    expect(mockConfirmMailboxAction).toHaveBeenCalledWith({ mailboxId: "mbx-1", sequencerId: "seq-1" });
  });

  it("pauses at sequencer selection when multiple sequencers available", async () => {
    const mb = makeMailbox({ provider: "GSUITE", totpSecret: "SECRET", appPassword: "appw" });

    mockVerifyCredentialsAction.mockResolvedValue({
      data: { imap: { success: true }, smtp: { success: true } },
    });
    mockUpdateAdminMailboxAction.mockResolvedValue({ success: true });

    render(<AdminQuickActivate mailbox={mb} sequencers={seqs} />);
    const allQA = screen.getAllByText("Quick Activate");
    const activateBtn = allQA.find((el) => el.tagName === "BUTTON") ?? allQA[allQA.length - 1];

    await act(async () => { fireEvent.click(activateBtn); });

    // Should show the sequencer selector
    expect(screen.getByText("Continue")).toBeDefined();
  });

  it("continues after selecting sequencer from multiple options", async () => {
    const mb = makeMailbox({ provider: "GSUITE", totpSecret: "SECRET", appPassword: "appw" });

    mockVerifyCredentialsAction.mockResolvedValue({
      data: { imap: { success: true }, smtp: { success: true } },
    });
    mockUpdateAdminMailboxAction.mockResolvedValue({ success: true });
    mockConfirmMailboxAction.mockResolvedValue({ success: true });
    mockAdminUpdateMailboxWarmupConfigAction.mockResolvedValue({ success: true });
    mockAdminEnableMailboxWarmupAction.mockResolvedValue({ success: true });

    render(<AdminQuickActivate mailbox={mb} sequencers={seqs} />);

    const allQA = screen.getAllByText("Quick Activate");
    const activateBtn = allQA.find((el) => el.tagName === "BUTTON") ?? allQA[allQA.length - 1];
    await act(async () => { fireEvent.click(activateBtn); });

    // Select seq-2 then continue
    const selectInput = screen.getAllByTestId("select-trigger-input")[0];
    fireEvent.change(selectInput, { target: { value: "seq-2" } });

    await act(async () => { fireEvent.click(screen.getByText("Continue")); });

    expect(mockConfirmMailboxAction).toHaveBeenCalledWith({ mailboxId: "mbx-1", sequencerId: "seq-2" });
  });
});

// ═══════════════════════════════════════════════════════════════
// AdminCredentialsCard — QR decode error in TotpSection
// ═══════════════════════════════════════════════════════════════
describe("AdminCredentialsCard — QR decode error catch", () => {
  it("shows error toast (err instanceof Error) on QR decode failure", async () => {
    // Mock URL.createObjectURL
    const origCreateObjectURL = URL.createObjectURL;
    URL.createObjectURL = jest.fn<any>().mockReturnValue("blob:fake");

    // Override Dialog mock to always render children (even when open=false)
    // so we can interact with the TOTP dialog content directly
    jest.spyOn(require("@/components/ui/dialog"), "Dialog").mockImplementation(
      ({ children }: any) => <div data-testid="dialog">{children}</div>,
    );

    const mb = makeMailbox({ totpSecret: "existing-secret" });
    render(<AdminCredentialsCard mailbox={mb} />);

    // The TOTP dialog is now always visible; click toggle to show QR upload
    const toggleLinks = screen.getAllByText(/Upload QR image instead/i);
    fireEvent.click(toggleLinks[0]);

    // Find the totp QR upload file input
    const fileInput = document.querySelector("#totp-qr-upload") as HTMLInputElement;
    expect(fileInput).toBeTruthy();

    const blob = new Blob(["fake"], { type: "image/png" });
    const file = new File([blob], "qr.png", { type: "image/png" });

    // Mock FileReader with onerror
    const mockReader = {
      readAsDataURL: jest.fn<any>(),
      onload: null as any,
      onerror: null as any,
      result: null as any,
    };
    jest.spyOn(global, "FileReader" as any).mockImplementation(() => mockReader);

    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [file] } });
    });

    // Trigger FileReader onerror
    await act(async () => {
      if (mockReader.onerror) {
        mockReader.onerror(new Error("read fail"));
      }
    });

    expect(mockToast.error).toHaveBeenCalled();
    URL.createObjectURL = origCreateObjectURL;
    (global.FileReader as any).mockRestore?.();
  });
});
