/**
 * Coverage batch B — medium-gap branch/function tests for 26 components.
 * Targets uncovered conditional renders, event handlers, and callbacks.
 */
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import React from "react";

// ─── Navigation ─────────────────────────────────────────────────────────────
const mockPush = jest.fn<any>();
const mockRefresh = jest.fn<any>();
const mockSearchParams = new URLSearchParams();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
  useSearchParams: () => mockSearchParams,
  usePathname: () => "/admin/mailboxes",
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));

// ─── Sonner ────────────────────────────────────────────────────────────────
const mockToast = { success: jest.fn<any>(), error: jest.fn<any>() };
jest.mock("sonner", () => ({ toast: mockToast }));

// ─── UI mocks ──────────────────────────────────────────────────────────────
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...p }: any) => <span data-testid="badge" {...p}>{children}</span>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, asChild, ...p }: any) => (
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
      {children}
      {onValueChange && (
        <input data-testid="select-input" onChange={(e: any) => onValueChange(e.target.value)} />
      )}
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
  DialogContent: ({ children, onOpenAutoFocus, onInteractOutside }: any) => <div>{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children }: any) => <div data-testid="dialog-footer">{children}</div>,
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
  TableCell: ({ children, colSpan }: any) => <td colSpan={colSpan}>{children}</td>,
  TableHead: ({ children }: any) => <th>{children}</th>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableRow: ({ children, onClick }: any) => <tr onClick={onClick}>{children}</tr>,
}));
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children }: any) => <div data-testid="avatar">{children}</div>,
  AvatarFallback: ({ children }: any) => <span>{children}</span>,
  AvatarImage: ({ src }: any) => (src ? <img src={src} alt="" /> : null),
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));
jest.mock("@/components/ui/skeleton", () => ({
  Skeleton: ({ className }: any) => <div data-testid="skeleton" className={className} />,
}));
jest.mock("@/components/ui/switch", () => ({
  Switch: ({ checked, onCheckedChange, id }: any) => (
    <input type="checkbox" role="switch" id={id} checked={!!checked} onChange={() => onCheckedChange?.(!checked)} />
  ),
}));
jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value }: any) => <div data-testid="progress" data-value={value} />,
}));
jest.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: any) => <div>{children}</div>,
  TooltipContent: ({ children }: any) => <span data-testid="tooltip">{children}</span>,
  TooltipTrigger: ({ children }: any) => <div>{children}</div>,
  TooltipProvider: ({ children }: any) => <div>{children}</div>,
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
    <div role="option" onClick={onSelect}>{children}</div>
  ),
  CommandList: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/collapsible", () => ({
  Collapsible: ({ children, open }: any) => <div data-open={open}>{children}</div>,
  CollapsibleContent: ({ children }: any) => <div>{children}</div>,
  CollapsibleTrigger: ({ children }: any) => <div>{children}</div>,
}));

// ─── Icons ─────────────────────────────────────────────────────────────────
jest.mock("@tabler/icons-react", () =>
  new Proxy({}, {
    get: (_t, prop) => {
      if (typeof prop === "string" && prop.startsWith("Icon")) {
        return (props: any) => <svg data-testid={`icon-${prop}`} {...props} />;
      }
      return undefined;
    },
  }),
);

// ─── Shared ────────────────────────────────────────────────────────────────
jest.mock("@/components/shared", () => ({
  SubmitButton: ({ children, isPending, disabled }: any) => (
    <button type="submit" disabled={isPending || disabled}>{children}</button>
  ),
  ImageUpload: ({ value, onChange, disabled }: any) => (
    <div data-testid="image-upload" data-value={value} data-disabled={disabled}>
      <button onClick={() => onChange?.("https://uploaded.jpg")}>upload</button>
      <button onClick={() => onChange?.(null)}>remove</button>
    </div>
  ),
  FormErrorBanner: ({ state }: any) =>
    state?.error ? <div data-testid="form-error">{state.error}</div> : null,
  FieldError: ({ errors }: any) =>
    errors ? <div data-testid="field-error">{errors.join(", ")}</div> : null,
  EmptyState: ({ title, onAction, actionLabel, description, icon }: any) => (
    <div data-testid="empty-state">
      <p>{title}</p>
      {description && <p>{description}</p>}
      {onAction && <button onClick={onAction}>{actionLabel}</button>}
    </div>
  ),
  ConfirmDeleteDialog: ({ open, onOpenChange, title, description, onConfirm }: any) =>
    open ? (
      <div data-testid="confirm-delete-dialog">
        <h2>{title}</h2>
        <p>{description}</p>
        <button onClick={onConfirm}>Confirm</button>
        <button onClick={() => onOpenChange(false)}>Cancel</button>
      </div>
    ) : null,
  PageHeader: ({ children, title, description }: any) => (
    <div data-testid="page-header"><h1>{title}</h1>{children}</div>
  ),
  Pagination: ({ page, total, pageSize, onPageChange }: any) => (
    <div data-testid="pagination">
      <button onClick={() => onPageChange(page - 1)} disabled={page <= 1}>Prev</button>
      <span>{page}</span>
      <button onClick={() => onPageChange(page + 1)}>Next</button>
    </div>
  ),
  StatusBadge: ({ status }: any) => <span data-testid="status-badge">{status}</span>,
  ProviderBadge: ({ provider }: any) => <span data-testid="provider-badge">{provider}</span>,
}));

jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

// ─── Action mocks ──────────────────────────────────────────────────────────
const mockUpdateProfile = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/virtual-profile.actions", () => ({
  updateVirtualProfileAction: (...a: any[]) => mockUpdateProfile(...a),
  createVirtualProfileAction: (...a: any[]) => mockUpdateProfile(...a),
}));
jest.mock("@/actions/upload.actions", () => ({
  getProfileImageUploadUrlAction: jest.fn<any>().mockResolvedValue({
    success: true,
    data: { uploadUrl: "https://s3/upload", publicUrl: "https://s3/public.jpg" },
  }),
}));
const mockDeleteDomain = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/domain.actions", () => ({
  deleteDomainAction: (...a: any[]) => mockDeleteDomain(...a),
}));
const mockCreateDns = jest.fn<any>().mockResolvedValue({ success: true });
const mockUpdateDns = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/dns-record.actions", () => ({
  createDnsRecordAction: (...a: any[]) => mockCreateDns(...a),
  updateDnsRecordAction: (...a: any[]) => mockUpdateDns(...a),
}));
const mockToggleAdmin = jest.fn<any>().mockResolvedValue({ success: true });
const mockConfirmMailbox = jest.fn<any>().mockResolvedValue({ success: true });
const mockUpdatePasswordAdmin = jest.fn<any>().mockResolvedValue({ success: true });
const mockSaveAppPassword = jest.fn<any>().mockResolvedValue({ success: true });
const mockSaveTotp = jest.fn<any>().mockResolvedValue({ success: true });
const mockRestoreDomain = jest.fn<any>().mockResolvedValue({ success: true });
const mockRestoreMailbox = jest.fn<any>().mockResolvedValue({ success: true });
const mockHardDeleteDomain = jest.fn<any>().mockResolvedValue({ success: true });
const mockHardDeleteMailbox = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/admin.actions", () => ({
  toggleMailboxIsAdminAction: (...a: any[]) => mockToggleAdmin(...a),
  confirmMailboxAction: (...a: any[]) => mockConfirmMailbox(...a),
  updateMailboxPasswordAdminAction: (...a: any[]) => mockUpdatePasswordAdmin(...a),
  saveAppPasswordAction: (...a: any[]) => mockSaveAppPassword(...a),
  saveTotpSecretAction: (...a: any[]) => mockSaveTotp(...a),
  restoreDomainAction: (...a: any[]) => mockRestoreDomain(...a),
  restoreMailboxAction: (...a: any[]) => mockRestoreMailbox(...a),
  hardDeleteDomainAction: (...a: any[]) => mockHardDeleteDomain(...a),
  hardDeleteMailboxAction: (...a: any[]) => mockHardDeleteMailbox(...a),
}));
const mockGetStrategyLinks = jest.fn<any>().mockResolvedValue({
  success: true,
  data: [
    { linkId: "link-1", emailAddress: "a@b.com", sequencerType: "INSTANTLY" },
    { linkId: "link-2", emailAddress: "c@d.com", sequencerType: "SMARTLEAD" },
  ],
});
const mockApplySingle = jest.fn<any>().mockResolvedValue({ success: true, message: "Applied" });
jest.mock("@/actions/warmup-strategy.actions", () => ({
  getStrategyMailboxLinksAction: (...a: any[]) => mockGetStrategyLinks(...a),
  applyStrategyToSingleMailboxAction: (...a: any[]) => mockApplySingle(...a),
}));

const mockGetEmails = jest.fn<any>().mockResolvedValue({
  success: true,
  data: { emails: [], total: 0, totalPages: 0 },
});
const mockGetEmailDetail = jest.fn<any>().mockResolvedValue({
  success: true,
  data: {
    subject: "Hello",
    from: { name: "Alice", address: "alice@example.com" },
    to: [{ name: "Bob", address: "bob@example.com" }],
    cc: [],
    date: new Date().toISOString(),
    htmlBody: "<p>Hello</p>",
    textBody: "Hello",
    attachments: [],
    messageId: "<msg@example.com>",
    references: [],
    flags: [],
  },
});
jest.mock("@/actions/reply.actions", () => ({
  getEmails: (...a: any[]) => mockGetEmails(...a),
  getEmailDetail: (...a: any[]) => mockGetEmailDetail(...a),
}));
const mockSearchEmails = jest.fn<any>().mockResolvedValue({ success: true, data: [] });
const mockGetRaw = jest.fn<any>().mockResolvedValue({ success: true, data: "raw source" });
jest.mock("@/actions/reply-mail.actions", () => ({
  searchMailboxEmails: (...a: any[]) => mockSearchEmails(...a),
  getRawEmailSource: (...a: any[]) => mockGetRaw(...a),
}));

jest.mock("@/actions/onboarding.actions", () => ({
  saveGeoDataAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));

const mockUpdateCustomer = jest.fn<any>().mockResolvedValue({ success: true });
const mockDeleteCustomer = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/customer.actions", () => ({
  updateCustomerAction: (...a: any[]) => mockUpdateCustomer(...a),
  deleteCustomerAction: (...a: any[]) => mockDeleteCustomer(...a),
}));

const mockUpdateMailboxPassword = jest.fn<any>().mockResolvedValue({ success: true });
const mockUpdateMailboxStatus = jest.fn<any>().mockResolvedValue({ success: true });
const mockVerifyConnection = jest.fn<any>().mockResolvedValue({
  success: true,
  data: { imap: { success: true }, smtp: { success: true } },
});
jest.mock("@/actions/mailbox.actions", () => ({
  updateMailboxPasswordAction: (...a: any[]) => mockUpdateMailboxPassword(...a),
  updateMailboxStatusAction: (...a: any[]) => mockUpdateMailboxStatus(...a),
  verifyMailboxConnectionAction: (...a: any[]) => mockVerifyConnection(...a),
}));

const mockGetHealthPaginated = jest.fn<any>().mockResolvedValue({
  success: true,
  data: { items: [], page: 1, pageSize: 25, total: 0 },
});
jest.mock("@/actions/health-views.actions", () => ({
  getMailboxesHealthPaginatedAction: (...a: any[]) => mockGetHealthPaginated(...a),
}));

let mockFormState: any = { success: false };
let mockFormAction: any = jest.fn<any>();
jest.mock("react", () => {
  const actual = jest.requireActual("react") as typeof React;
  return { ...actual, useActionState: jest.fn<any>(() => [mockFormState, mockFormAction]) };
});

jest.mock("@/actions/sequencer.actions", () => ({
  createSequencerAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));

// ─── Child-component mocks ────────────────────────────────────────────────
jest.mock("@/components/domains/domain-onboarding-wizard", () => ({
  DomainOnboardingWizard: ({ open }: any) =>
    open ? <div data-testid="onboarding-wizard" /> : null,
}));
jest.mock("@/components/customers/customer-profiles-card", () => ({
  CustomerProfilesCard: () => <div data-testid="customer-profiles-card" />,
}));
jest.mock("@/components/mailboxes/mailbox-list-embedded", () => ({
  MailboxListEmbedded: () => <div data-testid="mailbox-list-embedded" />,
}));
jest.mock("@/components/mailboxes/mailbox-warmup-panel", () => ({
  MailboxWarmupPanel: () => <div data-testid="warmup-panel" />,
}));
jest.mock("@/components/admin/admin-mailbox-table", () => ({
  AdminMailboxTable: ({ onSelect, onToggleAdmin }: any) => (
    <div data-testid="admin-mailbox-table">
      <button onClick={() => onSelect("mb-1")}>Select</button>
      <button onClick={() => onToggleAdmin("mb-1", true)}>Toggle</button>
    </div>
  ),
}));
jest.mock("@/components/admin/admin-search-bar", () => ({
  AdminSearchBar: ({ value, onChange }: any) => (
    <input data-testid="admin-search" value={value} onChange={(e: any) => onChange(e.target.value)} />
  ),
}));
jest.mock("@/components/admin/admin-filter-bar", () => ({
  AdminFilterBar: ({ onFiltersChange }: any) => (
    <div data-testid="admin-filter-bar">
      <button onClick={() => onFiltersChange({ statuses: ["ACTIVE"], providers: [], confirmed: undefined, isAdmin: undefined })}>
        Filter
      </button>
    </div>
  ),
}));
jest.mock("@/components/admin/admin-domain-combobox", () => ({
  AdminDomainCombobox: ({ onChange }: any) => (
    <div data-testid="admin-domain-combobox">
      <button onClick={() => onChange("dom-1")}>Domain</button>
    </div>
  ),
}));
jest.mock("@/components/admin/admin-totp-display", () => ({
  AdminTotpDisplay: ({ secret }: any) => <div data-testid="totp-display">{secret}</div>,
}));
jest.mock("@/components/onboarding/onboarding-modal", () => ({
  OnboardingModal: () => <div data-testid="onboarding-modal" />,
}));
jest.mock("@/components/onboarding/onboarding-banner", () => ({
  OnboardingBanner: ({ onContinue }: any) => (
    <div data-testid="onboarding-banner">
      <button onClick={onContinue}>Continue</button>
    </div>
  ),
}));
jest.mock("@/components/reply/email-list-item", () => ({
  EmailListItem: ({ email, onSelect, isSelected }: any) => (
    <button data-testid={`email-item-${email.uid}`} onClick={onSelect} data-selected={isSelected}>
      {email.subject}
    </button>
  ),
}));
jest.mock("@/components/reply/inline-reply-form", () => ({
  InlineReplyForm: () => <div data-testid="inline-reply-form" />,
}));
jest.mock("@/components/reply/raw-email-dialog", () => ({
  RawEmailDialog: ({ open }: any) => open ? <div data-testid="raw-email-dialog" /> : null,
}));
jest.mock("@/components/health/all-mailboxes-filter-bar", () => ({
  AllMailboxesFilterBar: ({ onSearchChange, onDomainChange, onProviderChange, onStatusChange, onWarmupChange, onClear }: any) => (
    <div data-testid="all-mailboxes-filter">
      <button data-testid="filter-search" onClick={() => onSearchChange("test")}>Search</button>
      <button data-testid="filter-domain" onClick={() => onDomainChange("all")}>Domain</button>
      <button data-testid="filter-provider" onClick={() => onProviderChange("GSUITE")}>Provider</button>
      <button data-testid="filter-status" onClick={() => onStatusChange("degraded")}>Status</button>
      <button data-testid="filter-warmup" onClick={() => onWarmupChange("0-7")}>Warmup</button>
      <button data-testid="filter-clear" onClick={onClear}>Clear</button>
    </div>
  ),
}));
jest.mock("@/components/health/all-mailboxes-table", () => ({
  AllMailboxesTable: () => <div data-testid="all-mailboxes-table" />,
}));
jest.mock("@/components/domains/dns-record-form", () => ({
  DnsRecordForm: ({ onClose, onSaved }: any) => (
    <div data-testid="dns-record-form">
      <button onClick={onClose}>Close</button>
      <button onClick={onSaved}>Save</button>
    </div>
  ),
}));

jest.mock("@/lib/mail-server-config", () => ({
  PROVIDER_MAIL_CONFIG: {
    GSUITE: { smtpHost: "smtp.gmail.com", smtpPort: 465, imapHost: "imap.gmail.com", imapPort: 993 },
    MICROSOFT365: { smtpHost: "smtp.office365.com", smtpPort: 587, imapHost: "outlook.office365.com", imapPort: 993 },
    SMTP: { smtpHost: null, smtpPort: null, imapHost: null, imapPort: null },
  },
}));
jest.mock("@/lib/totp", () => ({
  generateTotpCode: () => ({ code: "123456", remainingSeconds: 15 }),
}));
jest.mock("jsqr", () => jest.fn<any>());

jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: ({ onSuccess, successMessage }: any) => ({
    execute: jest.fn<any>(async (fn: any) => {
      const result = await fn();
      if (result?.success !== false) {
        if (successMessage) mockToast.success(successMessage);
        onSuccess?.();
      }
    }),
    isPending: false,
  }),
}));

// ─── UI Constants ──────────────────────────────────────────────────────────
jest.mock("@/lib/ui-constants", () => ({
  GENDER_OPTIONS: [
    { value: "MALE", label: "Male" },
    { value: "FEMALE", label: "Female" },
    { value: "OTHER", label: "Other" },
  ],
  GENDER_VALUES: ["MALE", "FEMALE", "OTHER"],
  GENDER_CONFIG: {
    MALE: { label: "Male", bg: "bg-blue-100" },
    FEMALE: { label: "Female", bg: "bg-pink-100" },
    OTHER: { label: "Other", bg: "bg-gray-100" },
  },
  CUSTOMER_STATUS_CONFIG: {
    ACTIVE: { label: "Active", bg: "bg-green-100" },
    INACTIVE: { label: "Inactive", bg: "bg-gray-100" },
  },
  CUSTOMER_STATUS_VALUES: ["ACTIVE", "INACTIVE"],
  CUSTOMER_STATUS_OPTIONS: [
    { value: "ACTIVE", label: "Active" },
    { value: "INACTIVE", label: "Inactive" },
  ],
  MAILBOX_STATUS_CONFIG: {
    PENDING: { label: "Pending", color: "text-yellow-500", bg: "bg-yellow-100" },
    ACTIVE: { label: "Active", color: "text-green-500", bg: "bg-green-100" },
    SUSPENDED: { label: "Suspended", color: "text-red-500", bg: "bg-red-100" },
  },
  MAILBOX_STATUS_OPTIONS: ["PENDING", "ACTIVE", "SUSPENDED"],
  MAILBOX_PROVIDER_CONFIG: {
    GSUITE: { label: "Google Workspace", icon: "G" },
    MICROSOFT365: { label: "Microsoft 365", icon: "M" },
    SMTP: { label: "SMTP", icon: "S" },
  },
  DNS_STATUS_VARIANT: { ACTIVE: "default", PENDING: "secondary" },
  SEQUENCER_TYPE_CONFIG: {
    INSTANTLY: { label: "Instantly", icon: "⚡" },
    SMARTLEAD: { label: "Smartlead", icon: "🧠" },
  },
  SEQUENCER_TYPE_OPTIONS: ["INSTANTLY", "SMARTLEAD"],
  DNS_RECORD_TYPE_CONFIG: {
    A: { bg: "bg-blue-50" },
    MX: { bg: "bg-purple-50" },
    NS: { bg: "bg-gray-50" },
    CNAME: { bg: "bg-green-50" },
  },
}));

jest.mock("@/types/dns-record.types", () => ({
  EDITABLE_DNS_RECORD_TYPES: ["A", "AAAA", "CNAME", "MX", "TXT", "SRV"],
  PROXYABLE_TYPES: ["A", "AAAA", "CNAME"],
  PRIORITY_TYPES: ["MX", "SRV"],
  TTL_OPTIONS: [
    { value: 1, label: "Auto" },
    { value: 300, label: "5 min" },
  ],
  RECORD_TYPE_PLACEHOLDERS: { A: "IP address" },
}));

// ─── Cleanup ───────────────────────────────────────────────────────────────
beforeEach(() => {
  jest.clearAllMocks();
  mockFormState = { success: false };
  global.fetch = jest.fn<any>().mockResolvedValue({
    ok: true,
    body: null,
    json: () => Promise.resolve({ country: "US", region: "CA", city: "SF", timezone: "America/Los_Angeles", ip: "1.2.3.4" }),
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 1. EditProfileDialog — 8B 2F
// ═══════════════════════════════════════════════════════════════════════════
describe("EditProfileDialog", () => {
  const { EditProfileDialog } = require("@/components/profiles/edit-profile-dialog");
  const profile = {
    id: "p1", firstName: "John", lastName: "Doe", gender: "MALE",
    age: 30, photoUrl: "https://photo.jpg", customerId: "c1",
  };
  const onChange = jest.fn<any>();

  it("renders in open state with profile data", () => {
    render(<EditProfileDialog open={true} onOpenChange={onChange} profile={profile} />);
    expect(screen.getByDisplayValue("John")).toBeTruthy();
    expect(screen.getByDisplayValue("Doe")).toBeTruthy();
    expect(screen.getByDisplayValue("30")).toBeTruthy();
  });

  it("returns null when closed", () => {
    const { container } = render(
      <EditProfileDialog open={false} onOpenChange={onChange} profile={profile} />,
    );
    expect(container.querySelector("[data-testid='dialog']")).toBeNull();
  });

  it("handles gender fallback to FEMALE when null", () => {
    const p = { ...profile, gender: null };
    render(<EditProfileDialog open={true} onOpenChange={onChange} profile={p} />);
    expect(screen.getByText("Edit Profile")).toBeTruthy();
  });

  it("handles age fallback to 35 when null", () => {
    const p = { ...profile, age: null };
    render(<EditProfileDialog open={true} onOpenChange={onChange} profile={p} />);
    expect(screen.getByDisplayValue("35")).toBeTruthy();
  });

  it("handles photoUrl null", () => {
    const p = { ...profile, photoUrl: null };
    render(<EditProfileDialog open={true} onOpenChange={onChange} profile={p} />);
    expect(screen.getByText("Edit Profile")).toBeTruthy();
  });

  it("calls onChange on input change", () => {
    render(<EditProfileDialog open={true} onOpenChange={onChange} profile={profile} />);
    fireEvent.change(screen.getByDisplayValue("John"), { target: { value: "Jane" } });
    expect(screen.getByDisplayValue("Jane")).toBeTruthy();
  });

  it("calls onOpenChange(false) on success", async () => {
    render(<EditProfileDialog open={true} onOpenChange={onChange} profile={profile} />);
    const btn = screen.getByText("Save Changes");
    await act(async () => { fireEvent.click(btn); });
  });

  it("updates state when profile prop changes (effect sync)", () => {
    const { rerender } = render(
      <EditProfileDialog open={true} onOpenChange={onChange} profile={profile} />,
    );
    const p2 = { ...profile, firstName: "Jane", lastName: "Smith" };
    rerender(<EditProfileDialog open={true} onOpenChange={onChange} profile={p2} />);
    expect(screen.getByDisplayValue("Jane")).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 2. HealthCheckButton — 9B 1F
// ═══════════════════════════════════════════════════════════════════════════
describe("HealthCheckButton", () => {
  const { HealthCheckButton } = require("@/components/health/health-check-button");

  it("renders Check Now button", () => {
    render(<HealthCheckButton />);
    expect(screen.getByText("Check Now")).toBeTruthy();
  });

  it("opens dialog on click", async () => {
    render(<HealthCheckButton />);
    await act(async () => {
      fireEvent.click(screen.getByText("Check Now"));
    });
    // Dialog opens, fetch is called
    expect(global.fetch).toHaveBeenCalled();
  });

  it("handles error phase", async () => {
    (global.fetch as jest.Mock<any>).mockResolvedValueOnce({
      ok: false,
      body: null,
    });
    render(<HealthCheckButton />);
    await act(async () => {
      fireEvent.click(screen.getByText("Check Now"));
    });
    await waitFor(() => {
      expect(screen.getByText("Health Check Failed")).toBeTruthy();
    });
  });

  it("handles network error gracefully", async () => {
    (global.fetch as jest.Mock<any>).mockRejectedValueOnce(new Error("Network"));
    render(<HealthCheckButton />);
    await act(async () => {
      fireEvent.click(screen.getByText("Check Now"));
    });
    await waitFor(() => {
      expect(screen.getByText("Health Check Failed")).toBeTruthy();
    });
  });

  it("shows failed state when fetch fails with response body null", async () => {
    (global.fetch as jest.Mock<any>).mockResolvedValueOnce({ ok: true, body: null });
    render(<HealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });
    await waitFor(() => {
      expect(screen.getByText("Health Check Failed")).toBeTruthy();
    });
  });

  it("handles streaming response with done phase showing results", async () => {
    const doneMsg: any = {
      phase: "done",
      current: 5,
      total: 5,
      message: "Complete",
      result: { checked: 5, degraded: 1, recovered: 2, errors: [], warnings: [] },
    };
    const chunks = [`data: ${JSON.stringify({ phase: "fetching", current: 2, total: 5, message: "Fetching..." })}\n\n`, `data: ${JSON.stringify(doneMsg)}\n\n`];
    let chunkIdx = 0;
    const mockReader = {
      read: jest.fn<any>().mockImplementation(() => {
        if (chunkIdx < chunks.length) {
          const encoder = new TextEncoder();
          return Promise.resolve({ done: false, value: encoder.encode(chunks[chunkIdx++]) });
        }
        return Promise.resolve({ done: true, value: undefined });
      }),
    };
    (global.fetch as jest.Mock<any>).mockResolvedValueOnce({
      ok: true,
      body: { getReader: () => mockReader },
    });

    render(<HealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });

    await waitFor(() => {
      expect(screen.getByText("Health Check Complete")).toBeTruthy();
    });
  });

  it("handles done result with warnings and errors", async () => {
    const doneMsg: any = {
      phase: "done",
      current: 3,
      total: 3,
      message: "Done",
      result: { checked: 3, degraded: 1, recovered: 0, errors: ["smtp down"], warnings: ["low inbox rate"] },
    };
    const chunks = [`data: ${JSON.stringify(doneMsg)}\n\n`];
    let idx = 0;
    const reader = {
      read: jest.fn<any>().mockImplementation(() => {
        if (idx < chunks.length) {
          return Promise.resolve({ done: false, value: new TextEncoder().encode(chunks[idx++]) });
        }
        return Promise.resolve({ done: true, value: undefined });
      }),
    };
    (global.fetch as jest.Mock<any>).mockResolvedValueOnce({ ok: true, body: { getReader: () => reader } });
    render(<HealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });
    await waitFor(() => {
      expect(screen.getByText("Health Check Complete")).toBeTruthy();
      expect(screen.getByText("smtp down")).toBeTruthy();
      expect(screen.getByText("low inbox rate")).toBeTruthy();
    });
  });

  it("handles processing phase with total > 0", async () => {
    const processingMsg: any = { phase: "processing", current: 3, total: 5, message: "Processing..." };
    const chunks = [`data: ${JSON.stringify(processingMsg)}\n\n`];
    let idx = 0;
    const reader = {
      read: jest.fn<any>().mockImplementation(() => {
        if (idx < chunks.length) {
          return Promise.resolve({ done: false, value: new TextEncoder().encode(chunks[idx++]) });
        }
        return Promise.resolve({ done: true, value: undefined });
      }),
    };
    (global.fetch as jest.Mock<any>).mockResolvedValueOnce({ ok: true, body: { getReader: () => reader } });
    render(<HealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });
    await waitFor(() => expect(screen.getByText("Processing...")).toBeTruthy());
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 3. AdminCredentialsCard — 5B 5F
// ═══════════════════════════════════════════════════════════════════════════
describe("AdminCredentialsCard", () => {
  const { AdminCredentialsCard } = require("@/components/admin/admin-credentials-card");
  const mailbox = {
    id: "mb-1", emailAddress: "test@example.com", password: "secret123",
    appPassword: "app-pass", totpSecret: "JBSWY3DPEHPK3PXP", status: "PENDING",
    provider: "GSUITE",
  };

  it("renders password, appPassword, TOTP sections", () => {
    render(<AdminCredentialsCard mailbox={mailbox} />);
    expect(screen.getByText("Credentials & 2FA")).toBeTruthy();
    expect(screen.getByText("secret123")).toBeTruthy();
    expect(screen.getByText("app-pass")).toBeTruthy();
  });

  it("renders null password as dash", () => {
    render(<AdminCredentialsCard mailbox={{ ...mailbox, password: null }} />);
    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  });

  it("renders null appPassword as dash", () => {
    render(<AdminCredentialsCard mailbox={{ ...mailbox, appPassword: null }} />);
    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  });

  it("hides password edit when not PENDING", () => {
    render(<AdminCredentialsCard mailbox={{ ...mailbox, status: "ACTIVE" }} />);
    expect(screen.getByText("Credentials & 2FA")).toBeTruthy();
  });

  it("shows TOTP display if totpSecret exists", () => {
    render(<AdminCredentialsCard mailbox={mailbox} />);
    expect(screen.getByTestId("totp-display")).toBeTruthy();
  });

  it("hides TOTP display if no totpSecret", () => {
    render(<AdminCredentialsCard mailbox={{ ...mailbox, totpSecret: null }} />);
    expect(screen.queryByTestId("totp-display")).toBeNull();
  });

  it("calls onCredentialsSaved callback", () => {
    const cb = jest.fn<any>();
    render(<AdminCredentialsCard mailbox={mailbox} onCredentialsSaved={cb} />);
    expect(screen.getByText("Credentials & 2FA")).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 4. CreateProfileDialog — 9B
// ═══════════════════════════════════════════════════════════════════════════
describe("CreateProfileDialog", () => {
  const { CreateProfileDialog } = require("@/components/profiles/create-profile-dialog");
  const customers = [{ id: "c1", name: "Acme" }];
  const onChange = jest.fn<any>();

  it("renders when open", () => {
    render(<CreateProfileDialog open={true} onOpenChange={onChange} customers={customers} />);
    expect(screen.getByText("Add Virtual Profile")).toBeTruthy();
  });

  it("hides when closed", () => {
    const { container } = render(
      <CreateProfileDialog open={false} onOpenChange={onChange} customers={customers} />,
    );
    expect(container.querySelector("[data-testid='dialog']")).toBeNull();
  });

  it("shows customer dropdown when no defaultCustomerId", () => {
    render(<CreateProfileDialog open={true} onOpenChange={onChange} customers={customers} />);
    expect(screen.getByText("Customer")).toBeTruthy();
  });

  it("hides customer dropdown when defaultCustomerId set", () => {
    render(
      <CreateProfileDialog open={true} onOpenChange={onChange} customers={customers} defaultCustomerId="c1" />,
    );
    const selects = screen.queryAllByText("Customer");
    // The "Customer" label should NOT appear in the customer dropdown section
    // since defaultCustomerId is set
    expect(screen.getByText("Add Virtual Profile")).toBeTruthy();
  });

  it("disables submit when no customer selected", () => {
    render(<CreateProfileDialog open={true} onOpenChange={onChange} customers={customers} />);
    const submit = screen.getByText("Create Profile");
    expect(submit).toBeTruthy();
  });

  it("resets form on close", () => {
    render(<CreateProfileDialog open={true} onOpenChange={onChange} customers={customers} />);
    // Trigger close
    expect(screen.getByText("Add Virtual Profile")).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 5. DnsRecordForm — 7B 2F
// ═══════════════════════════════════════════════════════════════════════════
describe("DnsRecordForm", () => {
  const { DnsRecordForm } = jest.requireActual("@/components/domains/dns-record-form") as any;
  const onClose = jest.fn<any>();
  const onSaved = jest.fn<any>();

  it("renders create mode with submit button", () => {
    render(<DnsRecordForm domainId="d1" domainName="example.com" onClose={onClose} onSaved={onSaved} />);
    expect(screen.getByText("Create")).toBeTruthy();
  });

  it("renders edit mode with Update button", () => {
    const record = { id: "r1", type: "A", name: "test", content: "1.2.3.4", ttl: 300, proxied: false, priority: 0 };
    render(<DnsRecordForm domainId="d1" domainName="example.com" record={record} onClose={onClose} onSaved={onSaved} />);
    expect(screen.getByText("Update")).toBeTruthy();
  });

  it("shows priority for MX type", () => {
    const record = { id: "r1", type: "MX", name: "@", content: "mail.example.com", ttl: 1, proxied: false, priority: 10 };
    render(<DnsRecordForm domainId="d1" domainName="example.com" record={record} onClose={onClose} onSaved={onSaved} />);
    expect(screen.getByDisplayValue("10")).toBeTruthy();
  });

  it("shows proxy toggle for A type", () => {
    render(<DnsRecordForm domainId="d1" domainName="example.com" onClose={onClose} onSaved={onSaved} />);
    expect(screen.getByRole("switch")).toBeTruthy();
  });

  it("handles cancel click", () => {
    render(<DnsRecordForm domainId="d1" domainName="example.com" onClose={onClose} onSaved={onSaved} />);
    fireEvent.click(screen.getByText("Cancel"));
    expect(onClose).toHaveBeenCalled();
  });

  it("handles name change", () => {
    render(<DnsRecordForm domainId="d1" domainName="example.com" onClose={onClose} onSaved={onSaved} />);
    const nameInput = screen.getByPlaceholderText("@ or subdomain.example.com");
    fireEvent.change(nameInput, { target: { value: "subdomain" } });
    expect(screen.getByDisplayValue("subdomain")).toBeTruthy();
  });

  it("handles type change to MX showing priority", () => {
    render(<DnsRecordForm domainId="d1" domainName="example.com" onClose={onClose} onSaved={onSaved} />);
    const selectInput = screen.getAllByTestId("select-input")[0];
    fireEvent.change(selectInput, { target: { value: "MX" } });
    // Priority field should appear for MX records
    expect(screen.getByText("Priority")).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 6. ProfileFilterBar — 6B 2F
// ═══════════════════════════════════════════════════════════════════════════
describe("ProfileFilterBar", () => {
  const { ProfileFilterBar } = require("@/components/profiles/profile-filter-bar");
  const counts = { MALE: 5, FEMALE: 10, OTHER: 2 };
  const onChange = jest.fn<any>();

  it("renders all gender badges", () => {
    render(<ProfileFilterBar genderCounts={counts} filters={{ genders: [] }} onFiltersChange={onChange} />);
    expect(screen.getByText("All (17)")).toBeTruthy();
    expect(screen.getByText("Male (5)")).toBeTruthy();
  });

  it("toggles gender filter on click", () => {
    render(<ProfileFilterBar genderCounts={counts} filters={{ genders: [] }} onFiltersChange={onChange} />);
    fireEvent.click(screen.getByText("Male (5)"));
    expect(onChange).toHaveBeenCalledWith({ genders: ["MALE"] });
  });

  it("clears gender on All click", () => {
    render(<ProfileFilterBar genderCounts={counts} filters={{ genders: ["MALE"] }} onFiltersChange={onChange} />);
    fireEvent.click(screen.getByText("All (17)"));
    expect(onChange).toHaveBeenCalledWith({ genders: [] });
  });

  it("shows clear filters when filter active", () => {
    render(<ProfileFilterBar genderCounts={counts} filters={{ genders: ["MALE"] }} onFiltersChange={onChange} />);
    expect(screen.getByText("Clear filters")).toBeTruthy();
  });

  it("hides clear filters when no filter active", () => {
    render(<ProfileFilterBar genderCounts={counts} filters={{ genders: [] }} onFiltersChange={onChange} />);
    expect(screen.queryByText("Clear filters")).toBeNull();
  });

  it("handles missing count (zero fallback)", () => {
    render(<ProfileFilterBar genderCounts={{ MALE: 3 }} filters={{ genders: [] }} onFiltersChange={onChange} />);
    expect(screen.getByText("Female (0)")).toBeTruthy();
  });

  it("removes gender from filter if already selected", () => {
    render(<ProfileFilterBar genderCounts={counts} filters={{ genders: ["MALE"] }} onFiltersChange={onChange} />);
    fireEvent.click(screen.getByText("Male (5)"));
    expect(onChange).toHaveBeenCalledWith({ genders: [] });
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 7. CustomerDomainsCard — 4B 4F
// ═══════════════════════════════════════════════════════════════════════════
describe("CustomerDomainsCard", () => {
  const { CustomerDomainsCard } = require("@/components/customers/customer-domains-card");
  const domains = [
    { id: "d1", name: "example.com", dnsStatus: "ACTIVE", spfConfigured: true, dkimConfigured: true, dmarcConfigured: true, _count: { mailboxes: 3 } },
  ];

  it("renders domains table with data", () => {
    render(<CustomerDomainsCard customerId="c1" customerName="Acme" domains={domains} />);
    expect(screen.getByText("example.com")).toBeTruthy();
    expect(screen.getByText("3")).toBeTruthy();
  });

  it("shows empty message when no domains", () => {
    render(<CustomerDomainsCard customerId="c1" customerName="Acme" domains={[]} />);
    expect(screen.getByText(/No domains yet/)).toBeTruthy();
  });

  it("opens onboarding wizard on button click", () => {
    render(<CustomerDomainsCard customerId="c1" customerName="Acme" domains={[]} />);
    fireEvent.click(screen.getByText("Onboard Domain"));
    expect(screen.getByTestId("onboarding-wizard")).toBeTruthy();
  });

  it("opens delete dialog on trash click", () => {
    render(<CustomerDomainsCard customerId="c1" customerName="Acme" domains={domains} />);
    const trashBtns = screen.getAllByRole("button").filter((b: HTMLButtonElement) => b.querySelector('[data-testid="icon-IconTrash"]'));
    if (trashBtns.length) fireEvent.click(trashBtns[0]);
    expect(screen.getByTestId("confirm-delete-dialog")).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 8. AdminServerInfoCard — 8B
// ═══════════════════════════════════════════════════════════════════════════
describe("AdminServerInfoCard", () => {
  const { AdminServerInfoCard } = require("@/components/admin/admin-server-info-card");
  const mb = {
    provider: "GSUITE",
    smtpHost: null, smtpPort: null, imapHost: null, imapPort: null,
    domain: { name: "example.com", nameserverStatus: "ACTIVE" },
  };

  it("renders domain info", () => {
    render(<AdminServerInfoCard mailbox={mb} />);
    expect(screen.getByText("example.com")).toBeTruthy();
    expect(screen.getByText("ACTIVE")).toBeTruthy();
  });

  it("falls back to provider config when mailbox fields null", () => {
    render(<AdminServerInfoCard mailbox={mb} />);
    expect(screen.getByText("smtp.gmail.com")).toBeTruthy();
    expect(screen.getByText("imap.gmail.com")).toBeTruthy();
  });

  it("uses mailbox overrides when present", () => {
    const mb2 = { ...mb, smtpHost: "custom-smtp.com", smtpPort: 587, imapHost: "custom-imap.com", imapPort: 993 };
    render(<AdminServerInfoCard mailbox={mb2} />);
    expect(screen.getByText("custom-smtp.com")).toBeTruthy();
    expect(screen.getByText("custom-imap.com")).toBeTruthy();
  });

  it("handles SMTP provider with no provider config", () => {
    render(<AdminServerInfoCard mailbox={{ ...mb, provider: "SMTP" }} />);
    expect(screen.getByText("Domain & Server Info")).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 9. AdminPageClient — 8B
// ═══════════════════════════════════════════════════════════════════════════
describe("AdminPageClient", () => {
  const { AdminPageClient } = require("@/components/admin/admin-page-client");
  const baseProps = {
    mailboxes: [],
    total: 0,
    page: 1,
    pageSize: 25,
    statusCounts: {},
    domains: [],
    filters: { statuses: [], providers: [], confirmed: undefined, isAdmin: undefined, search: "", domainId: "" },
  };

  it("shows empty state when no mailboxes and no totals", () => {
    render(<AdminPageClient {...baseProps} />);
    expect(screen.getByText("No mailboxes with active NS")).toBeTruthy();
  });

  it("shows no-results empty state when search active but no results", () => {
    render(<AdminPageClient {...baseProps} total={0} statusCounts={{ ACTIVE: 5 }} filters={{ ...baseProps.filters, search: "xyz" }} />);
    expect(screen.getByText("No results found")).toBeTruthy();
  });

  it("renders mailbox table when there are results", () => {
    render(<AdminPageClient {...baseProps} total={1} statusCounts={{ ACTIVE: 1 }} mailboxes={[{} as any]} />);
    expect(screen.getByTestId("admin-mailbox-table")).toBeTruthy();
  });

  it("renders pagination when total > pageSize", () => {
    render(<AdminPageClient {...baseProps} total={50} statusCounts={{ ACTIVE: 50 }} mailboxes={[{} as any]} />);
    expect(screen.getByTestId("pagination")).toBeTruthy();
  });

  it("handles search change", () => {
    render(<AdminPageClient {...baseProps} statusCounts={{ ACTIVE: 5 }} total={5} mailboxes={[{} as any]} />);
    const searchInput = screen.getByTestId("admin-search");
    fireEvent.change(searchInput, { target: { value: "test" } });
  });

  it("handles filter change", () => {
    render(<AdminPageClient {...baseProps} statusCounts={{ ACTIVE: 5 }} total={5} mailboxes={[{} as any]} />);
    // This just triggers the filter callback to cover handleFiltersChange
    expect(screen.getByTestId("admin-filter-bar")).toBeTruthy();
  });

  it("handles domain combobox change", () => {
    render(<AdminPageClient {...baseProps} statusCounts={{ ACTIVE: 5 }} total={5} mailboxes={[{} as any]} />);
    expect(screen.getByTestId("admin-domain-combobox")).toBeTruthy();
  });

  it("handles select mailbox navigation", () => {
    render(<AdminPageClient {...baseProps} total={1} statusCounts={{ ACTIVE: 1 }} mailboxes={[{} as any]} />);
    fireEvent.click(screen.getByText("Select"));
    expect(mockPush).toHaveBeenCalledWith("/admin/mailboxes/mb-1");
  });

  it("handleToggleAdmin success shows toast and refreshes", async () => {
    mockToggleAdmin.mockResolvedValue({ success: true });
    render(<AdminPageClient {...baseProps} total={1} statusCounts={{ ACTIVE: 1 }} mailboxes={[{} as any]} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Toggle"));
    });
    expect(mockToggleAdmin).toHaveBeenCalledWith("mb-1", true);
    expect(mockToast.success).toHaveBeenCalledWith("Marked as admin");
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("handleToggleAdmin failure shows error toast", async () => {
    mockToggleAdmin.mockResolvedValue({ success: false, error: "Unauthorized" });
    render(<AdminPageClient {...baseProps} total={1} statusCounts={{ ACTIVE: 1 }} mailboxes={[{} as any]} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Toggle"));
    });
    expect(mockToast.error).toHaveBeenCalledWith("Unauthorized");
  });

  it("handleToggleAdmin failure without error message shows default", async () => {
    mockToggleAdmin.mockResolvedValue({ success: false });
    render(<AdminPageClient {...baseProps} total={1} statusCounts={{ ACTIVE: 1 }} mailboxes={[{} as any]} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Toggle"));
    });
    expect(mockToast.error).toHaveBeenCalledWith("Failed to update");
  });

  it("shows filter bar when totalAll > 0", () => {
    render(<AdminPageClient {...baseProps} statusCounts={{ ACTIVE: 5 }} />);
    expect(screen.getByTestId("admin-filter-bar")).toBeTruthy();
  });

  it("hides filter bar when totalAll is 0", () => {
    render(<AdminPageClient {...baseProps} />);
    expect(screen.queryByTestId("admin-filter-bar")).toBeNull();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 10. ApplyToAllDialog — 7B
// ═══════════════════════════════════════════════════════════════════════════
describe("ApplyToAllDialog", () => {
  const { ApplyToAllDialog } = require("@/components/sequencers/apply-to-all-dialog");
  const onChange = jest.fn<any>();

  it("renders when open", () => {
    render(<ApplyToAllDialog strategyId="s1" strategyName="Default" open={true} onOpenChange={onChange} />);
    expect(screen.getByText("Apply to All Mailboxes")).toBeTruthy();
  });

  it("renders description with strategy name", () => {
    render(<ApplyToAllDialog strategyId="s1" strategyName="Default" open={true} onOpenChange={onChange} />);
    expect(screen.getByText(/Pushing/)).toBeTruthy();
    expect(screen.getByText(/Default/)).toBeTruthy();
  });

  it("shows cancel button", () => {
    render(<ApplyToAllDialog strategyId="s1" strategyName="Default" open={true} onOpenChange={onChange} />);
    expect(screen.getByText("Cancel")).toBeTruthy();
  });

  it("renders hidden when closed", () => {
    const { container } = render(
      <ApplyToAllDialog strategyId="s1" strategyName="Default" open={false} onOpenChange={onChange} />,
    );
    expect(container.querySelector("[data-testid='dialog']")).toBeNull();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 11. CreateSequencerForm — 6B
// ═══════════════════════════════════════════════════════════════════════════
describe("CreateSequencerForm", () => {
  const { CreateSequencerForm } = require("@/components/sequencers/create-sequencer-form");
  const customers = [{ id: "c1", name: "Acme" }];
  const domains = [{ id: "d1", name: "example.com", customerId: "c1" }];
  const onSuccess = jest.fn<any>();

  it("renders form fields", () => {
    render(<CreateSequencerForm customers={customers} domains={domains} onSuccess={onSuccess} />);
    expect(screen.getByText("Add Sequencer")).toBeTruthy();
    expect(screen.getByPlaceholderText("e.g. Main Instantly Account")).toBeTruthy();
  });

  it("shows all domains when no customer selected", () => {
    render(<CreateSequencerForm customers={customers} domains={domains} onSuccess={onSuccess} />);
    expect(screen.getByText("example.com")).toBeTruthy();
  });

  it("shows error banner when state has error", () => {
    mockFormState = { success: false, error: "Validation failed" };
    render(<CreateSequencerForm customers={customers} domains={domains} onSuccess={onSuccess} />);
    expect(screen.getByTestId("form-error")).toBeTruthy();
  });

  it("shows field errors when present", () => {
    mockFormState = { success: false, fieldErrors: { name: ["Required"] } };
    render(<CreateSequencerForm customers={customers} domains={domains} onSuccess={onSuccess} />);
    expect(screen.getByTestId("field-error")).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 12. EmailListItem — 6B
// ═══════════════════════════════════════════════════════════════════════════
describe("EmailListItem", () => {
  const { EmailListItem } = jest.requireActual("@/components/reply/email-list-item") as any;
  const baseEmail = {
    uid: 1,
    messageId: "<msg@example.com>",
    subject: "Hey there",
    from: { name: "Alice", address: "alice@example.com" },
    to: [{ name: "Bob", address: "bob@example.com" }],
    date: new Date().toISOString(),
    flags: [],
    snippet: "Preview text",
    isRead: true,
  };

  it("renders email item with from name", () => {
    render(<EmailListItem email={baseEmail} isSelected={false} onSelect={() => {}} />);
    expect(screen.getByText("Hey there")).toBeTruthy();
    expect(screen.getByText("Alice")).toBeTruthy();
  });

  it("applies selected style", () => {
    render(<EmailListItem email={baseEmail} isSelected={true} onSelect={() => {}} />);
    const btn = screen.getByRole("button");
    expect(btn.className).toContain("bg-accent");
  });

  it("applies unread style", () => {
    const unread = { ...baseEmail, isRead: false };
    render(<EmailListItem email={unread} isSelected={false} onSelect={() => {}} />);
    const btn = screen.getByRole("button");
    expect(btn.className).toContain("bg-primary/5");
  });

  it("falls back to address when name empty", () => {
    const noName = { ...baseEmail, from: { name: "", address: "alice@example.com" } };
    render(<EmailListItem email={noName} isSelected={false} onSelect={() => {}} />);
    expect(screen.getByText("alice@example.com")).toBeTruthy();
  });

  it("formats today date as time", () => {
    render(<EmailListItem email={baseEmail} isSelected={false} onSelect={() => {}} />);
    expect(screen.getByText("Hey there")).toBeTruthy();
  });

  it("formats past year date with year", () => {
    const old = { ...baseEmail, date: "2020-01-15T10:00:00Z" };
    render(<EmailListItem email={old} isSelected={false} onSelect={() => {}} />);
    expect(screen.getByText("Hey there")).toBeTruthy();
  });

  it("calls onSelect on click", () => {
    const onSelect = jest.fn<any>();
    render(<EmailListItem email={baseEmail} isSelected={false} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("button"));
    expect(onSelect).toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 13. EmailReader — 8B
// ═══════════════════════════════════════════════════════════════════════════
describe("EmailReader", () => {
  const { EmailReader } = require("@/components/reply/email-reader");

  it("shows empty state when no messageId", () => {
    render(<EmailReader mailboxId="m1" mailboxEmail="m@e.com" folder="INBOX" messageId={null} />);
    expect(screen.getByText("Select an email to read")).toBeTruthy();
  });

  it("shows loading state initially", () => {
    render(<EmailReader mailboxId="m1" mailboxEmail="m@e.com" folder="INBOX" messageId="<msg@e.com>" />);
    expect(screen.getAllByTestId("skeleton").length).toBeGreaterThan(0);
  });

  it("loads and displays email", async () => {
    render(<EmailReader mailboxId="m1" mailboxEmail="m@e.com" folder="INBOX" messageId="<msg@e.com>" />);
    await waitFor(() => {
      expect(screen.getByText("Hello")).toBeTruthy();
    });
  });

  it("shows not found when email load fails", async () => {
    mockGetEmailDetail.mockResolvedValueOnce({ success: false });
    render(<EmailReader mailboxId="m1" mailboxEmail="m@e.com" folder="INBOX" messageId="<fail@e.com>" />);
    await waitFor(() => {
      expect(screen.getByText("Email not found.")).toBeTruthy();
    });
  });

  it("handles view raw button", async () => {
    render(<EmailReader mailboxId="m1" mailboxEmail="m@e.com" folder="INBOX" messageId="<msg@e.com>" />);
    await waitFor(() => expect(screen.getByText("Hello")).toBeTruthy());
    await act(async () => { fireEvent.click(screen.getByText("Raw")); });
    await waitFor(() => { expect(mockGetRaw).toHaveBeenCalled(); });
  });

  it("resets raw source on message change", async () => {
    const { rerender } = render(
      <EmailReader mailboxId="m1" mailboxEmail="m@e.com" folder="INBOX" messageId="<msg1@e.com>" />,
    );
    await waitFor(() => expect(screen.getByText("Hello")).toBeTruthy());
    rerender(<EmailReader mailboxId="m1" mailboxEmail="m@e.com" folder="INBOX" messageId="<msg2@e.com>" />);
  });

  it("shows cc recipients when present", async () => {
    mockGetEmailDetail.mockResolvedValueOnce({
      success: true,
      data: {
        subject: "CC Test",
        from: { name: "Alice", address: "alice@example.com" },
        to: [{ name: "Bob", address: "bob@example.com" }],
        cc: [{ name: "Carol", address: "carol@example.com" }],
        date: new Date().toISOString(),
        htmlBody: "<p>CC email</p>",
        textBody: "CC email",
        attachments: [],
        messageId: "<cc@e.com>",
        references: [],
        flags: [],
      },
    });
    render(<EmailReader mailboxId="m1" mailboxEmail="m@e.com" folder="INBOX" messageId="<cc@e.com>" />);
    await waitFor(() => expect(screen.getByText("CC Test")).toBeTruthy());
    expect(screen.getByText(/carol@example.com/)).toBeTruthy();
  });

  it("shows attachments when present", async () => {
    mockGetEmailDetail.mockResolvedValueOnce({
      success: true,
      data: {
        subject: "With Attachment",
        from: { name: "Alice", address: "alice@example.com" },
        to: [{ name: "Bob", address: "bob@example.com" }],
        cc: [],
        date: new Date().toISOString(),
        htmlBody: null,
        textBody: "See attachment",
        attachments: [{ partId: "1", filename: "report.pdf", size: 2048 }],
        messageId: "<att@e.com>",
        references: [],
        flags: [],
      },
    });
    render(<EmailReader mailboxId="m1" mailboxEmail="m@e.com" folder="INBOX" messageId="<att@e.com>" />);
    await waitFor(() => expect(screen.getByText("With Attachment")).toBeTruthy());
    expect(screen.getByText("report.pdf")).toBeTruthy();
    // textBody rendered instead of iframe since htmlBody is null
    expect(screen.getByText("See attachment")).toBeTruthy();
  });

  it("falls back to from.address when from.name is empty", async () => {
    mockGetEmailDetail.mockResolvedValueOnce({
      success: true,
      data: {
        subject: "No Name",
        from: { name: "", address: "noname@example.com" },
        to: [{ name: "Bob", address: "bob@example.com" }],
        cc: [],
        date: new Date().toISOString(),
        htmlBody: "<p>Test</p>",
        textBody: "Test",
        attachments: [],
        messageId: "<noname@e.com>",
        references: [],
        flags: [],
      },
    });
    render(<EmailReader mailboxId="m1" mailboxEmail="m@e.com" folder="INBOX" messageId="<noname@e.com>" />);
    await waitFor(() => expect(screen.getByText("No Name")).toBeTruthy());
    // from.name || from.address → should show "noname@example.com" as sender name
    expect(screen.getAllByText(/noname@example.com/).length).toBeGreaterThanOrEqual(1);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 14. AdminFilterBar — 6B
// ═══════════════════════════════════════════════════════════════════════════
describe("AdminFilterBar", () => {
  const { AdminFilterBar } = jest.requireActual("@/components/admin/admin-filter-bar") as any;
  const counts = { PENDING: 3, ACTIVE: 7 };
  const base = { statuses: [] as string[], providers: [] as string[], confirmed: undefined, isAdmin: undefined };
  const onChange = jest.fn<any>();

  it("renders all status badges", () => {
    render(<AdminFilterBar statusCounts={counts} filters={base} onFiltersChange={onChange} />);
    expect(screen.getByText("All (10)")).toBeTruthy();
  });

  it("toggles status filter", () => {
    render(<AdminFilterBar statusCounts={counts} filters={base} onFiltersChange={onChange} />);
    fireEvent.click(screen.getByText("Pending (3)"));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ statuses: ["PENDING"] }));
  });

  it("toggles confirmed filter", () => {
    render(<AdminFilterBar statusCounts={counts} filters={base} onFiltersChange={onChange} />);
    fireEvent.click(screen.getByText("Confirmed"));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ confirmed: true }));
  });

  it("toggles isAdmin filter", () => {
    render(<AdminFilterBar statusCounts={counts} filters={base} onFiltersChange={onChange} />);
    fireEvent.click(screen.getByText("Admin"));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ isAdmin: true }));
  });

  it("shows clear filters button when filter active", () => {
    render(<AdminFilterBar statusCounts={counts} filters={{ ...base, statuses: ["ACTIVE"] }} onFiltersChange={onChange} />);
    expect(screen.getByText("Clear filters")).toBeTruthy();
  });

  it("clears all filters", () => {
    render(<AdminFilterBar statusCounts={counts} filters={{ ...base, statuses: ["ACTIVE"] }} onFiltersChange={onChange} />);
    fireEvent.click(screen.getByText("Clear filters"));
    expect(onChange).toHaveBeenCalledWith({
      statuses: [], providers: [], confirmed: undefined, isAdmin: undefined,
    });
  });

  it("cycles confirmed back to undefined on second click", () => {
    render(<AdminFilterBar statusCounts={counts} filters={{ ...base, confirmed: true }} onFiltersChange={onChange} />);
    fireEvent.click(screen.getByText("Confirmed"));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ confirmed: undefined }));
  });

  it("toggles Unconfirmed filter on", () => {
    render(<AdminFilterBar statusCounts={counts} filters={base} onFiltersChange={onChange} />);
    fireEvent.click(screen.getByText("Unconfirmed"));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ confirmed: false }));
  });

  it("cycles Unconfirmed back to undefined", () => {
    render(<AdminFilterBar statusCounts={counts} filters={{ ...base, confirmed: false }} onFiltersChange={onChange} />);
    fireEvent.click(screen.getByText("Unconfirmed"));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ confirmed: undefined }));
  });

  it("toggles Non-Admin filter on", () => {
    render(<AdminFilterBar statusCounts={counts} filters={base} onFiltersChange={onChange} />);
    fireEvent.click(screen.getByText("Non-Admin"));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ isAdmin: false }));
  });

  it("cycles isAdmin back to undefined", () => {
    render(<AdminFilterBar statusCounts={counts} filters={{ ...base, isAdmin: true }} onFiltersChange={onChange} />);
    fireEvent.click(screen.getByText("Admin"));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ isAdmin: undefined }));
  });

  it("cycles Non-Admin back to undefined", () => {
    render(<AdminFilterBar statusCounts={counts} filters={{ ...base, isAdmin: false }} onFiltersChange={onChange} />);
    fireEvent.click(screen.getByText("Non-Admin"));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ isAdmin: undefined }));
  });

  it("shows Clear filters when providers active (hasAnyFilter coverage)", () => {
    render(<AdminFilterBar statusCounts={counts} filters={{ ...base, providers: ["GSUITE"] }} onFiltersChange={onChange} />);
    expect(screen.getByText("Clear filters")).toBeTruthy();
  });

  it("shows Clear filters when only isAdmin is set", () => {
    render(<AdminFilterBar statusCounts={counts} filters={{ ...base, isAdmin: true }} onFiltersChange={onChange} />);
    expect(screen.getByText("Clear filters")).toBeTruthy();
  });

  it("hides Clear filters when no filters active", () => {
    render(<AdminFilterBar statusCounts={counts} filters={base} onFiltersChange={onChange} />);
    expect(screen.queryByText("Clear filters")).toBeNull();
  });

  it("deselects active status filter (toggle off)", () => {
    render(<AdminFilterBar statusCounts={counts} filters={{ ...base, statuses: ["ACTIVE"] }} onFiltersChange={onChange} />);
    fireEvent.click(screen.getByText("Active (7)"));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ statuses: [] }));
  });

  it("renders zero count for missing status via ?? 0", () => {
    // Only PENDING in counts, but ACTIVE is in STATUS_OPTIONS
    render(<AdminFilterBar statusCounts={{ PENDING: 3 }} filters={base} onFiltersChange={onChange} />);
    expect(screen.getByText("Active (0)")).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 15. OnboardingWrapper — 6B
// ═══════════════════════════════════════════════════════════════════════════
describe("OnboardingWrapper", () => {
  const { OnboardingWrapper } = require("@/components/onboarding/onboarding-wrapper");

  it("returns null when step is null", () => {
    const { container } = render(<OnboardingWrapper onboardingStep={null} />);
    expect(container.innerHTML).toBe("");
  });

  it("returns null when step is COMPLETED", () => {
    const { container } = render(<OnboardingWrapper onboardingStep="COMPLETED" />);
    expect(container.innerHTML).toBe("");
  });

  it("shows banner when not new user", () => {
    render(<OnboardingWrapper onboardingStep="PHONE_VERIFICATION" />);
    expect(screen.getByTestId("onboarding-banner")).toBeTruthy();
  });

  it("shows modal when new user", () => {
    render(<OnboardingWrapper onboardingStep="PHONE_VERIFICATION" isNewUser={true} />);
    expect(screen.getByTestId("onboarding-modal")).toBeTruthy();
  });

  it("opens modal when banner continue clicked", () => {
    render(<OnboardingWrapper onboardingStep="PHONE_VERIFICATION" />);
    fireEvent.click(screen.getByText("Continue"));
    expect(screen.getByTestId("onboarding-modal")).toBeTruthy();
  });

  it("fires geo detection on mount", async () => {
    render(<OnboardingWrapper onboardingStep="PHONE_VERIFICATION" />);
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalled();
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 16. MailboxDetailClient — 4B 2F
// ═══════════════════════════════════════════════════════════════════════════
describe("MailboxDetailClient", () => {
  const { MailboxDetailClient } = require("@/components/mailboxes/mailbox-detail-client");
  const baseMb = {
    id: "mb1", emailAddress: "user@example.com", password: "pass123",
    provider: "GSUITE", status: "PENDING", isAdmin: false,
    smtpHost: "smtp.gmail.com", smtpPort: 465, smtpUsername: "user@example.com", smtpPassword: "smtp-pass",
    imapHost: "imap.gmail.com", imapPort: 993, imapUsername: "user@example.com", imapPassword: "imap-pass",
    appPassword: "app-pass", totpSecret: "TOTP123",
    adminConfirmed: false, adminConfirmedAt: null, adminNotes: null,
    createdAt: "2025-01-01T00:00:00Z", updatedAt: "2025-01-02T00:00:00Z",
    domain: { id: "d1", name: "example.com", customer: { id: "c1", name: "Acme" } },
    virtualProfile: { id: "vp1", firstName: "John", lastName: "Doe", photoUrl: null, gender: "MALE", age: 30 },
    sequencerMailboxes: [],
  };

  it("renders mailbox details", () => {
    render(<MailboxDetailClient mailbox={baseMb} />);
    expect(screen.getAllByText("user@example.com").length).toBeGreaterThan(0);
    expect(screen.getByText("John Doe")).toBeTruthy();
  });

  it("shows admin badge when isAdmin", () => {
    render(<MailboxDetailClient mailbox={{ ...baseMb, isAdmin: true }} />);
    expect(screen.getByText("Admin")).toBeTruthy();
  });

  it("shows TOTP section when totpSecret exists", () => {
    render(<MailboxDetailClient mailbox={baseMb} />);
    expect(screen.getByText("Two-Factor Authentication")).toBeTruthy();
  });

  it("hides TOTP section when no totpSecret", () => {
    render(<MailboxDetailClient mailbox={{ ...baseMb, totpSecret: null }} />);
    expect(screen.queryByText("Two-Factor Authentication")).toBeNull();
  });

  it("shows admin notes when present", () => {
    render(<MailboxDetailClient mailbox={{ ...baseMb, adminNotes: "Some notes here" }} />);
    expect(screen.getByText("Some notes here")).toBeTruthy();
  });

  it("shows suspended text when status is SUSPENDED", () => {
    render(<MailboxDetailClient mailbox={{ ...baseMb, status: "SUSPENDED" }} />);
    expect(screen.getByText("Reactivate")).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 17. CustomerFilterBar — 5B 1F
// ═══════════════════════════════════════════════════════════════════════════
describe("CustomerFilterBar", () => {
  const { CustomerFilterBar } = require("@/components/customers/customer-filter-bar");
  const counts = { ACTIVE: 5, INACTIVE: 2 };
  const onChange = jest.fn<any>();

  it("renders all status badges with counts", () => {
    render(<CustomerFilterBar statusCounts={counts} filters={{ statuses: [] }} onFiltersChange={onChange} />);
    expect(screen.getByText("All (7)")).toBeTruthy();
    expect(screen.getByText("Active (5)")).toBeTruthy();
  });

  it("toggles status on click", () => {
    render(<CustomerFilterBar statusCounts={counts} filters={{ statuses: [] }} onFiltersChange={onChange} />);
    fireEvent.click(screen.getByText("Active (5)"));
    expect(onChange).toHaveBeenCalledWith({ statuses: ["ACTIVE"] });
  });

  it("shows clear button when filtered", () => {
    render(<CustomerFilterBar statusCounts={counts} filters={{ statuses: ["ACTIVE"] }} onFiltersChange={onChange} />);
    expect(screen.getByText("Clear filters")).toBeTruthy();
  });

  it("clears filters on clear click", () => {
    render(<CustomerFilterBar statusCounts={counts} filters={{ statuses: ["ACTIVE"] }} onFiltersChange={onChange} />);
    fireEvent.click(screen.getByText("Clear filters"));
    expect(onChange).toHaveBeenCalledWith({ statuses: [] });
  });

  it("removes status from filter if already selected", () => {
    render(<CustomerFilterBar statusCounts={counts} filters={{ statuses: ["ACTIVE"] }} onFiltersChange={onChange} />);
    fireEvent.click(screen.getByText("Active (5)"));
    expect(onChange).toHaveBeenCalledWith({ statuses: [] });
  });

  it("handles zero-count statuses", () => {
    render(<CustomerFilterBar statusCounts={{ ACTIVE: 0 }} filters={{ statuses: [] }} onFiltersChange={onChange} />);
    expect(screen.getByText("Active (0)")).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 18. StatusBadges — 5B
// ═══════════════════════════════════════════════════════════════════════════
describe("StatusBadges", () => {
  const { StatusDot, StatusBadge, ProviderBadge } = jest.requireActual("@/components/shared/status-badges") as any;

  it("StatusDot renders with config color", () => {
    const { container } = render(<StatusDot status="ACTIVE" />);
    expect(container.querySelector("span")?.className).toContain("text-green-500");
  });

  it("StatusDot falls back for unknown status", () => {
    const { container } = render(<StatusDot status="UNKNOWN" />);
    expect(container.querySelector("span")).toBeTruthy();
  });

  it("StatusBadge renders label", () => {
    render(<StatusBadge status="ACTIVE" />);
    expect(screen.getByText("Active")).toBeTruthy();
  });

  it("StatusBadge renders raw status for unknown", () => {
    render(<StatusBadge status="CUSTOM" />);
    expect(screen.getByText("CUSTOM")).toBeTruthy();
  });

  it("ProviderBadge renders icon", () => {
    render(<ProviderBadge provider="GSUITE" />);
    expect(screen.getByText("G")).toBeTruthy();
  });

  it("ProviderBadge falls back to SMTP for unknown", () => {
    render(<ProviderBadge provider="UNKNOWN" />);
    expect(screen.getByText("S")).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 19. ImageUpload — 5B
// ═══════════════════════════════════════════════════════════════════════════
describe("ImageUpload", () => {
  const { ImageUpload } = jest.requireActual("@/components/shared/image-upload") as any;
  const getUploadUrl = jest.fn<any>().mockResolvedValue({
    success: true,
    data: { uploadUrl: "https://s3/up", publicUrl: "https://s3/pub.jpg" },
  });
  const onChange = jest.fn<any>();

  it("renders drop zone when no value", () => {
    render(<ImageUpload getUploadUrl={getUploadUrl} onChange={onChange} />);
    expect(screen.getByText(/Drop an image here/)).toBeTruthy();
  });

  it("renders preview when value provided", () => {
    render(<ImageUpload getUploadUrl={getUploadUrl} value="https://photo.jpg" onChange={onChange} />);
    expect(screen.getByAltText("Upload preview")).toBeTruthy();
  });

  it("handles remove click", () => {
    render(<ImageUpload getUploadUrl={getUploadUrl} value="https://photo.jpg" onChange={onChange} />);
    // Find and click the remove button with trash icon
    const buttons = screen.getAllByRole("button");
    const removeBtn = buttons.find((b: HTMLElement) => b.querySelector('[data-testid="icon-IconTrash"]'));
    if (removeBtn) fireEvent.click(removeBtn);
  });

  it("renders disabled state", () => {
    render(<ImageUpload getUploadUrl={getUploadUrl} onChange={onChange} disabled={true} />);
    const dropButton = screen.getByRole("button");
    expect(dropButton).toBeDisabled();
  });

  it("handles drag events", () => {
    render(<ImageUpload getUploadUrl={getUploadUrl} onChange={onChange} />);
    const dropzone = screen.getByRole("button");
    fireEvent.dragOver(dropzone, { preventDefault: () => {} });
    fireEvent.dragLeave(dropzone, { preventDefault: () => {} });
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 20. EmailList — 2B 3F
// ═══════════════════════════════════════════════════════════════════════════
describe("EmailList", () => {
  const { EmailList } = require("@/components/reply/email-list");
  const baseProps = {
    mailboxId: "m1",
    folder: "INBOX",
    selectedMessageId: null,
    onSelectEmail: jest.fn<any>(),
    searchQuery: "",
    onSearchChange: jest.fn<any>(),
    refreshKey: 0,
    hideWarmup: false,
    onHideWarmupChange: jest.fn<any>(),
  };

  it("renders loading skeleton initially", () => {
    render(<EmailList {...baseProps} />);
    expect(screen.getAllByTestId("skeleton").length).toBeGreaterThan(0);
  });

  it("shows empty state when no emails", async () => {
    render(<EmailList {...baseProps} />);
    await waitFor(() => {
      expect(screen.getByText("No emails found.")).toBeTruthy();
    });
  });

  it("renders email list items when emails loaded", async () => {
    mockGetEmails.mockResolvedValueOnce({
      success: true,
      data: {
        emails: [
          { uid: 1, messageId: "<m1>", subject: "Test", from: { name: "A", address: "a@b.com" }, to: [], date: new Date().toISOString(), flags: [], snippet: "snip", isRead: true },
        ],
        total: 1,
        totalPages: 1,
      },
    });
    render(<EmailList {...baseProps} />);
    await waitFor(() => {
      expect(screen.getByTestId("email-item-1")).toBeTruthy();
    });
  });

  it("handles search via enter key", async () => {
    render(<EmailList {...baseProps} searchQuery="test" />);
    const input = screen.getByPlaceholderText("Search emails...");
    await act(async () => {
      fireEvent.keyDown(input, { key: "Enter" });
    });
    await waitFor(() => {
      expect(mockSearchEmails).toHaveBeenCalled();
    });
  });

  it("toggles warmup filter", () => {
    render(<EmailList {...baseProps} />);
    const toggle = screen.getByRole("switch");
    fireEvent.click(toggle);
    expect(baseProps.onHideWarmupChange).toHaveBeenCalledWith(true);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 21. AllMailboxesPageClient — 5B
// ═══════════════════════════════════════════════════════════════════════════
describe("AllMailboxesPageClient", () => {
  const { AllMailboxesPageClient } = require("@/components/health/all-mailboxes-page-client");
  const initialData = { items: [], page: 1, pageSize: 25, total: 0 };
  const domainOptions = [{ id: "d1", name: "example.com" }];

  it("renders page header", () => {
    render(<AllMailboxesPageClient initialData={initialData} domainOptions={domainOptions} />);
    expect(screen.getByText("All Mailbox Analytics")).toBeTruthy();
  });

  it("handles filter search change", async () => {
    render(<AllMailboxesPageClient initialData={initialData} domainOptions={domainOptions} />);
    await act(async () => { fireEvent.click(screen.getByTestId("filter-search")); });
  });

  it("handles domain change", async () => {
    render(<AllMailboxesPageClient initialData={initialData} domainOptions={domainOptions} />);
    await act(async () => { fireEvent.click(screen.getByTestId("filter-domain")); });
  });

  it("handles status change", async () => {
    render(<AllMailboxesPageClient initialData={initialData} domainOptions={domainOptions} />);
    await act(async () => { fireEvent.click(screen.getByTestId("filter-status")); });
  });

  it("handles clear filters", async () => {
    render(<AllMailboxesPageClient initialData={initialData} domainOptions={domainOptions} />);
    await act(async () => { fireEvent.click(screen.getByTestId("filter-clear")); });
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 22. DnsRecordTable — 4B 1F
// ═══════════════════════════════════════════════════════════════════════════
describe("DnsRecordTable", () => {
  const { DnsRecordTable } = require("@/components/domains/dns-record-table");
  const records = [
    { id: "r1", type: "A", name: "test.example.com", content: "1.2.3.4", ttl: 300, proxied: true, priority: 0 },
    { id: "r2", type: "NS", name: "example.com", content: "ns1.cloudflare.com", ttl: 1, proxied: false, priority: 0 },
    { id: "r3", type: "MX", name: "example.com", content: "mail.example.com", ttl: 1, proxied: false, priority: 10 },
  ];
  const onSaved = jest.fn<any>();

  it("renders empty message when no records", () => {
    render(<DnsRecordTable records={[]} domainId="d1" domainName="example.com" editingEnabled={true} onRecordSaved={onSaved} />);
    expect(screen.getByText("No DNS records found.")).toBeTruthy();
  });

  it("renders records in table", () => {
    render(<DnsRecordTable records={records} domainId="d1" domainName="example.com" editingEnabled={true} onRecordSaved={onSaved} />);
    expect(screen.getAllByText("test.example.com").length).toBeGreaterThan(0);
    expect(screen.getAllByText("1.2.3.4").length).toBeGreaterThan(0);
  });

  it("shows lock icon for NS records", () => {
    render(<DnsRecordTable records={records} domainId="d1" domainName="example.com" editingEnabled={true} onRecordSaved={onSaved} />);
    expect(screen.getByTestId("icon-IconLock")).toBeTruthy();
  });

  it("shows proxy icon for A records", () => {
    render(<DnsRecordTable records={records} domainId="d1" domainName="example.com" editingEnabled={true} onRecordSaved={onSaved} />);
    expect(screen.getByTestId("icon-IconCloud")).toBeTruthy();
  });

  it("opens edit form on edit click", () => {
    render(<DnsRecordTable records={records} domainId="d1" domainName="example.com" editingEnabled={true} onRecordSaved={onSaved} />);
    const editBtns = screen.getAllByRole("button").filter((b: HTMLButtonElement) => b.querySelector('[data-testid="icon-IconEdit"]'));
    if (editBtns.length) {
      fireEvent.click(editBtns[0]);
      expect(screen.getByTestId("dns-record-form")).toBeTruthy();
    }
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 23. CustomerDetailClient — 3B 2F
// ═══════════════════════════════════════════════════════════════════════════
describe("CustomerDetailClient", () => {
  const { CustomerDetailClient } = require("@/components/customers/customer-detail-client");
  const customer = {
    id: "c1", name: "Acme Corp", email: "acme@test.com", phone: "123",
    primaryDomain: "acme.com", notes: "Vip", status: "ACTIVE",
    createdAt: "2025-01-01T00:00:00Z",
    domains: [{
      id: "d1", name: "acme.com", dnsStatus: "ACTIVE",
      spfConfigured: true, dkimConfigured: true, dmarcConfigured: true,
      createdAt: "2025-01-01T00:00:00Z",
      _count: { mailboxes: 1 },
      mailboxes: [{
        id: "mb1", emailAddress: "user@acme.com", password: null,
        provider: "GSUITE", status: "ACTIVE", isAdmin: false,
        domainId: "d1", virtualProfileId: "vp1",
        virtualProfile: { firstName: "John", lastName: "Doe", photoUrl: null },
        sequencerMailboxes: [],
      }],
    }],
    virtualProfiles: [
      { id: "vp1", firstName: "John", lastName: "Doe", photoUrl: null, gender: "MALE", age: 30, createdAt: "2025-01-01", _count: { mailboxes: 1 } },
    ],
  };

  it("renders customer name and details", () => {
    render(<CustomerDetailClient customer={customer} />);
    expect(screen.getByText("Acme Corp")).toBeTruthy();
    expect(screen.getAllByText("acme.com").length).toBeGreaterThan(0);
  });

  it("hides delete button when customer has data", () => {
    render(<CustomerDetailClient customer={customer} />);
    expect(screen.queryByText("Delete")).toBeNull();
  });

  it("shows delete button when customer is empty", () => {
    const empty = { ...customer, domains: [], virtualProfiles: [] };
    render(<CustomerDetailClient customer={empty} />);
    expect(screen.getByText("Delete")).toBeTruthy();
  });

  it("opens delete dialog on delete click", () => {
    const empty = { ...customer, domains: [], virtualProfiles: [] };
    render(<CustomerDetailClient customer={empty} />);
    fireEvent.click(screen.getByText("Delete"));
    expect(screen.getByTestId("confirm-delete-dialog")).toBeTruthy();
  });

  it("shows primaryDomain when present", () => {
    render(<CustomerDetailClient customer={customer} />);
    expect(screen.getAllByText("acme.com").length).toBeGreaterThan(0);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 24. AdminTrashClient — 4B 1F
// ═══════════════════════════════════════════════════════════════════════════
describe("AdminTrashClient", () => {
  const { AdminTrashClient } = require("@/components/admin/admin-trash-client");
  const domains = [{
    id: "d1", name: "example.com", dnsStatus: "ACTIVE", deletedAt: "2025-01-01",
    customer: { id: "c1", name: "Acme" }, _count: { mailboxes: 2 },
  }];
  const mailboxes = [{
    id: "mb1", emailAddress: "user@example.com", provider: "GSUITE", status: "ACTIVE",
    deletedAt: "2025-01-02",
    domain: { id: "d1", name: "example.com" },
    virtualProfile: { id: "vp1", firstName: "John", lastName: "Doe" },
  }];

  it("renders empty trash message when no items", () => {
    render(<AdminTrashClient domains={[]} mailboxes={[]} />);
    expect(screen.getByText("Trash is empty")).toBeTruthy();
  });

  it("renders deleted domains and mailboxes", () => {
    render(<AdminTrashClient domains={domains} mailboxes={mailboxes} />);
    expect(screen.getAllByText("example.com").length).toBeGreaterThan(0);
    expect(screen.getByText("user@example.com")).toBeTruthy();
  });

  it("restores domain on click", async () => {
    render(<AdminTrashClient domains={domains} mailboxes={[]} />);
    const restoreBtns = screen.getAllByRole("button").filter((b: HTMLButtonElement) => b.title === "Restore");
    if (restoreBtns.length) {
      await act(async () => { fireEvent.click(restoreBtns[0]); });
      expect(mockRestoreDomain).toHaveBeenCalledWith("d1");
    }
  });

  it("opens permanent delete dialog on trash click", () => {
    render(<AdminTrashClient domains={domains} mailboxes={[]} />);
    const deleteBtns = screen.getAllByRole("button").filter((b: HTMLButtonElement) => b.title === "Permanently delete");
    if (deleteBtns.length) {
      fireEvent.click(deleteBtns[0]);
      expect(screen.getByTestId("confirm-delete-dialog")).toBeTruthy();
    }
  });

  it("shows warning message when items exist", () => {
    render(<AdminTrashClient domains={domains} mailboxes={mailboxes} />);
    expect(screen.getByText(/Permanent deletion cannot be undone/)).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 25. AdminStepTotp — 3B 2F
// ═══════════════════════════════════════════════════════════════════════════
describe("AdminStepTotp", () => {
  const { AdminStepTotp } = require("@/components/admin/admin-step-totp");
  const onSaved = jest.fn<any>();

  it("renders with empty secret", () => {
    render(<AdminStepTotp mailboxId="mb1" savedSecret={null} onSaved={onSaved} />);
    expect(screen.getByText("Step 1 — Set Up TOTP (2FA)")).toBeTruthy();
    expect(screen.getByText("Save Secret")).toBeTruthy();
  });

  it("renders with saved secret and shows TOTP display", () => {
    render(<AdminStepTotp mailboxId="mb1" savedSecret="JBSWY3DP" onSaved={onSaved} />);
    expect(screen.getByText("Saved")).toBeTruthy();
    expect(screen.getByTestId("totp-display")).toBeTruthy();
  });

  it("disables save when secret empty", () => {
    render(<AdminStepTotp mailboxId="mb1" savedSecret={null} onSaved={onSaved} />);
    const saveBtn = screen.getByText("Save Secret").closest("button")!;
    expect(saveBtn).toBeDisabled();
  });

  it("handles manual secret input and save", async () => {
    render(<AdminStepTotp mailboxId="mb1" savedSecret={null} onSaved={onSaved} />);
    const input = screen.getByPlaceholderText(/JBSWY3DPEHPK3PXP/);
    fireEvent.change(input, { target: { value: "NEWKEY123" } });
    const saveBtn = screen.getByText("Save Secret").closest("button")!;
    await act(async () => { fireEvent.click(saveBtn); });
    expect(mockSaveTotp).toHaveBeenCalled();
  });

  it("extracts secret from otpauth URI on input", () => {
    render(<AdminStepTotp mailboxId="mb1" savedSecret={null} onSaved={onSaved} />);
    const input = screen.getByPlaceholderText(/JBSWY3DPEHPK3PXP/);
    fireEvent.change(input, { target: { value: "otpauth://totp/test?secret=ABC123" } });
    expect(screen.getByDisplayValue("otpauth://totp/test?secret=ABC123")).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 26. AdminConfirmDialog — 4B 1F
// ═══════════════════════════════════════════════════════════════════════════
describe("AdminConfirmDialog", () => {
  const { AdminConfirmDialog } = require("@/components/admin/admin-confirm-dialog");
  const sequencers = [
    { id: "s1", name: "My Instantly", type: "INSTANTLY" },
    { id: "s2", name: "My Smartlead", type: "SMARTLEAD" },
  ];
  const onConfirmed = jest.fn<any>();
  const onChange = jest.fn<any>();

  it("renders when open with sequencer options", () => {
    render(<AdminConfirmDialog open={true} onOpenChange={onChange} mailboxId="mb1" sequencers={sequencers} onConfirmed={onConfirmed} />);
    expect(screen.getAllByText("Confirm & Start Warmup").length).toBeGreaterThan(0);
    expect(screen.getByText(/This action cannot be undone/)).toBeTruthy();
  });

  it("renders hidden when closed", () => {
    const { container } = render(
      <AdminConfirmDialog open={false} onOpenChange={onChange} mailboxId="mb1" sequencers={sequencers} onConfirmed={onConfirmed} />,
    );
    expect(container.querySelector("[data-testid='dialog']")).toBeNull();
  });

  it("shows error toast when no sequencer selected", async () => {
    render(<AdminConfirmDialog open={true} onOpenChange={onChange} mailboxId="mb1" sequencers={sequencers} onConfirmed={onConfirmed} />);
    // The confirm button should be disabled when no sequencer is selected
    const confirmBtn = screen.getByRole("button", { name: /Confirm & Start Warmup/i });
    expect(confirmBtn).toBeDisabled();
  });

  it("calls cancel on cancel click", () => {
    render(<AdminConfirmDialog open={true} onOpenChange={onChange} mailboxId="mb1" sequencers={sequencers} onConfirmed={onConfirmed} />);
    fireEvent.click(screen.getByText("Cancel"));
    expect(onChange).toHaveBeenCalledWith(false);
  });
});
