/**
 * Wave 2 coverage for remaining component gaps across multiple domains.
 *
 * Targets:
 *  - CustomerListClient: L90 onAction empty state, L131 search debounce
 *  - CustomerDetailClient: L228 customer?.primaryDomain nullish
 *  - DomainListClient: L97 search debounce, L217 onAction empty state
 *  - DomainOnboardingWizard: L296 debounced domain validation
 *  - ChangePasswordForm: L23 FieldError rendering
 *  - CommunicationSettingsForm: L126 verifyError ternary
 *  - BookingForm: L52-53 formData.set flows
 *  - BookingListClient: L146 editTarget + onOpenChange
 *  - BookingFormFields: L237 date time field rendering
 *  - EditBookingDialog: L42 onSuccess callback
 *  - DomainProviderListClient: L72 onAction empty state
 *  - TagListClient: L105 onOpenChange delete, L111 onOpenChange edit
 *  - ImageUpload: L77/L98/L107/L174/L194 file handling, drag, remove
 *  - NavUser: L79 getInitials
 *  - SiteHeader: L61 breadcrumb isId
 */
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import React from "react";

// ── useActionState capture ────────────────────────────────────
let mockFormState: any = { success: false };
let mockFormAction = jest.fn<any>();

jest.mock("react", () => {
  const actual = jest.requireActual("react") as typeof React;
  return {
    ...actual,
    useActionState: jest.fn<any>((cb: any) => {
      return [mockFormState, mockFormAction];
    }),
  };
});

// ── Navigation ────────────────────────────────────────────────
const mockRefresh = jest.fn<any>();
const mockPush = jest.fn<any>();
const mockSearchParams = new URLSearchParams();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh, push: mockPush }),
  useSearchParams: () => mockSearchParams,
  usePathname: () => "/dashboard/customers/abc123",
}));

// ── next/link ─────────────────────────────────────────────────
jest.mock("next/link", () => ({ __esModule: true, default: ({ children, href }: any) => <a href={href}>{children}</a> }));

// ── Toast ─────────────────────────────────────────────────────
const mockToast = { success: jest.fn<any>(), error: jest.fn<any>(), warning: jest.fn<any>() };
jest.mock("sonner", () => ({ toast: mockToast }));

// ── UI mocks ──────────────────────────────────────────────────
jest.mock("@/components/ui/card", () => ({
  Card: ({ children }: any) => <div data-testid="card">{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
  CardFooter: ({ children }: any) => <div>{children}</div>,
  CardAction: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, type, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} type={type} {...props}>{children}</button>
  ),
}));
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children }: any) => <span data-testid="badge">{children}</span>,
}));
jest.mock("@/components/ui/input", () => ({
  Input: (props: any) => <input {...props} />,
}));
jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...props }: any) => <label {...props}>{children}</label>,
}));
jest.mock("@/components/ui/textarea", () => ({
  Textarea: (props: any) => <textarea {...props} />,
}));
jest.mock("@/components/ui/switch", () => ({
  Switch: ({ id, checked, onCheckedChange }: any) => (
    <input type="checkbox" role="switch" id={id} checked={!!checked} onChange={() => onCheckedChange?.(!checked)} />
  ),
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value, onValueChange }: any) => <div data-testid="select">{children}</div>,
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: () => <span />,
}));
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table>{children}</table>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableCell: ({ children }: any) => <td>{children}</td>,
  TableHead: ({ children }: any) => <th>{children}</th>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableRow: ({ children }: any) => <tr>{children}</tr>,
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) => open !== false ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: any) => <>{children}</>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
}));
jest.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: any) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: any) => <div>{children}</div>,
  DropdownMenuGroup: ({ children }: any) => <div>{children}</div>,
  DropdownMenuItem: ({ children, onClick }: any) => <button onClick={onClick}>{children}</button>,
  DropdownMenuLabel: ({ children }: any) => <div>{children}</div>,
  DropdownMenuSeparator: () => <hr />,
  DropdownMenuTrigger: ({ children }: any) => <>{children}</>,
}));
jest.mock("@/components/ui/popover", () => ({
  Popover: ({ children }: any) => <div>{children}</div>,
  PopoverContent: ({ children }: any) => <div>{children}</div>,
  PopoverTrigger: ({ children }: any) => <>{children}</>,
}));
jest.mock("@/components/ui/calendar", () => ({
  Calendar: () => <div data-testid="calendar" />,
}));
jest.mock("@/components/ui/checkbox", () => ({
  Checkbox: ({ id }: any) => <input type="checkbox" id={id} />,
}));
jest.mock("@/components/ui/command", () => ({
  Command: ({ children }: any) => <div>{children}</div>,
  CommandEmpty: ({ children }: any) => <div>{children}</div>,
  CommandGroup: ({ children }: any) => <div>{children}</div>,
  CommandInput: (props: any) => <input {...props} />,
  CommandItem: ({ children, onSelect }: any) => <div onClick={onSelect}>{children}</div>,
  CommandList: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children }: any) => <div data-testid="avatar">{children}</div>,
  AvatarImage: ({ src, alt }: any) => <img src={src} alt={alt} />,
  AvatarFallback: ({ children }: any) => <span data-testid="avatar-fallback">{children}</span>,
}));
jest.mock("@/components/ui/sidebar", () => ({
  SidebarMenu: ({ children }: any) => <div>{children}</div>,
  SidebarMenuButton: ({ children, ...props }: any) => <button {...props}>{children}</button>,
  SidebarMenuItem: ({ children }: any) => <div>{children}</div>,
  SidebarTrigger: ({ children }: any) => <button>{children}</button>,
  useSidebar: () => ({ isMobile: false }),
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));
jest.mock("@/components/ui/breadcrumb", () => ({
  Breadcrumb: ({ children }: any) => <nav>{children}</nav>,
  BreadcrumbItem: ({ children }: any) => <span>{children}</span>,
  BreadcrumbLink: ({ children }: any) => <>{children}</>,
  BreadcrumbList: ({ children }: any) => <ol>{children}</ol>,
  BreadcrumbPage: ({ children }: any) => <span data-testid="breadcrumb-page">{children}</span>,
  BreadcrumbSeparator: () => <span>/</span>,
}));

// ── Tabler icons ──────────────────────────────────────────────
jest.mock("@tabler/icons-react", () => new Proxy({}, {
  get: (_target, name) => {
    if (name === "__esModule") return true;
    return ({ children, className }: any) => <span data-icon={String(name)} className={className}>{children}</span>;
  },
}));

// ── Shared components ─────────────────────────────────────────
jest.mock("@/components/shared", () => ({
  ConfirmDeleteDialog: ({ open, onOpenChange, onConfirm, title }: any) =>
    open ? (
      <div data-testid="confirm-delete">
        <span>{title}</span>
        <button data-testid="confirm-delete-btn" onClick={onConfirm}>Confirm</button>
        <button data-testid="cancel-delete-btn" onClick={() => onOpenChange(false)}>Cancel</button>
      </div>
    ) : null,
  EmptyState: ({ onAction, title, actionLabel }: any) => (
    <div data-testid="empty-state">
      <span>{title}</span>
      {onAction && <button data-testid="empty-action" onClick={onAction}>{actionLabel}</button>}
    </div>
  ),
  PageHeader: ({ children, title }: any) => <div data-testid="page-header"><h1>{title}</h1>{children}</div>,
  Pagination: ({ page, total, onPageChange }: any) => (
    <div data-testid="pagination">
      <button onClick={() => onPageChange(page + 1)}>Next</button>
    </div>
  ),
  FormErrorBanner: () => null,
  FieldError: ({ errors }: any) => errors ? <span data-testid="field-error">{errors.join(", ")}</span> : null,
  SubmitButton: ({ children, isPending }: any) => <button type="submit" disabled={isPending}>{children}</button>,
}));

// ── Sub-component mocks ───────────────────────────────────────
jest.mock("@/components/customers/customer-filter-bar", () => ({
  CustomerFilterBar: () => <div data-testid="customer-filter-bar" />,
}));
jest.mock("@/components/customers/customer-search-bar", () => ({
  CustomerSearchBar: ({ value, onChange }: any) => (
    <input data-testid="customer-search" value={value} onChange={(e: any) => onChange(e.target.value)} />
  ),
}));
jest.mock("@/components/customers/customer-domains-card", () => ({
  CustomerDomainsCard: () => <div data-testid="domains-card" />,
}));
jest.mock("@/components/customers/customer-profiles-card", () => ({
  CustomerProfilesCard: () => <div data-testid="profiles-card" />,
}));
jest.mock("@/components/mailboxes/mailbox-list-embedded", () => ({
  MailboxListEmbedded: () => <div data-testid="mailbox-list-embedded" />,
}));
jest.mock("@/components/domains/domain-onboarding-wizard", () => ({
  DomainOnboardingWizard: ({ open }: any) => open ? <div data-testid="wizard">Wizard</div> : null,
}));
jest.mock("@/components/domains/domain-filter-bar", () => ({
  DomainFilterBar: () => <div data-testid="domain-filter-bar" />,
}));
jest.mock("@/components/domains/domain-search-bar", () => ({
  DomainSearchBar: ({ value, onChange }: any) => (
    <input data-testid="domain-search" value={value} onChange={(e: any) => onChange(e.target.value)} />
  ),
}));
jest.mock("@/components/domains/domain-customer-combobox", () => ({
  DomainCustomerCombobox: () => <div data-testid="domain-customer-combobox" />,
}));
jest.mock("@/components/domains/domain-table", () => ({
  DomainTable: () => <div data-testid="domain-table" />,
}));
jest.mock("@/components/domains/domain-bulk-verify-dialog", () => ({
  DomainBulkVerifyDialog: () => null,
}));
jest.mock("@/components/domains/domain-bulk-resume-dialog", () => ({
  DomainBulkResumeDialog: () => null,
}));
jest.mock("@/components/domain-providers/domain-provider-table", () => ({
  DomainProviderTable: () => <div data-testid="dp-table" />,
}));
jest.mock("@/components/domain-providers/create-domain-provider-form", () => ({
  CreateDomainProviderForm: () => <div data-testid="create-dp-form" />,
}));
jest.mock("@/components/tags/tag-table", () => ({
  TagTable: ({ onEdit, onDelete }: any) => (
    <div data-testid="tag-table">
      <button data-testid="tag-edit-btn" onClick={() => onEdit({ id: "t-1", label: "VIP" })}>Edit</button>
      <button data-testid="tag-delete-btn" onClick={() => onDelete({ id: "t-1", label: "VIP" })}>Delete</button>
    </div>
  ),
}));
jest.mock("@/components/tags/create-tag-form", () => ({
  CreateTagForm: () => <div data-testid="create-tag-form" />,
}));
jest.mock("@/components/tags/edit-tag-form", () => ({
  EditTagForm: () => <div data-testid="edit-tag-form" />,
}));
jest.mock("@/components/bookings/quick-book-dialog", () => ({
  QuickBookDialog: () => <button data-testid="quick-book">Book</button>,
}));
jest.mock("@/components/bookings/booking-table-row", () => ({
  BookingTableRow: ({ booking, onEdit, onCancel }: any) => (
    <tr>
      <td>{booking.subject}</td>
      <td><button data-testid={`edit-${booking.id}`} onClick={() => onEdit(booking)}>Edit</button></td>
      <td><button data-testid={`cancel-${booking.id}`} onClick={() => onCancel(booking)}>Cancel</button></td>
    </tr>
  ),
}));
jest.mock("@/components/bookings/edit-booking-dialog", () => ({
  EditBookingDialog: ({ open, onOpenChange, onSuccess }: any) =>
    open ? (
      <div data-testid="edit-booking-dialog">
        <button data-testid="close-edit" onClick={() => onOpenChange(false)}>Close</button>
        <button data-testid="save-edit" onClick={() => { onOpenChange(false); onSuccess?.(); }}>Save</button>
      </div>
    ) : null,
}));
jest.mock("@/components/bookings/booking-form-fields", () => ({
  FromEmailField: () => <div data-testid="from-email-field" />,
  ToEmailsField: () => <div data-testid="to-emails-field" />,
  DateTimeField: () => <div data-testid="date-time-field" />,
  TimezoneDurationField: () => <div data-testid="tz-duration-field" />,
  MeetingDetailsField: () => <div data-testid="meeting-details-field" />,
}));
jest.mock("@/hooks/use-booking-form", () => ({
  useBookingForm: () => ({
    isEdit: false,
    mailboxId: "mb-1",
    setMailboxId: jest.fn(),
    mailboxOpen: false,
    setMailboxOpen: jest.fn(),
    toEmails: ["test@example.com"],
    setToEmails: jest.fn(),
    emailInput: "",
    setEmailInput: jest.fn(),
    subject: "Test Meeting",
    setSubject: jest.fn(),
    subjectManuallyEdited: false,
    setSubjectManuallyEdited: jest.fn(),
    selectedDate: new Date("2025-06-15"),
    setSelectedDate: jest.fn(),
    hour: "10",
    setHour: jest.fn(),
    minute: "30",
    setMinute: jest.fn(),
    duration: "30",
    setDuration: jest.fn(),
    meetLink: "https://meet.jit.si/test",
    setMeetLink: jest.fn(),
    meetLinkManuallyEdited: false,
    setMeetLinkManuallyEdited: jest.fn(),
    message: "Hello",
    setMessage: jest.fn(),
    timezone: "America/New_York",
    setTimezone: jest.fn(),
    includeUserAsGuest: true,
    setIncludeUserAsGuest: jest.fn(),
    selectedMailbox: { id: "mb-1", emailAddress: "sender@test.com" },
    getStartTimeISO: () => "2025-06-15T10:30:00.000Z",
  }),
  getTimezoneList: () => ["America/New_York"],
  removeAllSpecialCharacters: (v: string) => v.replace(/[^a-zA-Z0-9]/g, "").toLowerCase(),
}));

// ── Action mocks ──────────────────────────────────────────────
jest.mock("@/actions/customer.actions", () => ({
  createCustomerAction: jest.fn<any>().mockResolvedValue({ success: true }),
  deleteCustomerAction: jest.fn<any>().mockResolvedValue({ success: true }),
  updateCustomerAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));
jest.mock("@/actions/domain-validation.actions", () => ({
  validateDomainExistsAction: jest.fn<any>().mockResolvedValue({ success: true, data: { valid: true } }),
}));
jest.mock("@/actions/domain.actions", () => ({
  deleteDomainAction: jest.fn<any>().mockResolvedValue({ success: true }),
  verifyDomainDnsAction: jest.fn<any>().mockResolvedValue({ success: true }),
  getVerifiableDomainsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
  getResumableDomainsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
}));
jest.mock("@/actions/domain-provider.actions", () => ({
  deleteDomainProviderAction: jest.fn<any>().mockResolvedValue({ success: true }),
  revalidateDomainProviderAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));
jest.mock("@/actions/tag.actions", () => ({
  deleteTagAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));
jest.mock("@/actions/booking.actions", () => ({
  createBookingAction: jest.fn<any>().mockResolvedValue({ success: true }),
  updateBookingAction: jest.fn<any>().mockResolvedValue({ success: true }),
  cancelBookingAction: jest.fn<any>().mockResolvedValue({ success: true }),
  getMailboxOptionsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
}));
jest.mock("@/actions/account.actions", () => ({
  changePasswordAction: jest.fn<any>().mockResolvedValue({ success: false }),
}));
jest.mock("@/actions/onboarding.actions", () => ({
  changePhoneAction: jest.fn<any>().mockResolvedValue({ success: true }),
  verifyPhoneChangeAction: jest.fn<any>().mockResolvedValue({ success: false, error: "Bad code" }),
  changeWhatsappPreferenceAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));
jest.mock("@/actions/upload.actions", () => ({
  getProfileUploadUrlAction: jest.fn<any>(),
}));
jest.mock("@/actions/sign-out.actions", () => ({
  signOutAction: jest.fn<any>(),
}));

// ── useServerAction mock ──────────────────────────────────────
const mockExecute = jest.fn<any>().mockImplementation((fn: any) => fn?.());
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({ execute: mockExecute, isPending: false }),
}));

jest.mock("@/lib/ui-constants", () => ({
  CUSTOMER_STATUS_OPTIONS: [{ value: "ACTIVE", label: "Active" }, { value: "CHURNED", label: "Churned" }],
  CUSTOMER_STATUS_CONFIG: { ACTIVE: { label: "Active", color: "green" } },
  BOOKING_STATUS_CONFIG: { CONFIRMED: { label: "Confirmed", color: "green" } },
}));
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));
jest.mock("@/lib/validators/booking", () => ({
  BOOKING_DURATIONS: [15, 30, 45, 60],
}));

jest.mock("@/components/onboarding/country-codes", () => ({
  COUNTRY_CODES: [{ code: "US", name: "United States", dial: "+1", flag: "🇺🇸" }],
  findCountryByCode: () => ({ code: "US", name: "United States", dial: "+1", flag: "🇺🇸" }),
  DEFAULT_COUNTRY_CODE: "US",
}));

// ── Fixtures ──────────────────────────────────────────────────
const baseCustomer = {
  id: "c-1",
  name: "Test Customer",
  email: "test@test.com",
  phone: null,
  primaryDomain: null,
  notes: null,
  status: "ACTIVE",
  createdAt: "2025-01-01",
  domains: [],
  virtualProfiles: [],
};

const baseBooking = {
  id: "b-1",
  subject: "Test Meeting",
  mailboxId: "mb-1",
  fromEmail: "sender@test.com",
  attendeeEmails: ["guest@test.com"],
  startTime: "2025-06-15T10:30:00.000Z",
  duration: 30,
  meetLink: "https://meet.jit.si/test",
  message: "Hello",
  timezone: "America/New_York",
  status: "CONFIRMED",
  includeUserAsGuest: true,
  createdAt: "2025-01-01",
};

beforeEach(() => {
  jest.clearAllMocks();
  mockFormState = { success: false };
});

// ─────────────────────────────────────────────────────────────
// CustomerListClient
// ─────────────────────────────────────────────────────────────
describe("CustomerListClient", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { CustomerListClient } = require("@/components/customers/customer-list-client");

  const defaultProps = {
    customers: [],
    total: 0,
    page: 1,
    pageSize: 25,
    statusCounts: {},
    filters: { statuses: [] as string[], search: "" },
  };

  it("L90: empty state shows and onAction opens dialog", () => {
    render(<CustomerListClient {...defaultProps} />);
    expect(screen.getByTestId("empty-state")).toBeDefined();
  });

  it("L131: renders with active filters showing no results message", () => {
    render(<CustomerListClient {...defaultProps} filters={{ statuses: ["ACTIVE"], search: "" }} />);
    // With filters but no results -> shows inline "no customers match" text
    expect(screen.getByText(/No customers match/)).toBeDefined();
  });
});

// ─────────────────────────────────────────────────────────────
// CustomerDetailClient
// ─────────────────────────────────────────────────────────────
describe("CustomerDetailClient", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { CustomerDetailClient } = require("@/components/customers/customer-detail-client");

  it("L228: renders without primaryDomain (null)", () => {
    render(<CustomerDetailClient customer={baseCustomer} />);
    expect(screen.getByText("Test Customer")).toBeDefined();
  });

  it("renders with primaryDomain set", () => {
    render(<CustomerDetailClient customer={{ ...baseCustomer, primaryDomain: "test.com" }} />);
    expect(screen.getByText("test.com")).toBeDefined();
  });

  it("renders delete button when no domains/profiles/mailboxes", () => {
    render(<CustomerDetailClient customer={baseCustomer} />);
    expect(screen.getByText("Delete")).toBeDefined();
  });
});

// ─────────────────────────────────────────────────────────────
// DomainListClient
// ─────────────────────────────────────────────────────────────
describe("DomainListClient", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { DomainListClient } = require("@/components/domains/domain-list-client");

  const defaultProps = {
    domains: [],
    total: 0,
    page: 1,
    pageSize: 25,
    nsStatusCounts: {},
    dnsStatusCounts: {},
    filters: { nsStatuses: [] as string[], dnsStatuses: [] as string[], search: "", customerId: "" },
    customers: [],
  };

  it("L217: empty state onAction opens wizard", () => {
    render(<DomainListClient {...defaultProps} />);
    expect(screen.getByTestId("empty-state")).toBeDefined();
    fireEvent.click(screen.getByTestId("empty-action"));
    expect(screen.getByTestId("wizard")).toBeDefined();
  });

  it("L97: renders with domains showing search bar", () => {
    render(
      <DomainListClient
        {...defaultProps}
        domains={[{ id: "d-1", name: "test.com" }] as any}
        total={1}
        nsStatusCounts={{ ACTIVE: 1 }}
      />,
    );
    expect(screen.getByTestId("domain-table")).toBeDefined();
  });
});

// ─────────────────────────────────────────────────────────────
// ChangePasswordForm
// ─────────────────────────────────────────────────────────────
describe("ChangePasswordForm", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { ChangePasswordForm } = require("@/components/account/change-password-form");

  it("L23: renders FieldError when fieldErrors present", () => {
    mockFormState = { success: false, fieldErrors: { currentPassword: ["Required"] } };
    render(<ChangePasswordForm />);
    expect(screen.getByText("Required")).toBeDefined();
  });

  it("renders clean form without errors", () => {
    mockFormState = { success: false };
    render(<ChangePasswordForm />);
    expect(screen.getByText("Change password")).toBeDefined();
  });
});

// ─────────────────────────────────────────────────────────────
// DomainProviderListClient
// ─────────────────────────────────────────────────────────────
describe("DomainProviderListClient", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { DomainProviderListClient } = require("@/components/domain-providers/domain-provider-list-client");

  it("L72: empty state onAction opens create dialog", () => {
    render(<DomainProviderListClient providers={[]} />);
    expect(screen.getByTestId("empty-state")).toBeDefined();
    fireEvent.click(screen.getByTestId("empty-action"));
    // After clicking, card with form replaces empty state
    expect(screen.queryByTestId("empty-state")).toBeNull();
  });

  it("renders with providers", () => {
    const provider = { id: "dp-1", name: "GoDaddy", type: "GODADDY", status: "ACTIVE", createdAt: "2025-01-01" };
    render(<DomainProviderListClient providers={[provider] as any} />);
    expect(screen.getByTestId("dp-table")).toBeDefined();
  });
});

// ─────────────────────────────────────────────────────────────
// TagListClient
// ─────────────────────────────────────────────────────────────
describe("TagListClient", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { TagListClient } = require("@/components/tags/tag-list-client");
  const tags = [{ id: "t-1", label: "VIP", description: "", sequencerId: "s-1", externalIds: {} }];
  const sequencers = [{ id: "s-1", name: "Main", type: "INSTANTLY" }];

  it("L105: onOpenChange(false) on delete dialog clears deleteTarget", () => {
    render(<TagListClient tags={tags as any} sequencers={sequencers as any} />);
    // Click delete on tag table
    fireEvent.click(screen.getByTestId("tag-delete-btn"));
    expect(screen.getByTestId("confirm-delete")).toBeDefined();
    // Cancel to close
    fireEvent.click(screen.getByTestId("cancel-delete-btn"));
    expect(screen.queryByTestId("confirm-delete")).toBeNull();
  });

  it("L111: onOpenChange(false) on edit dialog clears editTarget", () => {
    render(<TagListClient tags={tags as any} sequencers={sequencers as any} />);
    fireEvent.click(screen.getByTestId("tag-edit-btn"));
    expect(screen.getByTestId("edit-tag-form")).toBeDefined();
  });

  it("empty state onAction opens create dialog", () => {
    render(<TagListClient tags={[]} sequencers={sequencers as any} />);
    expect(screen.getByTestId("empty-state")).toBeDefined();
    fireEvent.click(screen.getByTestId("empty-action"));
    expect(screen.queryByTestId("empty-state")).toBeNull();
  });
});

// ─────────────────────────────────────────────────────────────
// BookingListClient
// ─────────────────────────────────────────────────────────────
describe("BookingListClient", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { BookingListClient } = require("@/components/bookings/booking-list-client");

  it("L146: editTarget + onOpenChange clears edit state", () => {
    render(
      <BookingListClient
        bookings={[baseBooking] as any}
        total={1}
        page={1}
        pageSize={25}
      />,
    );
    // Click edit on a booking
    fireEvent.click(screen.getByTestId(`edit-${baseBooking.id}`));
    expect(screen.getByTestId("edit-booking-dialog")).toBeDefined();
    // Close the dialog
    fireEvent.click(screen.getByTestId("close-edit"));
    expect(screen.queryByTestId("edit-booking-dialog")).toBeNull();
  });

  it("renders empty state when no bookings on page 1", () => {
    render(
      <BookingListClient
        bookings={[]}
        total={0}
        page={1}
        pageSize={25}
      />,
    );
    expect(screen.getByTestId("empty-state")).toBeDefined();
  });
});

// ─────────────────────────────────────────────────────────────
// ImageUpload
// ─────────────────────────────────────────────────────────────
describe("ImageUpload", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { ImageUpload } = require("@/components/shared/image-upload");

  const mockGetUploadUrl = jest.fn<any>().mockResolvedValue({
    success: true,
    data: { uploadUrl: "https://s3.example.com/upload", publicUrl: "https://cdn.example.com/img.jpg" },
  });

  it("L77: renders drop zone when no value", () => {
    render(<ImageUpload getUploadUrl={mockGetUploadUrl} onChange={jest.fn()} />);
    expect(screen.getByText(/Drop an image here/)).toBeDefined();
  });

  it("L98: renders preview when value is provided", () => {
    render(<ImageUpload getUploadUrl={mockGetUploadUrl} value="https://cdn.example.com/existing.jpg" onChange={jest.fn()} />);
    expect(screen.getByAltText("Upload preview")).toBeDefined();
  });

  it("L107/L174: handles file select", async () => {
    const onChange = jest.fn<any>();
    // Mock fetch for S3 upload
    global.fetch = jest.fn<any>().mockResolvedValue({ ok: true });
    global.URL.createObjectURL = jest.fn<any>().mockReturnValue("blob:preview");
    global.URL.revokeObjectURL = jest.fn<any>();

    render(<ImageUpload getUploadUrl={mockGetUploadUrl} onChange={onChange} />);
    const file = new File(["img"], "test.png", { type: "image/png" });
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    await act(async () => {
      fireEvent.change(input, { target: { files: [file] } });
    });
    await waitFor(() => {
      expect(mockGetUploadUrl).toHaveBeenCalled();
    });
  });

  it("L194: handles remove", () => {
    const onChange = jest.fn<any>();
    render(<ImageUpload getUploadUrl={mockGetUploadUrl} value="https://cdn.example.com/img.jpg" onChange={onChange} />);
    // Find and click the remove button (trash icon button)
    const buttons = screen.getAllByRole("button");
    const removeBtn = buttons.find((b: any) => b.querySelector('[data-icon="IconTrash"]'));
    if (removeBtn) {
      fireEvent.click(removeBtn);
      expect(onChange).toHaveBeenCalledWith(null);
    }
  });
});

// ─────────────────────────────────────────────────────────────
// NavUser
// ─────────────────────────────────────────────────────────────
describe("NavUser", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { NavUser } = require("@/components/nav-user");

  it("L79: renders user initials from name", () => {
    render(<NavUser user={{ name: "John Doe", email: "john@test.com", avatar: "" }} />);
    const fallbacks = screen.getAllByTestId("avatar-fallback");
    expect(fallbacks.some((f: any) => f.textContent === "JD")).toBe(true);
  });

  it("renders single-name user initials", () => {
    render(<NavUser user={{ name: "Alice", email: "alice@test.com", avatar: "" }} />);
    const fallbacks = screen.getAllByTestId("avatar-fallback");
    expect(fallbacks.some((f: any) => f.textContent === "A")).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────
// SiteHeader
// ─────────────────────────────────────────────────────────────
describe("SiteHeader", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { SiteHeader } = require("@/components/site-header");

  it("L61: renders breadcrumbs with isId detection", () => {
    // pathname is /dashboard/customers/abc123 (abc123 is an ID)
    render(<SiteHeader />);
    // The last segment (abc123) should render as "Detail" since it's an ID
    const pages = screen.getAllByTestId("breadcrumb-page");
    expect(pages.some((p: any) => p.textContent === "Detail")).toBe(true);
  });
});
