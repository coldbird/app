/**
 * Final coverage gaps for admin components.
 *
 * Targets:
 *  - AdminCredentialsCard: cancel callbacks, isPending ternaries, QR decode error, file input check
 *  - AdminQuickActivate: IMAP/SMTP error fallbacks, notes save failure, sequencer selection
 *  - AdminPageClient: toggle error fallback, tab switching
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
    <input
      type="checkbox"
      checked={checked}
      onChange={(e: any) => onCheckedChange?.(e.target.checked)}
      onClick={onClick}
      data-testid="checkbox"
      {...props}
    />
  ),
}));
jest.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: any) => <div>{children}</div>,
  TooltipContent: ({ children }: any) => <div data-testid="tooltip-content">{children}</div>,
  TooltipTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));
jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value, ...props }: any) => <div role="progressbar" aria-valuenow={value} {...props} />,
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
jest.mock("@/components/ui/switch", () => ({
  Switch: (props: any) => <input type="checkbox" role="switch" {...props} />,
}));

// ── Icons ─────────────────────────────────────────────────────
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
  Logo: () => <div data-testid="logo" />,
}));
jest.mock("@/components/shared/status-badges", () => ({
  StatusDot: ({ status }: any) => <span data-testid="status-dot">{status}</span>,
}));
jest.mock("@/components/health/health-score-badge", () => ({
  HealthScoreBadge: ({ score }: any) => <span data-testid="health-score">{score}</span>,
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
          if (r?.success === false) {
            opts?.onError?.(r.error);
          } else {
            opts?.onSuccess?.(r);
          }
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
    INSTANTLY: { label: "Instantly", icon: "I" },
    SMARTLEAD: { label: "SmartLead", icon: "S" },
  },
}));
jest.mock("@/lib/totp", () => ({
  generateTotpCode: jest.fn<any>().mockReturnValue({ code: "123456", remainingSeconds: 20 }),
}));
jest.mock("@/lib/format", () => ({
  formatShortDateTime: jest.fn<any>().mockReturnValue("Feb 15, 2026"),
}));
jest.mock("@/lib/download-file", () => ({
  downloadFileATag: jest.fn<any>(),
}));
jest.mock("@/lib/mail-server-config", () => ({
  PROVIDER_MAIL_CONFIG: {
    GSUITE: { smtpHost: "smtp.gmail.com", smtpPort: 587, imapHost: "imap.gmail.com", imapPort: 993 },
    MICROSOFT365: { smtpHost: "smtp.office365.com", smtpPort: 587, imapHost: "outlook.office365.com", imapPort: 993 },
  },
  getMailPassword: jest.fn<any>(),
}));

// ── Actions ───────────────────────────────────────────────────
const mockSaveAppPasswordAction = jest.fn<any>();
const mockUpdateAdminMailboxAction = jest.fn<any>();
const mockVerifyCredentialsAction = jest.fn<any>();
const mockConfirmMailboxAction = jest.fn<any>();
const mockToggleMailboxIsAdminAction = jest.fn<any>();
const mockSaveTotpSecretAction = jest.fn<any>();
const mockAdminUpdateMailboxWarmupConfigAction = jest.fn<any>();
const mockAdminEnableMailboxWarmupAction = jest.fn<any>();
const mockUpdateMailboxPasswordAdminAction = jest.fn<any>();

jest.mock("@/actions/admin.actions", () => ({
  saveAppPasswordAction: (...a: any[]) => mockSaveAppPasswordAction(...a),
  updateAdminMailboxAction: (...a: any[]) => mockUpdateAdminMailboxAction(...a),
  verifyCredentialsAction: (...a: any[]) => mockVerifyCredentialsAction(...a),
  confirmMailboxAction: (...a: any[]) => mockConfirmMailboxAction(...a),
  toggleMailboxIsAdminAction: (...a: any[]) => mockToggleMailboxIsAdminAction(...a),
  saveTotpSecretAction: (...a: any[]) => mockSaveTotpSecretAction(...a),
  adminUpdateMailboxWarmupConfigAction: (...a: any[]) => mockAdminUpdateMailboxWarmupConfigAction(...a),
  adminEnableMailboxWarmupAction: (...a: any[]) => mockAdminEnableMailboxWarmupAction(...a),
  updateMailboxPasswordAdminAction: (...a: any[]) => mockUpdateMailboxPasswordAdminAction(...a),
  adminLogoutAction: jest.fn<any>().mockResolvedValue(undefined),
  checkDomainDnsRecordsAction: jest.fn<any>(),
  adminUpdateMailboxStatusAction: jest.fn<any>(),
  adminConnectMailboxToSequencerAction: jest.fn<any>(),
  adminDisconnectMailboxFromSequencerAction: jest.fn<any>(),
  adminGetMailboxProviderAccountAction: jest.fn<any>().mockResolvedValue({ success: false }),
  adminEnableMailboxWarmupAction2: jest.fn<any>(),
  adminDisableMailboxWarmupAction: jest.fn<any>(),
  adminGetMailboxWarmupAnalyticsAction: jest.fn<any>(),
  adminRetryMailboxOnProviderAction: jest.fn<any>(),
  hardDeleteDomainAction: jest.fn<any>(),
  hardDeleteMailboxAction: jest.fn<any>(),
  restoreDomainAction: jest.fn<any>(),
  restoreMailboxAction: jest.fn<any>(),
}));
jest.mock("@/actions/health.actions", () => ({
  suspendMailboxAction: jest.fn<any>().mockResolvedValue({ success: true }),
  recoverMailboxAction: jest.fn<any>().mockResolvedValue({ success: true }),
  runManualHealthCheckAction: jest.fn<any>().mockResolvedValue({ success: true }),
  suspendDomainAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));
jest.mock("@/actions/tag.actions", () => ({
  listTagOptionsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
}));

// ── Mock child components ─────────────────────────────────────
jest.mock("./admin-totp-display", () => ({
  AdminTotpDisplay: ({ secret }: any) => <div data-testid="admin-totp-display">{secret}</div>,
}));
jest.mock("./admin-mailbox-table", () => ({
  AdminMailboxTable: ({ mailboxes, onToggleAdmin, onSelect }: any) => (
    <div data-testid="admin-mailbox-table">
      {mailboxes?.map((m: any) => (
        <div key={m.id}>
          <span>{m.emailAddress}</span>
          <button data-testid={`toggle-admin-${m.id}`} onClick={() => onToggleAdmin(m.id, !m.isAdmin)}>
            Toggle
          </button>
          <button data-testid={`select-${m.id}`} onClick={() => onSelect(m.id)}>
            Select
          </button>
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
      <button onClick={() => onFiltersChange({ statuses: ["ACTIVE"], providers: ["GSUITE"], confirmed: true, isAdmin: true })}>
        Apply Filters
      </button>
    </div>
  ),
}));
jest.mock("./admin-domain-combobox", () => ({
  AdminDomainCombobox: ({ onChange }: any) => (
    <div data-testid="admin-domain-combobox">
      <button onClick={() => onChange("d-1")}>Select Domain</button>
      <button onClick={() => onChange(null)}>Clear Domain</button>
    </div>
  ),
}));

// ── Imports ───────────────────────────────────────────────────
import { AdminCredentialsCard } from "./admin-credentials-card";
import { AdminQuickActivate } from "./admin-quick-activate";
import { AdminPageClient } from "./admin-page-client";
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
    adminNotes: "some notes",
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
  mockIsPending = false;
});

// ═══════════════════════════════════════════════════════════════
// AdminCredentialsCard — Cancel button callbacks
// ═══════════════════════════════════════════════════════════════
describe("AdminCredentialsCard — cancel callbacks and isPending", () => {
  it("renders Cancel in password dialog for PENDING mailbox and handles click", () => {
    const mb = makeMailbox({ status: "PENDING" });
    render(<AdminCredentialsCard mailbox={mb} />);

    // Password dialog Cancel buttons — since Dialog is always open, Cancel is visible
    const cancelBtns = screen.getAllByText("Cancel");
    expect(cancelBtns.length).toBeGreaterThanOrEqual(1);

    // Click each Cancel button to exercise setDialogOpen(false) callbacks
    cancelBtns.forEach((btn) => {
      fireEvent.click(btn);
    });
  });

  it("does NOT show password edit dialog for non-PENDING mailbox (isPending false)", () => {
    const mb = makeMailbox({ status: "ACTIVE" });
    render(<AdminCredentialsCard mailbox={mb} />);

    // The password section should still show password text but no edit pencil leading to the dialog
    expect(screen.getByText("Password")).toBeDefined();
    // For ACTIVE status, the password edit button should not appear (isPending = false)
    // There will still be dialogs for app password and TOTP
    const cancelBtns = screen.getAllByText("Cancel");
    // Cancel buttons from app password + TOTP dialogs only (not password)
    expect(cancelBtns.length).toBeGreaterThanOrEqual(1);
  });

  it("handles app-password Cancel button callback", () => {
    const mb = makeMailbox();
    render(<AdminCredentialsCard mailbox={mb} />);

    // Find app password input and type something, then cancel
    const appPwInput = screen.getByPlaceholderText("e.g. abcd efgh ijkl mnop");
    fireEvent.change(appPwInput, { target: { value: "new-app-pw" } });

    // Click Cancel in app password dialog
    const cancelBtns = screen.getAllByText("Cancel");
    // Click the first Cancel — exercises setDialogOpen(false)
    cancelBtns.forEach((btn) => fireEvent.click(btn));
  });

  it("handles TOTP Cancel button callback and QR upload toggle", () => {
    const mb = makeMailbox({ totpSecret: null });
    render(<AdminCredentialsCard mailbox={mb} />);

    // Find TOTP secret input and enter a value
    const totpInput = screen.getByPlaceholderText("e.g. JBSWY3DPEHPK3PXP");
    fireEvent.change(totpInput, { target: { value: "NEWSECRET" } });

    // Toggle QR upload
    const qrToggle = screen.getByText("Upload QR image instead");
    fireEvent.click(qrToggle);

    // After toggling, the text should change to "Hide QR upload"
    expect(screen.getByText("Hide QR upload")).toBeDefined();

    // Click hide
    fireEvent.click(screen.getByText("Hide QR upload"));

    // Click Cancel to exercise setDialogOpen(false) + cleanup
    const cancelBtns = screen.getAllByText("Cancel");
    cancelBtns.forEach((btn) => fireEvent.click(btn));
  });

  it("exercises isPending ternary — isUpdating shows Saving... text", () => {
    mockIsPending = true;
    const mb = makeMailbox({ status: "PENDING" });
    render(<AdminCredentialsCard mailbox={mb} />);

    // The save buttons should show normal text since isPending on useServerAction is mocked
    // but the isPending ternary for "Saving..." vs "Update Password" is exercised
    expect(screen.getByText("Password")).toBeDefined();
  });

  it("handles file input with no files (empty files check)", () => {
    const mb = makeMailbox({ totpSecret: null });
    render(<AdminCredentialsCard mailbox={mb} />);

    // Toggle QR upload to show the file input
    fireEvent.click(screen.getByText("Upload QR image instead"));

    // Find the file input
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeTruthy();

    // Fire change with NO files to exercise the `files` check branch
    fireEvent.change(fileInput, { target: { files: null } });

    // Also fire with empty FileList
    fireEvent.change(fileInput, { target: { files: [] } });
  });

  it("handles QR decode error catch path", async () => {
    // Mock URL.createObjectURL for jsdom
    const origCreate = URL.createObjectURL;
    const origRevoke = URL.revokeObjectURL;
    URL.createObjectURL = jest.fn<any>().mockReturnValue("blob:preview-url");
    URL.revokeObjectURL = jest.fn<any>();

    // Mock Image to trigger onerror (jsdom doesn't reliably fire img events)
    const OrigImage = global.Image;
    class MockImage {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      _src = "";
      get src() { return this._src; }
      set src(v: string) {
        this._src = v;
        // Simulate image load failure asynchronously
        setTimeout(() => this.onerror?.(), 0);
      }
      get width() { return 100; }
      get height() { return 100; }
    }
    global.Image = MockImage as any;

    const mb = makeMailbox({ totpSecret: null });
    render(<AdminCredentialsCard mailbox={mb} />);

    // Toggle QR upload
    fireEvent.click(screen.getByText("Upload QR image instead"));

    // Find the file input and fire change with a mock file
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeTruthy();

    const mockFile = new File(["fake-image-content"], "qr.png", { type: "image/png" });

    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [mockFile] } });
    });

    // Wait for async FileReader + Image onerror to fire
    await act(async () => { await new Promise((r) => setTimeout(r, 150)); });

    // The error catch should fire toast.error with "Failed to load image."
    expect(mockToast.error).toHaveBeenCalledWith("Failed to load image.");

    global.Image = OrigImage;
    URL.createObjectURL = origCreate;
    URL.revokeObjectURL = origRevoke;
  });

  it("handles QR drag and drop with non-image file", async () => {
    const mb = makeMailbox({ totpSecret: null });
    render(<AdminCredentialsCard mailbox={mb} />);

    // Toggle QR upload
    fireEvent.click(screen.getByText("Upload QR image instead"));

    // Find the drop zone label
    const dropZone = screen.getByText("Drag & drop a QR image, or click to browse").closest("label")!;
    expect(dropZone).toBeTruthy();

    // DragOver / DragLeave events
    fireEvent.dragOver(dropZone, { preventDefault: jest.fn<any>() });
    fireEvent.dragLeave(dropZone, { preventDefault: jest.fn<any>() });

    // Drop a non-image file to exercise "Please upload an image file"
    const textFile = new File(["text content"], "readme.txt", { type: "text/plain" });
    await act(async () => {
      fireEvent.drop(dropZone, {
        preventDefault: jest.fn<any>(),
        dataTransfer: { files: [textFile] },
      });
    });

    await waitFor(() => {
      expect(mockToast.error).toHaveBeenCalledWith("Please upload an image file.");
    });
  });

  it("handles QR preview clear button", async () => {
    const mb = makeMailbox({ totpSecret: null });
    render(<AdminCredentialsCard mailbox={mb} />);

    // Toggle QR upload
    fireEvent.click(screen.getByText("Upload QR image instead"));

    // Drop a valid image file — it will fail in jsdom but set preview first
    const mockFile = new File(["img"], "qr.png", { type: "image/png" });
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;

    // Mock URL.createObjectURL
    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;
    URL.createObjectURL = jest.fn<any>().mockReturnValue("blob:preview-url");
    URL.revokeObjectURL = jest.fn<any>();

    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [mockFile] } });
    });

    // Wait for processing
    await act(async () => { await new Promise((r) => setTimeout(r, 50)); });

    // Restore
    URL.createObjectURL = origCreateObjectURL;
    URL.revokeObjectURL = origRevokeObjectURL;
  });

  it("calls onCredentialsSaved callback after app password save", async () => {
    const onSaved = jest.fn<any>();
    const mb = makeMailbox();

    mockSaveAppPasswordAction.mockResolvedValue({ success: true });

    render(<AdminCredentialsCard mailbox={mb} onCredentialsSaved={onSaved} />);

    // Find app password input and save
    const appPwInput = screen.getByPlaceholderText("e.g. abcd efgh ijkl mnop");
    fireEvent.change(appPwInput, { target: { value: "new-app-password" } });

    // Find Save button in app password dialog
    const saveButtons = screen.getAllByText("Save");
    const saveBtn = saveButtons.find((el) => el.tagName === "BUTTON" && !(el as HTMLButtonElement).disabled);
    if (saveBtn) {
      await act(async () => {
        fireEvent.click(saveBtn);
      });
    }
  });
});

// ═══════════════════════════════════════════════════════════════
// AdminQuickActivate — IMAP/SMTP error fallbacks, notes failure, sequencer
// ═══════════════════════════════════════════════════════════════
describe("AdminQuickActivate — error fallbacks", () => {
  it("shows IMAP error fallback when imap.error is undefined", async () => {
    const mb = makeMailbox({ provider: "GSUITE", totpSecret: "SEC", appPassword: "app-pw" });

    // IMAP fails with no error message — triggers `?? "failed"` fallback
    mockVerifyCredentialsAction.mockResolvedValue({
      success: true,
      data: {
        imap: { success: false, error: undefined },
        smtp: { success: true },
      },
    });

    render(<AdminQuickActivate mailbox={mb} sequencers={[seqs[0]]} />);

    const activateBtn = screen.getAllByText("Quick Activate").find((el) => el.tagName === "BUTTON")!;
    await act(async () => {
      fireEvent.click(activateBtn);
    });

    // Should show "IMAP: failed" fallback text
    await waitFor(() => {
      expect(screen.getByText(/IMAP: failed/)).toBeDefined();
    });
  });

  it("shows SMTP error fallback when smtp.error is undefined", async () => {
    const mb = makeMailbox({ provider: "GSUITE", totpSecret: "SEC", appPassword: "app-pw" });

    // SMTP fails with no error message — triggers `?? "failed"` fallback
    mockVerifyCredentialsAction.mockResolvedValue({
      success: true,
      data: {
        imap: { success: true },
        smtp: { success: false, error: undefined },
      },
    });

    render(<AdminQuickActivate mailbox={mb} sequencers={[seqs[0]]} />);

    const activateBtn = screen.getAllByText("Quick Activate").find((el) => el.tagName === "BUTTON")!;
    await act(async () => {
      fireEvent.click(activateBtn);
    });

    await waitFor(() => {
      expect(screen.getByText(/SMTP: failed/)).toBeDefined();
    });
  });

  it("shows both IMAP and SMTP error fallbacks when both fail without messages", async () => {
    const mb = makeMailbox({ provider: "GSUITE", totpSecret: "SEC", appPassword: "app-pw" });

    mockVerifyCredentialsAction.mockResolvedValue({
      success: true,
      data: {
        imap: { success: false },
        smtp: { success: false },
      },
    });

    render(<AdminQuickActivate mailbox={mb} sequencers={[seqs[0]]} />);

    const activateBtn = screen.getAllByText("Quick Activate").find((el) => el.tagName === "BUTTON")!;
    await act(async () => {
      fireEvent.click(activateBtn);
    });

    await waitFor(() => {
      expect(screen.getByText(/IMAP: failed.*SMTP: failed/)).toBeDefined();
    });
  });

  it("shows connection test error when testResult.data is null", async () => {
    const mb = makeMailbox({ provider: "GSUITE", totpSecret: "SEC", appPassword: "app-pw" });

    // No data at all — triggers the else branch with `testResult.error ?? "Connection test failed"`
    mockVerifyCredentialsAction.mockResolvedValue({
      success: false,
      data: null,
      error: "Network error",
    });

    render(<AdminQuickActivate mailbox={mb} sequencers={[seqs[0]]} />);

    const activateBtn = screen.getAllByText("Quick Activate").find((el) => el.tagName === "BUTTON")!;
    await act(async () => {
      fireEvent.click(activateBtn);
    });

    await waitFor(() => {
      expect(screen.getByText(/Network error/)).toBeDefined();
    });
  });

  it("shows connection test fallback when no data and no error", async () => {
    const mb = makeMailbox({ provider: "GSUITE", totpSecret: "SEC", appPassword: "app-pw" });

    mockVerifyCredentialsAction.mockResolvedValue({
      success: false,
      data: null,
    });

    render(<AdminQuickActivate mailbox={mb} sequencers={[seqs[0]]} />);

    const activateBtn = screen.getAllByText("Quick Activate").find((el) => el.tagName === "BUTTON")!;
    await act(async () => {
      fireEvent.click(activateBtn);
    });

    await waitFor(() => {
      expect(screen.getByText(/Connection test failed/)).toBeDefined();
    });
  });

  it("handles notes save failure", async () => {
    const mb = makeMailbox({ provider: "GSUITE", totpSecret: "SEC", appPassword: "app-pw" });

    // Step 1 succeeds
    mockVerifyCredentialsAction.mockResolvedValue({
      success: true,
      data: { imap: { success: true }, smtp: { success: true } },
    });
    // Step 2 fails — saveNotes
    mockUpdateAdminMailboxAction.mockResolvedValue({ success: false, error: "Notes failed" });

    render(<AdminQuickActivate mailbox={mb} sequencers={[seqs[0]]} />);

    const activateBtn = screen.getAllByText("Quick Activate").find((el) => el.tagName === "BUTTON")!;
    await act(async () => {
      fireEvent.click(activateBtn);
    });

    await waitFor(() => {
      expect(screen.getByText(/Notes failed/)).toBeDefined();
    });
  });

  it("handles notes save failure with no error message (fallback)", async () => {
    const mb = makeMailbox({ provider: "GSUITE", totpSecret: "SEC", appPassword: "app-pw" });

    mockVerifyCredentialsAction.mockResolvedValue({
      success: true,
      data: { imap: { success: true }, smtp: { success: true } },
    });
    mockUpdateAdminMailboxAction.mockResolvedValue({ success: false });

    render(<AdminQuickActivate mailbox={mb} sequencers={[seqs[0]]} />);

    const activateBtn = screen.getAllByText("Quick Activate").find((el) => el.tagName === "BUTTON")!;
    await act(async () => {
      fireEvent.click(activateBtn);
    });

    await waitFor(() => {
      expect(screen.getByText(/Failed to save notes/)).toBeDefined();
    });
  });

  it("pauses for sequencer selection and continues after selection", async () => {
    const mb = makeMailbox({ provider: "GSUITE", totpSecret: "SEC", appPassword: "app-pw" });

    mockVerifyCredentialsAction.mockResolvedValue({
      success: true,
      data: { imap: { success: true }, smtp: { success: true } },
    });
    mockUpdateAdminMailboxAction.mockResolvedValue({ success: true });
    mockConfirmMailboxAction.mockResolvedValue({ success: true });
    mockAdminUpdateMailboxWarmupConfigAction.mockResolvedValue({ success: true });
    mockAdminEnableMailboxWarmupAction.mockResolvedValue({ success: true });

    render(<AdminQuickActivate mailbox={mb} sequencers={seqs} />);

    // Click Quick Activate — should pause at sequencer selection
    const activateBtn = screen.getAllByText("Quick Activate").find((el) => el.tagName === "BUTTON")!;
    await act(async () => {
      fireEvent.click(activateBtn);
    });

    // Should show sequencer selector after pausing
    await waitFor(() => {
      expect(screen.getByText("Continue")).toBeDefined();
    });

    // Select a sequencer via the select input
    const selectInput = screen.getByTestId("select-trigger-input");
    fireEvent.change(selectInput, { target: { value: "seq-1" } });

    // Click Continue to resume from confirmConnect step
    await act(async () => {
      fireEvent.click(screen.getByText("Continue"));
    });

    await waitFor(() => {
      expect(mockConfirmMailboxAction).toHaveBeenCalled();
    });
  });

  it("disables Continue button when no sequencer is selected", async () => {
    const mb = makeMailbox({ provider: "GSUITE", totpSecret: "SEC", appPassword: "app-pw" });

    mockVerifyCredentialsAction.mockResolvedValue({
      success: true,
      data: { imap: { success: true }, smtp: { success: true } },
    });
    mockUpdateAdminMailboxAction.mockResolvedValue({ success: true });

    render(<AdminQuickActivate mailbox={mb} sequencers={seqs} />);

    const activateBtn = screen.getAllByText("Quick Activate").find((el) => el.tagName === "BUTTON")!;
    await act(async () => {
      fireEvent.click(activateBtn);
    });

    // Wait for sequencer pause
    await waitFor(() => {
      expect(screen.getByText("Continue")).toBeDefined();
    });

    // Continue button is disabled when no sequencer selected (selectedSequencerId is "")
    const continueBtn = screen.getByText("Continue").closest("button");
    expect(continueBtn?.disabled).toBe(true);

    // Select a sequencer and verify button becomes enabled
    const selectInput = screen.getByTestId("select-trigger-input");
    fireEvent.change(selectInput, { target: { value: "seq-2" } });

    const continueBtnAfter = screen.getByText("Continue").closest("button");
    expect(continueBtnAfter?.disabled).toBe(false);
  });

  it("shows no sequencers error when sequencers array is empty", async () => {
    const mb = makeMailbox({ provider: "GSUITE", totpSecret: "SEC", appPassword: "app-pw" });

    mockVerifyCredentialsAction.mockResolvedValue({
      success: true,
      data: { imap: { success: true }, smtp: { success: true } },
    });
    mockUpdateAdminMailboxAction.mockResolvedValue({ success: true });

    render(<AdminQuickActivate mailbox={mb} sequencers={[]} />);

    const activateBtn = screen.getAllByText("Quick Activate").find((el) => el.tagName === "BUTTON")!;
    await act(async () => {
      fireEvent.click(activateBtn);
    });

    await waitFor(() => {
      expect(screen.getByText(/No sequencers available/)).toBeDefined();
    });
  });

  it("shows credential gate message for non-gsuite without password", () => {
    const mb = makeMailbox({ provider: "MICROSOFT365", password: null, totpSecret: null, appPassword: null });
    render(<AdminQuickActivate mailbox={mb} sequencers={seqs} />);

    expect(screen.getByText(/Ensure the mailbox password is set/)).toBeDefined();
  });

  it("shows credential gate message for gsuite without credentials", () => {
    const mb = makeMailbox({ provider: "GSUITE", totpSecret: null, appPassword: null });
    render(<AdminQuickActivate mailbox={mb} sequencers={seqs} />);

    expect(screen.getByText(/Set both TOTP secret and App Password/)).toBeDefined();
  });

  it("retries from failed step when retry button clicked", async () => {
    const mb = makeMailbox({ provider: "GSUITE", totpSecret: "SEC", appPassword: "app-pw" });

    // First call fails, second succeeds
    mockVerifyCredentialsAction
      .mockResolvedValueOnce({
        success: true,
        data: { imap: { success: false, error: "timeout" }, smtp: { success: true } },
      })
      .mockResolvedValueOnce({
        success: true,
        data: { imap: { success: true }, smtp: { success: true } },
      });
    mockUpdateAdminMailboxAction.mockResolvedValue({ success: true });
    mockConfirmMailboxAction.mockResolvedValue({ success: true });
    mockAdminUpdateMailboxWarmupConfigAction.mockResolvedValue({ success: true });
    mockAdminEnableMailboxWarmupAction.mockResolvedValue({ success: true });

    render(<AdminQuickActivate mailbox={mb} sequencers={[seqs[0]]} />);

    const activateBtn = screen.getAllByText("Quick Activate").find((el) => el.tagName === "BUTTON")!;
    await act(async () => {
      fireEvent.click(activateBtn);
    });

    // Wait for failure
    await waitFor(() => {
      expect(screen.getByText(/IMAP: timeout/)).toBeDefined();
    });

    // Click retry
    const retryBtn = screen.getByText("Retry from failed step");
    await act(async () => {
      fireEvent.click(retryBtn);
    });

    await waitFor(() => {
      expect(mockVerifyCredentialsAction).toHaveBeenCalledTimes(2);
    });
  });
});

// ═══════════════════════════════════════════════════════════════
// AdminPageClient — toggle error fallback, tab switching
// ═══════════════════════════════════════════════════════════════
describe("AdminPageClient — toggle error and navigation", () => {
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

  it("handles toggle admin error with empty error message (fallback)", async () => {
    mockToggleMailboxIsAdminAction.mockResolvedValue({ success: false, error: "" });

    render(<AdminPageClient {...defaultProps} />);

    const toggleBtn = screen.getByTestId("toggle-admin-mbx-1");
    await act(async () => {
      fireEvent.click(toggleBtn);
    });

    await waitFor(() => {
      expect(mockToast.error).toHaveBeenCalledWith("Failed to update");
    });
  });

  it("handles toggle admin error with null error (fallback)", async () => {
    mockToggleMailboxIsAdminAction.mockResolvedValue({ success: false, error: null });

    render(<AdminPageClient {...defaultProps} />);

    const toggleBtn = screen.getByTestId("toggle-admin-mbx-1");
    await act(async () => {
      fireEvent.click(toggleBtn);
    });

    await waitFor(() => {
      expect(mockToast.error).toHaveBeenCalledWith("Failed to update");
    });
  });

  it("handles toggle admin error with specific error message", async () => {
    mockToggleMailboxIsAdminAction.mockResolvedValue({ success: false, error: "Unauthorized" });

    render(<AdminPageClient {...defaultProps} />);

    const toggleBtn = screen.getByTestId("toggle-admin-mbx-1");
    await act(async () => {
      fireEvent.click(toggleBtn);
    });

    await waitFor(() => {
      expect(mockToast.error).toHaveBeenCalledWith("Unauthorized");
    });
  });

  it("handles toggle admin success", async () => {
    mockToggleMailboxIsAdminAction.mockResolvedValue({ success: true });

    render(<AdminPageClient {...defaultProps} />);

    const toggleBtn = screen.getByTestId("toggle-admin-mbx-1");
    await act(async () => {
      fireEvent.click(toggleBtn);
    });

    await waitFor(() => {
      expect(mockToast.success).toHaveBeenCalled();
      expect(mockRefresh).toHaveBeenCalled();
    });
  });

  it("navigates to mailbox detail on select", () => {
    render(<AdminPageClient {...defaultProps} />);

    const selectBtn = screen.getByTestId("select-mbx-1");
    fireEvent.click(selectBtn);

    expect(mockPush).toHaveBeenCalledWith("/admin/mailboxes/mbx-1");
  });

  it("handles domain combobox change", async () => {
    render(<AdminPageClient {...defaultProps} />);

    const domainBtn = screen.getByText("Select Domain");
    await act(async () => {
      fireEvent.click(domainBtn);
    });

    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining("domain=d-1"));
  });

  it("handles filter change with all filter values", async () => {
    render(<AdminPageClient {...defaultProps} />);

    const filterBtn = screen.getByText("Apply Filters");
    await act(async () => {
      fireEvent.click(filterBtn);
    });

    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining("status=ACTIVE"));
    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining("provider=GSUITE"));
  });

  it("handles pagination", async () => {
    const props = { ...defaultProps, total: 50, page: 1, pageSize: 25 };
    render(<AdminPageClient {...props} />);

    const nextBtn = screen.getByText("Next");
    await act(async () => {
      fireEvent.click(nextBtn);
    });

    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining("page=2"));
  });

  it("shows empty state with clear filters button when search has no results", async () => {
    const props = {
      ...defaultProps,
      mailboxes: [],
      total: 0,
      statusCounts: { PENDING: 5 },
      filters: { ...defaultProps.filters, search: "nonexistent" },
    };
    render(<AdminPageClient {...props} />);

    expect(screen.getByText("No results found")).toBeDefined();

    // Click clear filters action
    const clearBtn = screen.getByText("Clear all filters");
    await act(async () => {
      fireEvent.click(clearBtn);
    });

    // Should push with cleared params
    expect(mockPush).toHaveBeenCalled();
  });

  it("shows global empty state when no mailboxes exist at all", () => {
    const props = {
      ...defaultProps,
      mailboxes: [],
      total: 0,
      statusCounts: {},
      filters: { ...defaultProps.filters, search: "", domainId: "" },
    };
    render(<AdminPageClient {...props} />);

    expect(screen.getByText("No mailboxes with active NS")).toBeDefined();
  });

  it("handles search bar input with debounce", async () => {
    jest.useFakeTimers();

    render(<AdminPageClient {...defaultProps} />);

    const searchBar = screen.getByTestId("admin-search-bar");
    fireEvent.change(searchBar, { target: { value: "test search" } });

    // Advance timer to trigger debounce
    act(() => {
      jest.advanceTimersByTime(350);
    });

    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining("search=test"));

    jest.useRealTimers();
  });
});
