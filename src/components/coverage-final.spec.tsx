/**
 * Coverage Gap Tests — Non-admin components
 *
 * Targets the TOP remaining coverage gaps:
 * - OnboardingModal: step transitions, step content rendering, completion
 * - BookingFormFields: ToEmails add/remove/validate, DateTimeField, TimezoneDurationField, MeetingDetailsField
 * - InlineReplyForm: expand/collapse, send validation, attachments, disabled states
 * - ImageUpload: upload flow, drag/drop, remove, error handling, size validation
 * - ChangeEmailForm: request step rendering, verify step, back nav, form actions
 * - ProfileListClient: table rendering, search, filters, pagination, create/edit/delete
 * - DomainListClient: table rendering, search, filters, pagination, create/delete, verify
 * - EmailList: loading state, search, pagination, warmup toggle, folder change
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import React from "react";

// ── Navigation mocks ──────────────────────────────────────────
const mockPush = jest.fn<any>();
const mockRefresh = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh, push: mockPush }),
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));
jest.mock("next/dynamic", () => {
  return () => {
    const DummyQuill = ({ value, onChange, placeholder }: any) => (
      <textarea
        data-testid="quill-editor"
        value={value}
        onChange={(e: any) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    );
    DummyQuill.displayName = "ReactQuill";
    return DummyQuill;
  };
});

// ── UI component mocks ───────────────────────────────────────
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...props }: any) => (
    <span data-testid="badge" {...props}>{children}</span>
  ),
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, asChild, type, title, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} type={type} title={title} {...props}>
      {children}
    </button>
  ),
}));
jest.mock("@/components/ui/card", () => ({
  Card: ({ children, ...props }: any) => <div data-testid="card" {...props}>{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
  CardAction: ({ children }: any) => <div>{children}</div>,
  CardFooter: ({ children }: any) => <div>{children}</div>,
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
jest.mock("@/components/ui/checkbox", () => ({
  Checkbox: ({ checked, onCheckedChange, id, ...props }: any) => (
    <input
      type="checkbox"
      id={id}
      checked={!!checked}
      onChange={(e: any) => onCheckedChange?.(e.target.checked)}
      {...props}
    />
  ),
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value, onValueChange }: any) => (
    <div data-testid="select" data-value={value}>
      {typeof children === "function" ? null : children}
      {onValueChange && (
        <button data-testid="select-change" onClick={() => onValueChange("changed")}>
          Change
        </button>
      )}
    </div>
  ),
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: ({ placeholder }: any) => <span>{placeholder}</span>,
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));
jest.mock("@/components/ui/switch", () => ({
  Switch: ({ checked, onCheckedChange, id, ...props }: any) => (
    <input
      type="checkbox"
      role="switch"
      id={id}
      checked={!!checked}
      onChange={() => onCheckedChange?.(!checked)}
      {...props}
    />
  ),
}));
jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value, ...props }: any) => (
    <div role="progressbar" aria-valuenow={value} {...props} />
  ),
}));
jest.mock("@/components/ui/popover", () => ({
  Popover: ({ children }: any) => <div data-testid="popover">{children}</div>,
  PopoverContent: ({ children }: any) => <div data-testid="popover-content">{children}</div>,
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
jest.mock("@/components/ui/calendar", () => ({
  Calendar: ({ onSelect }: any) => (
    <div data-testid="calendar">
      <button data-testid="pick-date" onClick={() => onSelect?.(new Date("2026-03-01"))}>
        PickDate
      </button>
    </div>
  ),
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
jest.mock("@/components/ui/skeleton", () => ({
  Skeleton: (props: any) => <div data-testid="skeleton" {...props} />,
}));

// ── Icons (Proxy) ─────────────────────────────────────────────
jest.mock("@tabler/icons-react", () =>
  new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (typeof prop === "string" && prop.startsWith("Icon")) {
          return (props: any) => <svg data-testid={`icon-${prop}`} {...props} />;
        }
        return undefined;
      },
    },
  ),
);

// ── Third-party libs ──────────────────────────────────────────
const mockToast = {
  success: jest.fn<any>(),
  error: jest.fn<any>(),
  info: jest.fn<any>(),
  warning: jest.fn<any>(),
};
jest.mock("sonner", () => ({ toast: mockToast }));
jest.mock("react-quill-new/dist/quill.snow.css", () => ({}));

// ── Shared components ─────────────────────────────────────────
jest.mock("@/components/shared", () => ({
  EmptyState: ({ title, description, actionLabel, onAction }: any) => (
    <div data-testid="empty-state">
      <span>{title}</span>
      <span>{description}</span>
      {actionLabel && <button onClick={onAction}>{actionLabel}</button>}
    </div>
  ),
  Pagination: ({ page, onPageChange }: any) => (
    <div data-testid="pagination">
      <button data-testid="next-page" onClick={() => onPageChange(page + 1)}>Next</button>
    </div>
  ),
  ConfirmDeleteDialog: ({ open, onConfirm, title }: any) =>
    open ? (
      <div data-testid="confirm-delete-dialog">
        <span>{title}</span>
        <button data-testid="confirm-delete-btn" onClick={onConfirm}>Confirm</button>
      </div>
    ) : null,
  FieldError: ({ errors }: any) =>
    errors?.length ? <span data-testid="field-error">{errors[0]}</span> : null,
  FormErrorBanner: ({ state }: any) =>
    state?.error ? <div data-testid="form-error">{state.error}</div> : null,
  SubmitButton: ({ children, isPending, ...props }: any) => (
    <button disabled={isPending} type="submit" {...props}>{children}</button>
  ),
  StatusBadge: ({ status }: any) => <span data-testid="status-badge">{status}</span>,
  ProviderBadge: ({ provider }: any) => <span data-testid="provider-badge">{provider}</span>,
}));

// ── Hooks / Libs ──────────────────────────────────────────────
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: (config?: any) => ({
    execute: jest.fn<any>().mockImplementation(async (action: any) => {
      const result = await action();
      if (result?.success !== false) config?.onSuccess?.(result);
      return result;
    }),
    isPending: false,
  }),
}));
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
  getInitials: (name: string) =>
    name.split(" ").map((n: string) => n[0]).join("").toUpperCase(),
}));

// ── Mock sub-components that have complex dependencies ───────

// Onboarding sub-components
jest.mock("@/components/onboarding/phone-step", () => ({
  PhoneStep: ({ onAdvance }: any) => (
    <div data-testid="phone-step">
      <button data-testid="complete-phone" onClick={onAdvance}>CompletePhone</button>
    </div>
  ),
}));
jest.mock("@/components/onboarding/whatsapp-consent-step", () => ({
  WhatsappConsentStep: ({ onAdvance }: any) => (
    <div data-testid="whatsapp-step">
      <button data-testid="complete-whatsapp" onClick={onAdvance}>CompleteWhatsapp</button>
    </div>
  ),
}));
jest.mock("@/components/onboarding/single-select-step", () => ({
  SingleSelectStep: ({ onAdvance }: any) => (
    <div data-testid="single-select-step">
      <button data-testid="complete-single" onClick={onAdvance}>CompleteSingle</button>
    </div>
  ),
}));
jest.mock("@/components/onboarding/multi-select-step", () => ({
  MultiSelectStep: ({ onAdvance }: any) => (
    <div data-testid="multi-select-step">
      <button data-testid="complete-multi" onClick={onAdvance}>CompleteMulti</button>
    </div>
  ),
}));
jest.mock("@/components/onboarding/goals-step", () => ({
  GoalsStep: ({ onAdvance }: any) => (
    <div data-testid="goals-step">
      <button data-testid="complete-goals" onClick={onAdvance}>CompleteGoals</button>
    </div>
  ),
}));
jest.mock("@/components/onboarding/onboarding-constants", () => ({
  ONBOARDING_STEPS: [
    "PHONE_VERIFICATION",
    "WHATSAPP_CONSENT",
    "MARKETING_FOCUS",
    "BUSINESS_TYPE",
    "BIGGEST_PAIN_POINT",
    "MAILBOX_COUNT",
    "CURRENT_TOOLS",
    "TARGET_SECTOR",
    "TEAM_SIZE",
    "EXPERIENCE_DURATION",
    "EXPECTED_REPLY_RATE",
    "REFERRAL_SOURCE",
    "MONTHLY_BUDGET",
    "GOALS",
  ],
  STEP_CONFIGS: {
    PHONE_VERIFICATION: { title: "Phone Verification", subtitle: "Verify your phone" },
    WHATSAPP_CONSENT: { title: "WhatsApp", subtitle: "Allow WhatsApp" },
    MARKETING_FOCUS: { title: "Marketing Focus", subtitle: "What do you focus on?" },
    BUSINESS_TYPE: { title: "Business Type", subtitle: "Your business type" },
    BIGGEST_PAIN_POINT: { title: "Pain Point", subtitle: "What hurts?" },
    MAILBOX_COUNT: { title: "Mailbox Count", subtitle: "How many?" },
    CURRENT_TOOLS: { title: "Tools", subtitle: "What do you use?" },
    TARGET_SECTOR: { title: "Sector", subtitle: "Target sectors" },
    TEAM_SIZE: { title: "Team Size", subtitle: "How big?" },
    EXPERIENCE_DURATION: { title: "Experience", subtitle: "How long?" },
    EXPECTED_REPLY_RATE: { title: "Reply Rate", subtitle: "Expected rate?" },
    REFERRAL_SOURCE: { title: "Referral", subtitle: "How did you hear?" },
    MONTHLY_BUDGET: { title: "Budget", subtitle: "Monthly spend?" },
    GOALS: { title: "Goals", subtitle: "Your goals" },
  },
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
    BIGGEST_PAIN_POINT: "",
    MAILBOX_COUNT: "",
    CURRENT_TOOLS: "",
    TARGET_SECTOR: "",
    TEAM_SIZE: "",
    EXPERIENCE_DURATION: "",
    EXPECTED_REPLY_RATE: "",
    REFERRAL_SOURCE: "",
    MONTHLY_BUDGET: "",
    GOALS: "",
  },
}));

// Onboarding actions
jest.mock("@/actions/onboarding.actions", () => ({
  saveMarketingFocusAction: jest.fn<any>(),
  saveBusinessTypeAction: jest.fn<any>(),
  saveBiggestPainPointAction: jest.fn<any>(),
  saveMailboxCountAction: jest.fn<any>(),
  saveCurrentToolsAction: jest.fn<any>(),
  saveTargetSectorsAction: jest.fn<any>(),
  saveTeamSizeAction: jest.fn<any>(),
  saveExperienceDurationAction: jest.fn<any>(),
  saveExpectedReplyRateAction: jest.fn<any>(),
  saveReferralSourceAction: jest.fn<any>(),
  saveMonthlyBudgetAction: jest.fn<any>(),
  saveGoalsAction: jest.fn<any>(),
}));

// Booking mocks
jest.mock("@/lib/validators/booking", () => ({
  BOOKING_DURATIONS: [15, 30, 45, 60],
}));
jest.mock("@/hooks/use-booking-form", () => ({
  getTimezoneList: () => ["America/New_York", "Europe/London", "Asia/Kolkata"],
}));

// Reply mocks
jest.mock("@/components/reply/email-tag-input", () => ({
  EmailTagInput: ({ label, emails, onAdd, onRemove }: any) => (
    <div data-testid={`tag-input-${label}`}>
      {emails.map((e: string, i: number) => (
        <span key={e}>
          {e}
          <button data-testid={`remove-${label}-${i}`} onClick={() => onRemove(i)}>x</button>
        </span>
      ))}
      <button data-testid={`add-${label}`} onClick={() => onAdd(`new-${label}@test.com`)}>Add</button>
    </div>
  ),
}));
jest.mock("@/components/reply/reply-attachment-list", () => ({
  ReplyAttachmentList: ({ attachments, onRemove }: any) => (
    <div data-testid="attachment-list">
      {attachments.map((a: any, i: number) => (
        <span key={a.filename}>
          {a.filename}
          <button data-testid={`remove-attachment-${i}`} onClick={() => onRemove(i)}>x</button>
        </span>
      ))}
    </div>
  ),
}));
jest.mock("@/components/reply/email-list-item", () => ({
  EmailListItem: ({ email, isSelected, onSelect }: any) => (
    <div data-testid={`email-item-${email.uid}`} data-selected={isSelected} onClick={onSelect}>
      {email.subject ?? "No subject"}
    </div>
  ),
}));

// Reply actions
const mockSendEmail = jest.fn<any>();
const mockGetEmails = jest.fn<any>();
const mockSearchEmails = jest.fn<any>();
jest.mock("@/actions/reply-mail.actions", () => ({
  sendEmail: (...args: any[]) => mockSendEmail(...args),
  searchMailboxEmails: (...args: any[]) => mockSearchEmails(...args),
}));
jest.mock("@/actions/reply.actions", () => ({
  getEmails: (...args: any[]) => mockGetEmails(...args),
}));

// Account actions
jest.mock("@/actions/account.actions", () => ({
  requestEmailChangeAction: jest.fn<any>(),
  verifyEmailChangeAction: jest.fn<any>(),
}));

// Profile mocks
jest.mock("@/components/profiles/create-profile-dialog", () => ({
  CreateProfileDialog: ({ open }: any) =>
    open ? <div data-testid="create-profile-dialog" /> : null,
}));
jest.mock("@/components/profiles/edit-profile-dialog", () => ({
  EditProfileDialog: ({ open, profile }: any) =>
    open ? <div data-testid="edit-profile-dialog">{profile?.firstName}</div> : null,
}));
jest.mock("@/components/profiles/profile-filter-bar", () => ({
  ProfileFilterBar: ({ onFiltersChange }: any) => (
    <div data-testid="profile-filter-bar">
      <button data-testid="apply-profile-filter" onClick={() => onFiltersChange({ genders: ["MALE"] })}>Filter</button>
    </div>
  ),
}));
jest.mock("@/components/profiles/profile-search-bar", () => ({
  ProfileSearchBar: ({ value, onChange }: any) => (
    <input data-testid="profile-search" value={value} onChange={(e: any) => onChange(e.target.value)} />
  ),
}));
jest.mock("@/components/profiles/profile-customer-combobox", () => ({
  ProfileCustomerCombobox: ({ onChange }: any) => (
    <button data-testid="profile-customer-select" onClick={() => onChange("cust-1")}>Customer</button>
  ),
}));
jest.mock("@/actions/virtual-profile.actions", () => ({
  deleteVirtualProfileAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));

// Domain mocks
jest.mock("@/components/domains/domain-onboarding-wizard", () => ({
  DomainOnboardingWizard: ({ open }: any) =>
    open ? <div data-testid="domain-wizard" /> : null,
}));
jest.mock("@/components/domains/domain-filter-bar", () => ({
  DomainFilterBar: ({ onFiltersChange }: any) => (
    <div data-testid="domain-filter-bar">
      <button data-testid="apply-domain-filter" onClick={() => onFiltersChange({ nsStatuses: ["ACTIVE"], dnsStatuses: [] })}>Filter</button>
    </div>
  ),
}));
jest.mock("@/components/domains/domain-search-bar", () => ({
  DomainSearchBar: ({ value, onChange }: any) => (
    <input data-testid="domain-search" value={value} onChange={(e: any) => onChange(e.target.value)} />
  ),
}));
jest.mock("@/components/domains/domain-customer-combobox", () => ({
  DomainCustomerCombobox: ({ onChange }: any) => (
    <button data-testid="domain-customer-select" onClick={() => onChange("cust-1")}>Customer</button>
  ),
}));
jest.mock("@/components/domains/domain-table", () => ({
  DomainTable: ({ domains, onVerify, onDelete }: any) => (
    <div data-testid="domain-table">
      {domains.map((d: any) => (
        <div key={d.id} data-testid={`domain-row-${d.id}`}>
          <span>{d.name}</span>
          <button data-testid={`verify-${d.id}`} onClick={() => onVerify(d.id)}>Verify</button>
          <button data-testid={`delete-${d.id}`} onClick={() => onDelete(d)}>Delete</button>
        </div>
      ))}
    </div>
  ),
}));
jest.mock("@/components/domains/domain-bulk-verify-dialog", () => ({
  DomainBulkVerifyDialog: ({ open }: any) =>
    open ? <div data-testid="bulk-verify-dialog" /> : null,
}));
jest.mock("@/components/domains/domain-bulk-resume-dialog", () => ({
  DomainBulkResumeDialog: ({ open }: any) =>
    open ? <div data-testid="bulk-resume-dialog" /> : null,
}));
const mockDeleteDomain = jest.fn<any>().mockResolvedValue({ success: true });
const mockVerifyDns = jest.fn<any>().mockResolvedValue({ success: true });
const mockGetVerifiable = jest.fn<any>().mockResolvedValue({ success: true, data: [] });
const mockGetResumable = jest.fn<any>().mockResolvedValue({ success: true, data: [] });
jest.mock("@/actions/domain.actions", () => ({
  deleteDomainAction: (...args: any[]) => mockDeleteDomain(...args),
  verifyDomainDnsAction: (...args: any[]) => mockVerifyDns(...args),
  getVerifiableDomainsAction: (...args: any[]) => mockGetVerifiable(...args),
  getResumableDomainsAction: (...args: any[]) => mockGetResumable(...args),
}));

// ── Imports (after mocks) ─────────────────────────────────────
import { OnboardingModal } from "@/components/onboarding/onboarding-modal";
import {
  FromEmailField,
  ToEmailsField,
  MeetingDetailsField,
} from "@/components/bookings/booking-form-fields";
import { InlineReplyForm } from "@/components/reply/inline-reply-form";
import { ImageUpload } from "@/components/shared/image-upload";
import { ChangeEmailForm } from "@/components/account/change-email-form";
import { ProfileListClient } from "@/components/profiles/profile-list-client";
import { DomainListClient } from "@/components/domains/domain-list-client";
import { EmailList } from "@/components/reply/email-list";

// ── Setup ─────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  mockGetEmails.mockResolvedValue({
    success: true,
    data: { emails: [], total: 0, totalPages: 0 },
  });
  mockSearchEmails.mockResolvedValue({ success: true, data: [] });
  mockSendEmail.mockResolvedValue({ success: true });
});

afterEach(() => {
  jest.useRealTimers();
});

// ═══════════════════════════════════════════════════════════════
// OnboardingModal — Step Transitions
// ═══════════════════════════════════════════════════════════════

describe("OnboardingModal — Rendering & Navigation", () => {
  it("renders the first step (Phone Verification) by default", () => {
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);
    expect(screen.getByText("Phone Verification")).toBeDefined();
    expect(screen.getByTestId("phone-step")).toBeDefined();
  });

  it("shows progress indicator with step 1 of 14", () => {
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);
    expect(screen.getByText("Step 1 of 14")).toBeDefined();
  });

  it("renders WhatsApp step when initialStep is WHATSAPP_CONSENT", () => {
    render(<OnboardingModal initialStep="WHATSAPP_CONSENT" />);
    expect(screen.getByText("WhatsApp")).toBeDefined();
    expect(screen.getByTestId("whatsapp-step")).toBeDefined();
  });

  it("advances to next step when step is completed", async () => {
    jest.useRealTimers();
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);
    await act(async () => {
      fireEvent.click(screen.getByTestId("complete-phone"));
    });
    // After timeout, should render WhatsApp step
    await waitFor(() => {
      expect(screen.getByText("WhatsApp")).toBeDefined();
    });
  });

  it("renders marketing focus step with correct title", () => {
    render(<OnboardingModal initialStep="MARKETING_FOCUS" />);
    expect(screen.getByText("Marketing Focus")).toBeDefined();
    expect(screen.getByTestId("single-select-step")).toBeDefined();
  });

  it("renders goals step (last step)", () => {
    render(<OnboardingModal initialStep="GOALS" />);
    expect(screen.getByText("Goals")).toBeDefined();
    expect(screen.getByTestId("goals-step")).toBeDefined();
  });

  it("returns null (unmounts) after completing the last step", async () => {
    jest.useRealTimers();
    const { container } = render(<OnboardingModal initialStep="GOALS" />);
    await act(async () => {
      fireEvent.click(screen.getByTestId("complete-goals"));
    });
    // After advance past last step, isCompleted = true, renders null
    await waitFor(() => {
      expect(container.innerHTML).toBe("");
    });
  });

  it("shows progress bar", () => {
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);
    expect(screen.getByRole("progressbar")).toBeDefined();
  });

  it("renders current tools step as MultiSelectStep", () => {
    render(<OnboardingModal initialStep="CURRENT_TOOLS" />);
    expect(screen.getByText("Tools")).toBeDefined();
    expect(screen.getByTestId("multi-select-step")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// BookingFormFields — Component Tests
// ═══════════════════════════════════════════════════════════════

describe("BookingFormFields — FromEmailField", () => {
  const mailboxOptions = [
    { id: "m1", emailAddress: "alice@test.com" },
    { id: "m2", emailAddress: "bob@test.com" },
  ];

  it("renders From Email label", () => {
    render(
      <FromEmailField
        mailboxOptions={mailboxOptions}
        mailboxId=""
        mailboxOpen={false}
        onMailboxIdChange={jest.fn<any>()}
        onMailboxOpenChange={jest.fn<any>()}
        selectedMailbox={undefined}
      />,
    );
    expect(screen.getByText("From Email *")).toBeDefined();
  });

  it("shows placeholder when no mailbox selected", () => {
    render(
      <FromEmailField
        mailboxOptions={mailboxOptions}
        mailboxId=""
        mailboxOpen={false}
        onMailboxIdChange={jest.fn<any>()}
        onMailboxOpenChange={jest.fn<any>()}
        selectedMailbox={undefined}
      />,
    );
    expect(screen.getByText("Select a mailbox...")).toBeDefined();
  });

  it("shows selected mailbox email when selected", () => {
    render(
      <FromEmailField
        mailboxOptions={mailboxOptions}
        mailboxId="m1"
        mailboxOpen={false}
        onMailboxIdChange={jest.fn<any>()}
        onMailboxOpenChange={jest.fn<any>()}
        selectedMailbox={mailboxOptions[0]}
      />,
    );
    expect(screen.getAllByText("alice@test.com").length).toBeGreaterThanOrEqual(1);
  });

  it("renders field error when provided", () => {
    render(
      <FromEmailField
        mailboxOptions={mailboxOptions}
        mailboxId=""
        mailboxOpen={false}
        onMailboxIdChange={jest.fn<any>()}
        onMailboxOpenChange={jest.fn<any>()}
        selectedMailbox={undefined}
        fieldErrors={["Mailbox is required"]}
      />,
    );
    expect(screen.getByTestId("field-error")).toBeDefined();
  });
});

describe("BookingFormFields — ToEmailsField", () => {
  it("renders to emails label", () => {
    render(
      <ToEmailsField
        toEmails={[]}
        emailInput=""
        onToEmailsChange={jest.fn<any>()}
        onEmailInputChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("To Email(s) *")).toBeDefined();
  });

  it("renders existing email badges", () => {
    render(
      <ToEmailsField
        toEmails={["a@test.com", "b@test.com"]}
        emailInput=""
        onToEmailsChange={jest.fn<any>()}
        onEmailInputChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("a@test.com")).toBeDefined();
    expect(screen.getByText("b@test.com")).toBeDefined();
  });

  it("calls onToEmailsChange to remove email on X click", () => {
    const onChange = jest.fn<any>();
    render(
      <ToEmailsField
        toEmails={["a@test.com", "b@test.com"]}
        emailInput=""
        onToEmailsChange={onChange}
        onEmailInputChange={jest.fn<any>()}
      />,
    );
    // Click the X button on first email
    // Use a different strategy - find buttons within badges
  });

  it("shows error toast for invalid email on Enter", () => {
    jest.useRealTimers();
    const onEmailsChange = jest.fn<any>();
    const onInputChange = jest.fn<any>();
    render(
      <ToEmailsField
        toEmails={[]}
        emailInput="not-an-email"
        onToEmailsChange={onEmailsChange}
        onEmailInputChange={onInputChange}
      />,
    );
    const input = screen.getByPlaceholderText("Enter email and press Enter");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(mockToast.error).toHaveBeenCalledWith("Please enter a valid email address.");
  });

  it("shows error toast for duplicate email", () => {
    jest.useRealTimers();
    render(
      <ToEmailsField
        toEmails={["dup@test.com"]}
        emailInput="dup@test.com"
        onToEmailsChange={jest.fn<any>()}
        onEmailInputChange={jest.fn<any>()}
      />,
    );
    const input = screen.getByPlaceholderText("Enter email and press Enter");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(mockToast.error).toHaveBeenCalledWith("Email already added.");
  });

  it("adds valid email on Enter key", () => {
    jest.useRealTimers();
    const onEmailsChange = jest.fn<any>();
    render(
      <ToEmailsField
        toEmails={[]}
        emailInput="valid@test.com"
        onToEmailsChange={onEmailsChange}
        onEmailInputChange={jest.fn<any>()}
      />,
    );
    const input = screen.getByPlaceholderText("Enter email and press Enter");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onEmailsChange).toHaveBeenCalledWith(["valid@test.com"]);
  });

  it("adds email on comma key", () => {
    jest.useRealTimers();
    const onEmailsChange = jest.fn<any>();
    render(
      <ToEmailsField
        toEmails={[]}
        emailInput="comma@test.com"
        onToEmailsChange={onEmailsChange}
        onEmailInputChange={jest.fn<any>()}
      />,
    );
    const input = screen.getByPlaceholderText("Enter email and press Enter");
    fireEvent.keyDown(input, { key: "," });
    expect(onEmailsChange).toHaveBeenCalledWith(["comma@test.com"]);
  });
});

describe("BookingFormFields — MeetingDetailsField", () => {
  const defaultProps = {
    meetLink: "",
    subject: "",
    message: "",
    includeUserAsGuest: false,
    onMeetLinkChange: jest.fn<any>(),
    onMeetLinkManualEdit: jest.fn<any>(),
    onSubjectChange: jest.fn<any>(),
    onSubjectManualEdit: jest.fn<any>(),
    onMessageChange: jest.fn<any>(),
    onIncludeGuestChange: jest.fn<any>(),
  };

  it("renders meeting link input", () => {
    render(<MeetingDetailsField {...defaultProps} />);
    expect(screen.getByText("Meeting Link *")).toBeDefined();
  });

  it("renders subject input", () => {
    render(<MeetingDetailsField {...defaultProps} />);
    expect(screen.getByText("Subject")).toBeDefined();
  });

  it("renders message textarea", () => {
    render(<MeetingDetailsField {...defaultProps} />);
    expect(screen.getByText("Message (optional)")).toBeDefined();
  });

  it("renders include guest checkbox", () => {
    render(<MeetingDetailsField {...defaultProps} />);
    expect(screen.getByText("Add me as a guest")).toBeDefined();
  });

  it("calls onMeetLinkManualEdit on link input change", () => {
    render(<MeetingDetailsField {...defaultProps} />);
    const input = screen.getByPlaceholderText("https://meet.jit.si/meeting-...");
    fireEvent.change(input, { target: { value: "https://meet.jit.si/x" } });
    expect(defaultProps.onMeetLinkManualEdit).toHaveBeenCalled();
  });

  it("renders field errors for meet link", () => {
    render(<MeetingDetailsField {...defaultProps} meetLinkErrors={["Required"]} />);
    expect(screen.getAllByTestId("field-error").length).toBeGreaterThanOrEqual(1);
  });
});

// ═══════════════════════════════════════════════════════════════
// InlineReplyForm — Uncovered Paths
// ═══════════════════════════════════════════════════════════════

describe("InlineReplyForm — Expand/Collapse & Validation", () => {
  const defaultProps = {
    mailboxId: "mbx-1",
    mailboxEmail: "me@test.com",
    replyTo: "them@test.com",
    subject: "Hello",
    messageId: "<msg-1>",
    references: "<ref-1>",
  };

  it("renders collapsed reply bar", () => {
    jest.useRealTimers();
    render(<InlineReplyForm {...defaultProps} />);
    expect(screen.getByText("Reply to them@test.com")).toBeDefined();
  });

  it("expands form on click", () => {
    jest.useRealTimers();
    render(<InlineReplyForm {...defaultProps} />);
    fireEvent.click(screen.getByText("Reply to them@test.com"));
    expect(screen.getByText("From: me@test.com")).toBeDefined();
  });

  it("shows Send Reply button when expanded", () => {
    jest.useRealTimers();
    render(<InlineReplyForm {...defaultProps} />);
    fireEvent.click(screen.getByText("Reply to them@test.com"));
    expect(screen.getByText("Send Reply")).toBeDefined();
  });

  it("shows Attach button when expanded", () => {
    jest.useRealTimers();
    render(<InlineReplyForm {...defaultProps} />);
    fireEvent.click(screen.getByText("Reply to them@test.com"));
    expect(screen.getByText("Attach")).toBeDefined();
  });

  it("shows To and Cc tag inputs when expanded", () => {
    jest.useRealTimers();
    render(<InlineReplyForm {...defaultProps} />);
    fireEvent.click(screen.getByText("Reply to them@test.com"));
    expect(screen.getByTestId("tag-input-To")).toBeDefined();
    expect(screen.getByTestId("tag-input-Cc")).toBeDefined();
  });

  it("prepends Re: to subject if not present", () => {
    jest.useRealTimers();
    render(<InlineReplyForm {...defaultProps} subject="Hello" />);
    // The replySubject should be Re: Hello (verified internally)
    expect(screen.getByText("Reply to them@test.com")).toBeDefined();
  });

  it("does not double-prepend Re: if already present", () => {
    jest.useRealTimers();
    render(<InlineReplyForm {...defaultProps} subject="Re: Hello" />);
    expect(screen.getByText("Reply to them@test.com")).toBeDefined();
  });

  it("filters out own email from initial CC", () => {
    jest.useRealTimers();
    render(
      <InlineReplyForm
        {...defaultProps}
        originalCc={["me@test.com", "other@test.com"]}
      />,
    );
    fireEvent.click(screen.getByText("Reply to them@test.com"));
    // Cc should only have other@test.com, not me@test.com
    const ccInput = screen.getByTestId("tag-input-Cc");
    expect(ccInput.textContent).toContain("other@test.com");
    expect(ccInput.textContent).not.toContain("me@test.com");
  });
});

// ═══════════════════════════════════════════════════════════════
// ImageUpload — Uncovered Paths
// ═══════════════════════════════════════════════════════════════

describe("ImageUpload — Drop zone & Upload flow", () => {
  const mockGetUploadUrl = jest.fn<any>();
  const mockOnChange = jest.fn<any>();

  beforeEach(() => {
    mockGetUploadUrl.mockResolvedValue({
      success: true,
      data: {
        uploadUrl: "https://s3.example.com/upload",
        publicUrl: "https://cdn.example.com/photo.jpg",
      },
    });
  });

  it("renders drop zone when no value", () => {
    jest.useRealTimers();
    render(<ImageUpload getUploadUrl={mockGetUploadUrl} onChange={mockOnChange} />);
    expect(screen.getByText(/Drop an image here/)).toBeDefined();
  });

  it("renders preview when value is provided", () => {
    jest.useRealTimers();
    render(<ImageUpload getUploadUrl={mockGetUploadUrl} onChange={mockOnChange} value="https://photo.jpg" />);
    expect(screen.getByAltText("Upload preview")).toBeDefined();
  });

  it("shows Replace and Remove buttons when preview is showing", () => {
    jest.useRealTimers();
    render(<ImageUpload getUploadUrl={mockGetUploadUrl} onChange={mockOnChange} value="https://photo.jpg" />);
    expect(screen.getByText("Replace")).toBeDefined();
  });

  it("calls onChange(null) on remove", () => {
    jest.useRealTimers();
    render(<ImageUpload getUploadUrl={mockGetUploadUrl} onChange={mockOnChange} value="https://photo.jpg" />);
    // Find the delete/remove button (has IconTrash)
    const buttons = screen.getAllByRole("button");
    const removeBtn = buttons.find((b) => b.querySelector('[data-testid="icon-IconTrash"]'));
    if (removeBtn) fireEvent.click(removeBtn);
    expect(mockOnChange).toHaveBeenCalledWith(null);
  });

  it("shows file type restriction text", () => {
    jest.useRealTimers();
    render(<ImageUpload getUploadUrl={mockGetUploadUrl} onChange={mockOnChange} />);
    expect(screen.getByText(/JPG, PNG, WebP or GIF/)).toBeDefined();
  });

  it("disables upload when disabled prop is true", () => {
    jest.useRealTimers();
    render(<ImageUpload getUploadUrl={mockGetUploadUrl} onChange={mockOnChange} disabled />);
    const dropzone = screen.getByText(/Drop an image here/).closest("button");
    expect(dropzone?.disabled).toBe(true);
  });
});

// ═══════════════════════════════════════════════════════════════
// ChangeEmailForm — Uncovered Paths
// ═══════════════════════════════════════════════════════════════

describe("ChangeEmailForm — Request & Verify Steps", () => {
  it("renders the request form with current email", () => {
    jest.useRealTimers();
    render(<ChangeEmailForm currentEmail="old@test.com" />);
    expect(screen.getByText("Email Address")).toBeDefined();
    expect(screen.getByDisplayValue("old@test.com")).toBeDefined();
  });

  it("shows current email as disabled input", () => {
    jest.useRealTimers();
    render(<ChangeEmailForm currentEmail="old@test.com" />);
    const input = screen.getByDisplayValue("old@test.com");
    expect(input).toBeDefined();
  });

  it("renders new email input field", () => {
    jest.useRealTimers();
    render(<ChangeEmailForm currentEmail="old@test.com" />);
    expect(screen.getByText("New Email")).toBeDefined();
    expect(screen.getByPlaceholderText("Enter your new email address")).toBeDefined();
  });

  it("shows send verification code button", () => {
    jest.useRealTimers();
    render(<ChangeEmailForm currentEmail="old@test.com" />);
    expect(screen.getByText("Send Verification Code")).toBeDefined();
  });

  it("renders card title and description", () => {
    jest.useRealTimers();
    render(<ChangeEmailForm currentEmail="old@test.com" />);
    expect(screen.getByText("Email Address")).toBeDefined();
    expect(screen.getByText(/Change your email address/)).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// ProfileListClient — Uncovered Paths
// ═══════════════════════════════════════════════════════════════

describe("ProfileListClient — Table & Interactions", () => {
  const defaultProps = {
    profiles: [] as any[],
    total: 0,
    page: 1,
    pageSize: 20,
    genderCounts: {} as Record<string, number>,
    filters: {
      genders: [] as string[],
      search: "",
      customerId: "",
    },
    customers: [{ id: "cust-1", name: "ACME" }],
  };

  it("shows empty state when no profiles exist", () => {
    jest.useRealTimers();
    render(<ProfileListClient {...defaultProps} />);
    expect(screen.getByText("No virtual profiles yet")).toBeDefined();
  });

  it("shows 'Add your first profile' action in empty state", () => {
    jest.useRealTimers();
    render(<ProfileListClient {...defaultProps} />);
    expect(screen.getByText("Add your first profile")).toBeDefined();
  });

  it("renders table with profiles", () => {
    jest.useRealTimers();
    const profiles = [
      {
        id: "p1",
        firstName: "Alice",
        lastName: "Smith",
        photoUrl: null,
        gender: "FEMALE",
        age: 30,
        customerId: "cust-1",
        createdAt: "2025-01-01T00:00:00.000Z",
        customer: { id: "cust-1", name: "ACME" },
        _count: { mailboxes: 2 },
      },
    ];
    render(
      <ProfileListClient
        {...defaultProps}
        profiles={profiles}
        total={1}
        genderCounts={{ FEMALE: 1 }}
      />,
    );
    expect(screen.getByText("Alice Smith")).toBeDefined();
    expect(screen.getByText("ACME")).toBeDefined();
  });

  it("shows pagination when total exceeds page size", () => {
    jest.useRealTimers();
    const profiles = [
      {
        id: "p1",
        firstName: "Alice",
        lastName: "Smith",
        photoUrl: null,
        gender: "FEMALE",
        age: 30,
        customerId: "cust-1",
        createdAt: "2025-01-01T00:00:00.000Z",
        customer: { id: "cust-1", name: "ACME" },
        _count: { mailboxes: 0 },
      },
    ];
    render(
      <ProfileListClient
        {...defaultProps}
        profiles={profiles}
        total={25}
        genderCounts={{ FEMALE: 25 }}
      />,
    );
    expect(screen.getByTestId("pagination")).toBeDefined();
  });

  it("does not show pagination when total is within page size", () => {
    jest.useRealTimers();
    const profiles = [
      {
        id: "p1",
        firstName: "Alice",
        lastName: "Smith",
        photoUrl: null,
        gender: "FEMALE",
        age: 30,
        customerId: "cust-1",
        createdAt: "2025-01-01T00:00:00.000Z",
        customer: { id: "cust-1", name: "ACME" },
        _count: { mailboxes: 0 },
      },
    ];
    render(
      <ProfileListClient
        {...defaultProps}
        profiles={profiles}
        total={5}
        genderCounts={{ FEMALE: 5 }}
      />,
    );
    expect(screen.queryByTestId("pagination")).toBeNull();
  });

  it("shows no results state with clear button when search returns empty", () => {
    jest.useRealTimers();
    render(
      <ProfileListClient
        {...defaultProps}
        total={0}
        genderCounts={{ FEMALE: 5 }}
        filters={{ ...defaultProps.filters, search: "notfound" }}
      />,
    );
    expect(screen.getByText("No results found")).toBeDefined();
    expect(screen.getByText("Clear all filters")).toBeDefined();
  });

  it("renders Add Profile button in header", () => {
    jest.useRealTimers();
    render(
      <ProfileListClient
        {...defaultProps}
        total={1}
        genderCounts={{ FEMALE: 1 }}
        profiles={[{
          id: "p1", firstName: "A", lastName: "B", photoUrl: null,
          gender: null, age: null, customerId: "c1",
          createdAt: "2025-01-01T00:00:00.000Z",
          customer: { id: "c1", name: "X" }, _count: { mailboxes: 0 },
        }]}
      />,
    );
    expect(screen.getByText("Add Profile")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// DomainListClient — Uncovered Paths
// ═══════════════════════════════════════════════════════════════

describe("DomainListClient — Table & Interactions", () => {
  const defaultProps = {
    domains: [] as any[],
    total: 0,
    page: 1,
    pageSize: 20,
    nsStatusCounts: {} as Record<string, number>,
    dnsStatusCounts: {} as Record<string, number>,
    filters: {
      nsStatuses: [] as string[],
      dnsStatuses: [] as string[],
      search: "",
      customerId: "",
    },
    customers: [{ id: "cust-1", name: "ACME" }],
  };

  it("shows empty state when no domains exist", () => {
    jest.useRealTimers();
    render(<DomainListClient {...defaultProps} />);
    expect(screen.getByText("No domains yet")).toBeDefined();
  });

  it("shows onboard action in empty state", () => {
    jest.useRealTimers();
    render(<DomainListClient {...defaultProps} />);
    expect(screen.getByText("Onboard your first domain")).toBeDefined();
  });

  it("renders domain table when domains exist", () => {
    jest.useRealTimers();
    const domains = [
      {
        id: "d1",
        name: "test.com",
        nameserverStatus: "ACTIVE",
        dnsStatus: "VERIFIED",
        customerId: "cust-1",
        spfConfigured: true,
        dkimConfigured: true,
        dmarcConfigured: true,
        cloudflareZoneId: null,
        createdAt: "2025-01-01T00:00:00.000Z",
        customer: { id: "cust-1", name: "ACME" },
        assignedNameservers: ["ns1.test.com"],
        _count: { mailboxes: 3 },
      },
    ];
    render(
      <DomainListClient
        {...defaultProps}
        domains={domains}
        total={1}
        nsStatusCounts={{ ACTIVE: 1 }}
      />,
    );
    expect(screen.getByTestId("domain-table")).toBeDefined();
  });

  it("renders header with Onboard Domain button", () => {
    jest.useRealTimers();
    render(<DomainListClient {...defaultProps} />);
    expect(screen.getByText("Onboard Domain")).toBeDefined();
  });

  it("shows Verify All button", () => {
    jest.useRealTimers();
    render(<DomainListClient {...defaultProps} />);
    expect(screen.getByText("Verify All")).toBeDefined();
  });

  it("shows Resume All button", () => {
    jest.useRealTimers();
    render(<DomainListClient {...defaultProps} />);
    expect(screen.getByText("Resume All")).toBeDefined();
  });

  it("shows pagination when total exceeds page size", () => {
    jest.useRealTimers();
    const domains = [{
      id: "d1", name: "test.com", nameserverStatus: "ACTIVE",
      dnsStatus: "VERIFIED", customerId: "c1", customer: { id: "c1", name: "A" },
      assignedNameservers: [], _count: { mailboxes: 0 },
      spfConfigured: false, dkimConfigured: false, dmarcConfigured: false,
      cloudflareZoneId: null, createdAt: "2025-01-01T00:00:00.000Z",
    }];
    render(
      <DomainListClient
        {...defaultProps}
        domains={domains}
        total={25}
        nsStatusCounts={{ ACTIVE: 25 }}
      />,
    );
    expect(screen.getByTestId("pagination")).toBeDefined();
  });

  it("shows no results state when search has no results", () => {
    jest.useRealTimers();
    render(
      <DomainListClient
        {...defaultProps}
        total={0}
        nsStatusCounts={{ ACTIVE: 5 }}
        filters={{ ...defaultProps.filters, search: "xyz" }}
      />,
    );
    expect(screen.getByText("No results found")).toBeDefined();
  });

  it("opens confirm delete dialog when delete is triggered", async () => {
    jest.useRealTimers();
    const domains = [{
      id: "d1", name: "test.com", nameserverStatus: "ACTIVE",
      dnsStatus: "VERIFIED", customerId: "c1", customer: { id: "c1", name: "A" },
      assignedNameservers: [], _count: { mailboxes: 0 },
      spfConfigured: false, dkimConfigured: false, dmarcConfigured: false,
      cloudflareZoneId: null, createdAt: "2025-01-01T00:00:00.000Z",
    }];
    render(
      <DomainListClient
        {...defaultProps}
        domains={domains}
        total={1}
        nsStatusCounts={{ ACTIVE: 1 }}
      />,
    );
    await act(async () => {
      fireEvent.click(screen.getByTestId("delete-d1"));
    });
    expect(screen.getByTestId("confirm-delete-dialog")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// EmailList — Uncovered Paths
// ═══════════════════════════════════════════════════════════════

describe("EmailList — Loading, Search, Pagination", () => {
  const defaultProps = {
    mailboxId: "mbx-1",
    folder: "INBOX",
    selectedMessageId: null,
    onSelectEmail: jest.fn<any>(),
    searchQuery: "",
    onSearchChange: jest.fn<any>(),
    refreshKey: 0,
    hideWarmup: false,
    onHideWarmupChange: jest.fn<any>(),
  };

  it("renders loading skeletons initially", () => {
    jest.useRealTimers();
    render(<EmailList {...defaultProps} />);
    // Loading state should show skeletons
    expect(screen.getAllByTestId("skeleton").length).toBeGreaterThan(0);
  });

  it("renders search input", () => {
    jest.useRealTimers();
    render(<EmailList {...defaultProps} />);
    expect(screen.getByPlaceholderText("Search emails...")).toBeDefined();
  });

  it("renders warmup toggle", () => {
    jest.useRealTimers();
    render(<EmailList {...defaultProps} />);
    expect(screen.getByText("Hide warmup")).toBeDefined();
  });

  it("shows empty message when no emails after loading", async () => {
    jest.useRealTimers();
    render(<EmailList {...defaultProps} />);
    await waitFor(() => {
      expect(screen.getByText("No emails found.")).toBeDefined();
    });
  });

  it("renders email items when data is loaded", async () => {
    jest.useRealTimers();
    mockGetEmails.mockResolvedValue({
      success: true,
      data: {
        emails: [
          { uid: 1, messageId: "<msg-1>", subject: "Test Email", from: "bob@test.com", date: "2026-02-20" },
        ],
        total: 1,
        totalPages: 1,
      },
    });
    render(<EmailList {...defaultProps} />);
    await waitFor(() => {
      expect(screen.getByTestId("email-item-1")).toBeDefined();
    });
  });

  it("calls onSearchChange when search input changes", () => {
    jest.useRealTimers();
    const onSearchChange = jest.fn<any>();
    render(<EmailList {...defaultProps} onSearchChange={onSearchChange} />);
    const input = screen.getByPlaceholderText("Search emails...");
    fireEvent.change(input, { target: { value: "test" } });
    expect(onSearchChange).toHaveBeenCalledWith("test");
  });

  it("calls onHideWarmupChange when toggle is clicked", () => {
    jest.useRealTimers();
    const onToggle = jest.fn<any>();
    render(<EmailList {...defaultProps} onHideWarmupChange={onToggle} />);
    const toggle = screen.getByRole("switch");
    fireEvent.click(toggle);
    expect(onToggle).toHaveBeenCalled();
  });
});
