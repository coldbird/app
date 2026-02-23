/**
 * Coverage tests for admin components with deep callback paths and complex interactions.
 *
 * Covers: AdminStepTotp (extractSecret + decodeQrFromFile), ApplyToAllDialog,
 * DomainBulkResumeDialog, AdminConfirmDialog, AdminStepAppPassword,
 * AdminStepDnsCheck, AdminSequencerPanel, AdminDomainHealthTable,
 * AdminDegradedTable, AdminMailboxWizard, AdminQuickActivate
 */
import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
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
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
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
  DialogContent: ({ children, onOpenAutoFocus, onInteractOutside }: any) => {
    const R = require("react");
    R.useEffect(() => {
      onOpenAutoFocus?.();
    }, []);
    return <div>{children}</div>;
  },
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/alert-dialog", () => ({
  AlertDialog: ({ children, open }: any) =>
    open !== false ? <div data-testid="alert-dialog">{children}</div> : null,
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
jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value, ...props }: any) => <div role="progressbar" aria-valuenow={value} {...props} />,
}));
jest.mock("@/components/ui/switch", () => ({
  Switch: (props: any) => <input type="checkbox" role="switch" {...props} />,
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

// ── jsQR mock ─────────────────────────────────────────────────
const mockJsQR = jest.fn<any>(() => ({
  data: "otpauth://totp/test?secret=DECODED_SECRET",
}));
jest.mock("jsqr", () => mockJsQR);

// ── Third-party ───────────────────────────────────────────────
const mockToast = { success: jest.fn<any>(), error: jest.fn<any>(), info: jest.fn<any>(), warning: jest.fn<any>() };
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
const mockSaveTotpSecretAction = jest.fn<any>();
const mockSaveAppPasswordAction = jest.fn<any>();
const mockCheckDomainDnsRecordsAction = jest.fn<any>();
const mockConfirmMailboxAction = jest.fn<any>();
const mockAdminConnectMailboxToSequencerAction = jest.fn<any>();
const mockAdminDisconnectMailboxFromSequencerAction = jest.fn<any>();
const mockAdminGetMailboxProviderAccountAction = jest.fn<any>().mockResolvedValue({ success: false });
const mockAdminUpdateMailboxWarmupConfigAction = jest.fn<any>();
const mockAdminEnableMailboxWarmupAction = jest.fn<any>();
const mockVerifyCredentialsAction = jest.fn<any>();
const mockUpdateAdminMailboxAction = jest.fn<any>();
const mockUpdateMailboxPasswordAdminAction = jest.fn<any>();

jest.mock("@/actions/admin.actions", () => ({
  saveTotpSecretAction: (...a: any[]) => mockSaveTotpSecretAction(...a),
  saveAppPasswordAction: (...a: any[]) => mockSaveAppPasswordAction(...a),
  checkDomainDnsRecordsAction: (...a: any[]) => mockCheckDomainDnsRecordsAction(...a),
  confirmMailboxAction: (...a: any[]) => mockConfirmMailboxAction(...a),
  adminConnectMailboxToSequencerAction: (...a: any[]) => mockAdminConnectMailboxToSequencerAction(...a),
  adminDisconnectMailboxFromSequencerAction: (...a: any[]) => mockAdminDisconnectMailboxFromSequencerAction(...a),
  adminGetMailboxProviderAccountAction: (...a: any[]) => mockAdminGetMailboxProviderAccountAction(...a),
  adminUpdateMailboxWarmupConfigAction: (...a: any[]) => mockAdminUpdateMailboxWarmupConfigAction(...a),
  adminEnableMailboxWarmupAction: (...a: any[]) => mockAdminEnableMailboxWarmupAction(...a),
  verifyCredentialsAction: (...a: any[]) => mockVerifyCredentialsAction(...a),
  updateAdminMailboxAction: (...a: any[]) => mockUpdateAdminMailboxAction(...a),
  adminDisableMailboxWarmupAction: jest.fn<any>(),
  adminGetMailboxWarmupAnalyticsAction: jest.fn<any>(),
  adminRetryMailboxOnProviderAction: jest.fn<any>(),
  toggleMailboxIsAdminAction: jest.fn<any>(),
  adminLogoutAction: jest.fn<any>().mockResolvedValue(undefined),
  adminSetMailboxStatusAction: jest.fn<any>().mockResolvedValue({ success: true }),
  getAdminSequencerOptionsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [{ id: "s1", name: "Seq" }] }),
  updateMailboxPasswordAdminAction: (...a: any[]) => mockUpdateMailboxPasswordAdminAction(...a),
  hardDeleteDomainAction: jest.fn<any>(),
  hardDeleteMailboxAction: jest.fn<any>(),
  restoreDomainAction: jest.fn<any>(),
  restoreMailboxAction: jest.fn<any>(),
}));

const mockGetStrategyMailboxLinksAction = jest.fn<any>();
const mockApplyStrategyToSingleMailboxAction = jest.fn<any>();
jest.mock("@/actions/warmup-strategy.actions", () => ({
  getStrategyMailboxLinksAction: (...a: any[]) => mockGetStrategyMailboxLinksAction(...a),
  applyStrategyToSingleMailboxAction: (...a: any[]) => mockApplyStrategyToSingleMailboxAction(...a),
}));

const mockOnboardingAutoUpdateNS = jest.fn<any>();
const mockOnboardingCheckNS = jest.fn<any>();
const mockOnboardingFinalize = jest.fn<any>();
jest.mock("@/actions/domain-onboarding.actions", () => ({
  onboardingAutoUpdateNameserversAction: (...a: any[]) => mockOnboardingAutoUpdateNS(...a),
  onboardingCheckNameserversAction: (...a: any[]) => mockOnboardingCheckNS(...a),
  onboardingFinalizeAction: (...a: any[]) => mockOnboardingFinalize(...a),
}));

jest.mock("@/actions/health.actions", () => ({
  suspendMailboxAction: jest.fn<any>().mockResolvedValue({ success: true }),
  recoverMailboxAction: jest.fn<any>().mockResolvedValue({ success: true }),
  runManualHealthCheckAction: jest.fn<any>().mockResolvedValue({ success: true }),
  suspendDomainAction: jest.fn<any>().mockResolvedValue({ success: true }),
  customerSuspendMailboxAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));

jest.mock("@/actions/tag.actions", () => ({
  listTagOptionsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
}));

// ── Mock child components ─────────────────────────────────────
jest.mock("@/components/admin/admin-totp-display", () => ({
  AdminTotpDisplay: ({ secret }: any) => <div data-testid="totp-display">{secret}</div>,
}));
jest.mock("@/components/admin/admin-step-verify", () => ({
  AdminStepVerify: ({ onVerified }: any) => (
    <div data-testid="admin-step-verify">
      <button onClick={onVerified}>Verify</button>
    </div>
  ),
}));
jest.mock("@/components/admin/admin-connection-test-card", () => ({
  AdminConnectionTestCard: () => <div data-testid="admin-connection-test-card" />,
}));
jest.mock("@/components/admin/admin-server-info-card", () => ({
  AdminServerInfoCard: () => <div data-testid="admin-server-info-card" />,
}));
jest.mock("@/components/admin/admin-health-stats", () => ({
  AdminHealthStats: () => <div data-testid="admin-health-stats" />,
}));

// ── Canvas mock ───────────────────────────────────────────────
const mockCtx = {
  drawImage: jest.fn<any>(),
  getImageData: () => ({ data: new Uint8ClampedArray(400), width: 10, height: 10 }),
};
const origCreateElement = document.createElement.bind(document);
jest.spyOn(document, "createElement").mockImplementation((tag: string, options?: any) => {
  if (tag === "canvas") {
    return { width: 0, height: 0, getContext: () => mockCtx } as any;
  }
  return origCreateElement(tag, options);
});

// ── Imports ───────────────────────────────────────────────────
import { AdminStepTotp } from "@/components/admin/admin-step-totp";
import { ApplyToAllDialog } from "@/components/sequencers/apply-to-all-dialog";
import { DomainBulkResumeDialog } from "@/components/domains/domain-bulk-resume-dialog";
import { AdminConfirmDialog } from "@/components/admin/admin-confirm-dialog";
import { AdminStepAppPassword } from "@/components/admin/admin-step-app-password";
import { AdminStepDnsCheck } from "@/components/admin/admin-step-dns-check";
import { AdminSequencerPanel } from "@/components/admin/admin-sequencer-panel";
import { AdminDomainHealthTable } from "@/components/admin/admin-domain-health-table";
import { AdminDegradedTable } from "@/components/admin/admin-degraded-table";
import { AdminMailboxWizard } from "@/components/admin/admin-mailbox-wizard";
import { AdminQuickActivate } from "@/components/admin/admin-quick-activate";
import type { AdminMailboxRow, AdminSequencerOption } from "@/components/admin/admin-types";
import type { HealthDomainItem, HealthMailboxItem } from "@/types/health.types";

// ── Fixtures ──────────────────────────────────────────────────
function makeMailbox(o: Partial<AdminMailboxRow> = {}): AdminMailboxRow {
  return {
    id: "mbx-1", emailAddress: "a@b.com", password: "pass", provider: "GSUITE",
    status: "PENDING", isAdmin: false, appPassword: "app-pw",
    totpSecret: "JBSWY3DPEHPK3PXP", smtpHost: "smtp.x.com", smtpPort: 587,
    smtpUsername: "a", smtpPassword: "sp", imapHost: "imap.x.com", imapPort: 993,
    imapUsername: "a", imapPassword: "ip", adminNotes: "notes",
    adminConfirmed: false, adminConfirmedAt: null, createdAt: "2026-01-01T00:00:00Z",
    domain: { id: "d-1", name: "b.com", nameserverStatus: "ACTIVE", cloudflareZoneId: "z1" },
    virtualProfile: { id: "vp-1", firstName: "Alice", lastName: "Smith", photoUrl: null },
    sequencerMailboxes: [],
    ...o,
  } as AdminMailboxRow;
}

const seqs: AdminSequencerOption[] = [
  { id: "seq-1", name: "Instantly #1", type: "INSTANTLY" },
  { id: "seq-2", name: "SmartLead #1", type: "SMARTLEAD" },
];

// ── Global mocks for FileReader and Image ─────────────────────
let savedFileReader: any;
let savedImage: any;

beforeEach(() => {
  jest.clearAllMocks();
  jest.useRealTimers();

  savedFileReader = (global as any).FileReader;
  savedImage = (global as any).Image;

  // Mock Image
  (global as any).Image = class MockImage {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    width = 10;
    height = 10;
    set src(_: string) {
      setTimeout(() => this.onload?.(), 0);
    }
  };

  // Mock FileReader
  (global as any).FileReader = class MockFileReader {
    onload: ((ev: any) => void) | null = null;
    onerror: (() => void) | null = null;
    result: string = "data:image/png;base64,abc123";
    readAsDataURL() {
      setTimeout(() => this.onload?.({ target: { result: this.result } } as any), 0);
    }
  };

  // Mock URL.createObjectURL / revokeObjectURL
  global.URL.createObjectURL = jest.fn(() => "blob:test-url") as any;
  global.URL.revokeObjectURL = jest.fn() as any;
});

afterEach(() => {
  (global as any).FileReader = savedFileReader;
  (global as any).Image = savedImage;
});

// ═══════════════════════════════════════════════════════════════
// 1. AdminStepTotp — extractSecret + decodeQrFromFile
// ═══════════════════════════════════════════════════════════════
describe("AdminStepTotp", () => {
  it("handleSave with otpauth:// URI extracts secret and saves (L42-73, L107-109)", async () => {
    const onSaved = jest.fn<any>();
    mockSaveTotpSecretAction.mockResolvedValue({ success: true });

    render(<AdminStepTotp mailboxId="m1" savedSecret={null} onSaved={onSaved} />);

    const input = screen.getByPlaceholderText(/JBSWY3DPEHPK3PXP/i);
    fireEvent.change(input, { target: { value: "otpauth://totp/test?secret=ABCDEF&issuer=Test" } });

    const saveBtn = screen.getByText("Save Secret");
    await act(async () => {
      fireEvent.click(saveBtn);
    });

    await waitFor(() => {
      expect(mockSaveTotpSecretAction).toHaveBeenCalledWith({
        mailboxId: "m1",
        totpSecret: "ABCDEF",
      });
    });
    expect(mockToast.success).toHaveBeenCalledWith("TOTP secret saved.");
    expect(onSaved).toHaveBeenCalledWith("ABCDEF");
  });

  it("processFile decodes QR and extracts secret (L144-156, L42-73)", async () => {
    const onSaved = jest.fn<any>();
    mockJsQR.mockReturnValue({ data: "otpauth://totp/test?secret=DECODED_SECRET" });

    render(<AdminStepTotp mailboxId="m1" savedSecret={null} onSaved={onSaved} />);

    const fileInput = document.querySelector('input[type="file"]')!;
    const file = new File(["test"], "test.png", { type: "image/png" });

    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [file] } });
      // Wait for FileReader onload → Image onload → jsQR chain
      await new Promise((r) => setTimeout(r, 50));
    });

    await waitFor(() => {
      expect(mockJsQR).toHaveBeenCalled();
    });
    expect(mockToast.success).toHaveBeenCalledWith("QR code scanned — secret extracted!");
  });

  it("renders saved secret with TOTP display (L219-226 preview states)", () => {
    render(<AdminStepTotp mailboxId="m1" savedSecret="EXISTING_SECRET" onSaved={jest.fn()} />);
    expect(screen.getByTestId("totp-display")).toBeTruthy();
    expect(screen.getByText("EXISTING_SECRET")).toBeTruthy();
  });

  it("handleSave error branch shows toast.error", async () => {
    const onSaved = jest.fn<any>();
    mockSaveTotpSecretAction.mockResolvedValue({ success: false, error: "Save failed" });

    render(<AdminStepTotp mailboxId="m1" savedSecret={null} onSaved={onSaved} />);

    const input = screen.getByPlaceholderText(/JBSWY3DPEHPK3PXP/i);
    fireEvent.change(input, { target: { value: "RAWSECRET" } });
    fireEvent.click(screen.getByText("Save Secret"));

    await waitFor(() => {
      expect(mockToast.error).toHaveBeenCalledWith("Save failed");
    });
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("handleSave with raw base32 secret passes it directly", async () => {
    const onSaved = jest.fn<any>();
    mockSaveTotpSecretAction.mockResolvedValue({ success: true });

    render(<AdminStepTotp mailboxId="m1" savedSecret={null} onSaved={onSaved} />);

    const input = screen.getByPlaceholderText(/JBSWY3DPEHPK3PXP/i);
    fireEvent.change(input, { target: { value: "RAWBASE32SECRET" } });
    fireEvent.click(screen.getByText("Save Secret"));

    await waitFor(() => {
      expect(mockSaveTotpSecretAction).toHaveBeenCalledWith({
        mailboxId: "m1",
        totpSecret: "RAWBASE32SECRET",
      });
    });
    expect(onSaved).toHaveBeenCalledWith("RAWBASE32SECRET");
  });

  it("shows preview with scanning state after file upload", async () => {
    mockJsQR.mockReturnValue({ data: "otpauth://totp/test?secret=ABC" });

    render(<AdminStepTotp mailboxId="m1" savedSecret={null} onSaved={jest.fn()} />);

    const fileInput = document.querySelector('input[type="file"]')!;
    const file = new File(["test"], "qr.png", { type: "image/png" });

    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [file] } });
      await new Promise((r) => setTimeout(r, 50));
    });

    // After processing, preview should be visible with the extracted value
    await waitFor(() => {
      expect(global.URL.createObjectURL).toHaveBeenCalled();
    });
  });
});

// ═══════════════════════════════════════════════════════════════
// 2. ApplyToAllDialog — full cycle + abort
// ═══════════════════════════════════════════════════════════════
describe("ApplyToAllDialog", () => {
  it("runs full strategy application cycle (L114-126, L154-157, L168-180)", async () => {
    const onOpenChange = jest.fn<any>();
    mockGetStrategyMailboxLinksAction.mockResolvedValue({
      success: true,
      data: [
        { linkId: "l1", emailAddress: "a@b.com", sequencerType: "INSTANTLY" },
        { linkId: "l2", emailAddress: "c@d.com", sequencerType: "INSTANTLY" },
      ],
    });
    mockApplyStrategyToSingleMailboxAction.mockResolvedValue({ success: true, message: "Applied" });

    render(
      <ApplyToAllDialog
        strategyId="s1"
        strategyName="Test Strategy"
        open={true}
        onOpenChange={onOpenChange}
      />,
    );

    // onOpenAutoFocus fires handleDialogOpen → handleStart
    // Wait for links to load and iteration to complete
    await waitFor(() => {
      expect(mockGetStrategyMailboxLinksAction).toHaveBeenCalledWith("s1");
    });

    await waitFor(() => {
      expect(mockApplyStrategyToSingleMailboxAction).toHaveBeenCalledTimes(2);
    });

    // Should show "Done" button when complete
    await waitFor(() => {
      expect(screen.getByText("Done")).toBeTruthy();
    });
  });

  it("shows error when links fetch fails", async () => {
    const onOpenChange = jest.fn<any>();
    mockGetStrategyMailboxLinksAction.mockResolvedValue({
      success: false,
      error: "Failed to fetch",
    });

    render(
      <ApplyToAllDialog
        strategyId="s1"
        strategyName="Test"
        open={true}
        onOpenChange={onOpenChange}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("Failed to fetch")).toBeTruthy();
    });
  });

  it("handles individual mailbox apply failure (L168-180 error branch)", async () => {
    const onOpenChange = jest.fn<any>();
    mockGetStrategyMailboxLinksAction.mockResolvedValue({
      success: true,
      data: [{ linkId: "l1", emailAddress: "a@b.com", sequencerType: "INSTANTLY" }],
    });
    mockApplyStrategyToSingleMailboxAction.mockResolvedValue({
      success: false,
      error: "Connection error",
    });

    render(
      <ApplyToAllDialog
        strategyId="s1"
        strategyName="Test"
        open={true}
        onOpenChange={onOpenChange}
      />,
    );

    await waitFor(() => {
      expect(mockApplyStrategyToSingleMailboxAction).toHaveBeenCalledTimes(1);
    });

    await waitFor(() => {
      expect(screen.getByText("Connection error")).toBeTruthy();
    });
  });

  it("close handler resets state (L326)", async () => {
    const onOpenChange = jest.fn<any>();
    mockGetStrategyMailboxLinksAction.mockResolvedValue({
      success: true,
      data: [{ linkId: "l1", emailAddress: "a@b.com", sequencerType: "INSTANTLY" }],
    });
    mockApplyStrategyToSingleMailboxAction.mockResolvedValue({ success: true, message: "OK" });

    render(
      <ApplyToAllDialog
        strategyId="s1"
        strategyName="Test"
        open={true}
        onOpenChange={onOpenChange}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText("Done")).toBeTruthy();
    });

    // Click Done button (which triggers handleOpenChange(false))
    await act(async () => {
      fireEvent.click(screen.getByText("Done"));
    });

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

// ═══════════════════════════════════════════════════════════════
// 3. DomainBulkResumeDialog — full resume cycle
// ═══════════════════════════════════════════════════════════════
describe("DomainBulkResumeDialog", () => {
  const domains = [
    { id: "d1", name: "example.com", assignedNameservers: ["ns1.cf.com", "ns2.cf.com"] },
    { id: "d2", name: "test.com", assignedNameservers: ["ns1.cf.com", "ns2.cf.com"] },
  ];

  it("runs full resume with success (L81-83, L121-123)", async () => {
    const onOpenChange = jest.fn<any>();
    mockOnboardingAutoUpdateNS.mockResolvedValue({ success: true });
    mockOnboardingCheckNS.mockResolvedValue({ success: true, data: { updated: true } });
    mockOnboardingFinalize.mockResolvedValue({ success: true });

    render(
      <DomainBulkResumeDialog
        open={true}
        onOpenChange={onOpenChange}
        domains={domains}
        loading={false}
      />,
    );

    // Click Start Resume
    await act(async () => {
      fireEvent.click(screen.getByText("Start Resume"));
    });

    await waitFor(() => {
      expect(mockOnboardingFinalize).toHaveBeenCalledTimes(2);
    });

    // Should show "Resume Complete"
    await waitFor(() => {
      expect(screen.getByText("Resume Complete")).toBeTruthy();
    });
  });

  it("handles NS not ready (L100-102)", async () => {
    const onOpenChange = jest.fn<any>();
    mockOnboardingAutoUpdateNS.mockResolvedValue({ success: false });
    mockOnboardingCheckNS.mockResolvedValue({ success: true, data: { updated: false } });

    render(
      <DomainBulkResumeDialog
        open={true}
        onOpenChange={onOpenChange}
        domains={[domains[0]]}
        loading={false}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Start Resume"));
    });

    await waitFor(() => {
      expect(screen.getByText("Resume Complete")).toBeTruthy();
    });

    // Should show "1 not ready"
    expect(screen.getByText(/1 not ready/)).toBeTruthy();
  });

  it("handles error in check (L100-102 error)", async () => {
    const onOpenChange = jest.fn<any>();
    mockOnboardingAutoUpdateNS.mockResolvedValue({ success: false });
    mockOnboardingCheckNS.mockResolvedValue({ success: false });

    render(
      <DomainBulkResumeDialog
        open={true}
        onOpenChange={onOpenChange}
        domains={[domains[0]]}
        loading={false}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Start Resume"));
    });

    await waitFor(() => {
      expect(screen.getByText("Resume Complete")).toBeTruthy();
    });

    expect(screen.getByText(/1 failed/)).toBeTruthy();
  });

  it("handles catch error (L142-144)", async () => {
    const onOpenChange = jest.fn<any>();
    mockOnboardingAutoUpdateNS.mockRejectedValue(new Error("network error"));

    render(
      <DomainBulkResumeDialog
        open={true}
        onOpenChange={onOpenChange}
        domains={[domains[0]]}
        loading={false}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Start Resume"));
    });

    await waitFor(() => {
      expect(screen.getByText("Resume Complete")).toBeTruthy();
    });

    expect(screen.getByText(/1 failed/)).toBeTruthy();
  });

  it("handleClose resets state and refreshes (L274-276)", async () => {
    const onOpenChange = jest.fn<any>();
    mockOnboardingAutoUpdateNS.mockResolvedValue({ success: true });
    mockOnboardingCheckNS.mockResolvedValue({ success: true, data: { updated: true } });
    mockOnboardingFinalize.mockResolvedValue({ success: true });

    render(
      <DomainBulkResumeDialog
        open={true}
        onOpenChange={onOpenChange}
        domains={[domains[0]]}
        loading={false}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Start Resume"));
    });

    await waitFor(() => {
      expect(screen.getByText("Resume Complete")).toBeTruthy();
    });

    // Click "Close & Refresh"
    await act(async () => {
      fireEvent.click(screen.getByText("Close & Refresh"));
    });

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(mockRefresh).toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════
// 4. AdminConfirmDialog — handleConfirm success (L51-53)
// ═══════════════════════════════════════════════════════════════
describe("AdminConfirmDialog", () => {
  it("handleConfirm success calls onConfirmed (L51-53)", async () => {
    const onConfirmed = jest.fn<any>();
    const onOpenChange = jest.fn<any>();
    mockConfirmMailboxAction.mockResolvedValue({ success: true });

    render(
      <AdminConfirmDialog
        open={true}
        onOpenChange={onOpenChange}
        mailboxId="m1"
        sequencers={seqs}
        onConfirmed={onConfirmed}
      />,
    );

    // Select a sequencer first
    const selectInput = screen.getAllByTestId("select-trigger-input")[0];
    fireEvent.change(selectInput, { target: { value: "seq-1" } });

    // Click the confirm button (text includes icon + "Confirm & Start Warmup")
    const confirmBtns = screen.getAllByText(/Confirm & Start Warmup/);
    const confirmBtn = confirmBtns.find((el) => el.tagName === "BUTTON") ?? confirmBtns[confirmBtns.length - 1];
    await act(async () => {
      fireEvent.click(confirmBtn);
    });

    await waitFor(() => {
      expect(mockConfirmMailboxAction).toHaveBeenCalledWith({
        mailboxId: "m1",
        sequencerId: "seq-1",
      });
    });
    expect(mockToast.success).toHaveBeenCalledWith("Mailbox confirmed and warmup started!");
    expect(onConfirmed).toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════
// 5. AdminStepAppPassword — handleSave success (L40-42)
// ═══════════════════════════════════════════════════════════════
describe("AdminStepAppPassword", () => {
  it("handleSave success calls toast.success and onSaved (L40-42)", async () => {
    const onSaved = jest.fn<any>();
    mockSaveAppPasswordAction.mockResolvedValue({ success: true });

    render(
      <AdminStepAppPassword mailboxId="m1" savedAppPassword={null} onSaved={onSaved} />,
    );

    const input = screen.getByPlaceholderText(/abcd efgh/i);
    fireEvent.change(input, { target: { value: "mypassword123" } });

    await act(async () => {
      fireEvent.click(screen.getByText("Save Password"));
    });

    await waitFor(() => {
      expect(mockSaveAppPasswordAction).toHaveBeenCalledWith({
        mailboxId: "m1",
        appPassword: "mypassword123",
      });
    });
    expect(mockToast.success).toHaveBeenCalledWith("App password saved.");
    expect(onSaved).toHaveBeenCalledWith("mypassword123");
  });
});

// ═══════════════════════════════════════════════════════════════
// 6. AdminStepDnsCheck — handleCheck result processing (L46-48)
// ═══════════════════════════════════════════════════════════════
describe("AdminStepDnsCheck", () => {
  it("handleCheck success with both records passing (L46-48)", async () => {
    const onVerified = jest.fn<any>();
    mockCheckDomainDnsRecordsAction.mockResolvedValue({
      success: true,
      data: { dkim: true, mx: true },
    });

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
      expect(mockCheckDomainDnsRecordsAction).toHaveBeenCalledWith("zone-1");
    });
    expect(mockToast.success).toHaveBeenCalledWith("DNS records verified — DKIM and MX are configured.");
    expect(onVerified).toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════
// 7. AdminSequencerPanel — handleConnect success (L155-157)
// ═══════════════════════════════════════════════════════════════
describe("AdminSequencerPanel", () => {
  it("handleConnect success triggers reload (L155-157)", async () => {
    const mb = makeMailbox({ sequencerMailboxes: [] });
    mockAdminConnectMailboxToSequencerAction.mockResolvedValue({ success: true });

    render(<AdminSequencerPanel mailbox={mb} sequencers={seqs} />);

    // Select a sequencer
    const selectInput = screen.getAllByTestId("select-trigger-input")[0];
    fireEvent.change(selectInput, { target: { value: "seq-1" } });

    // Click connect button
    await act(async () => {
      fireEvent.click(screen.getByText("Connect"));
    });

    await waitFor(() => {
      expect(mockAdminConnectMailboxToSequencerAction).toHaveBeenCalledWith("mbx-1", "seq-1");
    });
    expect(mockToast.success).toHaveBeenCalledWith("Connected to sequencer.");
  });
});

// ═══════════════════════════════════════════════════════════════
// 8. AdminDomainHealthTable — suspend action (L80-81, L86)
// ═══════════════════════════════════════════════════════════════
describe("AdminDomainHealthTable", () => {
  it("clicking Suspend All triggers suspendDomainAction (L80-81, 86)", async () => {
    const domains: HealthDomainItem[] = [
      {
        id: "d1",
        name: "degraded.com",
        isDegraded: true,
        degradedMailboxCount: 3,
        totalActiveMailboxCount: 5,
        customer: { id: "c1", name: "Customer One" },
      },
    ];

    mockExecute.mockImplementation(async (fn: any) => {
      await fn();
    });

    render(<AdminDomainHealthTable domains={domains} />);

    const suspendBtn = screen.getByText("Suspend All");
    await act(async () => {
      fireEvent.click(suspendBtn);
    });

    expect(mockExecute).toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════
// 9. AdminDegradedTable — check action (L100)
// ═══════════════════════════════════════════════════════════════
describe("AdminDegradedTable", () => {
  it("clicking refresh triggers runManualHealthCheckAction (L100)", async () => {
    const mailboxes: HealthMailboxItem[] = [
      {
        id: "mb1",
        emailAddress: "a@b.com",
        healthScore: 40,
        isDegraded: true,
        lastHealthCheck: null,
        degradedAt: "2026-02-15T00:00:00Z",
        warmupStartedAt: null,
        accountStatus: null,
        domain: { id: "d1", name: "b.com" },
        virtualProfile: { id: "vp1", firstName: "A", lastName: "B" },
      },
    ];

    mockExecute.mockImplementation(async (fn: any) => {
      await fn();
    });

    render(<AdminDegradedTable mailboxes={mailboxes} />);

    // The first button in the actions column should be the refresh/check button
    const buttons = screen.getAllByRole("button");
    // The first button should be the check button (IconRefresh)
    await act(async () => {
      fireEvent.click(buttons[0]);
    });

    expect(mockExecute).toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════
// 10. AdminMailboxWizard — appPassword and verify steps (L168-169)
// ═══════════════════════════════════════════════════════════════
describe("AdminMailboxWizard", () => {
  it("renders appPassword step after TOTP is complete (L168-169)", () => {
    const onComplete = jest.fn<any>();
    const mb = makeMailbox({
      provider: "GSUITE",
      totpSecret: "SAVED_SECRET",
      appPassword: null,
    });

    render(<AdminMailboxWizard mailbox={mb} onAllStepsComplete={onComplete} />);

    // TOTP is saved, so appPassword step should be visible and active
    expect(screen.getByText("Step 2 — App Password")).toBeTruthy();
  });

  it("renders verify step after appPassword is saved for GSUITE", () => {
    const onComplete = jest.fn<any>();
    const mb = makeMailbox({
      provider: "GSUITE",
      totpSecret: "SAVED_SECRET",
      appPassword: "SAVED_PW",
    });

    render(<AdminMailboxWizard mailbox={mb} onAllStepsComplete={onComplete} />);

    // Both totp and appPassword are saved, so verify step should show
    expect(screen.getByTestId("admin-step-verify")).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════
// 11. AdminQuickActivate — sequencer selection scenarios (L193-194, L257-259)
// ═══════════════════════════════════════════════════════════════
describe("AdminQuickActivate", () => {
  it("auto-selects single sequencer and runs full activation (L257-259)", async () => {
    const singleSeq: AdminSequencerOption[] = [{ id: "seq-only", name: "Only Seq", type: "INSTANTLY" }];
    const mb = makeMailbox({
      provider: "GSUITE",
      totpSecret: "SECRET",
      appPassword: "APP_PW",
    });

    mockVerifyCredentialsAction.mockResolvedValue({
      success: true,
      data: { imap: { success: true }, smtp: { success: true } },
    });
    mockUpdateAdminMailboxAction.mockResolvedValue({ success: true });
    mockConfirmMailboxAction.mockResolvedValue({ success: true });
    mockAdminUpdateMailboxWarmupConfigAction.mockResolvedValue({ success: true });
    mockAdminEnableMailboxWarmupAction.mockResolvedValue({ success: true });

    render(<AdminQuickActivate mailbox={mb} sequencers={singleSeq} />);

    // Click Quick Activate button (not the title)
    const qaButtons = screen.getAllByText("Quick Activate");
    const qaBtn = qaButtons.find((el) => el.tagName === "BUTTON") ?? qaButtons[qaButtons.length - 1];
    await act(async () => {
      fireEvent.click(qaBtn);
    });

    await waitFor(() => {
      expect(mockAdminEnableMailboxWarmupAction).toHaveBeenCalledWith("mbx-1");
    });

    expect(mockToast.success).toHaveBeenCalledWith("Mailbox activated and warmup started!");
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("pauses for sequencer selection with multiple sequencers then continues (L193-194)", async () => {
    const mb = makeMailbox({
      provider: "GSUITE",
      totpSecret: "SECRET",
      appPassword: "APP_PW",
    });

    mockVerifyCredentialsAction.mockResolvedValue({
      success: true,
      data: { imap: { success: true }, smtp: { success: true } },
    });
    mockUpdateAdminMailboxAction.mockResolvedValue({ success: true });
    mockConfirmMailboxAction.mockResolvedValue({ success: true });
    mockAdminUpdateMailboxWarmupConfigAction.mockResolvedValue({ success: true });
    mockAdminEnableMailboxWarmupAction.mockResolvedValue({ success: true });

    render(<AdminQuickActivate mailbox={mb} sequencers={seqs} />);

    // Click Quick Activate button (not the title)
    const qaButtons2 = screen.getAllByText("Quick Activate");
    const qaBtn2 = qaButtons2.find((el) => el.tagName === "BUTTON") ?? qaButtons2[qaButtons2.length - 1];
    await act(async () => {
      fireEvent.click(qaBtn2);
    });

    // Should pause at sequencer selection
    await waitFor(() => {
      expect(screen.getByText("Continue")).toBeTruthy();
    });

    // Select a sequencer via the select input
    const selectInput = screen.getAllByTestId("select-trigger-input")[0];
    fireEvent.change(selectInput, { target: { value: "seq-1" } });

    // Click Continue (handleContinueAfterSequencerSelect)
    await act(async () => {
      fireEvent.click(screen.getByText("Continue"));
    });

    await waitFor(() => {
      expect(mockAdminEnableMailboxWarmupAction).toHaveBeenCalledWith("mbx-1");
    });

    expect(mockToast.success).toHaveBeenCalledWith("Mailbox activated and warmup started!");
  });
});
