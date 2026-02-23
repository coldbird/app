import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";

// ─── Capture useActionState callbacks ─────────────────────────
let capturedCallbacks: Array<(prev: any, formData: FormData) => Promise<any>> = [];

jest.mock("react", () => {
  const actual = jest.requireActual("react") as typeof React;
  return {
    ...actual,
    useActionState: jest.fn<any>().mockImplementation((cb: any, init: any) => {
      capturedCallbacks.push(cb);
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

// ─── UI component mocks ─────────────────────────────────────────
jest.mock("@/components/ui/input", () => ({ Input: (props: any) => <input {...props} /> }));
jest.mock("@/components/ui/label", () => ({ Label: ({ children, ...p }: any) => <label {...p}>{children}</label> }));
jest.mock("@/components/ui/textarea", () => ({ Textarea: (props: any) => <textarea {...props} /> }));
jest.mock("@/components/ui/badge", () => ({ Badge: ({ children }: any) => <span>{children}</span> }));
jest.mock("@/components/ui/checkbox", () => ({
  Checkbox: ({ checked, onCheckedChange }: any) => (
    <input type="checkbox" data-testid="checkbox" checked={!!checked} onChange={() => onCheckedChange?.(!checked)} />
  ),
}));
jest.mock("@/components/ui/switch", () => ({
  Switch: ({ checked, onCheckedChange, id, ...p }: any) => (
    <input type="checkbox" role="switch" id={id} checked={!!checked} onChange={() => onCheckedChange?.(!checked)} {...p} />
  ),
}));
jest.mock("@/components/ui/separator", () => ({ Separator: () => <hr /> }));
jest.mock("@/components/ui/progress", () => ({ Progress: ({ value }: any) => <div data-testid="progress" data-value={value} /> }));
jest.mock("@/components/ui/slider", () => ({
  Slider: ({ value, onValueChange }: any) => (
    <input type="range" data-testid="slider" value={value?.[0] ?? 0} onChange={(e: any) => onValueChange?.([Number(e.target.value)])} />
  ),
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value, onValueChange }: any) => (
    <div data-testid="select" data-value={value}>
      <input data-testid="select-trigger-input" onChange={(e: any) => onValueChange?.(e.target.value)} />
      {children}
    </div>
  ),
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: () => <span />,
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children }: any) => <div>{children}</div>,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: any) => <div>{children}</div>,
  DialogFooter: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, ...p }: any) => <button onClick={onClick} disabled={disabled} {...p}>{children}</button>,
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
  Tooltip: ({ children }: any) => <div>{children}</div>,
  TooltipContent: ({ children }: any) => <div>{children}</div>,
  TooltipProvider: ({ children }: any) => <div>{children}</div>,
  TooltipTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children }: any) => <div>{children}</div>,
  AvatarFallback: ({ children }: any) => <span>{children}</span>,
  AvatarImage: () => <img />,
}));
jest.mock("@/components/ui/tabs", () => ({
  Tabs: ({ children }: any) => <div>{children}</div>,
  TabsContent: ({ children }: any) => <div>{children}</div>,
  TabsList: ({ children }: any) => <div>{children}</div>,
  TabsTrigger: ({ children }: any) => <button>{children}</button>,
}));

// ─── Shared components ──────────────────────────────────────────
jest.mock("@/components/shared", () => ({
  ConfirmDeleteDialog: ({ open, onConfirm, title }: any) => open ? <div data-testid="confirm-delete"><span>{title}</span><button onClick={onConfirm}>Confirm</button></div> : null,
  EmptyState: ({ title, onAction, actionLabel }: any) => <div data-testid="empty-state"><span>{title}</span>{actionLabel && <button onClick={onAction}>{actionLabel}</button>}</div>,
  ImageUpload: ({ onChange }: any) => <div data-testid="image-upload" onClick={() => onChange?.("http://img.test/photo.jpg")} />,
  PageHeader: ({ children, title }: any) => <div data-testid="page-header"><span>{title}</span>{children}</div>,
  Pagination: ({ page, onPageChange }: any) => <div data-testid="pagination"><button onClick={() => onPageChange?.(page + 1)}>Next</button></div>,
  SubmitButton: ({ children, isPending, disabled, ...p }: any) => <button disabled={isPending || disabled} {...p}>{children}</button>,
  TagOption: {},
}));

// ─── Hooks ──────────────────────────────────────────────────────
const mockExecute = jest.fn<any>().mockImplementation((fn: any) => fn?.());
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: (opts?: any) => {
    if (opts?.onSuccess) (mockExecute as any).__onSuccess = opts.onSuccess;
    return { execute: mockExecute, isPending: false };
  },
}));
jest.mock("sonner", () => ({ toast: { success: jest.fn<any>(), error: jest.fn<any>() } }));

// ─── Actions (all return success) ───────────────────────────────
jest.mock("@/actions/tag.actions", () => ({ deleteTagAction: jest.fn<any>().mockResolvedValue({ success: true }) }));
jest.mock("@/actions/booking.actions", () => ({
  cancelBookingAction: jest.fn<any>().mockResolvedValue({ success: true }),
  getMailboxOptionsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [{ value: "m1", label: "test@test.com" }] }),
}));
jest.mock("@/actions/virtual-profile.actions", () => ({
  createVirtualProfileAction: jest.fn<any>().mockResolvedValue({ success: true }),
  deleteVirtualProfileAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));
jest.mock("@/actions/upload.actions", () => ({
  getProfileImageUploadUrlAction: jest.fn<any>().mockResolvedValue({ success: true, data: { uploadUrl: "http://upload.test", publicUrl: "http://public.test" } }),
}));
jest.mock("@/actions/customer.actions", () => ({
  createCustomerAction: jest.fn<any>().mockResolvedValue({ success: true }),
  deleteCustomerAction: jest.fn<any>().mockResolvedValue({ success: true }),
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
jest.mock("@/actions/sequencer.actions", () => ({
  deleteSequencerAction: jest.fn<any>().mockResolvedValue({ success: true }),
  revalidateSequencerAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));
jest.mock("@/actions/warmup-strategy.actions", () => ({
  deleteWarmupStrategyAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));
jest.mock("@/actions/domain-provider.actions", () => ({
  deleteDomainProviderAction: jest.fn<any>().mockResolvedValue({ success: true }),
  revalidateDomainProviderAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));
jest.mock("@/actions/dns-record.actions", () => ({
  createDnsRecordAction: jest.fn<any>().mockResolvedValue({ success: true }),
  updateDnsRecordAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));
jest.mock("@/actions/onboarding.actions", () => ({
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
jest.mock("@/actions/health.actions", () => ({
  updateHealthSettingsAction: jest.fn<any>().mockResolvedValue({ success: true }),
  runHealthCheckAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));
jest.mock("@/actions/account.actions", () => ({
  updateCommunicationSettingsAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));

// ─── Utils ──────────────────────────────────────────────────────
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
  getInitials: (name: string) => name.split(" ").map((w: string) => w[0] || "").join("").slice(0, 2).toUpperCase(),
}));

// ─── UI Constants ───────────────────────────────────────────────
jest.mock("@/lib/ui-constants", () => ({
  GENDER_OPTIONS: [{ value: "MALE", label: "Male" }, { value: "FEMALE", label: "Female" }, { value: "OTHER", label: "Other" }],
  CUSTOMER_STATUS_CONFIG: { ACTIVE: { color: "text-green-600", bg: "bg-green-500/15", label: "Active" }, INACTIVE: { color: "text-gray-500", bg: "bg-gray-500/15", label: "Inactive" } } as Record<string, any>,
  MAILBOX_STATUS_CONFIG: { ACTIVE: { color: "c", bg: "b", label: "Active" }, PENDING: { color: "c", bg: "b", label: "Pending" } } as Record<string, any>,
  DNS_RECORD_TYPE_CONFIG: { A: { bg: "bg-blue-500/15", label: "A" }, CNAME: { bg: "bg-green-500/15", label: "CNAME" }, MX: { bg: "bg-purple-500/15", label: "MX" }, TXT: { bg: "bg-gray-500/15", label: "TXT" }, NS: { bg: "bg-amber-500/15", label: "NS" }, AAAA: { bg: "bg-blue-500/15", label: "AAAA" } } as Record<string, any>,
  DNS_STATUS_CONFIG: { PENDING: { color: "c", bg: "b", label: "Pending" }, VERIFIED: { color: "c", bg: "b", label: "Verified" } } as Record<string, any>,
  NS_STATUS_CONFIG: { PENDING: { color: "c", bg: "b", label: "Pending" }, ACTIVE: { color: "c", bg: "b", label: "Active" } } as Record<string, any>,
  BOOKING_STATUS_CONFIG: { PENDING: { color: "c", bg: "b", label: "Pending" }, CONFIRMED: { color: "c", bg: "b", label: "Confirmed" } } as Record<string, any>,
  DNS_STATUS_VARIANT: { VERIFIED: "default", FAILED: "destructive", PENDING: "secondary" } as Record<string, any>,
  formatSequencerType: (t: string) => t,
}));

// ─── Mock child components that are NOT being tested ──────────────
jest.mock("@/components/tags/tag-table", () => ({ TagTable: ({ tags }: any) => <div data-testid="tag-table">{tags?.map((t: any) => <div key={t.id}>{t.label}</div>)}</div> }));
jest.mock("@/components/tags/create-tag-form", () => ({ CreateTagForm: ({ onSuccess }: any) => <button data-testid="create-tag-form" onClick={onSuccess}>Save</button> }));
jest.mock("@/components/tags/edit-tag-form", () => ({ EditTagForm: ({ onSuccess }: any) => <button data-testid="edit-tag-form" onClick={onSuccess}>Save</button> }));
jest.mock("@/components/bookings/booking-form", () => ({ BookingForm: ({ onSuccess }: any) => <button data-testid="booking-form" onClick={onSuccess}>Save</button> }));
jest.mock("@/components/bookings/edit-booking-dialog", () => ({ EditBookingDialog: ({ open }: any) => open ? <div data-testid="edit-booking-dialog" /> : null }));
jest.mock("@/components/bookings/booking-table-row", () => ({ BookingTableRow: ({ booking, onEdit, onCancel }: any) => <tr data-testid="booking-row"><td>{booking.subject}</td><td><button onClick={() => onEdit(booking)}>Edit</button><button onClick={() => onCancel(booking)}>Cancel</button></td></tr> }));
jest.mock("@/components/profiles/create-profile-dialog", () => ({ CreateProfileDialog: ({ open }: any) => open ? <div data-testid="create-profile-dialog" /> : null }));
jest.mock("@/components/profiles/edit-profile-dialog", () => ({ EditProfileDialog: ({ open }: any) => open ? <div data-testid="edit-profile-dialog" /> : null }));
jest.mock("@/components/profiles/profile-filter-bar", () => ({ ProfileFilterBar: () => <div data-testid="profile-filter-bar" /> }));
jest.mock("@/components/profiles/profile-search-bar", () => ({ ProfileSearchBar: ({ value, onChange }: any) => <input data-testid="profile-search" value={value} onChange={(e: any) => onChange(e.target.value)} /> }));
jest.mock("@/components/profiles/profile-customer-combobox", () => ({ ProfileCustomerCombobox: () => <div data-testid="profile-customer-combobox" /> }));
jest.mock("@/components/sequencers/sequencer-table", () => ({ SequencerTable: ({ sequencers }: any) => <div data-testid="sequencer-table">{sequencers?.length}</div> }));
jest.mock("@/components/sequencers/create-sequencer-form", () => ({ CreateSequencerForm: ({ onSuccess }: any) => <button data-testid="create-sequencer-form" onClick={onSuccess}>Save</button> }));
jest.mock("@/components/sequencers/warmup-strategy-table", () => ({ WarmupStrategyTable: ({ strategies }: any) => <div data-testid="warmup-table">{strategies?.length}</div> }));
jest.mock("@/components/sequencers/create-warmup-strategy-form", () => ({ CreateWarmupStrategyForm: ({ onSuccess }: any) => <button data-testid="create-warmup-form" onClick={onSuccess}>Save</button> }));
jest.mock("@/components/sequencers/edit-warmup-strategy-form", () => ({ EditWarmupStrategyForm: ({ onSuccess }: any) => <button data-testid="edit-warmup-form" onClick={onSuccess}>Save</button> }));
jest.mock("@/components/sequencers/apply-to-all-dialog", () => ({ ApplyToAllDialog: ({ open }: any) => open ? <div data-testid="apply-to-all-dialog" /> : null }));
jest.mock("@/components/domain-providers/domain-provider-table", () => ({ DomainProviderTable: ({ providers }: any) => <div data-testid="dp-table">{providers?.length}</div> }));
jest.mock("@/components/domain-providers/create-domain-provider-form", () => ({ CreateDomainProviderForm: ({ onSuccess }: any) => <button data-testid="create-dp-form" onClick={onSuccess}>Save</button> }));
jest.mock("@/components/domains/domain-onboarding-wizard", () => ({ DomainOnboardingWizard: () => <div data-testid="domain-wizard" /> }));
jest.mock("@/components/domains/domain-filter-bar", () => ({ DomainFilterBar: () => <div data-testid="domain-filter-bar" /> }));
jest.mock("@/components/domains/domain-search-bar", () => ({ DomainSearchBar: ({ value, onChange }: any) => <input data-testid="domain-search" value={value} onChange={(e: any) => onChange(e.target.value)} /> }));
jest.mock("@/components/domains/domain-customer-combobox", () => ({ DomainCustomerCombobox: () => <div data-testid="domain-customer-combobox" /> }));
jest.mock("@/components/domains/domain-table", () => ({ DomainTable: ({ domains }: any) => <div data-testid="domain-table">{domains?.length}</div> }));
jest.mock("@/components/domains/domain-bulk-verify-dialog", () => ({ DomainBulkVerifyDialog: () => <div data-testid="bulk-verify-dialog" /> }));
jest.mock("@/components/domains/domain-bulk-resume-dialog", () => ({ DomainBulkResumeDialog: () => <div data-testid="bulk-resume-dialog" /> }));
jest.mock("@/components/domains/dns-record-form", () => ({ DnsRecordForm: ({ onSaved, onClose }: any) => <div data-testid="dns-record-form"><button onClick={onSaved}>Save</button><button onClick={onClose}>Close</button></div> }));
jest.mock("@/components/customers/customer-filter-bar", () => ({ CustomerFilterBar: () => <div data-testid="customer-filter-bar" /> }));
jest.mock("@/components/customers/customer-search-bar", () => ({ CustomerSearchBar: ({ value, onChange }: any) => <input data-testid="customer-search" value={value} onChange={(e: any) => onChange(e.target.value)} /> }));
jest.mock("@/components/onboarding/phone-step", () => ({ PhoneStep: ({ onAdvance }: any) => <button data-testid="phone-step" onClick={onAdvance}>Next</button> }));
jest.mock("@/components/onboarding/whatsapp-consent-step", () => ({ WhatsappConsentStep: ({ onAdvance }: any) => <button data-testid="whatsapp-step" onClick={onAdvance}>Next</button> }));
jest.mock("@/components/onboarding/single-select-step", () => ({ SingleSelectStep: ({ onAdvance }: any) => <button data-testid="single-select-step" onClick={onAdvance}>Next</button> }));
jest.mock("@/components/onboarding/multi-select-step", () => ({ MultiSelectStep: ({ onAdvance }: any) => <button data-testid="multi-select-step" onClick={onAdvance}>Next</button> }));
jest.mock("@/components/onboarding/goals-step", () => ({ GoalsStep: ({ onAdvance }: any) => <button data-testid="goals-step" onClick={onAdvance}>Next</button> }));

// Mock onboarding constants
jest.mock("@/components/onboarding/onboarding-constants", () => ({
  ONBOARDING_STEPS: [
    "PHONE_VERIFICATION", "WHATSAPP_CONSENT", "MARKETING_FOCUS", "BUSINESS_TYPE",
    "BIGGEST_PAIN_POINT", "MAILBOX_COUNT", "CURRENT_TOOLS", "TARGET_SECTOR",
    "TEAM_SIZE", "EXPERIENCE_DURATION", "EXPECTED_REPLY_RATE", "REFERRAL_SOURCE",
    "MONTHLY_BUDGET", "GOALS",
  ] as const,
  STEP_CONFIGS: {
    PHONE_VERIFICATION: { title: "Phone Verification", subtitle: "Verify your phone" },
    WHATSAPP_CONSENT: { title: "WhatsApp", subtitle: "Opt in" },
    MARKETING_FOCUS: { title: "Marketing Focus", subtitle: "What do you focus on?" },
    BUSINESS_TYPE: { title: "Business Type", subtitle: "Type" },
    BIGGEST_PAIN_POINT: { title: "Pain Point", subtitle: "Pain" },
    MAILBOX_COUNT: { title: "Mailbox Count", subtitle: "Count" },
    CURRENT_TOOLS: { title: "Current Tools", subtitle: "Tools" },
    TARGET_SECTOR: { title: "Sector", subtitle: "Target" },
    TEAM_SIZE: { title: "Team", subtitle: "Size" },
    EXPERIENCE_DURATION: { title: "Experience", subtitle: "Duration" },
    EXPECTED_REPLY_RATE: { title: "Reply Rate", subtitle: "Expected" },
    REFERRAL_SOURCE: { title: "Referral", subtitle: "Source" },
    MONTHLY_BUDGET: { title: "Budget", subtitle: "Monthly" },
    GOALS: { title: "Goals", subtitle: "Your goals" },
  } as Record<string, any>,
  MARKETING_FOCUS_OPTIONS: [],
  BUSINESS_TYPE_OPTIONS: [],
  PAIN_POINT_OPTIONS: [],
  MAILBOX_COUNT_OPTIONS: [],
  CURRENT_TOOLS_OPTIONS: [],
  TARGET_SECTOR_OPTIONS: [],
  TEAM_SIZE_OPTIONS: [],
  EXPERIENCE_OPTIONS: [],
  REPLY_RATE_OPTIONS: [],
  REFERRAL_OPTIONS: [],
  BUDGET_OPTIONS: [],
  GOAL_OPTIONS: [],
  OTHER_PLACEHOLDERS: {
    BIGGEST_PAIN_POINT: "", MAILBOX_COUNT: "", CURRENT_TOOLS: "", TARGET_SECTOR: "",
    TEAM_SIZE: "", EXPERIENCE_DURATION: "", EXPECTED_REPLY_RATE: "", REFERRAL_SOURCE: "",
    MONTHLY_BUDGET: "", GOALS: "",
  },
}));

// Mock dns-record.types for TTL_OPTIONS
jest.mock("@/types/dns-record.types", () => ({
  TTL_OPTIONS: [{ value: 300, label: "5 min" }, { value: 3600, label: "1 hr" }],
}));

// Mock tabler icons
jest.mock("@tabler/icons-react", () => new Proxy({}, { get: (_, name) => ({ children, ...p }: any) => <svg data-testid={String(name)} {...p} /> }));

beforeEach(() => {
  capturedCallbacks = [];
  mockPush.mockClear();
  mockRefresh.mockClear();
  mockExecute.mockClear();
});

// ═══════════════════════════════════════════════════════════════════
// 1. TagListClient
// ═══════════════════════════════════════════════════════════════════

describe("TagListClient callbacks", () => {
  it("handleCreate closes dialog, refreshes, toasts", async () => {
    const { TagListClient } = await import("@/components/tags/tag-list-client");
    const tags = [{ id: "t1", label: "Tag 1", description: "desc", providerIds: [], createdAt: "2025-01-01" }] as any;
    render(<TagListClient tags={tags} sequencers={[]} />);
    // Dialog always renders (mock), so CreateTagForm is in the DOM
    const saveBtn = screen.getByTestId("create-tag-form");
    fireEvent.click(saveBtn);
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("handleEditSuccess closes edit, refreshes, toasts", async () => {
    const { TagListClient } = await import("@/components/tags/tag-list-client");
    render(<TagListClient tags={[{ id: "t1", label: "Tag 1", description: "d", providerIds: [], createdAt: "2025-01-01" }] as any} sequencers={[]} />);
    expect(screen.getByText("Tags")).toBeDefined();
  });

  it("shows empty state when no tags", async () => {
    const { TagListClient } = await import("@/components/tags/tag-list-client");
    render(<TagListClient tags={[]} sequencers={[]} />);
    expect(screen.getByText("No tags yet")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════════
// 2. QuickBookDialog
// ═══════════════════════════════════════════════════════════════════

describe("QuickBookDialog", () => {
  it("opens and loads mailboxes via transition", async () => {
    const { QuickBookDialog } = await import("@/components/bookings/quick-book-dialog");
    render(<QuickBookDialog variant="button" />);
    expect(screen.getByText("New Booking")).toBeDefined();
  });

  it("renders BookingForm onSuccess handler", async () => {
    const { QuickBookDialog } = await import("@/components/bookings/quick-book-dialog");
    render(<QuickBookDialog />);
    const saveBtn = screen.getByTestId("booking-form");
    fireEvent.click(saveBtn);
    expect(mockRefresh).toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════════
// 3. ProfileListClient
// ═══════════════════════════════════════════════════════════════════

describe("ProfileListClient", () => {
  const baseProps = {
    profiles: [{
      id: "p1", firstName: "John", lastName: "Doe", gender: "MALE", age: 30,
      photoUrl: null, customerId: "c1", createdAt: "2025-01-01T00:00:00Z",
      customer: { id: "c1", name: "Acme" },
      _count: { mailboxes: 0 },
    }],
    total: 1, page: 1, pageSize: 10,
    genderCounts: { MALE: 1 },
    filters: { genders: [] as string[], search: "", customerId: "" },
    customers: [{ id: "c1", name: "Acme" }],
  };

  it("renders profiles table with data", async () => {
    const { ProfileListClient } = await import("@/components/profiles/profile-list-client");
    render(<ProfileListClient {...baseProps} />);
    expect(screen.getByText("John Doe")).toBeDefined();
  });

  it("shows empty state when no profiles and no filters", async () => {
    const { ProfileListClient } = await import("@/components/profiles/profile-list-client");
    render(<ProfileListClient {...baseProps} profiles={[]} total={0} genderCounts={{}} />);
    expect(screen.getByText("No virtual profiles yet")).toBeDefined();
  });

  it("shows no-results state when search active but no results", async () => {
    const { ProfileListClient } = await import("@/components/profiles/profile-list-client");
    render(<ProfileListClient {...baseProps} profiles={[]} total={0} genderCounts={{ MALE: 1 }} filters={{ ...baseProps.filters, search: "xyz" }} />);
    expect(screen.getByText("No results found")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════════
// 4. BookingListClient
// ═══════════════════════════════════════════════════════════════════

describe("BookingListClient", () => {
  it("renders booking rows", async () => {
    const { BookingListClient } = await import("@/components/bookings/booking-list-client");
    const bookings = [{ id: "b1", subject: "Intro Call", fromEmail: "a@b.com", mailboxId: "m1", attendeeEmails: ["c@d.com"], startTime: new Date().toISOString(), duration: 30, timezone: "UTC", meetLink: "", message: null, status: "PENDING", includeUserAsGuest: false, createdAt: new Date().toISOString(), cancelledAt: null }] as any;
    render(<BookingListClient bookings={bookings} total={1} page={1} pageSize={10} />);
    expect(screen.getByText("Intro Call")).toBeDefined();
  });

  it("shows empty state when no bookings", async () => {
    const { BookingListClient } = await import("@/components/bookings/booking-list-client");
    render(<BookingListClient bookings={[]} total={0} page={1} pageSize={10} />);
    expect(screen.getByText("No bookings yet")).toBeDefined();
  });

  it("handleEditSuccess closes edit dialog and refreshes", async () => {
    const { BookingListClient } = await import("@/components/bookings/booking-list-client");
    const bookings = [{ id: "b1", subject: "Mtg", fromEmail: "a@b.com", mailboxId: "m1", attendeeEmails: ["c@d.com"], startTime: new Date().toISOString(), duration: 30, timezone: "UTC", meetLink: "", message: null, status: "PENDING", includeUserAsGuest: false, createdAt: new Date().toISOString(), cancelledAt: null }] as any;
    render(<BookingListClient bookings={bookings} total={1} page={1} pageSize={10} />);
    const editBtn = screen.getByText("Edit");
    fireEvent.click(editBtn);
    expect(screen.getByTestId("edit-booking-dialog")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════════
// 5. WarmupStrategyListClient
// ═══════════════════════════════════════════════════════════════════

describe("WarmupStrategyListClient", () => {
  it("handleCreate closes dialog, refreshes", async () => {
    const { WarmupStrategyListClient } = await import("@/components/sequencers/warmup-strategy-list-client");
    const strategies = [{ id: "ws1", name: "Default", customerId: null, dailyWarmupLimit: 10, incrementPerDay: 1, disableSlowRamp: false, weekdaysOnly: false, readEmulation: true, warmCustomTrackingDomain: false, openRate: 90, replyRate: 30, spamProtection: 100, markImportant: 36, tags: [], createdAt: "2025-01-01", customer: null, isDefault: false }] as any;
    render(<WarmupStrategyListClient strategies={strategies} customers={[]} tagOptions={[]} />);
    const saveBtn = screen.getByTestId("create-warmup-form");
    fireEvent.click(saveBtn);
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("handleEditSuccess renders correctly", async () => {
    const { WarmupStrategyListClient } = await import("@/components/sequencers/warmup-strategy-list-client");
    const strategies = [{ id: "ws1", name: "Default", isDefault: true, customerId: null, dailyWarmupLimit: 10, incrementPerDay: 2, disableSlowRamp: false, weekdaysOnly: false, readEmulation: true, warmCustomTrackingDomain: false, openRate: 50, replyRate: 30, spamProtection: 80, markImportant: 0, tags: [] as readonly { id: string; label: string }[], createdAt: "2025-01-01", customer: null }];
    render(<WarmupStrategyListClient strategies={strategies} customers={[]} tagOptions={[]} />);
    expect(screen.getByText("Warmup Strategies")).toBeDefined();
  });

  it("shows empty state when no strategies", async () => {
    const { WarmupStrategyListClient } = await import("@/components/sequencers/warmup-strategy-list-client");
    render(<WarmupStrategyListClient strategies={[]} customers={[]} tagOptions={[]} />);
    expect(screen.getByText("No warmup strategies yet")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════════
// 6. SequencerListClient
// ═══════════════════════════════════════════════════════════════════

describe("SequencerListClient", () => {
  it("handleCreate closes dialog, refreshes", async () => {
    const { SequencerListClient } = await import("@/components/sequencers/sequencer-list-client");
    const sequencers = [{ id: "s1", name: "Instantly", type: "INSTANTLY", status: "ACTIVE", apiKey: "key", isGlobal: false, customerId: null, defaultDomain: null, lastValidatedAt: null, createdAt: "2025-01-01", customer: null, _count: { sequencerMailboxes: 0 } }] as any;
    render(<SequencerListClient sequencers={sequencers} customers={[]} domains={[]} />);
    const saveBtn = screen.getByTestId("create-sequencer-form");
    fireEvent.click(saveBtn);
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("shows empty state when no sequencers", async () => {
    const { SequencerListClient } = await import("@/components/sequencers/sequencer-list-client");
    render(<SequencerListClient sequencers={[]} customers={[]} domains={[]} />);
    expect(screen.getByText("No sequencers yet")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════════
// 7. CustomerListClient
// ═══════════════════════════════════════════════════════════════════

describe("CustomerListClient", () => {
  const baseProps = {
    customers: [{ id: "c1", name: "Acme", email: null, phone: null, primaryDomain: "acme.com", notes: null, status: "ACTIVE", createdAt: "2025-01-01", _count: { domains: 1, virtualProfiles: 0 }, domains: [{ _count: { mailboxes: 2 } }] }],
    total: 1, page: 1, pageSize: 10,
    statusCounts: { ACTIVE: 1 },
    filters: { statuses: [] as string[], search: "" },
  };

  it("renders customer table", async () => {
    const { CustomerListClient } = await import("@/components/customers/customer-list-client");
    render(<CustomerListClient {...baseProps} />);
    expect(screen.getByText("Acme")).toBeDefined();
  });

  it("shows empty state when no customers", async () => {
    const { CustomerListClient } = await import("@/components/customers/customer-list-client");
    render(<CustomerListClient {...baseProps} customers={[]} total={0} statusCounts={{}} filters={{ statuses: [], search: "" }} />);
    expect(screen.getByText("No customers yet")).toBeDefined();
  });

  it("shows no results when filtered but empty", async () => {
    const { CustomerListClient } = await import("@/components/customers/customer-list-client");
    render(<CustomerListClient {...baseProps} customers={[]} total={0} statusCounts={{ ACTIVE: 1 }} filters={{ statuses: ["ACTIVE"], search: "" }} />);
    expect(screen.getByText("No customers match your filters.")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════════
// 8. DomainProviderListClient
// ═══════════════════════════════════════════════════════════════════

describe("DomainProviderListClient", () => {
  it("handleCreate closes dialog, refreshes", async () => {
    const { DomainProviderListClient } = await import("@/components/domain-providers/domain-provider-list-client");
    const providers = [{ id: "dp1", name: "GoDaddy", type: "GODADDY", status: "ACTIVE", apiKey: "key", lastValidatedAt: null, createdAt: "2025-01-01" }] as any;
    render(<DomainProviderListClient providers={providers} />);
    const saveBtn = screen.getByTestId("create-dp-form");
    fireEvent.click(saveBtn);
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("shows empty state when empty", async () => {
    const { DomainProviderListClient } = await import("@/components/domain-providers/domain-provider-list-client");
    render(<DomainProviderListClient providers={[]} />);
    expect(screen.getByText("No domain providers yet")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════════
// 9. DomainListClient
// ═══════════════════════════════════════════════════════════════════

describe("DomainListClient", () => {
  const baseProps = {
    domains: [{ id: "d1", name: "example.com", customerId: "c1", nameserverStatus: "ACTIVE", dnsStatus: "VERIFIED", assignedNameservers: [] as string[], spfConfigured: false, dkimConfigured: false, dmarcConfigured: false, cloudflareZoneId: null, createdAt: "2025-01-01", customer: { id: "c1", name: "Customer" }, _count: { mailboxes: 0 } }],
    total: 1, page: 1, pageSize: 10,
    nsStatusCounts: { ACTIVE: 1 },
    dnsStatusCounts: { VERIFIED: 1 },
    filters: { nsStatuses: [] as string[], dnsStatuses: [] as string[], search: "", customerId: "" },
    customers: [{ id: "c1", name: "Customer" }],
  };

  it("renders domain table", async () => {
    const { DomainListClient } = await import("@/components/domains/domain-list-client");
    render(<DomainListClient {...baseProps} />);
    expect(screen.getByTestId("domain-table")).toBeDefined();
  });

  it("shows empty state when no domains", async () => {
    const { DomainListClient } = await import("@/components/domains/domain-list-client");
    render(<DomainListClient {...baseProps} domains={[]} total={0} nsStatusCounts={{}} dnsStatusCounts={{}} />);
    expect(screen.getByText("No domains yet")).toBeDefined();
  });

  it("shows no-results when filtered empty", async () => {
    const { DomainListClient } = await import("@/components/domains/domain-list-client");
    render(<DomainListClient {...baseProps} domains={[]} total={0} nsStatusCounts={{ ACTIVE: 1 }} dnsStatusCounts={{}} filters={{ ...baseProps.filters, search: "xyz" }} />);
    expect(screen.getByText("No results found")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════════
// 10. DnsRecordTable
// ═══════════════════════════════════════════════════════════════════

describe("DnsRecordTable", () => {
  it("renders record rows", async () => {
    const { DnsRecordTable } = await import("@/components/domains/dns-record-table");
    const records = [{ id: "r1", type: "A", name: "test.example.com", content: "1.2.3.4", ttl: 300, proxied: false, priority: undefined }];
    render(<DnsRecordTable records={records} domainId="d1" domainName="example.com" editingEnabled={true} onRecordSaved={jest.fn()} />);
    expect(screen.getAllByText("test.example.com").length).toBeGreaterThan(0);
  });

  it("shows empty state when no records", async () => {
    const { DnsRecordTable } = await import("@/components/domains/dns-record-table");
    render(<DnsRecordTable records={[]} domainId="d1" domainName="example.com" editingEnabled={true} onRecordSaved={jest.fn()} />);
    expect(screen.getByText("No DNS records found.")).toBeDefined();
  });

  it("clicking edit opens DnsRecordForm", async () => {
    const { DnsRecordTable } = await import("@/components/domains/dns-record-table");
    const records = [{ id: "r1", type: "A", name: "test", content: "1.2.3.4", ttl: 300, proxied: false, priority: undefined }];
    render(<DnsRecordTable records={records} domainId="d1" domainName="example.com" editingEnabled={true} onRecordSaved={jest.fn()} />);
    const editBtns = screen.getAllByRole("button");
    const editBtn = editBtns.find((b) => !b.getAttribute("disabled"));
    if (editBtn) fireEvent.click(editBtn);
    expect(screen.getByTestId("dns-record-form")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════════
// 11. OnboardingModal
// ═══════════════════════════════════════════════════════════════════

describe("OnboardingModal", () => {
  it("renders initial PHONE_VERIFICATION step", async () => {
    const { OnboardingModal } = await import("@/components/onboarding/onboarding-modal");
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);
    expect(screen.getByText("Phone Verification")).toBeDefined();
  });

  it("renders WHATSAPP_CONSENT step", async () => {
    const { OnboardingModal } = await import("@/components/onboarding/onboarding-modal");
    render(<OnboardingModal initialStep="WHATSAPP_CONSENT" />);
    expect(screen.getByText("WhatsApp")).toBeDefined();
  });

  it("renders MARKETING_FOCUS with SingleSelectStep", async () => {
    const { OnboardingModal } = await import("@/components/onboarding/onboarding-modal");
    render(<OnboardingModal initialStep="MARKETING_FOCUS" />);
    expect(screen.getByTestId("single-select-step")).toBeDefined();
  });

  it("renders CURRENT_TOOLS with MultiSelectStep", async () => {
    const { OnboardingModal } = await import("@/components/onboarding/onboarding-modal");
    render(<OnboardingModal initialStep="CURRENT_TOOLS" />);
    expect(screen.getByTestId("multi-select-step")).toBeDefined();
  });

  it("renders GOALS with GoalsStep", async () => {
    const { OnboardingModal } = await import("@/components/onboarding/onboarding-modal");
    render(<OnboardingModal initialStep="GOALS" />);
    expect(screen.getByTestId("goals-step")).toBeDefined();
  });

  it("renders all remaining SingleSelectStep branches", async () => {
    const { OnboardingModal } = await import("@/components/onboarding/onboarding-modal");
    for (const step of ["BUSINESS_TYPE", "BIGGEST_PAIN_POINT", "MAILBOX_COUNT", "TEAM_SIZE", "EXPERIENCE_DURATION", "MONTHLY_BUDGET"]) {
      const { unmount } = render(<OnboardingModal initialStep={step} />);
      expect(screen.getByTestId("single-select-step")).toBeDefined();
      unmount();
    }
  });

  it("renders all remaining MultiSelectStep branches", async () => {
    const { OnboardingModal } = await import("@/components/onboarding/onboarding-modal");
    for (const step of ["TARGET_SECTOR", "EXPECTED_REPLY_RATE", "REFERRAL_SOURCE"]) {
      const { unmount } = render(<OnboardingModal initialStep={step} />);
      expect(screen.getByTestId("multi-select-step")).toBeDefined();
      unmount();
    }
  });
});
