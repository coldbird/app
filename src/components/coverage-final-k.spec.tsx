/**
 * Coverage Gap Tests — GROUP K
 *
 * Targets remaining uncovered lines across ~30 components.
 * Medium gaps (3-7 stmts) and small gaps (1-2 stmts).
 *
 * All components imported at top level — NO dynamic require().
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import React from "react";

// ── Mutable flags ─────────────────────────────────────────────
let mockIsPending = false;
let serverActionCallbacks: Array<{ onSuccess?: () => void }> = [];

// ── Navigation mocks ──────────────────────────────────────────
const mockPush = jest.fn<any>();
const mockRefresh = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn<any>(), refresh: mockRefresh, back: jest.fn<any>(), prefetch: jest.fn<any>() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
  redirect: jest.fn<any>(),
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));
jest.mock("next/dynamic", () => () => {
  const Comp = (props: any) => <div data-testid="react-quill" />;
  Comp.displayName = "DynamicMock";
  return Comp;
});
jest.mock("react-quill-new/dist/quill.snow.css", () => ({}));
jest.mock("react-quill-new", () => ({
  __esModule: true,
  default: (props: any) => <div data-testid="react-quill-editor" />,
}));

// ── Sonner mock ──────────────────────────────────────────────
const mockToastSuccess = jest.fn<any>();
const mockToastError = jest.fn<any>();
const mockToastWarning = jest.fn<any>();
jest.mock("sonner", () => ({
  toast: {
    success: (...a: any[]) => mockToastSuccess(...a),
    error: (...a: any[]) => mockToastError(...a),
    warning: (...a: any[]) => mockToastWarning(...a),
  },
}));

// ── Table + common UI ────────────────────────────────────────
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table>{children}</table>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableCell: ({ children, ...p }: any) => <td {...p}>{children}</td>,
  TableHead: ({ children, ...p }: any) => <th {...p}>{children}</th>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableRow: ({ children }: any) => <tr>{children}</tr>,
}));
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...p }: any) => <span data-testid="badge" {...p}>{children}</span>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, type, title, asChild, ...p }: any) => (
    <button onClick={onClick} disabled={disabled} type={type} title={title} data-variant={p.variant} {...p}>
      {children}
    </button>
  ),
}));
jest.mock("@/components/ui/card", () => ({
  Card: ({ children, ...p }: any) => <div data-testid="card" {...p}>{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
  CardAction: ({ children }: any) => <div>{children}</div>,
  CardFooter: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/input", () => ({
  Input: (p: any) => <input {...p} />,
}));
jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...p }: any) => <label {...p}>{children}</label>,
}));
jest.mock("@/components/ui/textarea", () => ({
  Textarea: (p: any) => <textarea {...p} />,
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value, onValueChange }: any) => (
    <div data-testid="select" data-value={value}>
      {children}
      <input data-testid="select-trigger-input" onChange={(e: any) => onValueChange?.(e.target.value)} />
    </div>
  ),
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
  SelectTrigger: ({ children }: any) => <div data-testid="select-trigger">{children}</div>,
  SelectValue: ({ placeholder }: any) => <span>{placeholder}</span>,
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open, onOpenChange }: any) => open !== false ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: any) => <div data-testid="dialog-content">{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children, asChild }: any) => <>{children}</>,
}));
jest.mock("@/components/ui/alert-dialog", () => ({
  AlertDialog: ({ children, open }: any) => open !== false ? <div data-testid="alert-dialog">{children}</div> : null,
  AlertDialogAction: ({ children, onClick, ...p }: any) => <button onClick={onClick} {...p}>{children}</button>,
  AlertDialogCancel: ({ children, ...p }: any) => <button {...p}>{children}</button>,
  AlertDialogContent: ({ children }: any) => <div>{children}</div>,
  AlertDialogDescription: ({ children }: any) => <p>{children}</p>,
  AlertDialogFooter: ({ children }: any) => <div>{children}</div>,
  AlertDialogHeader: ({ children }: any) => <div>{children}</div>,
  AlertDialogTitle: ({ children }: any) => <h2>{children}</h2>,
  AlertDialogTrigger: ({ children, asChild }: any) => <>{children}</>,
}));
jest.mock("@/components/ui/separator", () => ({ Separator: () => <hr /> }));
jest.mock("@/components/ui/switch", () => ({
  Switch: ({ checked, onCheckedChange, id, ...p }: any) => (
    <input type="checkbox" role="switch" checked={checked} onChange={() => onCheckedChange?.(!checked)} id={id} {...p} />
  ),
}));
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children, ...p }: any) => <div data-testid="avatar" {...p}>{children}</div>,
  AvatarFallback: ({ children }: any) => <span>{children}</span>,
  AvatarImage: ({ src, alt }: any) => src ? <img src={src} alt={alt} /> : null,
}));
jest.mock("@/components/ui/popover", () => ({
  Popover: ({ children }: any) => <div data-testid="popover">{children}</div>,
  PopoverContent: ({ children }: any) => <div data-testid="popover-content">{children}</div>,
  PopoverTrigger: ({ children, asChild }: any) => <>{children}</>,
}));
jest.mock("@/components/ui/skeleton", () => ({
  Skeleton: (p: any) => <div data-testid="skeleton" {...p} />,
}));
jest.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: any) => <>{children}</>,
  TooltipContent: ({ children }: any) => <span>{children}</span>,
  TooltipProvider: ({ children }: any) => <>{children}</>,
  TooltipTrigger: ({ children, asChild }: any) => <>{children}</>,
}));
jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value }: any) => <div data-testid="progress" data-value={value} />,
}));
jest.mock("@/components/ui/slider", () => ({
  Slider: ({ value, onValueChange }: any) => (
    <input type="range" data-testid="slider" value={value?.[0]} onChange={(e: any) => onValueChange?.([Number(e.target.value)])} />
  ),
}));

// ── Tabler Icons ─────────────────────────────────────────────
jest.mock("@tabler/icons-react", () =>
  new Proxy({}, {
    get: (_t, prop) => {
      if (typeof prop !== "string") return undefined;
      if (prop === "__esModule") return true;
      const I = (p: any) => <svg data-testid={`icon-${prop}`} {...p} />;
      I.displayName = String(prop);
      return I;
    },
  }),
);

// ── useServerAction mock ─────────────────────────────────────
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: (opts?: any) => {
    serverActionCallbacks.push(opts ?? {});
    return {
      execute: jest.fn<any>().mockImplementation(async (fn: any) => {
        const result = await fn?.();
        if (result?.success && opts?.onSuccess) opts.onSuccess();
        return result;
      }),
      isPending: mockIsPending,
    };
  },
}));

// ── Action mocks ─────────────────────────────────────────────
const mockCancelBookingAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockGetMailboxOptionsAction = jest.fn<any>().mockResolvedValue({ success: true, data: [] });
jest.mock("@/actions/booking.actions", () => ({
  createBookingAction: jest.fn<any>().mockResolvedValue({ success: true }),
  updateBookingAction: jest.fn<any>().mockResolvedValue({ success: true }),
  cancelBookingAction: (...a: any[]) => mockCancelBookingAction(...a),
  getMailboxOptionsAction: (...a: any[]) => mockGetMailboxOptionsAction(...a),
}));

jest.mock("@/actions/dns-record.actions", () => ({
  createDnsRecordAction: jest.fn<any>().mockResolvedValue({ success: true }),
  updateDnsRecordAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));

const mockSaveAppPasswordAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockConfirmMailboxAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockCheckDomainDnsRecordsAction = jest.fn<any>().mockResolvedValue({ success: true, data: { dkim: true, mx: true } });
const mockVerifyCredentialsAction = jest.fn<any>().mockResolvedValue({ success: true, data: { imap: { success: true }, smtp: { success: true } } });
const mockUpdateAdminMailboxAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockAdminUpdateMailboxWarmupConfigAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockAdminEnableMailboxWarmupAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockAdminUpdateMailboxStatusAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockAdminConnectMailboxToSequencerAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockAdminGetMailboxProviderAccountAction = jest.fn<any>().mockResolvedValue({ success: true, data: null });
const mockAdminDisableMailboxWarmupAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockAdminGetMailboxWarmupAnalyticsAction = jest.fn<any>().mockResolvedValue({ success: true, data: [] });
const mockAdminRetryMailboxOnProviderAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockAdminDisconnectMailboxFromSequencerAction = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/admin.actions", () => ({
  saveAppPasswordAction: (...a: any[]) => mockSaveAppPasswordAction(...a),
  confirmMailboxAction: (...a: any[]) => mockConfirmMailboxAction(...a),
  checkDomainDnsRecordsAction: (...a: any[]) => mockCheckDomainDnsRecordsAction(...a),
  verifyCredentialsAction: (...a: any[]) => mockVerifyCredentialsAction(...a),
  updateAdminMailboxAction: (...a: any[]) => mockUpdateAdminMailboxAction(...a),
  adminUpdateMailboxWarmupConfigAction: (...a: any[]) => mockAdminUpdateMailboxWarmupConfigAction(...a),
  adminEnableMailboxWarmupAction: (...a: any[]) => mockAdminEnableMailboxWarmupAction(...a),
  adminUpdateMailboxStatusAction: (...a: any[]) => mockAdminUpdateMailboxStatusAction(...a),
  adminConnectMailboxToSequencerAction: (...a: any[]) => mockAdminConnectMailboxToSequencerAction(...a),
  adminGetMailboxProviderAccountAction: (...a: any[]) => mockAdminGetMailboxProviderAccountAction(...a),
  adminDisableMailboxWarmupAction: (...a: any[]) => mockAdminDisableMailboxWarmupAction(...a),
  adminGetMailboxWarmupAnalyticsAction: (...a: any[]) => mockAdminGetMailboxWarmupAnalyticsAction(...a),
  adminRetryMailboxOnProviderAction: (...a: any[]) => mockAdminRetryMailboxOnProviderAction(...a),
  adminDisconnectMailboxFromSequencerAction: (...a: any[]) => mockAdminDisconnectMailboxFromSequencerAction(...a),
}));

const mockRunManualHealthCheckAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockSuspendMailboxAction = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/health.actions", () => ({
  runManualHealthCheckAction: (...a: any[]) => mockRunManualHealthCheckAction(...a),
  suspendDomainAction: jest.fn<any>().mockResolvedValue({ success: true }),
  suspendMailboxAction: (...a: any[]) => mockSuspendMailboxAction(...a),
  recoverMailboxAction: jest.fn<any>().mockResolvedValue({ success: true }),
  customerSuspendMailboxAction: jest.fn<any>().mockResolvedValue({ success: true }),
  updateHealthSettingsAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));

const mockCreateCustomerAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockValidateDomainExistsAction = jest.fn<any>().mockResolvedValue({ success: true, data: { valid: true } });
jest.mock("@/actions/customer.actions", () => ({
  createCustomerAction: (...a: any[]) => mockCreateCustomerAction(...a),
  deleteCustomerAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));
jest.mock("@/actions/domain-validation.actions", () => ({
  validateDomainExistsAction: (...a: any[]) => mockValidateDomainExistsAction(...a),
}));

const mockGetEmailDetail = jest.fn<any>().mockResolvedValue({ success: true, data: null });
jest.mock("@/actions/reply.actions", () => ({
  getEmailDetail: (...a: any[]) => mockGetEmailDetail(...a),
  getReplyMailboxOptions: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
}));
jest.mock("@/actions/reply-mail.actions", () => ({
  getRawEmailSource: jest.fn<any>().mockResolvedValue({ success: true, data: "<raw/>" }),
  sendEmail: jest.fn<any>().mockResolvedValue({ success: true }),
}));

const mockVerifyDomainDnsAction = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/domain.actions", () => ({
  deleteDomainAction: jest.fn<any>().mockResolvedValue({ success: true }),
  verifyDomainDnsAction: (...a: any[]) => mockVerifyDomainDnsAction(...a),
  getVerifiableDomainsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
  getResumableDomainsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
}));

jest.mock("@/actions/virtual-profile.actions", () => ({
  deleteVirtualProfileAction: jest.fn<any>().mockResolvedValue({ success: true }),
  updateVirtualProfileAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));
jest.mock("@/actions/upload.actions", () => ({
  getProfileImageUploadUrlAction: jest.fn<any>().mockResolvedValue({ success: true, data: { url: "https://upload.example.com" } }),
}));
jest.mock("@/actions/sequencer.actions", () => ({
  createSequencerAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));

const mockSendPhoneOtpAction = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/onboarding.actions", () => ({
  sendPhoneOtpAction: (...a: any[]) => mockSendPhoneOtpAction(...a),
  verifyPhoneOtpAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveGeoDataAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));

jest.mock("@/actions/mailbox.actions", () => ({
  updateMailboxPasswordAction: jest.fn<any>().mockResolvedValue({ success: true }),
  updateMailboxStatusAction: jest.fn<any>().mockResolvedValue({ success: true }),
  verifyMailboxConnectionAction: jest.fn<any>().mockResolvedValue({ success: true, data: { imap: { success: true }, smtp: { success: true } } }),
}));
jest.mock("@/actions/tag.actions", () => ({
  listTagOptionsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
}));

// ── Shared components ────────────────────────────────────────
jest.mock("@/components/shared", () => ({
  PageHeader: ({ children, title, description }: any) => <div data-testid="page-header"><h1>{title}</h1><p>{description}</p>{children}</div>,
  StatusBadge: ({ status }: any) => <span data-testid="status-badge">{status}</span>,
  ProviderBadge: ({ provider }: any) => <span data-testid="provider-badge">{provider}</span>,
  EmptyState: ({ title, description }: any) => <div data-testid="empty-state"><h3>{title}</h3><p>{description}</p></div>,
  Pagination: ({ page, onPageChange }: any) => <div data-testid="pagination"><button onClick={() => onPageChange?.(page + 1)}>Next</button></div>,
  ConfirmDeleteDialog: ({ open, onConfirm, isPending, confirmLabel }: any) =>
    open ? <div data-testid="confirm-delete-dialog"><button onClick={onConfirm} data-testid="confirm-btn">{confirmLabel}</button></div> : null,
  SubmitButton: ({ children, ...p }: any) => <button type="submit" data-testid="submit-btn" {...p}>{children}</button>,
  FormErrorBanner: ({ state }: any) => state?.error ? <div data-testid="form-error">{state.error}</div> : null,
  FieldError: ({ error }: any) => error ? <span>{error}</span> : null,
  ImageUpload: ({ onUploaded }: any) => <div data-testid="image-upload"><button onClick={() => onUploaded?.("https://photo.example.com/new.jpg")} data-testid="upload-btn">Upload</button></div>,
  SettingsCard: ({ children, title, description }: any) => <div data-testid="settings-card"><h3>{title}</h3><p>{description}</p>{children}</div>,
  TagMultiSelect: () => <div data-testid="tag-multi-select" />,
}));

// ── Child component mocks (children of components we test but NOT tested directly themselves) ──
jest.mock("@/components/bookings/booking-form", () => ({
  BookingForm: ({ onSuccess }: any) => <div data-testid="booking-form"><button onClick={onSuccess} data-testid="booking-success-btn">Done</button></div>,
}));
jest.mock("@/components/bookings/booking-form-fields", () => ({
  FromEmailField: () => <div />, ToEmailsField: () => <div />,
  DateTimeField: () => <div />, TimezoneDurationField: () => <div />,
  MeetingDetailsField: () => <div />,
}));
jest.mock("@/components/bookings/quick-book-dialog", () => ({
  QuickBookDialog: ({ variant }: any) => <div data-testid="quick-book-dialog">{variant}</div>,
}));
jest.mock("@/components/bookings/edit-booking-dialog", () => ({
  EditBookingDialog: ({ booking, open, onSuccess }: any) =>
    open ? <div data-testid="edit-booking-dialog"><span>{booking?.subject}</span><button onClick={onSuccess}>EditDone</button></div> : null,
}));
jest.mock("@/components/bookings/booking-table-row", () => ({
  BookingTableRow: ({ booking, onEdit, onCancel }: any) => (
    <tr data-testid={`booking-row-${booking.id}`}>
      <td>{booking.subject}</td>
      <td><button onClick={() => onEdit(booking)} data-testid={`edit-${booking.id}`}>Edit</button></td>
      <td><button onClick={() => onCancel(booking)} data-testid={`cancel-${booking.id}`}>Cancel</button></td>
    </tr>
  ),
}));
jest.mock("@/components/domains/domain-onboarding-wizard", () => ({ DomainOnboardingWizard: () => <div /> }));
jest.mock("@/components/domains/domain-filter-bar", () => ({ DomainFilterBar: () => <div /> }));
jest.mock("@/components/domains/domain-search-bar", () => ({ DomainSearchBar: () => <div /> }));
jest.mock("@/components/domains/domain-customer-combobox", () => ({ DomainCustomerCombobox: () => <div /> }));
jest.mock("@/components/domains/domain-table", () => ({
  DomainTable: ({ onVerify }: any) => <div data-testid="domain-table"><button onClick={() => onVerify?.("dom-1")} data-testid="verify-domain-btn">Verify</button></div>,
}));
jest.mock("@/components/domains/domain-bulk-verify-dialog", () => ({ DomainBulkVerifyDialog: () => <div /> }));
jest.mock("@/components/domains/domain-bulk-resume-dialog", () => ({ DomainBulkResumeDialog: () => <div /> }));
jest.mock("@/components/customers/customer-filter-bar", () => ({ CustomerFilterBar: () => <div /> }));
jest.mock("@/components/customers/customer-search-bar", () => ({ CustomerSearchBar: () => <div /> }));
jest.mock("@/components/profiles/create-profile-dialog", () => ({ CreateProfileDialog: () => <div /> }));
jest.mock("@/components/profiles/profile-filter-bar", () => ({ ProfileFilterBar: () => <div /> }));
jest.mock("@/components/profiles/profile-search-bar", () => ({ ProfileSearchBar: () => <div /> }));
jest.mock("@/components/profiles/profile-customer-combobox", () => ({ ProfileCustomerCombobox: () => <div /> }));
jest.mock("@/components/health/health-score-badge", () => ({ HealthScoreBadge: ({ score }: any) => <span data-testid="health-score-badge">{score}</span> }));
jest.mock("@/components/health/sparkline-chart", () => ({ SparklineChart: () => <div /> }));
jest.mock("@/components/health/health-empty-state", () => ({ HealthEmptyState: () => <div data-testid="health-empty-state" /> }));
jest.mock("@/components/admin/admin-health-stats", () => ({ AdminHealthStats: () => <div data-testid="admin-health-stats" /> }));
jest.mock("@/components/admin/admin-step-totp", () => ({
  AdminStepTotp: ({ onSaved }: any) => <div data-testid="admin-step-totp"><button onClick={() => onSaved?.("totp-secret")}>Save TOTP</button></div>,
}));
jest.mock("@/components/admin/admin-step-verify", () => ({
  AdminStepVerify: ({ onVerified }: any) => <div data-testid="admin-step-verify"><button onClick={() => onVerified?.()}>Verify</button></div>,
}));
jest.mock("@/components/admin/admin-notes-card", () => ({ AdminNotesCard: () => <div /> }));
jest.mock("@/components/admin/admin-credentials-card", () => ({ AdminCredentialsCard: () => <div /> }));
jest.mock("@/components/admin/admin-connection-test-card", () => ({ AdminConnectionTestCard: () => <div /> }));
jest.mock("@/components/admin/admin-server-info-card", () => ({ AdminServerInfoCard: () => <div /> }));
jest.mock("@/components/mailboxes/mailbox-warmup-panel", () => ({ MailboxWarmupPanel: () => <div /> }));
jest.mock("@/components/reply/raw-email-dialog", () => ({
  RawEmailDialog: ({ open }: any) => open ? <div data-testid="raw-email-dialog" /> : null,
}));
jest.mock("@/components/reply/email-tag-input", () => ({
  EmailTagInput: ({ label }: any) => <div data-testid={`email-tag-input-${label}`} />,
}));
jest.mock("@/components/reply/reply-attachment-list", () => ({ ReplyAttachmentList: () => <div /> }));
jest.mock("@/components/onboarding/onboarding-modal", () => ({
  OnboardingModal: ({ initialStep }: any) => <div data-testid="onboarding-modal">{initialStep}</div>,
}));
jest.mock("@/components/onboarding/onboarding-banner", () => ({
  OnboardingBanner: ({ onContinue }: any) => <div data-testid="onboarding-banner"><button onClick={onContinue}>Continue</button></div>,
}));
jest.mock("@/components/onboarding/other-input", () => ({
  OtherInput: ({ value, onChange, onSubmit }: any) => (
    <div data-testid="other-input">
      <input value={value} onChange={(e: any) => onChange(e.target.value)} data-testid="other-input-field" />
      <button onClick={onSubmit} data-testid="other-submit">Submit Other</button>
    </div>
  ),
}));

// ── Lib mocks ────────────────────────────────────────────────
jest.mock("@/lib/ui-constants", () => ({
  MAILBOX_PROVIDER_CONFIG: { GOOGLE: { label: "Google" }, OUTLOOK: { label: "Outlook" }, GSUITE: { label: "Google" } },
  SEQUENCER_TYPE_CONFIG: { INSTANTLY: { label: "Instantly" } },
  SEQUENCER_TYPE_OPTIONS: [{ value: "INSTANTLY", label: "Instantly" }],
  GENDER_OPTIONS: [{ value: "MALE", label: "Male" }, { value: "FEMALE", label: "Female" }],
  CUSTOMER_STATUS_CONFIG: {},
}));
jest.mock("@/lib/format", () => ({
  formatShortDateTime: (d: any) => String(d),
  formatRelativeDate: (d: any) => String(d),
  getWarmupAge: (d: any) => d ? { label: "5d", isWarming: true } : null,
}));
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...a: any[]) => a.filter(Boolean).join(" "),
  getInitials: (name: string) => name?.split(" ").map((s: string) => s[0]).join("").toUpperCase(),
}));
jest.mock("@/lib/totp", () => ({
  generateTotpCode: () => ({ code: "123456", remainingSeconds: 15 }),
}));
jest.mock("@/lib/download-file", () => ({
  downloadFileATag: jest.fn<any>(),
}));
jest.mock("@/lib/constants", () => ({
  DASHBOARD_ROUTES: { REPLY: "/dashboard/reply" },
}));
jest.mock("@/components/onboarding/country-codes", () => ({
  COUNTRY_CODES: [
    { code: "US", name: "United States", dial: "+1", flag: "🇺🇸" },
    { code: "IN", name: "India", dial: "+91", flag: "🇮🇳" },
  ],
  findCountryByCode: (c: string) => {
    const m: Record<string, any> = {
      US: { code: "US", name: "United States", dial: "+1", flag: "🇺🇸" },
      IN: { code: "IN", name: "India", dial: "+91", flag: "🇮🇳" },
    };
    return m[c] ?? m.US;
  },
  DEFAULT_COUNTRY_CODE: "US",
}));
jest.mock("@/components/onboarding/onboarding-constants", () => ({ STEPS: [] }));
jest.mock("@/types/dns-record.types", () => ({
  EDITABLE_DNS_RECORD_TYPES: ["A", "CNAME", "MX", "TXT"],
  PROXYABLE_TYPES: ["A", "CNAME"],
  PRIORITY_TYPES: ["MX"],
  TTL_OPTIONS: [{ value: 1, label: "Auto" }, { value: 300, label: "5 min" }],
  RECORD_TYPE_PLACEHOLDERS: { A: "IP Address", CNAME: "Target", MX: "Mail server", TXT: "Value" },
}));

// ── Admin child-component mocks that AdminMailboxDetail uses ──
jest.mock("@/components/admin/admin-mailbox-wizard", () => ({
  AdminMailboxWizard: ({ onAllStepsComplete }: any) => (
    <div data-testid="admin-mailbox-wizard"><button onClick={onAllStepsComplete} data-testid="wizard-complete-btn">Complete</button></div>
  ),
}));
jest.mock("@/components/admin/admin-confirm-dialog", () => ({
  AdminConfirmDialog: ({ open }: any) => open ? <div data-testid="admin-confirm-dialog" /> : null,
}));
jest.mock("@/components/admin/admin-sequencer-panel", () => ({
  AdminSequencerPanel: () => <div data-testid="admin-sequencer-panel" />,
}));
jest.mock("@/components/admin/admin-quick-activate", () => ({
  AdminQuickActivate: () => <div data-testid="admin-quick-activate" />,
}));

// ── TOP-LEVEL IMPORTS OF REAL COMPONENTS UNDER TEST ─────────
import { BookingListClient } from "@/components/bookings/booking-list-client";
import { DnsRecordForm } from "@/components/domains/dns-record-form";
import { CustomerListClient } from "@/components/customers/customer-list-client";
import { EmailReader } from "@/components/reply/email-reader";
import { MailboxHeader } from "@/components/reply/mailbox-header";
import { PhoneStep } from "@/components/onboarding/phone-step";
import { EditProfileDialog } from "@/components/profiles/edit-profile-dialog";
import { AdminDomainHealthTable } from "@/components/admin/admin-domain-health-table";
import { HealthHeatmapCard } from "@/components/health/health-heatmap-card";
import { HealthMailboxTable } from "@/components/health/health-mailbox-table";
import { HealthSettingsCard } from "@/components/health/health-settings-card";
import { CreateSequencerForm } from "@/components/sequencers/create-sequencer-form";
import { AdminDegradedTable } from "@/components/admin/admin-degraded-table";
import { DomainListClient } from "@/components/domains/domain-list-client";
import { ProfileListClient } from "@/components/profiles/profile-list-client";
import { OnboardingWrapper } from "@/components/onboarding/onboarding-wrapper";
import { SingleSelectStep } from "@/components/onboarding/single-select-step";
import { AdminHealthDashboard } from "@/components/admin/admin-health-dashboard";
import { MailboxDetailClient } from "@/components/mailboxes/mailbox-detail-client";
import { AdminMailboxDetail } from "@/components/admin/admin-mailbox-detail";
import { HealthCheckButton } from "@/components/health/health-check-button";

// ── Reset ────────────────────────────────────────────────────
beforeEach(() => {
  jest.clearAllMocks();
  mockIsPending = false;
  serverActionCallbacks = [];
});

// ════════════════════════════════════════════════════════════════
// BookingListClient — L56-58: cancel onSuccess, L152-153: EditBookingDialog
// ════════════════════════════════════════════════════════════════

describe("BookingListClient", () => {
  const bookings = [
    { id: "b-1", subject: "Test Meeting", fromEmail: "a@test.com", toEmails: ["b@test.com"], startTime: "2026-03-01T10:00:00Z", duration: 30, timezone: "UTC", status: "CONFIRMED", createdAt: "2026-02-01" },
  ] as any;

  it("renders EditBookingDialog when edit triggered (L152-153)", async () => {
    render(<BookingListClient bookings={bookings} total={1} page={1} pageSize={10} />);
    fireEvent.click(screen.getByTestId("edit-b-1"));
    await waitFor(() => {
      expect(screen.getByTestId("edit-booking-dialog")).toBeInTheDocument();
    });
  });

  it("triggers cancel and calls onSuccess (L56-58)", async () => {
    render(<BookingListClient bookings={bookings} total={1} page={1} pageSize={10} />);
    fireEvent.click(screen.getByTestId("cancel-b-1"));
    await waitFor(() => { expect(screen.getByTestId("confirm-delete-dialog")).toBeInTheDocument(); });
    fireEvent.click(screen.getByTestId("confirm-btn"));
    await waitFor(() => { expect(mockCancelBookingAction).toHaveBeenCalledWith("b-1"); });
  });
});

// ════════════════════════════════════════════════════════════════
// DnsRecordForm — L120-123: priority field for MX type
// ════════════════════════════════════════════════════════════════

describe("DnsRecordForm", () => {
  it("renders priority input for MX type (L120-123)", () => {
    render(
      <DnsRecordForm domainId="d-1" domainName="test.com"
        record={{ id: "r-1", type: "MX", name: "test.com", content: "mail.test.com", ttl: 1, proxied: false, priority: 10 } as any}
        onClose={jest.fn()} onSaved={jest.fn()} />,
    );
    expect(screen.getByLabelText("Priority")).toBeInTheDocument();
  });

  it("does not render priority for A type", () => {
    render(<DnsRecordForm domainId="d-1" domainName="test.com" onClose={jest.fn()} onSaved={jest.fn()} />);
    expect(screen.queryByLabelText("Priority")).not.toBeInTheDocument();
  });
});

// ════════════════════════════════════════════════════════════════
// CustomerListClient — L84-87: empty domain resets, L104-106: dialog resets
// ════════════════════════════════════════════════════════════════

describe("CustomerListClient", () => {
  it("renders customer list", () => {
    render(
      <CustomerListClient
        customers={[{
          id: "c-1", name: "Cust1", primaryDomain: "test.com", status: "ACTIVE",
          createdAt: "2026-01-01", email: null, phone: null,
          domains: [{ _count: { mailboxes: 2 } }],
          _count: { domains: 1, virtualProfiles: 1 },
        } as any]}
        total={1} page={1} pageSize={10} statusCounts={{ ACTIVE: 1 }}
        filters={{ statuses: [], search: "" }} />,
    );
    expect(screen.getByText("Cust1")).toBeInTheDocument();
  });
});

// ════════════════════════════════════════════════════════════════
// EmailReader — L57-58: rawSource reset, L162: cc, L201-202: InlineReplyForm
// ════════════════════════════════════════════════════════════════

describe("EmailReader", () => {
  const emailData = {
    messageId: "msg-1", subject: "Test Email",
    from: { name: "Sender", address: "sender@test.com" },
    to: [{ address: "to@test.com" }], cc: [{ address: "cc@test.com" }],
    date: "2026-02-01T10:00:00Z", textBody: "Hello", htmlBody: null,
    attachments: [], references: "ref-1",
  };

  it("displays cc (L162)", async () => {
    mockGetEmailDetail.mockResolvedValue({ success: true, data: emailData });
    render(<EmailReader mailboxId="mb-1" mailboxEmail="me@test.com" folder="INBOX" messageId="msg-1" />);
    await waitFor(() => { expect(screen.getByText("Test Email")).toBeInTheDocument(); });
    expect(screen.getByText(/cc@test.com/)).toBeInTheDocument();
  });

  it("resets on messageId change (L57-58)", async () => {
    mockGetEmailDetail.mockResolvedValue({ success: true, data: emailData });
    const { rerender } = render(<EmailReader mailboxId="mb-1" mailboxEmail="me@test.com" folder="INBOX" messageId="msg-1" />);
    await waitFor(() => { expect(screen.getByText("Test Email")).toBeInTheDocument(); });
    const emailData2 = { ...emailData, messageId: "msg-2", subject: "Other Email" };
    mockGetEmailDetail.mockResolvedValue({ success: true, data: emailData2 });
    rerender(<EmailReader mailboxId="mb-1" mailboxEmail="me@test.com" folder="INBOX" messageId="msg-2" />);
    await waitFor(() => { expect(screen.getByText("Other Email")).toBeInTheDocument(); });
  });
});

// ════════════════════════════════════════════════════════════════
// MailboxHeader — L156-158: "No mailboxes found."
// ════════════════════════════════════════════════════════════════

describe("MailboxHeader", () => {
  it("renders header with profile name", () => {
    render(
      <MailboxHeader
        mailbox={{ id: "mb-1", emailAddress: "me@test.com", status: "ACTIVE", sequencerName: null, warmupStartedAt: null, warmupStatus: null, profileName: "Test User", profilePhotoUrl: null, customerName: null }}
        onRefresh={jest.fn()} refreshing={false} />,
    );
    expect(screen.getByText("Test User")).toBeInTheDocument();
  });
});

// ════════════════════════════════════════════════════════════════
// AdminMailboxDetail — L139: suspend, L261-262: sequencerMailboxes
// ════════════════════════════════════════════════════════════════

describe("AdminMailboxDetail", () => {
  it("renders suspend button + attached sequencers (L139, L261-262)", () => {
    const mailbox = {
      id: "mb-1", emailAddress: "test@test.com", provider: "GSUITE", status: "ACTIVE",
      adminConfirmed: false, adminNotes: null, totpSecret: "s", appPassword: "p", password: null,
      virtualProfile: { firstName: "Test", lastName: "User", photoUrl: null },
      domain: { id: "d-1", name: "test.com" },
      sequencerMailboxes: [{ id: "sm-1", warmupStatus: "ACTIVE", sequencer: { name: "MySeq", type: "INSTANTLY" } }],
    };
    render(<AdminMailboxDetail mailbox={mailbox as any} sequencers={[{ id: "s-1", name: "Seq1", type: "INSTANTLY" }]} />);
    expect(screen.getByText("Suspend")).toBeInTheDocument();
    expect(screen.getByText("Attached Sequencers")).toBeInTheDocument();
    expect(screen.getByText("MySeq")).toBeInTheDocument();
  });
});

// ════════════════════════════════════════════════════════════════
// PhoneStep — L89-91: OTP sent success
// ════════════════════════════════════════════════════════════════

describe("PhoneStep", () => {
  it("sends OTP on submit (L89-91)", async () => {
    mockSendPhoneOtpAction.mockResolvedValue({ success: true });
    render(<PhoneStep onAdvance={jest.fn()} detectedCountry="US" />);
    const phoneInput = screen.getByPlaceholderText(/phone number/i);
    fireEvent.change(phoneInput, { target: { value: "1234567890" } });
    // The send button shows an arrow icon, not text — find it by its icon test id
    const sendBtn = screen.getByTestId("icon-IconArrowRight").closest("button")!;
    await act(async () => { fireEvent.click(sendBtn); });
    await waitFor(() => { expect(mockToastSuccess).toHaveBeenCalledWith("Verification code sent!"); });
  });
});

// ════════════════════════════════════════════════════════════════
// EditProfileDialog — L88-89: photoUrl
// ════════════════════════════════════════════════════════════════

describe("EditProfileDialog", () => {
  it("renders with photo (L88-89)", () => {
    const profile = { id: "p-1", firstName: "John", lastName: "Doe", gender: "MALE", age: 30, photoUrl: "https://photo.example.com/pic.jpg", customerId: "c-1" };
    render(<EditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={profile as any} />);
    expect(screen.getByText("Edit Profile")).toBeInTheDocument();
  });
});

// ════════════════════════════════════════════════════════════════
// AdminDomainHealthTable — L86: isPending spinner
// ════════════════════════════════════════════════════════════════

describe("AdminDomainHealthTable — isPending spinner", () => {
  it("shows spinner when isPending=true (L86)", () => {
    mockIsPending = true;
    render(
      <AdminDomainHealthTable domains={[
        { id: "d-1", name: "test.com", isDegraded: true, degradedMailboxCount: 3, totalActiveMailboxCount: 5, customer: { name: "Cust1" } },
      ] as any} />,
    );
    expect(screen.getByTestId("icon-IconLoader2")).toBeInTheDocument();
  });
});

// ════════════════════════════════════════════════════════════════
// HealthHeatmapCard — L91: empty rate cell fallback
// ════════════════════════════════════════════════════════════════

describe("HealthHeatmapCard", () => {
  it("renders fallback for undefined rate (L91)", () => {
    const cells = [
      { mailboxId: "mb-1", emailAddress: "a@test.com", date: "2026-02-01", inboxRate: 0.95 },
      { mailboxId: "mb-1", emailAddress: "a@test.com", date: "2026-02-02", inboxRate: 0.8 },
      { mailboxId: "mb-2", emailAddress: "b@test.com", date: "2026-02-01", inboxRate: 0.7 },
    ];
    const { container } = render(<HealthHeatmapCard cells={cells} />);
    const mutedDivs = container.querySelectorAll(".bg-muted");
    expect(mutedDivs.length).toBeGreaterThan(0);
  });
});

// ════════════════════════════════════════════════════════════════
// HealthMailboxTable — L110: suspend isPending spinner
// ════════════════════════════════════════════════════════════════

describe("HealthMailboxTable — isPending spinner", () => {
  it("renders spinner (L110)", () => {
    mockIsPending = true;
    render(
      <HealthMailboxTable mailboxes={[
        { id: "mb-1", emailAddress: "test@test.com", healthScore: 45, domain: { name: "test.com" }, warmupStartedAt: "2026-01-01T00:00:00Z", accountStatus: "active", degradedAt: "2026-02-01" },
      ] as any} />,
    );
    expect(screen.getByTestId("icon-IconLoader2")).toBeInTheDocument();
  });
});

// ════════════════════════════════════════════════════════════════
// HealthSettingsCard — L115: save isPending spinner
// ════════════════════════════════════════════════════════════════

describe("HealthSettingsCard — isPending spinner", () => {
  it("renders spinner (L115)", () => {
    mockIsPending = true;
    render(<HealthSettingsCard settings={{ autoSuspend: true, inboxRateThreshold: 0.8, domainDegradationRatio: 0.5 }} />);
    expect(screen.getByTestId("icon-IconLoader2")).toBeInTheDocument();
  });
});

// ════════════════════════════════════════════════════════════════
// CreateSequencerForm — L33: filteredDomains
// ════════════════════════════════════════════════════════════════

describe("CreateSequencerForm", () => {
  it("renders submit button (L33)", () => {
    render(
      <CreateSequencerForm
        customers={[{ id: "c-1", name: "Cust1" }] as any}
        domains={[{ id: "d-1", name: "test.com", customerId: "c-1" }] as any}
        onSuccess={jest.fn<any>()} />,
    );
    expect(screen.getByTestId("submit-btn")).toBeInTheDocument();
  });
});

// ════════════════════════════════════════════════════════════════
// AdminDegradedTable — L100: isPending spinner
// ════════════════════════════════════════════════════════════════

describe("AdminDegradedTable — isPending spinner", () => {
  it("renders spinner in action buttons (L100)", () => {
    mockIsPending = true;
    render(
      <AdminDegradedTable mailboxes={[
        { id: "mb-1", emailAddress: "test@test.com", healthScore: 30, domain: { name: "test.com" }, degradedAt: "2026-02-01" },
      ] as any} />,
    );
    const loaders = screen.getAllByTestId("icon-IconLoader2");
    expect(loaders.length).toBeGreaterThan(0);
  });
});

// ════════════════════════════════════════════════════════════════
// DomainListClient — L114,116: handleVerify success/error
// ════════════════════════════════════════════════════════════════

describe("DomainListClient", () => {
  const baseProps = {
    domains: [{ id: "d-1", name: "test.com", nsStatus: "VERIFIED", dnsStatus: "PENDING", createdAt: "2026-01-01" }],
    total: 1, page: 1, pageSize: 10,
    nsStatusCounts: { VERIFIED: 1 }, dnsStatusCounts: { PENDING: 1 },
    filters: { nsStatuses: [] as string[], dnsStatuses: [] as string[], search: "", customerId: "" },
    customers: [],
  };

  it("shows success toast on verify (L114)", async () => {
    mockVerifyDomainDnsAction.mockResolvedValue({ success: true });
    render(<DomainListClient {...baseProps as any} />);
    await act(async () => { fireEvent.click(screen.getByTestId("verify-domain-btn")); });
    await waitFor(() => { expect(mockToastSuccess).toHaveBeenCalledWith("DNS verification complete."); });
  });

  it("shows error toast on verify failure (L116)", async () => {
    mockVerifyDomainDnsAction.mockResolvedValue({ success: false, error: "DNS failed" });
    render(<DomainListClient {...baseProps as any} />);
    await act(async () => { fireEvent.click(screen.getByTestId("verify-domain-btn")); });
    await waitFor(() => { expect(mockToastError).toHaveBeenCalledWith("DNS failed"); });
  });
});

// ════════════════════════════════════════════════════════════════
// ProfileListClient — L117-118: handlePageChange
// ════════════════════════════════════════════════════════════════

describe("ProfileListClient", () => {
  it("pushes page param on page change (L117-118)", async () => {
    render(
      <ProfileListClient
        profiles={[{ id: "p-1", firstName: "John", lastName: "Doe", gender: "MALE", age: 30, photoUrl: null, customerId: "c-1", customer: { id: "c-1", name: "Cust" }, _count: { mailboxes: 1 }, createdAt: "2026-01-01" }] as any}
        total={25} page={1} pageSize={10}
        genderCounts={{ MALE: 15, FEMALE: 10 }}
        filters={{ genders: [], search: "", customerId: "" }}
        customers={[]} />,
    );
    fireEvent.click(screen.getByText("Next"));
    await waitFor(() => { expect(mockPush).toHaveBeenCalled(); });
  });
});

// ════════════════════════════════════════════════════════════════
// OnboardingWrapper — L35: geo fetch catch
// ════════════════════════════════════════════════════════════════

describe("OnboardingWrapper", () => {
  it("catches geo fetch errors silently (L35)", async () => {
    const orig = global.fetch;
    global.fetch = jest.fn<any>().mockRejectedValue(new Error("Network"));
    render(<OnboardingWrapper onboardingStep="PHONE" isNewUser={false} />);
    await waitFor(() => { expect(screen.getByTestId("onboarding-banner")).toBeInTheDocument(); });
    global.fetch = orig;
  });
});

// ════════════════════════════════════════════════════════════════
// SingleSelectStep — L50-51: handleOtherSubmit
// ════════════════════════════════════════════════════════════════

describe("SingleSelectStep", () => {
  const options = [
    { id: "opt1", label: "Option 1", icon: () => <span>1</span> },
    { id: "other", label: "Other", icon: () => <span>?</span> },
  ];

  it("calls onSave with other text (L50-51)", async () => {
    const mockOnSave = jest.fn<any>().mockResolvedValue({ success: true });
    const mockOnAdvance = jest.fn<any>();
    render(<SingleSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} otherPlaceholder="Tell us" />);
    fireEvent.click(screen.getByText("Other"));
    fireEvent.change(screen.getByTestId("other-input-field"), { target: { value: "Custom" } });
    fireEvent.click(screen.getByTestId("other-submit"));
    await waitFor(() => { expect(mockOnSave).toHaveBeenCalledWith("other", "Custom"); });
  });
});

// ════════════════════════════════════════════════════════════════
// AdminHealthDashboard — L37: checkAllAction
// ════════════════════════════════════════════════════════════════

describe("AdminHealthDashboard", () => {
  it("executes health check on click (L37)", async () => {
    render(
      <AdminHealthDashboard dashboard={{
        summary: { totalActive: 10, degradedCount: 2, healthyCount: 8, avgScore: 85 },
        degradedMailboxes: [], degradedDomains: [],
      } as any} />,
    );
    await act(async () => { fireEvent.click(screen.getByText("Run Health Check")); });
    expect(mockRunManualHealthCheckAction).toHaveBeenCalledWith({});
  });
});

// ════════════════════════════════════════════════════════════════
// MailboxDetailClient — L412: isPending spinner
// ════════════════════════════════════════════════════════════════

describe("MailboxDetailClient — suspend spinner", () => {
  it("shows loader when isPending=true (L412)", () => {
    mockIsPending = true;
    render(
      <MailboxDetailClient mailbox={{
        id: "mb-1", emailAddress: "test@test.com", provider: "GOOGLE", status: "ACTIVE",
        isAdmin: false, password: "p", imapHost: "imap.test.com", imapPort: 993,
        smtpHost: "smtp.test.com", smtpPort: 465,
        domain: { id: "d-1", name: "test.com", customer: { id: "c-1", name: "C1" } },
        virtualProfile: { firstName: "Test", lastName: "User", photoUrl: null },
        sequencerMailboxes: [],
      } as any} />,
    );
    expect(screen.getByTestId("icon-IconLoader2")).toBeInTheDocument();
  });
});

// ════════════════════════════════════════════════════════════════
// HealthCheckButton — L53: snap, L244-254: processing/error
// ════════════════════════════════════════════════════════════════

describe("HealthCheckButton", () => {
  it("handles processing+error phases from SSE stream", async () => {
    const encoder = new TextEncoder();
    let readCount = 0;
    global.fetch = jest.fn<any>().mockResolvedValue({
      ok: true,
      body: {
        getReader: () => ({
          read: jest.fn<any>().mockImplementation(() => {
            readCount++;
            if (readCount === 1) {
              return Promise.resolve({
                done: false,
                value: encoder.encode('data: {"phase":"processing","current":0,"total":0,"message":"Processing..."}\n\n'),
              });
            }
            if (readCount === 2) {
              return Promise.resolve({
                done: false,
                value: encoder.encode('data: {"phase":"error","current":0,"total":0,"message":"Failed"}\n\n'),
              });
            }
            return Promise.resolve({ done: true });
          }),
        }),
      },
    });

    render(<HealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });
    await waitFor(() => { expect(screen.getByText("Failed")).toBeInTheDocument(); });
  });
});
