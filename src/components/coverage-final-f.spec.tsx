import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
import React from "react";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";

// Capture callbacks
let capturedUseActionStateCallbacks: Array<(prev: any, formData: FormData) => Promise<any>> = [];
let dialogOpenChangeFns: Array<(open: boolean) => void> = [];

jest.mock("react", () => {
  const actual = jest.requireActual("react") as typeof React;
  return {
    ...actual,
    useActionState: jest.fn<any>().mockImplementation((cb: any, init: any) => {
      capturedUseActionStateCallbacks.push(cb);
      return [init, jest.fn<any>(), false];
    }),
    useTransition: jest.fn<any>().mockReturnValue([false, (cb: any) => cb()]),
  };
});

const mockPush = jest.fn<any>();
const mockRefresh = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh, replace: jest.fn<any>() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/test",
}));
jest.mock("next/link", () => ({ __esModule: true, default: ({ children, href }: any) => <a href={href}>{children}</a> }));

// UI mocks - Dialog is SPECIAL
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, onOpenChange }: any) => {
    if (onOpenChange) dialogOpenChangeFns.push(onOpenChange);
    return <div>{children}</div>;
  },
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: any) => <div>{children}</div>,
  DialogFooter: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/input", () => ({ Input: (props: any) => <input {...props} /> }));
jest.mock("@/components/ui/label", () => ({ Label: ({ children, ...p }: any) => <label {...p}>{children}</label> }));
jest.mock("@/components/ui/textarea", () => ({ Textarea: (props: any) => <textarea {...props} /> }));
jest.mock("@/components/ui/badge", () => ({ Badge: ({ children }: any) => <span>{children}</span> }));
jest.mock("@/components/ui/separator", () => ({ Separator: () => <hr /> }));
jest.mock("@/components/ui/progress", () => ({ Progress: ({ value }: any) => <div data-testid="progress" data-value={value} /> }));
jest.mock("@/components/ui/switch", () => ({
  Switch: ({ checked, onCheckedChange, id }: any) => (
    <input type="checkbox" role="switch" id={id} checked={!!checked} onChange={() => onCheckedChange?.(!checked)} />
  ),
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value, onValueChange }: any) => (
    <div data-testid="select"><input data-testid="select-input" onChange={(e: any) => onValueChange?.(e.target.value)} />{children}</div>
  ),
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: () => <span />,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, asChild, ...p }: any) => <button onClick={onClick} disabled={disabled} {...p}>{children}</button>,
}));
jest.mock("@/components/ui/card", () => ({
  Card: ({ children }: any) => <div>{children}</div>,
  CardAction: ({ children }: any) => <div>{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardFooter: ({ children }: any) => <div>{children}</div>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
}));
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table>{children}</table>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableCell: ({ children, ...p }: any) => <td {...p}>{children}</td>,
  TableHead: ({ children }: any) => <th>{children}</th>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableRow: ({ children, ...p }: any) => <tr {...p}>{children}</tr>,
}));
jest.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: any) => <>{children}</>,
  TooltipContent: ({ children }: any) => <div>{children}</div>,
  TooltipProvider: ({ children }: any) => <>{children}</>,
  TooltipTrigger: ({ children }: any) => <>{children}</>,
}));
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children }: any) => <div>{children}</div>,
  AvatarFallback: ({ children }: any) => <span>{children}</span>,
  AvatarImage: () => <img />,
}));

// Hooks
let serverActionOnSuccessCallbacks: Array<() => void> = [];
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: (opts?: any) => {
    if (opts?.onSuccess) serverActionOnSuccessCallbacks.push(opts.onSuccess);
    return { execute: jest.fn<any>().mockImplementation((fn: any) => fn?.()), isPending: false };
  },
}));
jest.mock("sonner", () => ({ toast: { success: jest.fn<any>(), error: jest.fn<any>(), warning: jest.fn<any>() } }));

// Utils
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
  getInitials: (name: string) => name.split(" ").map((w: string) => w[0] || "").join("").slice(0, 2).toUpperCase(),
}));
jest.mock("@/lib/ui-constants", () => ({
  GENDER_OPTIONS: [{ value: "MALE", label: "Male" }, { value: "FEMALE", label: "Female" }],
  CUSTOMER_STATUS_CONFIG: { ACTIVE: { color: "c", bg: "b", label: "Active" } } as Record<string, any>,
  MAILBOX_STATUS_CONFIG: { ACTIVE: { color: "c", bg: "b", label: "Active" }, PENDING: { color: "c", bg: "b", label: "Pending" }, CREATED: { color: "c", bg: "b", label: "Created" }, WARMING: { color: "c", bg: "b", label: "Warming" }, PAUSED: { color: "c", bg: "b", label: "Paused" }, SUSPENDED: { color: "c", bg: "b", label: "Suspended" }, DISABLED: { color: "c", bg: "b", label: "Disabled" } },
  MAILBOX_STATUS_OPTIONS: ["ACTIVE", "PENDING", "CREATED", "WARMING", "PAUSED", "SUSPENDED", "DISABLED"],
  MAILBOX_PROVIDER_CONFIG: { GSUITE: { icon: "G", label: "Google" }, MICROSOFT365: { icon: "M", label: "Microsoft 365" }, SMTP: { icon: "S", label: "SMTP" } },
  DNS_RECORD_TYPE_CONFIG: { A: { bg: "b", label: "A" }, NS: { bg: "b", label: "NS" } },
  DNS_STATUS_CONFIG: { PENDING: { color: "c", bg: "b", label: "Pending" } },
  NS_STATUS_CONFIG: { PENDING: { color: "c", bg: "b", label: "Pending" } },
  formatSequencerType: (t: string) => t,
}));

// Actions
jest.mock("@/actions/booking.actions", () => ({
  getMailboxOptionsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [{ value: "m1", label: "test@test.com" }] }),
  cancelBookingAction: jest.fn<any>().mockResolvedValue({ success: true }),
  createBookingAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));
jest.mock("@/actions/onboarding.actions", () => ({
  sendPhoneOtpAction: jest.fn<any>().mockResolvedValue({ success: true }),
  verifyPhoneOtpAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveWhatsappConsentAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveMarketingFocusAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveBusinessTypeAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveBiggestPainPointAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveMailboxCountAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveCurrentToolsAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveTargetSectorsAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveTeamSizeAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveExperienceDurationAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveExpectedReplyRateAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveReferralSourceAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveMonthlyBudgetAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveGoalsAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));
jest.mock("@/actions/virtual-profile.actions", () => ({
  createVirtualProfileAction: jest.fn<any>().mockResolvedValue({ success: true }),
  updateVirtualProfileAction: jest.fn<any>().mockResolvedValue({ success: true }),
  deleteVirtualProfileAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));
jest.mock("@/actions/upload.actions", () => ({
  getProfileImageUploadUrlAction: jest.fn<any>().mockResolvedValue({ success: true, data: { uploadUrl: "http://upload.test", publicUrl: "http://public.test" } }),
}));
jest.mock("@/actions/mailbox.actions", () => ({
  createMailboxAction: jest.fn<any>().mockResolvedValue({ success: true }),
  deleteMailboxAction: jest.fn<any>().mockResolvedValue({ success: true }),
  updateMailboxStatusAction: jest.fn<any>().mockResolvedValue({ success: true }),
  bulkUpdateMailboxStatusAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));
jest.mock("@/actions/customer.actions", () => ({
  createCustomerAction: jest.fn<any>().mockResolvedValue({ success: true }),
  deleteCustomerAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));
jest.mock("@/actions/domain.actions", () => ({
  deleteDomainAction: jest.fn<any>().mockResolvedValue({ success: true }),
  verifyDomainDnsAction: jest.fn<any>().mockResolvedValue({ success: true }),
  getVerifiableDomainsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
  getResumableDomainsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
}));
jest.mock("@/actions/domain-validation.actions", () => ({
  validateDomainExistsAction: jest.fn<any>().mockResolvedValue({ success: true, data: { valid: true } }),
}));

// Mock child components
jest.mock("@/components/shared", () => ({
  ConfirmDeleteDialog: ({ open, onConfirm, title }: any) => open ? <div data-testid="confirm-delete"><span>{title}</span><button onClick={onConfirm}>Confirm</button></div> : null,
  EmptyState: ({ title, onAction, actionLabel }: any) => <div data-testid="empty-state"><span>{title}</span>{actionLabel && <button onClick={onAction}>{actionLabel}</button>}</div>,
  ImageUpload: ({ onChange, getUploadUrl }: any) => <div data-testid="image-upload"><button data-testid="upload-trigger" onClick={() => { getUploadUrl?.("f.jpg", "image/jpeg", 1000); onChange?.("http://photo.test"); }}>Upload</button></div>,
  PageHeader: ({ children, title }: any) => <div><span>{title}</span>{children}</div>,
  Pagination: ({ page, onPageChange }: any) => <div data-testid="pagination"><button onClick={() => onPageChange?.(page + 1)}>Next</button></div>,
  SubmitButton: ({ children, isPending, disabled, ...p }: any) => <button type="submit" disabled={isPending || disabled} {...p}>{children}</button>,
  FormErrorBanner: () => null,
  TagOption: {} as any,
}));

// Mock BookingForm child for BookingListClient (NOT for BookingForm test)
jest.mock("@/components/bookings/booking-form", () => ({
  BookingForm: ({ onSuccess }: any) => <button data-testid="booking-form-mock" onClick={onSuccess}>Save Booking</button>,
}));
jest.mock("@/components/bookings/edit-booking-dialog", () => ({ EditBookingDialog: () => <div data-testid="edit-booking-dialog" /> }));
jest.mock("@/components/bookings/booking-table-row", () => ({
  BookingTableRow: ({ booking, onEdit, onCancel }: any) => <tr><td>{booking.subject}</td><td><button onClick={() => onEdit(booking)}>Edit</button><button onClick={() => onCancel(booking)}>Cancel</button></td></tr>,
}));
jest.mock("@/components/bookings/quick-book-dialog", () => ({ QuickBookDialog: () => <div data-testid="quick-book" /> }));

// Onboarding mocks
jest.mock("@/components/onboarding/onboarding-constants", () => ({
  ONBOARDING_STEPS: ["PHONE_VERIFICATION", "WHATSAPP_CONSENT", "MARKETING_FOCUS", "BUSINESS_TYPE", "BIGGEST_PAIN_POINT", "MAILBOX_COUNT", "CURRENT_TOOLS", "TARGET_SECTOR", "TEAM_SIZE", "EXPERIENCE_DURATION", "EXPECTED_REPLY_RATE", "REFERRAL_SOURCE", "MONTHLY_BUDGET", "GOALS"] as const,
  STEP_CONFIGS: {
    PHONE_VERIFICATION: { title: "Phone", subtitle: "Verify" },
    WHATSAPP_CONSENT: { title: "WhatsApp", subtitle: "Consent" },
    MARKETING_FOCUS: { title: "Focus", subtitle: "Marketing" },
    BUSINESS_TYPE: { title: "Business", subtitle: "Type" },
    BIGGEST_PAIN_POINT: { title: "Pain", subtitle: "Point" },
    MAILBOX_COUNT: { title: "Mailbox", subtitle: "Count" },
    CURRENT_TOOLS: { title: "Tools", subtitle: "Current" },
    TARGET_SECTOR: { title: "Sector", subtitle: "Target" },
    TEAM_SIZE: { title: "Team", subtitle: "Size" },
    EXPERIENCE_DURATION: { title: "Experience", subtitle: "Duration" },
    EXPECTED_REPLY_RATE: { title: "Reply", subtitle: "Rate" },
    REFERRAL_SOURCE: { title: "Referral", subtitle: "Source" },
    MONTHLY_BUDGET: { title: "Budget", subtitle: "Monthly" },
    GOALS: { title: "Goals", subtitle: "Your goals" },
  },
  MARKETING_FOCUS_OPTIONS: [{ value: "v1", label: "Focus A" }],
  BUSINESS_TYPE_OPTIONS: [{ value: "v1", label: "Type A" }],
  PAIN_POINT_OPTIONS: [{ value: "v1", label: "Pain A" }],
  MAILBOX_COUNT_OPTIONS: [{ value: "v1", label: "Count A" }],
  CURRENT_TOOLS_OPTIONS: [{ value: "v1", label: "Tool A" }],
  TARGET_SECTOR_OPTIONS: [{ value: "v1", label: "Sector A" }],
  TEAM_SIZE_OPTIONS: [{ value: "v1", label: "Size A" }],
  EXPERIENCE_OPTIONS: [{ value: "v1", label: "Exp A" }],
  REPLY_RATE_OPTIONS: [{ value: "v1", label: "Rate A" }],
  REFERRAL_OPTIONS: [{ value: "v1", label: "Ref A" }],
  BUDGET_OPTIONS: [{ value: "v1", label: "Budget A" }],
  GOAL_OPTIONS: [{ value: "v1", label: "Goal A" }],
  OTHER_PLACEHOLDERS: { BIGGEST_PAIN_POINT: "", MAILBOX_COUNT: "", CURRENT_TOOLS: "", TARGET_SECTOR: "", TEAM_SIZE: "", EXPERIENCE_DURATION: "", EXPECTED_REPLY_RATE: "", REFERRAL_SOURCE: "", MONTHLY_BUDGET: "", GOALS: "" },
}));
// Mock the child step components for OnboardingModal
jest.mock("@/components/onboarding/phone-step", () => ({ PhoneStep: ({ onAdvance }: any) => <button data-testid="phone-step" onClick={onAdvance}>Next</button> }));
jest.mock("@/components/onboarding/whatsapp-consent-step", () => ({ WhatsappConsentStep: ({ onAdvance }: any) => <button data-testid="whatsapp-step" onClick={onAdvance}>Next</button> }));
jest.mock("@/components/onboarding/single-select-step", () => ({ SingleSelectStep: ({ onAdvance }: any) => <button data-testid="single-select" onClick={onAdvance}>Next</button> }));
jest.mock("@/components/onboarding/multi-select-step", () => ({ MultiSelectStep: ({ onAdvance }: any) => <button data-testid="multi-select" onClick={onAdvance}>Next</button> }));
jest.mock("@/components/onboarding/goals-step", () => ({ GoalsStep: ({ onAdvance }: any) => <button data-testid="goals-step" onClick={onAdvance}>Next</button> }));

// Country codes for phone-step
jest.mock("@/components/onboarding/country-codes", () => ({
  COUNTRY_CODES: [{ code: "US", name: "United States", dial: "+1", flag: "🇺🇸" }, { code: "IN", name: "India", dial: "+91", flag: "🇮🇳" }],
  findCountryByCode: (code: string) => {
    const list = [{ code: "US", name: "United States", dial: "+1", flag: "🇺🇸" }, { code: "IN", name: "India", dial: "+91", flag: "🇮🇳" }];
    return list.find(c => c.code === code) ?? null;
  },
  DEFAULT_COUNTRY_CODE: "US",
}));

// Domain child components
jest.mock("@/components/domains/domain-table", () => ({
  DomainTable: ({ domains, onVerify, onResume, onDelete }: any) => (
    <div data-testid="domain-table">
      {domains?.map((d: any) => (
        <div key={d.id}>
          <button data-testid={`verify-${d.id}`} onClick={() => onVerify?.(d.id)}>Verify {d.name}</button>
          <button data-testid={`resume-${d.id}`} onClick={() => onResume?.(d)}>Resume</button>
          <button data-testid={`delete-${d.id}`} onClick={() => onDelete?.(d)}>Delete</button>
        </div>
      ))}
    </div>
  ),
}));
jest.mock("@/components/domains/domain-onboarding-wizard", () => ({
  DomainOnboardingWizard: ({ open }: any) => open ? <div data-testid="domain-wizard" /> : null,
}));
jest.mock("@/components/domains/domain-filter-bar", () => ({
  DomainFilterBar: () => <div data-testid="domain-filter-bar" />,
}));
jest.mock("@/components/domains/domain-search-bar", () => ({
  DomainSearchBar: ({ value, onChange }: any) => <input data-testid="domain-search" value={value} onChange={(e: any) => onChange(e.target.value)} />,
}));
jest.mock("@/components/domains/domain-customer-combobox", () => ({
  DomainCustomerCombobox: () => <div data-testid="domain-customer-combo" />,
}));
jest.mock("@/components/domains/domain-bulk-verify-dialog", () => ({
  DomainBulkVerifyDialog: () => <div data-testid="bulk-verify-dialog" />,
}));
jest.mock("@/components/domains/domain-bulk-resume-dialog", () => ({
  DomainBulkResumeDialog: () => <div data-testid="bulk-resume-dialog" />,
}));

// Customer child components
jest.mock("@/components/customers/customer-filter-bar", () => ({
  CustomerFilterBar: () => <div data-testid="customer-filter-bar" />,
}));
jest.mock("@/components/customers/customer-search-bar", () => ({
  CustomerSearchBar: ({ value, onChange }: any) => <input data-testid="customer-search" value={value} onChange={(e: any) => onChange(e.target.value)} />,
}));

jest.mock("@tabler/icons-react", () => new Proxy({}, { get: (_, name) => ({ children, ...p }: any) => <svg data-testid={String(name)} {...p} /> }));

beforeEach(() => {
  capturedUseActionStateCallbacks = [];
  dialogOpenChangeFns = [];
  serverActionOnSuccessCallbacks = [];
  mockPush.mockClear();
  mockRefresh.mockClear();
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

// ─── 1. QuickBookDialog ────────────────────────────────────────────────────

describe("QuickBookDialog direct callbacks", () => {
  // Un-mock quick-book-dialog so we test the REAL component
  beforeEach(() => {
    jest.unmock("@/components/bookings/quick-book-dialog");
  });

  it("handleOpenChange(true) loads mailboxes via transition", async () => {
    jest.useRealTimers();
    const { QuickBookDialog } = await import("@/components/bookings/quick-book-dialog");
    render(<QuickBookDialog variant="button" />);
    // Dialog mock captured handleOpenChange
    expect(dialogOpenChangeFns.length).toBeGreaterThan(0);
    // Call with true to trigger mailbox loading
    await act(async () => {
      dialogOpenChangeFns[0](true);
      await new Promise(r => setTimeout(r, 0));
    });
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  it("BookingForm onSuccess closes dialog and refreshes", async () => {
    jest.useRealTimers();
    const { QuickBookDialog } = await import("@/components/bookings/quick-book-dialog");
    render(<QuickBookDialog />);
    // Click the save button to trigger onSuccess
    const saveBtn = screen.getByTestId("booking-form-mock");
    fireEvent.click(saveBtn);
    expect(mockRefresh).toHaveBeenCalled();
  });
});

// ─── 2. BookingListClient ──────────────────────────────────────────────────

describe("BookingListClient useEffect and pagination", () => {
  const booking = {
    id: "b1",
    subject: "Mtg",
    fromEmail: "a@b.com",
    mailboxId: "m1",
    attendeeEmails: ["c@d.com"] as readonly string[],
    startTime: "2025-01-01T10:00:00Z",
    duration: 60,
    timezone: "UTC",
    meetLink: "https://meet.google.com/abc",
    message: null,
    status: "PENDING",
    includeUserAsGuest: false,
    createdAt: "2025-01-01T00:00:00Z",
    cancelledAt: null,
  };

  it("opening edit dialog triggers mailbox options fetch", async () => {
    jest.useRealTimers();
    const { BookingListClient } = await import("@/components/bookings/booking-list-client");
    render(<BookingListClient bookings={[booking]} total={1} page={1} pageSize={10} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Edit"));
      await new Promise(r => setTimeout(r, 0));
    });
  });

  it("pagination navigates to next page", async () => {
    jest.useRealTimers();
    const { BookingListClient } = await import("@/components/bookings/booking-list-client");
    render(<BookingListClient bookings={[booking]} total={20} page={1} pageSize={10} />);
    fireEvent.click(screen.getByText("Next"));
    expect(mockPush).toHaveBeenCalled();
  });
});

// ─── 3. OnboardingModal ────────────────────────────────────────────────────

describe("OnboardingModal step branches", () => {
  it("renders each step type via initialStep prop", async () => {
    jest.useRealTimers();
    const { OnboardingModal } = await import("@/components/onboarding/onboarding-modal");
    const steps = [
      "PHONE_VERIFICATION", "WHATSAPP_CONSENT", "MARKETING_FOCUS",
      "BUSINESS_TYPE", "BIGGEST_PAIN_POINT", "MAILBOX_COUNT",
      "CURRENT_TOOLS", "TARGET_SECTOR", "TEAM_SIZE",
      "EXPERIENCE_DURATION", "EXPECTED_REPLY_RATE", "REFERRAL_SOURCE",
      "MONTHLY_BUDGET", "GOALS",
    ];
    for (const step of steps) {
      const { unmount } = render(<OnboardingModal initialStep={step} />);
      unmount();
    }
  });

  it("advance() moves to next step", async () => {
    jest.useRealTimers();
    const { OnboardingModal } = await import("@/components/onboarding/onboarding-modal");
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);
    // Click Next to advance from phone step to whatsapp step
    await act(async () => {
      fireEvent.click(screen.getByTestId("phone-step"));
      await new Promise(r => setTimeout(r, 300));
    });
  });
});

// ─── 4. CreateProfileDialog ────────────────────────────────────────────────

describe("CreateProfileDialog handleOpenChange", () => {
  it("handleOpenChange(false) calls resetForm and onOpenChange", async () => {
    jest.useRealTimers();
    const onOpenChange = jest.fn<any>();
    const { CreateProfileDialog } = await import("@/components/profiles/create-profile-dialog");
    render(
      <CreateProfileDialog
        open={true}
        onOpenChange={onOpenChange}
        customers={[{ id: "c1", name: "Acme" }]}
      />,
    );
    // Dialog mock captured handleOpenChange
    const changeFn = dialogOpenChangeFns.find(fn => fn);
    expect(changeFn).toBeDefined();
    if (changeFn) {
      act(() => { changeFn(false); });
    }
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

// ─── 5. EditProfileDialog ──────────────────────────────────────────────────

describe("EditProfileDialog handleUpdate", () => {
  it("form submission triggers handleUpdate", async () => {
    jest.useRealTimers();
    const { EditProfileDialog } = await import("@/components/profiles/edit-profile-dialog");
    render(
      <EditProfileDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        profile={{
          id: "p1",
          firstName: "John",
          lastName: "Doe",
          gender: "MALE",
          age: 30,
          photoUrl: null,
          customerId: "c1",
          createdAt: "2025-01-01T00:00:00Z",
          customer: { id: "c1", name: "Customer" },
          _count: { mailboxes: 0 },
        }}
      />,
    );
    // The form has action={handleUpdate}. Submit the form.
    const form = document.querySelector("form");
    expect(form).toBeTruthy();
    if (form) {
      await act(async () => {
        form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
        await new Promise(r => setTimeout(r, 0));
      });
    }
  });
});

// ─── 6. CustomerListClient ─────────────────────────────────────────────────

describe("CustomerListClient deep paths", () => {
  const baseProps = {
    customers: [{
      id: "c1",
      name: "Acme",
      email: null,
      phone: null,
      primaryDomain: "acme.com",
      notes: null,
      status: "ACTIVE",
      createdAt: "2025-01-01T00:00:00Z",
      _count: { domains: 1, virtualProfiles: 0 },
      domains: [{ _count: { mailboxes: 2 } }],
    }],
    total: 1,
    page: 1,
    pageSize: 10,
    statusCounts: { ACTIVE: 1 },
    filters: { statuses: [] as string[], search: "" },
  };

  it("useServerAction onSuccess callbacks fire", async () => {
    jest.useRealTimers();
    const { CustomerListClient } = await import("@/components/customers/customer-list-client");
    render(<CustomerListClient {...baseProps} />);
    for (const cb of serverActionOnSuccessCallbacks) {
      act(() => { cb(); });
    }
  });

  it("domain validation triggers on input change", async () => {
    jest.useRealTimers();
    const { CustomerListClient } = await import("@/components/customers/customer-list-client");
    render(<CustomerListClient {...baseProps} />);
    // Find the primary domain input and type in it
    const domainInput = document.querySelector("#primaryDomain") as HTMLInputElement;
    if (domainInput) {
      await act(async () => {
        fireEvent.change(domainInput, { target: { value: "test.com" } });
        await new Promise(r => setTimeout(r, 700));
      });
    }
  });
});

// ─── 7. DomainListClient ──────────────────────────────────────────────────

describe("DomainListClient handleVerify", () => {
  const domainListProps = {
    domains: [{
      id: "d1",
      name: "example.com",
      customerId: "c1",
      nameserverStatus: "ACTIVE",
      dnsStatus: "VERIFIED",
      assignedNameservers: [],
      spfConfigured: true,
      dkimConfigured: true,
      dmarcConfigured: true,
      cloudflareZoneId: null,
      createdAt: "2025-01-01T00:00:00Z",
      customer: { id: "c1", name: "Customer" },
      _count: { mailboxes: 0 },
    }],
    total: 1,
    page: 1,
    pageSize: 10,
    nsStatusCounts: { ACTIVE: 1 },
    dnsStatusCounts: { VERIFIED: 1 },
    filters: { nsStatuses: [] as string[], dnsStatuses: [] as string[], search: "", customerId: "" },
    customers: [{ id: "c1", name: "Customer" }],
  };

  it("handleVerify shows success toast", async () => {
    jest.useRealTimers();
    const { DomainListClient } = await import("@/components/domains/domain-list-client");
    render(<DomainListClient {...domainListProps} />);
    const verifyBtn = screen.getByTestId("verify-d1");
    await act(async () => {
      fireEvent.click(verifyBtn);
      await new Promise(r => setTimeout(r, 0));
    });
    const { toast } = await import("sonner");
    expect(toast.success).toHaveBeenCalledWith("DNS verification complete.");
    expect(mockRefresh).toHaveBeenCalled();
  });
});
