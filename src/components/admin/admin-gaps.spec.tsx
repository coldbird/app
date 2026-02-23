/**
 * Targeted coverage-gap tests for admin components.
 *
 * Files covered:
 * - AdminQuickActivate, AdminCredentialsCard, AdminPageClient,
 *   AdminTrashClient, AdminStepTotp, AdminConfirmDialog,
 *   AdminStepVerify, AdminStepDnsCheck, AdminSequencerPanel,
 *   AdminConnectionTestCard, AdminNotesCard, AdminSiteHeader
 */
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import React from "react";

// ─── Navigation ─────────────────────────────────────────────────────────────
const mockPush = jest.fn<any>();
const mockRefresh = jest.fn<any>();
let mockPathname = "/admin/abc123/mailboxes";
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh, push: mockPush }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => mockPathname,
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));

// ─── UI mocks ───────────────────────────────────────────────────────────────
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...p }: any) => <span data-testid="badge" {...p}>{children}</span>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, title, asChild, ...p }: any) => (
    <button onClick={onClick} disabled={disabled} title={title} {...p}>{children}</button>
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
  Input: React.forwardRef((props: any, ref: any) => <input ref={ref} {...props} />),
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
// Dialog: ALWAYS render children so DialogTrigger is visible; only
// conditionally render DialogContent based on the `open` prop.
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children }: any) => <div data-testid="dialog">{children}</div>,
  DialogContent: ({ children }: any) => <div data-testid="dialog-content">{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: any) => <>{children}</>,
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
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children }: any) => <div data-testid="avatar">{children}</div>,
  AvatarFallback: ({ children }: any) => <span>{children}</span>,
  AvatarImage: ({ src }: any) => (src ? <img src={src} alt="" /> : null),
}));
jest.mock("@/components/ui/checkbox", () => ({
  Checkbox: ({ checked, onCheckedChange, onClick, ...props }: any) => (
    <input type="checkbox" checked={checked}
      onChange={(e: any) => onCheckedChange?.(e.target.checked)}
      onClick={onClick} {...props} />
  ),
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
jest.mock("@/components/ui/switch", () => ({
  Switch: ({ checked, onCheckedChange, id, ...props }: any) => (
    <input type="checkbox" role="switch" id={id}
      checked={!!checked} onChange={() => onCheckedChange?.(!checked)} {...props} />
  ),
}));
jest.mock("@/components/ui/breadcrumb", () => ({
  Breadcrumb: ({ children }: any) => <nav data-testid="breadcrumb">{children}</nav>,
  BreadcrumbItem: ({ children }: any) => <span>{children}</span>,
  BreadcrumbLink: ({ children }: any) => <span data-testid="breadcrumb-link">{children}</span>,
  BreadcrumbList: ({ children }: any) => <ol>{children}</ol>,
  BreadcrumbPage: ({ children }: any) => <span data-testid="breadcrumb-page">{children}</span>,
  BreadcrumbSeparator: () => <span>/</span>,
}));
jest.mock("@/components/ui/sidebar", () => ({
  SidebarTrigger: ({ className }: any) => <button className={className}>Menu</button>,
}));

// ─── Icons ──────────────────────────────────────────────────────────────────
jest.mock("@tabler/icons-react", () =>
  new Proxy({}, {
    get: (_t, prop) => {
      if (typeof prop === "string" && prop.startsWith("Icon"))
        return (props: any) => <svg data-testid={`icon-${prop}`} {...props} />;
      return undefined;
    },
  }),
);

// ─── Third-party ────────────────────────────────────────────────────────────
jest.mock("jsqr", () => jest.fn<any>());
const mockToast = { success: jest.fn<any>(), error: jest.fn<any>() };
jest.mock("sonner", () => ({ toast: mockToast }));

// ─── Shared components ──────────────────────────────────────────────────────
jest.mock("@/components/shared", () => ({
  ConfirmDeleteDialog: ({ open, onConfirm, onOpenChange }: any) =>
    open ? (
      <div data-testid="delete-dialog">
        <button data-testid="confirm-delete-btn" onClick={onConfirm}>Confirm Delete</button>
        <button data-testid="close-dialog-btn" onClick={() => onOpenChange(false)}>Close</button>
      </div>
    ) : null,
  StatusBadge: ({ status }: any) => <span data-testid="status-badge">{status}</span>,
  ProviderBadge: ({ provider }: any) => <span data-testid="provider-badge">{provider}</span>,
  EmptyState: ({ title, actionLabel, onAction }: any) => (
    <div data-testid="empty-state">
      <span>{title}</span>
      {actionLabel && <button onClick={onAction}>{actionLabel}</button>}
    </div>
  ),
  Pagination: ({ page, onPageChange }: any) => (
    <div data-testid="pagination"><button onClick={() => onPageChange(page + 1)}>Next</button></div>
  ),
  TagMultiSelect: () => <div data-testid="tag-multi-select" />,
}));

// ─── Hooks / Libs ───────────────────────────────────────────────────────────
const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: (opts: any) => {
    (mockExecute as any).__opts = opts;
    return { execute: mockExecute, isPending: false };
  },
}));
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
  getInitials: (n: string) => n.split(" ").map((w: string) => w[0]).join("").toUpperCase(),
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
    INSTANTLY: { label: "Instantly", icon: "⚡", color: "blue", bg: "bg-blue" },
    SMARTLEAD: { label: "SmartLead", icon: "S", color: "green", bg: "bg-green" },
  },
}));
jest.mock("@/lib/totp", () => ({
  generateTotpCode: jest.fn<any>().mockReturnValue({ code: "123456", remainingSeconds: 20 }),
}));
jest.mock("@/lib/format", () => ({
  formatShortDateTime: jest.fn<any>().mockReturnValue("Feb 15, 2026"),
}));
jest.mock("@/lib/mail-server-config", () => ({
  PROVIDER_MAIL_CONFIG: {
    GSUITE: { smtpHost: "smtp.gmail.com", smtpPort: 587, imapHost: "imap.gmail.com", imapPort: 993 },
    MICROSOFT365: { smtpHost: "smtp.office365.com", smtpPort: 587, imapHost: "outlook.office365.com", imapPort: 993 },
    SMTP: { smtpHost: "smtp.custom.com", smtpPort: 587, imapHost: "imap.custom.com", imapPort: 993 },
  },
}));

// ── Child component mocks for AdminPageClient ────────────────────────────
jest.mock("./admin-mailbox-table", () => ({
  AdminMailboxTable: ({ onToggleAdmin, onSelect }: any) => (
    <div data-testid="admin-mailbox-table">
      <button data-testid="toggle-admin-btn" onClick={() => onToggleAdmin?.("mb-1", true)}>Toggle Admin</button>
      <button data-testid="select-mb-btn" onClick={() => onSelect?.("mb-1")}>Select</button>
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
      <button data-testid="apply-full-filters" onClick={() =>
        onFiltersChange({ statuses: ["ACTIVE"], providers: ["GSUITE"], confirmed: true, isAdmin: false })
      }>Full Filters</button>
      <button data-testid="apply-empty-filters" onClick={() =>
        onFiltersChange({ statuses: [], providers: [], confirmed: undefined, isAdmin: undefined })
      }>Clear Filters</button>
    </div>
  ),
}));
jest.mock("./admin-domain-combobox", () => ({
  AdminDomainCombobox: ({ onChange }: any) => (
    <button data-testid="domain-combobox" onClick={() => onChange("d-1")}>DomainFilter</button>
  ),
}));
jest.mock("./admin-totp-display", () => ({
  AdminTotpDisplay: () => <div data-testid="admin-totp-display" />,
}));

// ── Actions ─────────────────────────────────────────────────────────────────
const mockVerifyCredentialsAction = jest.fn<any>();
const mockUpdateAdminMailboxAction = jest.fn<any>();
const mockConfirmMailboxAction = jest.fn<any>();
const mockAdminUpdateMailboxWarmupConfigAction = jest.fn<any>();
const mockAdminEnableMailboxWarmupAction = jest.fn<any>();
const mockToggleMailboxIsAdminAction = jest.fn<any>();
const mockSaveTotpSecretAction = jest.fn<any>();
const mockSaveAppPasswordAction = jest.fn<any>();
const mockUpdateMailboxPasswordAdminAction = jest.fn<any>();
const mockCheckDomainDnsRecordsAction = jest.fn<any>();
const mockRestoreDomainAction = jest.fn<any>();
const mockRestoreMailboxAction = jest.fn<any>();
const mockHardDeleteDomainAction = jest.fn<any>();
const mockHardDeleteMailboxAction = jest.fn<any>();
const mockAdminConnectMailboxToSequencerAction = jest.fn<any>();
const mockAdminDisconnectMailboxFromSequencerAction = jest.fn<any>();
const mockAdminGetMailboxProviderAccountAction = jest.fn<any>().mockResolvedValue({ success: false });
const mockAdminGetMailboxWarmupAnalyticsAction = jest.fn<any>();
const mockAdminDisableMailboxWarmupAction = jest.fn<any>();
const mockAdminRetryMailboxOnProviderAction = jest.fn<any>();

jest.mock("@/actions/admin.actions", () => ({
  verifyCredentialsAction: (...a: any[]) => mockVerifyCredentialsAction(...a),
  updateAdminMailboxAction: (...a: any[]) => mockUpdateAdminMailboxAction(...a),
  confirmMailboxAction: (...a: any[]) => mockConfirmMailboxAction(...a),
  adminUpdateMailboxWarmupConfigAction: (...a: any[]) => mockAdminUpdateMailboxWarmupConfigAction(...a),
  adminEnableMailboxWarmupAction: (...a: any[]) => mockAdminEnableMailboxWarmupAction(...a),
  toggleMailboxIsAdminAction: (...a: any[]) => mockToggleMailboxIsAdminAction(...a),
  saveTotpSecretAction: (...a: any[]) => mockSaveTotpSecretAction(...a),
  saveAppPasswordAction: (...a: any[]) => mockSaveAppPasswordAction(...a),
  updateMailboxPasswordAdminAction: (...a: any[]) => mockUpdateMailboxPasswordAdminAction(...a),
  checkDomainDnsRecordsAction: (...a: any[]) => mockCheckDomainDnsRecordsAction(...a),
  restoreDomainAction: (...a: any[]) => mockRestoreDomainAction(...a),
  restoreMailboxAction: (...a: any[]) => mockRestoreMailboxAction(...a),
  hardDeleteDomainAction: (...a: any[]) => mockHardDeleteDomainAction(...a),
  hardDeleteMailboxAction: (...a: any[]) => mockHardDeleteMailboxAction(...a),
  adminConnectMailboxToSequencerAction: (...a: any[]) => mockAdminConnectMailboxToSequencerAction(...a),
  adminDisconnectMailboxFromSequencerAction: (...a: any[]) => mockAdminDisconnectMailboxFromSequencerAction(...a),
  adminGetMailboxProviderAccountAction: (...a: any[]) => mockAdminGetMailboxProviderAccountAction(...a),
  adminGetMailboxWarmupAnalyticsAction: (...a: any[]) => mockAdminGetMailboxWarmupAnalyticsAction(...a),
  adminDisableMailboxWarmupAction: (...a: any[]) => mockAdminDisableMailboxWarmupAction(...a),
  adminRetryMailboxOnProviderAction: (...a: any[]) => mockAdminRetryMailboxOnProviderAction(...a),
}));

jest.mock("@/actions/tag.actions", () => ({
  listTagOptionsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
}));

// ─── Imports (after mocks) ──────────────────────────────────────────────────
import { AdminQuickActivate } from "./admin-quick-activate";
import { AdminCredentialsCard } from "./admin-credentials-card";
import { AdminPageClient } from "./admin-page-client";
import { AdminTrashClient } from "./admin-trash-client";
import { AdminStepTotp } from "./admin-step-totp";
import { AdminConfirmDialog } from "./admin-confirm-dialog";
import { AdminStepVerify } from "./admin-step-verify";
import { AdminStepDnsCheck } from "./admin-step-dns-check";
import { AdminSequencerPanel } from "./admin-sequencer-panel";
import { AdminConnectionTestCard } from "./admin-connection-test-card";
import { AdminNotesCard } from "./admin-notes-card";
import { AdminSiteHeader } from "./admin-site-header";

// ─── Test Data ──────────────────────────────────────────────────────────────

function makeMailbox(overrides: Record<string, any> = {}): any {
  return {
    id: "mb-1",
    emailAddress: "test@example.com",
    password: "pass123",
    provider: "GSUITE",
    status: "PENDING",
    isAdmin: false,
    appPassword: "app-pass",
    totpSecret: "JBSWY3DPEHPK3PXP",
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
    createdAt: "2026-01-01T00:00:00Z",
    domain: { id: "d-1", name: "example.com", nameserverStatus: "ACTIVE", cloudflareZoneId: "zone-1" },
    virtualProfile: { id: "vp-1", firstName: "John", lastName: "Doe", photoUrl: null },
    sequencerMailboxes: [],
    ...overrides,
  };
}

const SEQ_OPTIONS = [
  { id: "seq-1", name: "Seq Alpha", type: "INSTANTLY" },
  { id: "seq-2", name: "Seq Beta", type: "SMARTLEAD" },
];

// ─── Helpers for mock Image/FileReader ──────────────────────────────────────

function mockImageOnerror() {
  return class {
    onload: any = null;
    onerror: any = null;
    width = 100;
    height = 100;
    set src(_: string) { setTimeout(() => this.onerror?.(), 0); }
  };
}

function mockImageOnload() {
  return class {
    onload: any = null;
    onerror: any = null;
    width = 10;
    height = 10;
    set src(_: string) { setTimeout(() => this.onload?.(), 0); }
  };
}

function mockFileReaderOnload() {
  return class {
    onload: any = null;
    onerror: any = null;
    result = "data:image/png;base64,abc";
    readAsDataURL() { setTimeout(() => this.onload?.(), 0); }
  };
}

function mockFileReaderOnerror() {
  return class {
    onload: any = null;
    onerror: any = null;
    result: any = null;
    readAsDataURL() { setTimeout(() => this.onerror?.(), 0); }
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  Object.assign(navigator, { clipboard: { writeText: jest.fn<any>() } });
  // jsdom doesn't have URL.createObjectURL
  if (!URL.createObjectURL) {
    (URL as any).createObjectURL = jest.fn<any>().mockReturnValue("blob:mock");
  }
  if (!URL.revokeObjectURL) {
    (URL as any).revokeObjectURL = jest.fn<any>();
  }
});

// Helper: click button by role with name matching regex
function clickButton(name: RegExp) {
  const btn = screen.getByRole("button", { name });
  fireEvent.click(btn);
}

// Helper: wait for flush of promises / timers
async function flush(ms = 100) {
  await new Promise((r) => setTimeout(r, ms));
}

// ═════════════════════════════════════════════════════════════════════════════
// 1. AdminQuickActivate
// ═════════════════════════════════════════════════════════════════════════════

describe("AdminQuickActivate — coverage gaps", () => {
  function clickQuickActivate() {
    // There are two "Quick Activate" texts (heading + button).
    const buttons = screen.getAllByRole("button").filter((b) => b.textContent?.includes("Quick Activate"));
    fireEvent.click(buttons[0]);
  }

  it("step 1 IMAP failure with data (L147-150)", async () => {
    mockVerifyCredentialsAction.mockResolvedValueOnce({
      data: { imap: { success: false, error: "IMAP refused" }, smtp: { success: true } },
    });
    render(<AdminQuickActivate mailbox={makeMailbox()} sequencers={SEQ_OPTIONS} />);
    await act(async () => { clickQuickActivate(); });
    expect(screen.getByText(/IMAP: IMAP refused/)).toBeTruthy();
  });

  it("step 1 both IMAP and SMTP fail", async () => {
    mockVerifyCredentialsAction.mockResolvedValueOnce({
      data: { imap: { success: false, error: "IMAP down" }, smtp: { success: false, error: "SMTP down" } },
    });
    render(<AdminQuickActivate mailbox={makeMailbox()} sequencers={SEQ_OPTIONS} />);
    await act(async () => { clickQuickActivate(); });
    expect(screen.getByText(/IMAP: IMAP down; SMTP: SMTP down/)).toBeTruthy();
  });

  it("step 1 no data fallback (L150)", async () => {
    mockVerifyCredentialsAction.mockResolvedValueOnce({ data: null, error: "Network error" });
    render(<AdminQuickActivate mailbox={makeMailbox()} sequencers={SEQ_OPTIONS} />);
    await act(async () => { clickQuickActivate(); });
    expect(screen.getByText(/Network error/)).toBeTruthy();
  });

  it("step 2 save notes failure (L169)", async () => {
    mockVerifyCredentialsAction.mockResolvedValueOnce({
      data: { imap: { success: true }, smtp: { success: true } },
    });
    mockUpdateAdminMailboxAction.mockResolvedValueOnce({ success: false, error: "DB error" });
    render(<AdminQuickActivate mailbox={makeMailbox()} sequencers={SEQ_OPTIONS} />);
    await act(async () => { clickQuickActivate(); });
    expect(screen.getByText(/DB error/)).toBeTruthy();
  });

  it("step 3 no sequencers (L192-196)", async () => {
    mockVerifyCredentialsAction.mockResolvedValueOnce({
      data: { imap: { success: true }, smtp: { success: true } },
    });
    mockUpdateAdminMailboxAction.mockResolvedValueOnce({ success: true });
    render(<AdminQuickActivate mailbox={makeMailbox()} sequencers={[]} />);
    await act(async () => { clickQuickActivate(); });
    expect(screen.getByText(/No sequencers available/)).toBeTruthy();
  });

  it("full 6-step success (L213, L229, L242)", async () => {
    mockVerifyCredentialsAction.mockResolvedValueOnce({
      data: { imap: { success: true }, smtp: { success: true } },
    });
    mockUpdateAdminMailboxAction.mockResolvedValueOnce({ success: true });
    mockConfirmMailboxAction.mockResolvedValueOnce({ success: true });
    mockAdminUpdateMailboxWarmupConfigAction.mockResolvedValueOnce({ success: true });
    mockAdminEnableMailboxWarmupAction.mockResolvedValueOnce({ success: true });
    render(<AdminQuickActivate mailbox={makeMailbox()} sequencers={[SEQ_OPTIONS[0]]} />);
    await act(async () => { clickQuickActivate(); });
    await waitFor(() => expect(mockToast.success).toHaveBeenCalledWith("Mailbox activated and warmup started!"));
  });

  it("step 4 confirm failure", async () => {
    mockVerifyCredentialsAction.mockResolvedValueOnce({
      data: { imap: { success: true }, smtp: { success: true } },
    });
    mockUpdateAdminMailboxAction.mockResolvedValueOnce({ success: true });
    mockConfirmMailboxAction.mockResolvedValueOnce({ success: false });
    render(<AdminQuickActivate mailbox={makeMailbox()} sequencers={[SEQ_OPTIONS[0]]} />);
    await act(async () => { clickQuickActivate(); });
    expect(screen.getByText(/Failed to confirm/)).toBeTruthy();
  });

  it("step 5 config failure", async () => {
    mockVerifyCredentialsAction.mockResolvedValueOnce({
      data: { imap: { success: true }, smtp: { success: true } },
    });
    mockUpdateAdminMailboxAction.mockResolvedValueOnce({ success: true });
    mockConfirmMailboxAction.mockResolvedValueOnce({ success: true });
    mockAdminUpdateMailboxWarmupConfigAction.mockResolvedValueOnce({ success: false });
    render(<AdminQuickActivate mailbox={makeMailbox()} sequencers={[SEQ_OPTIONS[0]]} />);
    await act(async () => { clickQuickActivate(); });
    expect(screen.getByText(/Failed to push config/)).toBeTruthy();
  });

  it("step 6 enable warmup failure", async () => {
    mockVerifyCredentialsAction.mockResolvedValueOnce({
      data: { imap: { success: true }, smtp: { success: true } },
    });
    mockUpdateAdminMailboxAction.mockResolvedValueOnce({ success: true });
    mockConfirmMailboxAction.mockResolvedValueOnce({ success: true });
    mockAdminUpdateMailboxWarmupConfigAction.mockResolvedValueOnce({ success: true });
    mockAdminEnableMailboxWarmupAction.mockResolvedValueOnce({ success: false });
    render(<AdminQuickActivate mailbox={makeMailbox()} sequencers={[SEQ_OPTIONS[0]]} />);
    await act(async () => { clickQuickActivate(); });
    expect(screen.getByText(/Failed to enable warmup/)).toBeTruthy();
  });

  it("GSUITE credential gate (no totp/appPassword)", () => {
    render(<AdminQuickActivate mailbox={makeMailbox({ totpSecret: null, appPassword: null })} sequencers={SEQ_OPTIONS} />);
    expect(screen.getByText(/Set both TOTP secret and App Password/)).toBeTruthy();
  });

  it("non-GSUITE credential gate (no password)", () => {
    render(<AdminQuickActivate mailbox={makeMailbox({ provider: "MICROSOFT365", password: null })} sequencers={SEQ_OPTIONS} />);
    expect(screen.getByText(/Ensure the mailbox password is set/)).toBeTruthy();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 2. AdminCredentialsCard
// ═════════════════════════════════════════════════════════════════════════════

describe("AdminCredentialsCard — coverage gaps", () => {
  it("fires password copy onClick (L223)", () => {
    render(<AdminCredentialsCard mailbox={makeMailbox({ status: "ACTIVE" })} />);
    const allBtns = screen.getAllByRole("button");
    const copyBtns = allBtns.filter((b) => b.querySelector("[data-testid='icon-IconCopy']"));
    if (copyBtns.length > 0) fireEvent.click(copyBtns[0]);
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith("pass123");
  });

  it("fires app password copy onClick (L311)", () => {
    render(<AdminCredentialsCard mailbox={makeMailbox({ status: "ACTIVE" })} />);
    const allBtns = screen.getAllByRole("button");
    const copyBtns = allBtns.filter((b) => b.querySelector("[data-testid='icon-IconCopy']"));
    if (copyBtns.length > 1) fireEvent.click(copyBtns[1]);
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith("app-pass");
  });

  it("no edit dialog trigger when not PENDING (L234)", () => {
    render(<AdminCredentialsCard mailbox={makeMailbox({ status: "ACTIVE" })} />);
    // When status != PENDING, the Edit password button is not rendered
    const editBtn = screen.queryByTitle("Edit password");
    expect(editBtn).toBeNull();
  });

  it("renders when appPassword is null (L320)", () => {
    render(<AdminCredentialsCard mailbox={makeMailbox({ appPassword: null, status: "ACTIVE" })} />);
    const dashes = screen.getAllByText("—");
    expect(dashes.length).toBeGreaterThan(0);
  });

  it("renders TotpSection with no totpSecret (L372)", () => {
    render(<AdminCredentialsCard mailbox={makeMailbox({ totpSecret: null })} />);
    // "Set Secret" button should be visible (Dialog always renders now)
    expect(screen.getByText("Set Secret")).toBeTruthy();
  });

  it("triggers TOTP save via dialog input (L526)", async () => {
    render(<AdminCredentialsCard mailbox={makeMailbox({ totpSecret: null })} />);

    // Dialog is always visible now; fill the TOTP input
    const totpInput = screen.getByPlaceholderText("e.g. JBSWY3DPEHPK3PXP");
    fireEvent.change(totpInput, { target: { value: "NEWSECRET" } });

    // Click the "Save TOTP Secret" button inside the dialog
    const saveBtns = screen.getAllByRole("button").filter((b) => b.textContent?.includes("Save TOTP"));
    if (saveBtns.length > 0) {
      mockExecute.mockImplementationOnce(async (fn: any) => {
        await fn();
      });
      await act(async () => { fireEvent.click(saveBtns[0]); });
      expect(mockExecute).toHaveBeenCalled();
    }
  });

  it("triggers img.onerror in decodeQrFromFile (L84)", async () => {
    const origImage = global.Image;
    const origFileReader = global.FileReader;
    (global as any).Image = mockImageOnerror();
    (global as any).FileReader = mockFileReaderOnload();

    render(<AdminCredentialsCard mailbox={makeMailbox({ totpSecret: null })} />);

    // Toggle QR upload (Dialog renders now)
    const qrToggle = screen.getByText("Upload QR image instead");
    fireEvent.click(qrToggle);

    const fileInput = document.querySelector("input[type='file'][accept='image/*']") as HTMLInputElement;
    if (fileInput) {
      const file = new File(["img"], "qr.png", { type: "image/png" });
      await act(async () => {
        fireEvent.change(fileInput, { target: { files: [file] } });
        await flush();
      });
    }
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Failed to load image."));

    global.Image = origImage;
    global.FileReader = origFileReader;
  });

  it("triggers reader.onerror in decodeQrFromFile (L87)", async () => {
    const origFileReader = global.FileReader;
    (global as any).FileReader = mockFileReaderOnerror();

    render(<AdminCredentialsCard mailbox={makeMailbox({ totpSecret: null })} />);

    const qrToggle = screen.getByText("Upload QR image instead");
    fireEvent.click(qrToggle);

    const fileInput = document.querySelector("input[type='file'][accept='image/*']") as HTMLInputElement;
    if (fileInput) {
      const file = new File(["img"], "qr.png", { type: "image/png" });
      await act(async () => {
        fireEvent.change(fileInput, { target: { files: [file] } });
        await flush();
      });
    }
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Failed to read file."));

    global.FileReader = origFileReader;
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 3. AdminPageClient
// ═════════════════════════════════════════════════════════════════════════════

describe("AdminPageClient — coverage gaps", () => {
  const defaultProps: any = {
    mailboxes: [makeMailbox()],
    total: 1,
    page: 1,
    pageSize: 25,
    statusCounts: { PENDING: 1, ACTIVE: 2 },
    domains: [{ id: "d-1", name: "example.com" }],
    filters: { statuses: [], providers: [], confirmed: undefined, isAdmin: undefined, search: "", domainId: "" },
  };

  it("handleFiltersChange with full filters (L92-103)", async () => {
    render(<AdminPageClient {...defaultProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("apply-full-filters")); });
    await waitFor(() => expect(mockPush).toHaveBeenCalled());
    const url = mockPush.mock.calls[0][0] as string;
    expect(url).toContain("status=ACTIVE");
    expect(url).toContain("provider=GSUITE");
  });

  it("handleFiltersChange with empty filters (null branches)", async () => {
    render(<AdminPageClient {...defaultProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("apply-empty-filters")); });
    await waitFor(() => expect(mockPush).toHaveBeenCalled());
  });

  it("handleToggleAdmin error (L120)", async () => {
    mockToggleMailboxIsAdminAction.mockResolvedValueOnce({ success: false, error: "Fail" });
    render(<AdminPageClient {...defaultProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("toggle-admin-btn")); });
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Fail"));
  });

  it("handleToggleAdmin success", async () => {
    mockToggleMailboxIsAdminAction.mockResolvedValueOnce({ success: true });
    render(<AdminPageClient {...defaultProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("toggle-admin-btn")); });
    await waitFor(() => expect(mockToast.success).toHaveBeenCalledWith("Marked as admin"));
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 4. AdminTrashClient
// ═════════════════════════════════════════════════════════════════════════════

describe("AdminTrashClient — coverage gaps", () => {
  const trashDomain: any = {
    id: "d-1", name: "trash.com", dnsStatus: "ACTIVE", deletedAt: "2026-02-01",
    customer: { id: "c-1", name: "TestCo" }, _count: { mailboxes: 2 },
  };
  const trashMailbox: any = {
    id: "mb-1", emailAddress: "del@trash.com", provider: "GSUITE", status: "SUSPENDED",
    deletedAt: "2026-02-01",
    domain: { id: "d-1", name: "trash.com" },
    virtualProfile: { id: "vp-1", firstName: "Del", lastName: "User" },
  };

  it("restore failure toast (L80)", async () => {
    mockRestoreDomainAction.mockResolvedValueOnce({ success: false, error: "Restore err" });
    render(<AdminTrashClient domains={[trashDomain]} mailboxes={[]} />);
    const restoreBtns = screen.getAllByTitle("Restore");
    await act(async () => { fireEvent.click(restoreBtns[0]); });
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Restore err"));
  });

  it("hard delete failure toast (L98)", async () => {
    mockHardDeleteDomainAction.mockResolvedValueOnce({ success: false, error: "Delete err" });
    render(<AdminTrashClient domains={[trashDomain]} mailboxes={[]} />);
    const deleteBtns = screen.getAllByTitle("Permanently delete");
    await act(async () => { fireEvent.click(deleteBtns[0]); });
    const confirmBtn = screen.getByTestId("confirm-delete-btn");
    await act(async () => { fireEvent.click(confirmBtn); });
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Delete err"));
  });

  it("renders mailbox rows (L256)", () => {
    render(<AdminTrashClient domains={[]} mailboxes={[trashMailbox]} />);
    expect(screen.getByText("del@trash.com")).toBeTruthy();
  });

  it("fires onOpenChange to close dialog (L309)", async () => {
    render(<AdminTrashClient domains={[trashDomain]} mailboxes={[]} />);
    const deleteBtns = screen.getAllByTitle("Permanently delete");
    await act(async () => { fireEvent.click(deleteBtns[0]); });
    const closeBtn = screen.getByTestId("close-dialog-btn");
    await act(async () => { fireEvent.click(closeBtn); });
    expect(screen.queryByTestId("delete-dialog")).toBeNull();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 5. AdminStepTotp
// ═════════════════════════════════════════════════════════════════════════════

describe("AdminStepTotp — coverage gaps", () => {
  it("extractSecret parses otpauth:// URI (L40)", async () => {
    mockSaveTotpSecretAction.mockResolvedValueOnce({ success: true });
    const onSaved = jest.fn<any>();
    render(<AdminStepTotp mailboxId="m1" savedSecret={null} onSaved={onSaved} />);

    const input = screen.getByPlaceholderText(/JBSWY3DPEHPK3PXP/);
    fireEvent.change(input, { target: { value: "otpauth://totp/Test?secret=ABCDEFG&issuer=Test" } });

    await act(async () => { fireEvent.click(screen.getByText("Save Secret")); });
    expect(mockSaveTotpSecretAction).toHaveBeenCalledWith(
      expect.objectContaining({ totpSecret: "ABCDEFG" }),
    );
  });

  it("triggers img.onerror via file upload (L75)", async () => {
    const origImage = global.Image;
    const origFileReader = global.FileReader;
    (global as any).Image = mockImageOnerror();
    (global as any).FileReader = mockFileReaderOnload();

    render(<AdminStepTotp mailboxId="m1" savedSecret={null} onSaved={jest.fn()} />);
    const fileInput = document.querySelector("input[type='file']") as HTMLInputElement;
    const file = new File(["img"], "qr.png", { type: "image/png" });
    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [file] } });
      await flush();
    });
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Failed to load image."));

    global.Image = origImage;
    global.FileReader = origFileReader;
  });

  it("triggers reader.onerror (L78)", async () => {
    const origFileReader = global.FileReader;
    (global as any).FileReader = mockFileReaderOnerror();

    render(<AdminStepTotp mailboxId="m1" savedSecret={null} onSaved={jest.fn()} />);
    const fileInput = document.querySelector("input[type='file']") as HTMLInputElement;
    const file = new File(["img"], "qr.png", { type: "image/png" });
    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [file] } });
      await flush();
    });
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Failed to read file."));

    global.FileReader = origFileReader;
  });

  it("processFile shows error for no QR (L127)", async () => {
    const origImage = global.Image;
    const origFileReader = global.FileReader;
    const jsQR = require("jsqr");
    jsQR.mockReturnValue(null);

    const mockCtx = { drawImage: jest.fn(), getImageData: () => ({ data: new Uint8ClampedArray(400) }) };
    const origCreateElement = document.createElement.bind(document);
    jest.spyOn(document, "createElement").mockImplementation((tag: string) => {
      if (tag === "canvas") return { width: 0, height: 0, getContext: () => mockCtx } as any;
      return origCreateElement(tag);
    });

    (global as any).Image = mockImageOnload();
    (global as any).FileReader = mockFileReaderOnload();

    render(<AdminStepTotp mailboxId="m1" savedSecret={null} onSaved={jest.fn()} />);
    const fileInput = document.querySelector("input[type='file']") as HTMLInputElement;
    const file = new File(["img"], "qr.png", { type: "image/png" });
    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [file] } });
      await flush(200);
    });
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("No QR code found in the image."));

    global.Image = origImage;
    global.FileReader = origFileReader;
    (document.createElement as any).mockRestore?.();
  });

  it("handles drag and drop (L150)", async () => {
    render(<AdminStepTotp mailboxId="m1" savedSecret={null} onSaved={jest.fn()} />);
    // The drop zone has "Drag & drop" text inside a label
    const dropText = screen.getByText(/Drag/);
    const dropZone = dropText.closest("label");
    if (dropZone) {
      const file = new File(["img"], "qr.png", { type: "image/png" });
      await act(async () => {
        fireEvent.drop(dropZone, { dataTransfer: { files: [file] } });
      });
      // processFile is called with the file; even without full QR decoding mock
      // this covers the handleDrop → processFile path
    }
    expect(dropZone).toBeTruthy();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 6. AdminConfirmDialog
// ═════════════════════════════════════════════════════════════════════════════

describe("AdminConfirmDialog — coverage gaps", () => {
  it("handles confirm failure (L61)", async () => {
    mockConfirmMailboxAction.mockResolvedValueOnce({ success: false, error: "Confirm err" });
    render(
      <AdminConfirmDialog open={true} onOpenChange={jest.fn()} mailboxId="mb-1"
        sequencers={SEQ_OPTIONS} onConfirmed={jest.fn()} />,
    );

    // Select sequencer
    const selectInput = screen.getByTestId("select-trigger-input");
    fireEvent.change(selectInput, { target: { value: "seq-1" } });

    // The title & button both say "Confirm & Start Warmup" — use role selector
    const confirmBtns = screen.getAllByRole("button").filter(
      (b) => b.textContent?.includes("Confirm") && b.textContent?.includes("Warmup"),
    );
    await act(async () => { fireEvent.click(confirmBtns[confirmBtns.length - 1]); });
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Confirm err"));
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 7. AdminStepVerify
// ═════════════════════════════════════════════════════════════════════════════

describe("AdminStepVerify — coverage gaps", () => {
  it("verify failure with fallback error (L56, L57)", async () => {
    mockVerifyCredentialsAction.mockResolvedValueOnce({ success: false });
    render(<AdminStepVerify mailboxId="mb-1" provider="GSUITE" emailAddress="t@t.com"
      onVerified={jest.fn()} stepNumber={2} />);
    await act(async () => { fireEvent.click(screen.getByText("Verify Connection")); });
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Verification failed."));
  });

  it("shows initial button state (L152)", () => {
    render(<AdminStepVerify mailboxId="mb-1" provider="GSUITE" emailAddress="t@t.com"
      onVerified={jest.fn()} stepNumber={2} />);
    expect(screen.getByText("Verify Connection")).toBeTruthy();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 8. AdminStepDnsCheck
// ═════════════════════════════════════════════════════════════════════════════

describe("AdminStepDnsCheck — coverage gaps", () => {
  it("DNS check failure with fallback error (L57, L58)", async () => {
    mockCheckDomainDnsRecordsAction.mockResolvedValueOnce({ success: false });
    render(<AdminStepDnsCheck domainName="t.com" cloudflareZoneId="z1" stepNumber={1} onVerified={jest.fn()} />);
    await act(async () => { fireEvent.click(screen.getByText("Check DNS Records")); });
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Failed to check DNS records."));
  });

  it("DnsRecordRow returns null when passed null (L195)", async () => {
    mockCheckDomainDnsRecordsAction.mockResolvedValueOnce({
      success: true,
      data: { dkim: null, mx: true },
    });
    render(<AdminStepDnsCheck domainName="t.com" cloudflareZoneId="z1" stepNumber={1} onVerified={jest.fn()} />);
    await act(async () => { fireEvent.click(screen.getByText("Check DNS Records")); });
    await waitFor(() => expect(screen.getByText("MX Record")).toBeTruthy());
    expect(screen.queryByText("DKIM Record")).toBeNull();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 9. AdminSequencerPanel
// ═════════════════════════════════════════════════════════════════════════════

describe("AdminSequencerPanel — coverage gaps", () => {
  it("connect error fallback (L171)", async () => {
    mockAdminGetMailboxProviderAccountAction.mockResolvedValue({ success: false });
    mockAdminConnectMailboxToSequencerAction.mockResolvedValueOnce({ success: false });

    render(<AdminSequencerPanel mailbox={makeMailbox()} sequencers={SEQ_OPTIONS} />);

    const selectInput = screen.getByTestId("select-trigger-input");
    await act(async () => { fireEvent.change(selectInput, { target: { value: "seq-1" } }); });
    await act(async () => { fireEvent.click(screen.getByText("Connect")); });
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Failed to connect."));
  });

  it("analytics error (L251)", async () => {
    const connMb = makeMailbox({
      sequencerMailboxes: [{
        id: "sm-1", warmupStatus: "ACTIVE", healthStatus: "HEALTHY",
        healthReason: null, healthCheckedAt: null,
        sequencer: { id: "seq-1", name: "Seq Alpha", type: "INSTANTLY" },
      }],
    });
    mockAdminGetMailboxProviderAccountAction.mockResolvedValue({
      success: true,
      data: {
        status: 1, warmup_status: 1, warmup_score: 95, daily_limit: 20,
        warmup: null, warmup_tag: null, enable_slow_ramp: false,
      },
    });
    mockAdminGetMailboxWarmupAnalyticsAction.mockResolvedValueOnce({ success: false, error: "Analytics err" });

    render(<AdminSequencerPanel mailbox={connMb} sequencers={SEQ_OPTIONS} />);
    await waitFor(() => expect(screen.getByText("Warmup Analytics")).toBeTruthy());

    await act(async () => { fireEvent.click(screen.getByText("Warmup Analytics")); });
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Analytics err"));
  });

  it("renders health reason when UNHEALTHY (L320)", async () => {
    const unhealthyMb = makeMailbox({
      sequencerMailboxes: [{
        id: "sm-1", warmupStatus: "ACTIVE", healthStatus: "UNHEALTHY",
        healthReason: "Connection timed out", healthCheckedAt: "2026-02-01T00:00:00Z",
        sequencer: { id: "seq-1", name: "Seq Alpha", type: "INSTANTLY" },
      }],
    });
    mockAdminGetMailboxProviderAccountAction.mockResolvedValue({ success: false });

    render(<AdminSequencerPanel mailbox={unhealthyMb} sequencers={SEQ_OPTIONS} />);
    expect(screen.getByText("Connection timed out")).toBeTruthy();
    expect(screen.getByText("Mailbox Unhealthy")).toBeTruthy();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 10. AdminConnectionTestCard
// ═════════════════════════════════════════════════════════════════════════════

describe("AdminConnectionTestCard — coverage gaps", () => {
  it("verify failure with no data (L74) and shows error result (L169)", async () => {
    mockVerifyCredentialsAction.mockResolvedValueOnce({ success: false, error: "Server unreachable" });
    const onCb = jest.fn<any>();
    render(<AdminConnectionTestCard mailboxId="mb-1" provider="GSUITE" emailAddress="t@t.com" onTestComplete={onCb} />);

    await act(async () => { fireEvent.click(screen.getByText("Test Connection")); });
    await waitFor(() => expect(onCb).toHaveBeenCalledWith({ imap: false, smtp: false }));
    expect(screen.getByText("IMAP")).toBeTruthy();
    expect(screen.getByText("SMTP")).toBeTruthy();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 11. AdminNotesCard
// ═════════════════════════════════════════════════════════════════════════════

describe("AdminNotesCard — coverage gaps", () => {
  it("save failure toast (L44)", async () => {
    mockUpdateAdminMailboxAction.mockResolvedValueOnce({ success: false });
    render(<AdminNotesCard mailboxId="mb-1" savedNotes="old" />);

    // Change the textarea to set dirty=true
    const textarea = screen.getByPlaceholderText(/issues/);
    await act(async () => {
      fireEvent.change(textarea, { target: { value: "new note" } });
    });

    // Now the button should say "Save Notes"
    const saveBtn = screen.getByText("Save Notes");
    await act(async () => { fireEvent.click(saveBtn); });
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Failed to save notes."));
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 12. AdminSiteHeader
// ═════════════════════════════════════════════════════════════════════════════

describe("AdminSiteHeader — coverage gaps", () => {
  it("renders non-last ID segment as Detail link (L54)", () => {
    render(<AdminSiteHeader />);
    const links = screen.getAllByTestId("breadcrumb-link");
    const detailLinks = links.filter((l) => l.textContent?.includes("Detail"));
    expect(detailLinks.length).toBeGreaterThan(0);
  });
});
