import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";

/* ── React mock: useTransition + useActionState ──────────────────────── */

let capturedActionStateCallbacks: Array<(prev: any, formData: FormData) => Promise<any>> = [];
let actionStateReturnOverride: [any, any, boolean] | null = null;

jest.mock("react", () => {
  const actual = jest.requireActual("react") as typeof React;
  return {
    ...actual,
    useTransition: jest.fn<any>().mockReturnValue([false, (cb: any) => cb()]),
    useActionState: jest.fn<any>().mockImplementation((cb: any, init: any) => {
      capturedActionStateCallbacks.push(cb);
      if (actionStateReturnOverride) return actionStateReturnOverride;
      return [init, jest.fn<any>(), false];
    }),
  };
});

/* ── Navigation mocks ────────────────────────────────────────────────── */

const mockPush = jest.fn<any>();
const mockRefresh = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh, replace: jest.fn<any>(), back: jest.fn<any>(), prefetch: jest.fn<any>() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/test",
}));
jest.mock("next/link", () => ({ __esModule: true, default: ({ children, href }: any) => <a href={href}>{children}</a> }));

/* ── Sonner mock ─────────────────────────────────────────────────────── */

const mockToastSuccess = jest.fn<any>();
const mockToastError = jest.fn<any>();
const mockToastWarning = jest.fn<any>();
jest.mock("sonner", () => ({
  toast: {
    success: (...a: any[]) => mockToastSuccess(...a),
    error: (...a: any[]) => mockToastError(...a),
    warning: (...a: any[]) => mockToastWarning(...a),
    info: jest.fn<any>(),
  },
  Toaster: () => null,
}));

/* ── UI mocks ────────────────────────────────────────────────────────── */

jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, type, ...p }: any) => (
    <button onClick={onClick} disabled={disabled} type={type} {...p}>{children}</button>
  ),
}));
jest.mock("@/components/ui/input", () => ({
  Input: React.forwardRef(({ onChange, ...p }: any, ref: any) => <input ref={ref} onChange={onChange} {...p} />),
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) => open !== false ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children, asChild }: any) => <div>{children}</div>,
  DialogFooter: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value }: any) => <div data-testid="progress" data-value={value} />,
}));
jest.mock("@/components/ui/card", () => ({
  Card: ({ children }: any) => <div>{children}</div>,
  CardAction: ({ children }: any) => <div>{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
}));
jest.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: any) => <>{children}</>,
  TooltipContent: ({ children }: any) => <div>{children}</div>,
  TooltipProvider: ({ children }: any) => <>{children}</>,
  TooltipTrigger: ({ children }: any) => <>{children}</>,
}));
jest.mock("@/components/ui/alert-dialog", () => ({
  AlertDialog: ({ children, open }: any) => open ? <div data-testid="alert-dialog">{children}</div> : null,
  AlertDialogAction: ({ children, onClick }: any) => <button data-testid="alert-confirm" onClick={onClick}>{children}</button>,
  AlertDialogCancel: ({ children }: any) => <button>{children}</button>,
  AlertDialogContent: ({ children }: any) => <div>{children}</div>,
  AlertDialogDescription: ({ children }: any) => <p>{children}</p>,
  AlertDialogFooter: ({ children }: any) => <div>{children}</div>,
  AlertDialogHeader: ({ children }: any) => <div>{children}</div>,
  AlertDialogTitle: ({ children }: any) => <h3>{children}</h3>,
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value, onValueChange }: any) => <div>{children}</div>,
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children }: any) => <div>{children}</div>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: () => <span />,
}));
jest.mock("@/components/ui/popover", () => ({
  Popover: ({ children }: any) => <div>{children}</div>,
  PopoverContent: ({ children }: any) => <div>{children}</div>,
  PopoverTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/calendar", () => ({
  Calendar: () => <div data-testid="calendar" />,
}));
jest.mock("@/components/ui/checkbox", () => ({
  Checkbox: ({ checked, onCheckedChange, id }: any) => (
    <input type="checkbox" id={id} checked={!!checked} onChange={() => onCheckedChange?.(!checked)} />
  ),
}));
jest.mock("@/components/ui/badge", () => ({ Badge: ({ children }: any) => <span>{children}</span> }));
jest.mock("@/components/ui/separator", () => ({ Separator: () => <hr /> }));
jest.mock("@/components/ui/switch", () => ({
  Switch: ({ checked, onCheckedChange, id }: any) => (
    <input type="checkbox" role="switch" id={id} checked={!!checked} onChange={() => onCheckedChange?.(!checked)} />
  ),
}));

/* ── Tabler icons stub ───────────────────────────────────────────────── */

jest.mock("@tabler/icons-react", () =>
  new Proxy({}, { get: (_t, name) => {
    if (typeof name === "string" && name.startsWith("Icon")) return (p: any) => <span data-icon={name} {...p} />;
    return undefined;
  }}),
);

/* ── lib/utils stub ──────────────────────────────────────────────────── */

jest.mock("@/lib/utils", () => ({ errorFallback: (e: any, f: string) => e || f, boolText: (c: boolean, t: string, f: string) => c ? t : f, cn: (...args: any[]) => args.filter(Boolean).join(" ") }));

/* ── Onboarding action mocks ─────────────────────────────────────────── */

const mockSendPhoneOtp = jest.fn<any>().mockResolvedValue({ success: true });
const mockVerifyPhoneOtp = jest.fn<any>().mockResolvedValue({ success: true });
const mockSaveWhatsappConsent = jest.fn<any>().mockResolvedValue({ success: true });
const mockSaveGeoData = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/onboarding.actions", () => ({
  sendPhoneOtpAction: (...a: any[]) => mockSendPhoneOtp(...a),
  verifyPhoneOtpAction: (...a: any[]) => mockVerifyPhoneOtp(...a),
  saveWhatsappConsentAction: (...a: any[]) => mockSaveWhatsappConsent(...a),
  saveGeoDataAction: (...a: any[]) => mockSaveGeoData(...a),
}));

/* ── Onboarding sub-component mocks ──────────────────────────────────── */

jest.mock("@/components/onboarding/country-codes", () => ({
  COUNTRY_CODES: [
    { code: "US", name: "United States", dial: "+1", flag: "\u{1F1FA}\u{1F1F8}" },
    { code: "IN", name: "India", dial: "+91", flag: "\u{1F1EE}\u{1F1F3}" },
  ],
  findCountryByCode: (code: string) =>
    [
      { code: "US", name: "United States", dial: "+1", flag: "\u{1F1FA}\u{1F1F8}" },
      { code: "IN", name: "India", dial: "+91", flag: "\u{1F1EE}\u{1F1F3}" },
    ].find((c) => c.code === code) ?? null,
  DEFAULT_COUNTRY_CODE: "US",
}));

jest.mock("@/components/onboarding/other-input", () => ({
  OtherInput: ({ visible, value, onChange, placeholder, onSubmit }: any) =>
    visible ? (
      <div data-testid="other-input">
        <input data-testid="other-text" value={value} onChange={(e: any) => onChange(e.target.value)} placeholder={placeholder} />
        <button data-testid="other-submit" onClick={onSubmit}>Submit Other</button>
      </div>
    ) : null,
}));

jest.mock("@/components/onboarding/onboarding-modal", () => ({
  OnboardingModal: ({ initialStep, detectedCountry }: any) => (
    <div data-testid="onboarding-modal" data-step={initialStep} data-country={detectedCountry ?? ""} />
  ),
}));

jest.mock("@/components/onboarding/onboarding-banner", () => ({
  OnboardingBanner: ({ currentStep, onContinue }: any) => (
    <div data-testid="onboarding-banner" data-step={currentStep}>
      <button data-testid="continue-btn" onClick={onContinue}>Continue</button>
    </div>
  ),
}));

/* ── Mailbox action mocks ────────────────────────────────────────────── */

const mockDeleteMailbox = jest.fn<any>().mockResolvedValue({ success: true });
const mockBulkUpdateStatus = jest.fn<any>().mockResolvedValue({ success: true });
const mockUpdateMailboxStatus = jest.fn<any>().mockResolvedValue({ success: true });
const mockCreateMailbox = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/mailbox.actions", () => ({
  createMailboxAction: (...a: any[]) => mockCreateMailbox(...a),
  deleteMailboxAction: (...a: any[]) => mockDeleteMailbox(...a),
  updateMailboxStatusAction: (...a: any[]) => mockUpdateMailboxStatus(...a),
  bulkUpdateMailboxStatusAction: (...a: any[]) => mockBulkUpdateStatus(...a),
}));

/* ── Mailbox sub-component mocks ─────────────────────────────────────── */

let capturedOnDelete: ((m: any) => void) | null = null;
let capturedOnSelect: ((id: string) => void) | null = null;

jest.mock("@/components/mailboxes/mailbox-table", () => ({
  MailboxTable: ({ mailboxes, onDelete, onToggleSelect, selected }: any) => {
    capturedOnDelete = onDelete;
    capturedOnSelect = onToggleSelect;
    return (
      <div data-testid="mailbox-table">
        {mailboxes?.map((m: any) => (
          <div key={m.id} data-testid={`mb-${m.id}`}>
            <span>{m.emailAddress}</span>
            <button data-testid={`delete-${m.id}`} onClick={() => onDelete?.(m)}>Delete</button>
            <button data-testid={`select-${m.id}`} onClick={() => onToggleSelect?.(m.id)}>Select</button>
          </div>
        ))}
      </div>
    );
  },
}));

jest.mock("@/components/mailboxes/mailbox-status-pills", () => ({
  MailboxStatusPills: ({ onFilterChange }: any) => (
    <div data-testid="status-pills">
      <button onClick={() => onFilterChange?.("ALL")}>All</button>
    </div>
  ),
}));

jest.mock("@/components/mailboxes/mailbox-bulk-bar", () => ({
  MailboxBulkBar: ({ selectedCount, onApply }: any) =>
    selectedCount > 0 ? (
      <div data-testid="bulk-bar">
        <button data-testid="apply-bulk" onClick={onApply}>Apply</button>
      </div>
    ) : null,
}));

jest.mock("@/components/mailboxes/create-mailbox-form", () => ({
  CreateMailboxForm: () => <div data-testid="create-form" />,
}));

jest.mock("@/components/mailboxes/create-mailbox-success", () => ({
  CreateMailboxSuccess: ({ onClose }: any) => <button data-testid="success-close" onClick={onClose}>Done</button>,
}));

/* ── useServerAction mock (must invoke callbacks) ────────────────────── */

jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: (opts?: any) => ({
    execute: jest.fn<any>().mockImplementation(async (fn: any) => {
      const result = await fn?.();
      if (result?.success) opts?.onSuccess?.();
      return result;
    }),
    isPending: false,
  }),
}));

/* ── Shared component mocks ──────────────────────────────────────────── */

jest.mock("@/components/shared", () => ({
  ConfirmDeleteDialog: ({ open, onOpenChange, onConfirm, description }: any) =>
    open ? (
      <div data-testid="confirm-delete-dialog">
        <p>{description}</p>
        <button data-testid="confirm-delete-btn" onClick={onConfirm}>Confirm</button>
        <button data-testid="cancel-delete-btn" onClick={() => onOpenChange(false)}>Cancel</button>
      </div>
    ) : null,
  EmptyState: ({ title, onAction, actionLabel }: any) => (
    <div data-testid="empty-state"><p>{title}</p>{actionLabel && <button onClick={onAction}>{actionLabel}</button>}</div>
  ),
  FormErrorBanner: () => null,
  SubmitButton: ({ children, isPending }: any) => <button type="submit" disabled={isPending}>{children}</button>,
  PageHeader: ({ children }: any) => <div>{children}</div>,
}));

/* ── Booking action + hook mocks ─────────────────────────────────────── */

const mockCreateBooking = jest.fn<any>().mockResolvedValue({ success: true });
const mockUpdateBooking = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/booking.actions", () => ({
  createBookingAction: (...a: any[]) => mockCreateBooking(...a),
  updateBookingAction: (...a: any[]) => mockUpdateBooking(...a),
}));

jest.mock("@/hooks/use-booking-form", () => ({
  useBookingForm: () => ({
    isEdit: false,
    mailboxId: "m1",
    mailboxOpen: false,
    setMailboxId: jest.fn<any>(),
    setMailboxOpen: jest.fn<any>(),
    selectedMailbox: null,
    toEmails: [],
    emailInput: "",
    setToEmails: jest.fn<any>(),
    setEmailInput: jest.fn<any>(),
    selectedDate: undefined,
    hour: "10",
    minute: "00",
    setSelectedDate: jest.fn<any>(),
    setHour: jest.fn<any>(),
    setMinute: jest.fn<any>(),
    timezone: "UTC",
    duration: "30",
    setTimezone: jest.fn<any>(),
    setDuration: jest.fn<any>(),
    meetLink: "",
    subject: "",
    message: "",
    includeUserAsGuest: false,
    setMeetLink: jest.fn<any>(),
    setMeetLinkManuallyEdited: jest.fn<any>(),
    setSubject: jest.fn<any>(),
    setSubjectManuallyEdited: jest.fn<any>(),
    setMessage: jest.fn<any>(),
    setIncludeUserAsGuest: jest.fn<any>(),
    getStartTimeISO: () => "2025-01-01T10:00:00.000Z",
  }),
}));

/* ── Booking form field mocks ────────────────────────────────────────── */

jest.mock("@/components/bookings/booking-form-fields", () => ({
  FromEmailField: () => <div data-testid="from-email-field" />,
  ToEmailsField: () => <div data-testid="to-emails-field" />,
  DateTimeField: () => <div data-testid="date-time-field" />,
  TimezoneDurationField: () => <div data-testid="tz-duration-field" />,
  MeetingDetailsField: () => <div data-testid="meeting-details-field" />,
}));

/* ═══════════════════════════════════════════════════════════════════════
 *  Test reset
 * ═════════════════════════════════════════════════════════════════════ */

beforeEach(() => {
  jest.useRealTimers();
  capturedActionStateCallbacks = [];
  actionStateReturnOverride = null;
  capturedOnDelete = null;
  capturedOnSelect = null;
  mockToastSuccess.mockClear();
  mockToastError.mockClear();
  mockToastWarning.mockClear();
  mockSendPhoneOtp.mockClear().mockResolvedValue({ success: true });
  mockVerifyPhoneOtp.mockClear().mockResolvedValue({ success: true });
  mockSaveWhatsappConsent.mockClear().mockResolvedValue({ success: true });
  mockSaveGeoData.mockClear().mockResolvedValue({ success: true });
  mockDeleteMailbox.mockClear().mockResolvedValue({ success: true });
  mockBulkUpdateStatus.mockClear().mockResolvedValue({ success: true });
  mockUpdateMailboxStatus.mockClear().mockResolvedValue({ success: true });
  mockCreateMailbox.mockClear().mockResolvedValue({ success: true });
  mockCreateBooking.mockClear().mockResolvedValue({ success: true });
  mockUpdateBooking.mockClear().mockResolvedValue({ success: true });
  mockPush.mockClear();
  mockRefresh.mockClear();
});

/* ═══════════════════════════════════════════════════════════════════════
 *  1. PhoneStep
 * ═════════════════════════════════════════════════════════════════════ */

describe("PhoneStep", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PhoneStep } = require("@/components/onboarding/phone-step");

  it("sends OTP successfully on valid phone → covers L89-91 success branch", async () => {
    const onAdvance = jest.fn<any>();

    await act(async () => {
      render(<PhoneStep onAdvance={onAdvance} />);
    });

    // Type a valid 7-digit number
    const phoneInput = screen.getByPlaceholderText("Phone number");
    await act(async () => {
      fireEvent.change(phoneInput, { target: { value: "5551234" } });
    });

    // After state update, the send button (last button) should be enabled
    // Find button with the arrow icon (the send button)
    const allButtons = screen.getAllByRole("button");
    // The send button is the last one in the phone-entry view and contains the arrow icon
    const sendButton = allButtons[allButtons.length - 1];

    await act(async () => {
      fireEvent.click(sendButton);
      await new Promise((r) => setTimeout(r, 0)); // flush microtasks
    });

    expect(mockSendPhoneOtp).toHaveBeenCalledWith({ phone: "+15551234" });
    expect(mockToastSuccess).toHaveBeenCalledWith("Verification code sent!");
  });

  it("closes dropdown on outside click → covers L65-69 handleClickOutside", async () => {
    const onAdvance = jest.fn<any>();

    await act(async () => {
      render(<PhoneStep onAdvance={onAdvance} />);
    });

    // Click the country selector button to open dropdown
    const buttons = screen.getAllByRole("button");
    // Find button containing the flag emoji / dial code (the country selector)
    const countryBtn = buttons.find((btn) => btn.textContent?.includes("+1"));

    await act(async () => {
      fireEvent.click(countryBtn!);
    });

    // Dropdown should be open — search input should appear
    expect(screen.getByPlaceholderText("Search country...")).toBeInTheDocument();

    // Click outside to close
    await act(async () => {
      fireEvent.mouseDown(document.body);
    });

    // After outside click, search input should be gone
    expect(screen.queryByPlaceholderText("Search country...")).not.toBeInTheDocument();
  });
});

/* ═══════════════════════════════════════════════════════════════════════
 *  2. WhatsappConsentStep
 * ═════════════════════════════════════════════════════════════════════ */

describe("WhatsappConsentStep", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { WhatsappConsentStep } = require("@/components/onboarding/whatsapp-consent-step");

  it("calls onAdvance on success (yes) → covers L23", async () => {
    const onAdvance = jest.fn<any>();

    await act(async () => {
      render(<WhatsappConsentStep onAdvance={onAdvance} />);
    });

    const yesBtn = screen.getByText("Yes, notify me on WhatsApp").closest("button")!;

    await act(async () => {
      fireEvent.click(yesBtn);
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(mockSaveWhatsappConsent).toHaveBeenCalledWith({ consent: true });
    expect(onAdvance).toHaveBeenCalled();
  });

  it("shows toast.error on failure → covers L24", async () => {
    mockSaveWhatsappConsent.mockResolvedValueOnce({ success: false, error: "Server error" });
    const onAdvance = jest.fn<any>();

    await act(async () => {
      render(<WhatsappConsentStep onAdvance={onAdvance} />);
    });

    const noBtn = screen.getByText("No thanks").closest("button")!;

    await act(async () => {
      fireEvent.click(noBtn);
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(mockSaveWhatsappConsent).toHaveBeenCalledWith({ consent: false });
    expect(onAdvance).not.toHaveBeenCalled();
    expect(mockToastError).toHaveBeenCalledWith("Server error");
  });
});

/* ═══════════════════════════════════════════════════════════════════════
 *  3. SingleSelectStep
 * ═════════════════════════════════════════════════════════════════════ */

describe("SingleSelectStep", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { SingleSelectStep } = require("@/components/onboarding/single-select-step");

  const DummyIcon = (p: any) => <span data-icon="dummy" {...p} />;
  const testOptions = [
    { id: "option-a", label: "Option A", icon: DummyIcon },
    { id: "option-b", label: "Option B", icon: DummyIcon },
    { id: "other", label: "Other", icon: DummyIcon },
  ];

  it("handleSelect non-other success → calls onAdvance (L50)", async () => {
    const onSave = jest.fn<any>().mockResolvedValue({ success: true });
    const onAdvance = jest.fn<any>();

    await act(async () => {
      render(<SingleSelectStep options={testOptions} onSave={onSave} onAdvance={onAdvance} />);
    });

    const optionA = screen.getByText("Option A").closest("button")!;

    await act(async () => {
      fireEvent.click(optionA);
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(onSave).toHaveBeenCalledWith("option-a");
    expect(onAdvance).toHaveBeenCalled();
  });

  it("handleSelect non-other error → calls toast.error + resets selected", async () => {
    const onSave = jest.fn<any>().mockResolvedValue({ success: false, error: "Bad request" });
    const onAdvance = jest.fn<any>();

    await act(async () => {
      render(<SingleSelectStep options={testOptions} onSave={onSave} onAdvance={onAdvance} />);
    });

    const optionB = screen.getByText("Option B").closest("button")!;

    await act(async () => {
      fireEvent.click(optionB);
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(onSave).toHaveBeenCalledWith("option-b");
    expect(onAdvance).not.toHaveBeenCalled();
    expect(mockToastError).toHaveBeenCalledWith("Bad request");
  });

  it("handleOtherSubmit success → calls onAdvance (L50-51)", async () => {
    const onSave = jest.fn<any>().mockResolvedValue({ success: true });
    const onAdvance = jest.fn<any>();

    await act(async () => {
      render(
        <SingleSelectStep
          options={testOptions}
          onSave={onSave}
          onAdvance={onAdvance}
          otherPlaceholder="Specify other..."
        />,
      );
    });

    // Click "Other" option first
    const otherBtn = screen.getByText("Other").closest("button")!;
    await act(async () => {
      fireEvent.click(otherBtn);
    });

    // Fill in the other text
    const otherInput = screen.getByTestId("other-text");
    await act(async () => {
      fireEvent.change(otherInput, { target: { value: "Custom answer" } });
    });

    // Click the Continue button  
    const continueBtn = screen.getByText("Continue");
    await act(async () => {
      fireEvent.click(continueBtn);
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(onSave).toHaveBeenCalledWith("other", "Custom answer");
    expect(onAdvance).toHaveBeenCalled();
  });
});

/* ═══════════════════════════════════════════════════════════════════════
 *  4. OnboardingWrapper
 * ═════════════════════════════════════════════════════════════════════ */

describe("OnboardingWrapper", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { OnboardingWrapper } = require("@/components/onboarding/onboarding-wrapper");

  it("geo detection useEffect sets detectedCountry → covers L35", async () => {
    const geoResponse = {
      country: "IN",
      region: "Maharashtra",
      city: "Mumbai",
      timezone: "Asia/Kolkata",
      ip: "1.2.3.4",
    };

    const mockFetch = jest.fn<any>().mockResolvedValue({
      json: () => Promise.resolve(geoResponse),
    });
    global.fetch = mockFetch as any;

    await act(async () => {
      render(<OnboardingWrapper onboardingStep="PHONE_VERIFICATION" isNewUser />);
    });

    // Wait for the useEffect fetch chain to complete
    await act(async () => {
      await new Promise((r) => setTimeout(r, 50));
    });

    expect(mockFetch).toHaveBeenCalledWith(expect.stringContaining("ipinfo.io"));
    expect(mockSaveGeoData).toHaveBeenCalledWith({
      country: "IN",
      state: "Maharashtra",
      city: "Mumbai",
      timezone: "Asia/Kolkata",
      ip: "1.2.3.4",
    });

    // The modal should receive the detected country
    const modal = screen.getByTestId("onboarding-modal");
    expect(modal).toHaveAttribute("data-country", "IN");
  });

  it("does not fetch geo when onboardingStep is COMPLETED", async () => {
    const mockFetch = jest.fn<any>();
    global.fetch = mockFetch as any;

    await act(async () => {
      render(<OnboardingWrapper onboardingStep="COMPLETED" />);
    });

    expect(mockFetch).not.toHaveBeenCalled();
  });
});

/* ═══════════════════════════════════════════════════════════════════════
 *  5. HealthCheckButton
 * ═════════════════════════════════════════════════════════════════════ */

describe("HealthCheckButton", () => {
  let originalRAF: typeof globalThis.requestAnimationFrame;
  let originalCAF: typeof globalThis.cancelAnimationFrame;
  let originalFetch: typeof globalThis.fetch;

  beforeEach(() => {
    originalRAF = globalThis.requestAnimationFrame;
    originalCAF = globalThis.cancelAnimationFrame;
    originalFetch = globalThis.fetch;

    // Mock requestAnimationFrame — only invoke callback a limited number of times to avoid infinite loop
    let rafId = 0;
    let rafCallCount = 0;
    globalThis.requestAnimationFrame = jest.fn<any>().mockImplementation((cb: FrameRequestCallback) => {
      rafId++;
      rafCallCount++;
      // Only invoke callback for first few calls to avoid infinite recursion
      if (rafCallCount <= 5) {
        setTimeout(() => cb(rafId), 0);
      }
      return rafId;
    });
    globalThis.cancelAnimationFrame = jest.fn<any>();
  });

  afterEach(() => {
    globalThis.requestAnimationFrame = originalRAF;
    globalThis.cancelAnimationFrame = originalCAF;
    globalThis.fetch = originalFetch;
  });

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { HealthCheckButton } = require("@/components/health/health-check-button");

  it("renders and invokes requestAnimationFrame for tick animation → covers L50-56", async () => {
    await act(async () => {
      render(<HealthCheckButton />);
      await new Promise((r) => setTimeout(r, 10));
    });

    expect(screen.getByText("Check Now")).toBeInTheDocument();
    expect(globalThis.requestAnimationFrame).toHaveBeenCalled();
  });

  it("startCheck streams SSE and updates progress → covers streaming + computePercentage", async () => {
    const encoder = new TextEncoder();
    const mockReader = {
      read: jest.fn<any>()
        .mockResolvedValueOnce({
          done: false,
          value: encoder.encode('data: {"phase":"fetching","current":1,"total":5,"message":"Fetching..."}\n\n'),
        })
        .mockResolvedValueOnce({
          done: false,
          value: encoder.encode('data: {"phase":"processing","current":3,"total":5,"message":"Processing..."}\n\n'),
        })
        .mockResolvedValueOnce({
          done: false,
          value: encoder.encode('data: {"phase":"done","current":5,"total":5,"message":"Done","result":{"checked":5,"degraded":0,"recovered":1,"errors":[],"warnings":[]}}\n\n'),
        })
        .mockResolvedValueOnce({ done: true, value: undefined }),
    };

    globalThis.fetch = jest.fn<any>().mockResolvedValue({
      ok: true,
      body: { getReader: () => mockReader },
    });

    await act(async () => {
      render(<HealthCheckButton />);
      await new Promise((r) => setTimeout(r, 10));
    });

    const checkBtn = screen.getByText("Check Now");

    await act(async () => {
      fireEvent.click(checkBtn);
      await new Promise((r) => setTimeout(r, 50));
    });

    expect(globalThis.fetch).toHaveBeenCalledWith("/api/health-check/stream", { method: "POST" });
    // After done, we should see the summary
    expect(screen.getByText("Health Check Complete")).toBeInTheDocument();
    expect(screen.getByText("Check completed successfully")).toBeInTheDocument();
  });
});

/* ═══════════════════════════════════════════════════════════════════════
 *  6. BookingForm
 * ═════════════════════════════════════════════════════════════════════ */

describe("BookingForm", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { BookingForm } = require("@/components/bookings/booking-form");

  it("useEffect on state.success → toast.success → covers L50-54", async () => {
    // Override useActionState to return success state to trigger the useEffect
    actionStateReturnOverride = [{ success: true } as any, jest.fn<any>(), false];

    await act(async () => {
      render(<BookingForm mailboxOptions={[]} />);
    });

    await act(async () => {
      await new Promise((r) => setTimeout(r, 10));
    });

    expect(mockToastSuccess).toHaveBeenCalledWith("Booking created and invite sent!");
  });

  it("useEffect on state.success with error → toast.warning → covers L54", async () => {
    actionStateReturnOverride = [{ success: true, error: "Partial failure" } as any, jest.fn<any>(), false];

    await act(async () => {
      render(<BookingForm mailboxOptions={[]} />);
    });

    await act(async () => {
      await new Promise((r) => setTimeout(r, 10));
    });

    expect(mockToastSuccess).toHaveBeenCalledWith("Booking created and invite sent!");
    expect(mockToastWarning).toHaveBeenCalledWith("Partial failure");
  });
});

/* ═══════════════════════════════════════════════════════════════════════
 *  7. MailboxListEmbedded
 * ═════════════════════════════════════════════════════════════════════ */

describe("MailboxListEmbedded", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { MailboxListEmbedded } = require("@/components/mailboxes/mailbox-list-embedded");

  const sampleMailboxes: any[] = [
    {
      id: "mb1",
      emailAddress: "alice@test.com",
      password: null,
      provider: "GOOGLE",
      status: "ACTIVE",
      isAdmin: false,
      domainId: "d1",
      virtualProfileId: "vp1",
      smtpHost: null,
      smtpPort: null,
      smtpUsername: null,
      createdAt: "2025-01-01",
      domain: { id: "d1", name: "test.com" },
      virtualProfile: { id: "vp1", firstName: "Alice", lastName: "Smith", photoUrl: null },
      sequencerMailboxes: [],
    },
    {
      id: "mb2",
      emailAddress: "bob@test.com",
      password: null,
      provider: "GOOGLE",
      status: "ACTIVE",
      isAdmin: false,
      domainId: "d1",
      virtualProfileId: "vp2",
      smtpHost: null,
      smtpPort: null,
      smtpUsername: null,
      createdAt: "2025-01-01",
      domain: { id: "d1", name: "test.com" },
      virtualProfile: { id: "vp2", firstName: "Bob", lastName: "Jones", photoUrl: null },
      sequencerMailboxes: [],
    },
  ];

  it("handleDelete → covers L134-139 deleteMailbox success branch", async () => {
    await act(async () => {
      render(
        <MailboxListEmbedded
          mailboxes={sampleMailboxes}
          customers={[]}
          domains={[]}
          profiles={[]}
        />,
      );
    });

    // Click delete on first mailbox — triggers setDeleteTarget via MailboxTable mock
    const deleteBtn = screen.getByTestId("delete-mb1");
    await act(async () => {
      fireEvent.click(deleteBtn);
    });

    // Confirm delete dialog should be open
    expect(screen.getByTestId("confirm-delete-dialog")).toBeInTheDocument();

    // Click confirm
    const confirmBtn = screen.getByTestId("confirm-delete-btn");
    await act(async () => {
      fireEvent.click(confirmBtn);
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(mockDeleteMailbox).toHaveBeenCalledWith("mb1");
  });

  it("handleBulkStatus → covers L140-143 bulkUpdateMailboxStatusAction success branch", async () => {
    await act(async () => {
      render(
        <MailboxListEmbedded
          mailboxes={sampleMailboxes}
          customers={[]}
          domains={[]}
          profiles={[]}
        />,
      );
    });

    // Select mailboxes via the MailboxTable mock
    const selectBtn1 = screen.getByTestId("select-mb1");
    const selectBtn2 = screen.getByTestId("select-mb2");

    await act(async () => {
      fireEvent.click(selectBtn1);
    });
    await act(async () => {
      fireEvent.click(selectBtn2);
    });

    // Now bulk bar should appear
    const applyBtn = screen.getByTestId("apply-bulk");

    await act(async () => {
      fireEvent.click(applyBtn);
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(mockBulkUpdateStatus).toHaveBeenCalled();
  });
});
