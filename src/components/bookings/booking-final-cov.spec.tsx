/**
 * Final coverage gaps for booking components.
 *
 * Targets:
 *  - BookingForm: isEdit path, submit success/failure, toast effects
 *  - BookingListClient: cancelTarget confirm, pagination onPageChange
 *  - EditBookingDialog: rendering, onSuccess callback
 *  - ToEmailsField: addEmail (Enter key, comma key, invalid email, duplicate)
 *  - MeetingDetailsField: subject/message field errors
 */
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, act } from "@testing-library/react";
import React from "react";
import type { BookingRow, MailboxOption } from "@/types";

// ── useActionState capture ────────────────────────────────────
let mockFormState: any = { success: false };
let capturedFormAction: any = null;
let mockIsPending = false;
jest.mock("react", () => {
  const actual = jest.requireActual("react") as typeof React;
  return {
    ...actual,
    useActionState: jest.fn<any>((actionFn: any, init: any) => {
      capturedFormAction = actionFn;
      return [mockFormState, jest.fn<any>(), mockIsPending];
    }),
    useEffect: (fn: any, deps: any) => {
      // Run effect immediately in tests
      fn();
    },
    useState: (actual as any).useState,
    useCallback: (actual as any).useCallback,
  };
});

// ── Navigation ────────────────────────────────────────────────
const mockPush = jest.fn<any>();
const mockRefresh = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
}));

// ── Sonner ────────────────────────────────────────────────────
const mockToast = { success: jest.fn<any>(), error: jest.fn<any>(), warning: jest.fn<any>() };
jest.mock("sonner", () => ({ toast: mockToast }));

// ── UI mocks ──────────────────────────────────────────────────
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...props }: any) => (
    <span data-testid="badge" {...props}>{children}</span>
  ),
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, asChild, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} {...props}>{children}</button>
  ),
}));
jest.mock("@/components/ui/input", () => ({
  Input: (props: any) => <input {...props} />,
}));
jest.mock("@/components/ui/label", () => ({
  Label: ({ children }: any) => <label>{children}</label>,
}));
jest.mock("@/components/ui/textarea", () => ({
  Textarea: (props: any) => <textarea {...props} />,
}));
jest.mock("@/components/ui/checkbox", () => ({
  Checkbox: ({ id, checked, onCheckedChange }: any) => (
    <input
      type="checkbox"
      id={id}
      checked={checked}
      onChange={(e: any) => onCheckedChange(e.target.checked)}
      data-testid="checkbox"
    />
  ),
}));
jest.mock("@/components/ui/calendar", () => ({
  Calendar: () => <div data-testid="calendar" />,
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
    <div role="option" aria-selected={false} onClick={onSelect}>{children}</div>
  ),
  CommandList: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value }: any) => (
    <div data-testid="select" data-value={value}>{children}</div>
  ),
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: ({ placeholder }: any) => <span>{placeholder}</span>,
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
  Dialog: ({ children, open }: any) =>
    open !== false ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: any) => <div data-testid="dialog-content">{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: any) => <div>{children}</div>,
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

// ── Shared ────────────────────────────────────────────────────
jest.mock("@/components/shared", () => ({
  PageHeader: ({ children, title }: any) => (
    <div data-testid="page-header"><h1>{title}</h1>{children}</div>
  ),
  EmptyState: ({ title }: any) => <div data-testid="empty-state"><p>{title}</p></div>,
  Pagination: ({ page, onPageChange }: any) => (
    <div data-testid="pagination">
      <span>Page {page}</span>
      <button onClick={() => onPageChange(page + 1)}>Next</button>
    </div>
  ),
  ConfirmDeleteDialog: ({ open, onConfirm, isPending, confirmLabel }: any) =>
    open ? (
      <div data-testid="cancel-dialog">
        <button onClick={onConfirm}>{confirmLabel ?? "Confirm"}</button>
      </div>
    ) : null,
  SubmitButton: ({ children, isPending, fullWidth }: any) => (
    <button type="submit" disabled={isPending}>{children}</button>
  ),
  FormErrorBanner: ({ state }: any) =>
    state?.error ? <div data-testid="error-banner">{state.error}</div> : null,
  FieldError: ({ errors }: any) =>
    errors?.length ? <span data-testid="field-error">{errors[0]}</span> : null,
}));

// ── Hooks / Libs ──────────────────────────────────────────────
const mockExecute = jest.fn<any>();
let mockUseServerActionOpts: any = {};
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: (opts?: any) => {
    mockUseServerActionOpts = opts;
    return {
      execute: (fn: any) => {
        mockExecute(fn);
        const result = fn();
        if (result && typeof result.then === "function") {
          return result.then((r: any) => {
            if (r?.success) opts?.onSuccess?.(r);
            return r;
          });
        }
        return result;
      },
      isPending: false,
    };
  },
}));
jest.mock("@/lib/utils", () => ({ errorFallback: (e: any, f: string) => e || f, boolText: (c: boolean, t: string, f: string) => c ? t : f, cn: (...args: any[]) => args.filter(Boolean).join(" ") }));
jest.mock("@/lib/validators/booking", () => ({
  BOOKING_DURATIONS: [15, 30, 45, 60],
}));
jest.mock("@/hooks/use-booking-form", () => ({
  getTimezoneList: () => ["America/New_York", "Europe/London", "Asia/Kolkata"],
  useBookingForm: (opts: any) => ({
    isEdit: !!opts?.initialData,
    mailboxId: opts?.initialData?.mailboxId ?? "",
    setMailboxId: jest.fn<any>(),
    mailboxOpen: false,
    setMailboxOpen: jest.fn<any>(),
    toEmails: opts?.initialData?.attendeeEmails ?? [],
    setToEmails: jest.fn<any>(),
    emailInput: "",
    setEmailInput: jest.fn<any>(),
    subject: opts?.initialData?.subject ?? "Auto Subject",
    setSubject: jest.fn<any>(),
    setSubjectManuallyEdited: jest.fn<any>(),
    selectedDate: new Date("2026-03-01"),
    setSelectedDate: jest.fn<any>(),
    hour: "10",
    setHour: jest.fn<any>(),
    minute: "00",
    setMinute: jest.fn<any>(),
    duration: "30",
    setDuration: jest.fn<any>(),
    meetLink: "https://meet.jit.si/test",
    setMeetLink: jest.fn<any>(),
    setMeetLinkManuallyEdited: jest.fn<any>(),
    message: "Hello",
    setMessage: jest.fn<any>(),
    timezone: "America/New_York",
    setTimezone: jest.fn<any>(),
    includeUserAsGuest: false,
    setIncludeUserAsGuest: jest.fn<any>(),
    selectedMailbox: opts?.initialData
      ? { id: opts.initialData.mailboxId, emailAddress: "alice@example.com" }
      : undefined,
    getStartTimeISO: () => "2026-03-01T10:00:00.000Z",
  }),
}));

// ── Actions ───────────────────────────────────────────────────
const mockCreateBookingAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockUpdateBookingAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockCancelBookingAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockGetMailboxOptionsAction = jest.fn<any>().mockResolvedValue({
  success: true,
  data: [{ id: "m1", emailAddress: "alice@example.com" }],
});
jest.mock("@/actions/booking.actions", () => ({
  createBookingAction: (...args: any[]) => mockCreateBookingAction(...args),
  updateBookingAction: (...args: any[]) => mockUpdateBookingAction(...args),
  cancelBookingAction: (...args: any[]) => mockCancelBookingAction(...args),
  getMailboxOptionsAction: (...args: any[]) => mockGetMailboxOptionsAction(...args),
}));

// ── Child component mocks ─────────────────────────────────────
jest.mock("@/components/bookings/quick-book-dialog", () => ({
  QuickBookDialog: () => <div data-testid="quick-book" />,
}));
jest.mock("@/components/bookings/booking-table-row", () => ({
  BookingTableRow: ({ booking, onEdit, onCancel }: any) => (
    <tr data-testid="booking-row">
      <td>{booking.subject}</td>
      <td>
        <button onClick={() => onEdit(booking)}>Edit</button>
        <button onClick={() => onCancel(booking)}>Cancel</button>
      </td>
    </tr>
  ),
}));
jest.mock("@/components/bookings/booking-form-fields", () => ({
  FromEmailField: () => <div data-testid="from-email-field" />,
  ToEmailsField: () => <div data-testid="to-emails-field" />,
  DateTimeField: () => <div data-testid="datetime-field" />,
  TimezoneDurationField: () => <div data-testid="tz-duration-field" />,
  MeetingDetailsField: () => <div data-testid="meeting-details-field" />,
}));

// ── Imports under test (AFTER mocks) ──────────────────────────
import { BookingForm } from "./booking-form";
import { BookingListClient } from "./booking-list-client";
import { EditBookingDialog } from "./edit-booking-dialog";
import { ToEmailsField, MeetingDetailsField } from "./booking-form-fields";

// ── Helpers ───────────────────────────────────────────────────
function makeBooking(overrides: Partial<BookingRow> = {}): BookingRow {
  return {
    id: "bk-1",
    subject: "Demo Call",
    fromEmail: "alice@example.com",
    mailboxId: "mbx-1",
    attendeeEmails: ["bob@example.com"],
    startTime: "2026-03-01T10:00:00Z",
    duration: 30,
    timezone: "America/New_York",
    meetLink: "https://meet.google.com/abc",
    message: null,
    status: "SCHEDULED",
    includeUserAsGuest: false,
    createdAt: "2026-02-20T00:00:00Z",
    cancelledAt: null,
    ...overrides,
  };
}

const mailboxOpts: MailboxOption[] = [
  { id: "mbx-1", emailAddress: "alice@example.com" },
  { id: "mbx-2", emailAddress: "bob@example.com" },
];

// ══════════════════════════════════════════════════════════════
// BookingForm — isEdit path & submit
// ══════════════════════════════════════════════════════════════
describe("BookingForm – isEdit & submit", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFormState = { success: false };
    capturedFormAction = null;
    mockIsPending = false;
  });

  it("shows 'Send Invite' button when creating (no initialData)", () => {
    render(<BookingForm mailboxOptions={mailboxOpts} />);
    expect(screen.getByText("Send Invite")).toBeDefined();
  });

  it("shows 'Update & Resend Invite' button when editing (with initialData)", () => {
    const booking = makeBooking();
    render(<BookingForm mailboxOptions={mailboxOpts} initialData={booking} />);
    expect(screen.getByText("Update & Resend Invite")).toBeDefined();
  });

  it("calls createBookingAction via formAction on create submit", async () => {
    mockCreateBookingAction.mockResolvedValue({ success: true });
    render(<BookingForm mailboxOptions={mailboxOpts} />);

    expect(capturedFormAction).toBeTruthy();
    const fd = new FormData();
    const result = await capturedFormAction({ success: false }, fd);
    expect(result).toEqual({ success: true });
    expect(mockCreateBookingAction).toHaveBeenCalled();
  });

  it("calls updateBookingAction via formAction on edit submit", async () => {
    mockUpdateBookingAction.mockResolvedValue({ success: true });
    const booking = makeBooking();
    render(<BookingForm mailboxOptions={mailboxOpts} initialData={booking} />);

    const fd = new FormData();
    const result = await capturedFormAction({ success: false }, fd);
    expect(result).toEqual({ success: true });
    expect(mockUpdateBookingAction).toHaveBeenCalled();
  });

  it("calls onSuccess callback when submit succeeds", async () => {
    const onSuccess = jest.fn<any>();
    mockCreateBookingAction.mockResolvedValue({ success: true });
    render(<BookingForm mailboxOptions={mailboxOpts} onSuccess={onSuccess} />);

    const fd = new FormData();
    await capturedFormAction({ success: false }, fd);
    expect(onSuccess).toHaveBeenCalled();
  });

  it("does NOT call onSuccess when submit fails", async () => {
    const onSuccess = jest.fn<any>();
    mockCreateBookingAction.mockResolvedValue({ success: false, error: "Fail" });
    render(<BookingForm mailboxOptions={mailboxOpts} onSuccess={onSuccess} />);

    const fd = new FormData();
    await capturedFormAction({ success: false }, fd);
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("shows success toast when state.success is true", () => {
    mockFormState = { success: true };
    render(<BookingForm mailboxOptions={mailboxOpts} />);
    expect(mockToast.success).toHaveBeenCalledWith("Booking created and invite sent!");
  });

  it("shows update toast when isEdit and state.success", () => {
    mockFormState = { success: true };
    const booking = makeBooking();
    render(<BookingForm mailboxOptions={mailboxOpts} initialData={booking} />);
    expect(mockToast.success).toHaveBeenCalledWith("Booking updated and invite sent!");
  });

  it("shows warning toast when success has error warning", () => {
    mockFormState = { success: true, error: "Partial failure" };
    render(<BookingForm mailboxOptions={mailboxOpts} />);
    expect(mockToast.warning).toHaveBeenCalledWith("Partial failure");
  });

  it("renders form field components", () => {
    render(<BookingForm mailboxOptions={mailboxOpts} />);
    expect(screen.getByTestId("from-email-field")).toBeDefined();
    expect(screen.getByTestId("to-emails-field")).toBeDefined();
    expect(screen.getByTestId("datetime-field")).toBeDefined();
    expect(screen.getByTestId("tz-duration-field")).toBeDefined();
    expect(screen.getByTestId("meeting-details-field")).toBeDefined();
  });

  it("shows error banner when state has error and not success", () => {
    mockFormState = { success: false, error: "Server unavailable" };
    render(<BookingForm mailboxOptions={mailboxOpts} />);
    expect(screen.getByTestId("error-banner")).toBeDefined();
  });
});

// ══════════════════════════════════════════════════════════════
// BookingListClient — cancel & pagination
// ══════════════════════════════════════════════════════════════
describe("BookingListClient – cancelTarget & pagination", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("shows cancel dialog when cancel button clicked on a row", () => {
    const booking = makeBooking();
    render(
      <BookingListClient bookings={[booking]} total={1} page={1} pageSize={10} />,
    );
    fireEvent.click(screen.getByText("Cancel"));
    expect(screen.getByTestId("cancel-dialog")).toBeDefined();
  });

  it("calls cancelBookingAction when confirm is clicked", () => {
    const booking = makeBooking();
    render(
      <BookingListClient bookings={[booking]} total={1} page={1} pageSize={10} />,
    );
    fireEvent.click(screen.getByText("Cancel"));
    fireEvent.click(screen.getByText("Cancel Booking"));
    expect(mockExecute).toHaveBeenCalled();
  });

  it("renders pagination when total > pageSize", () => {
    render(
      <BookingListClient
        bookings={[makeBooking()]}
        total={25}
        page={1}
        pageSize={10}
      />,
    );
    expect(screen.getByTestId("pagination")).toBeDefined();
  });

  it("pagination Next button pushes to next page URL", () => {
    render(
      <BookingListClient
        bookings={[makeBooking()]}
        total={25}
        page={1}
        pageSize={10}
      />,
    );
    fireEvent.click(screen.getByText("Next"));
    expect(mockPush).toHaveBeenCalledWith("/dashboard/bookings?page=2");
  });

  it("hides pagination when total fits in one page", () => {
    render(
      <BookingListClient
        bookings={[makeBooking()]}
        total={5}
        page={1}
        pageSize={10}
      />,
    );
    expect(screen.queryByTestId("pagination")).toBeNull();
  });

  it("edit button on row sets editTarget", () => {
    const booking = makeBooking();
    render(
      <BookingListClient bookings={[booking]} total={1} page={1} pageSize={10} />,
    );
    fireEvent.click(screen.getByText("Edit"));
    // EditBookingDialog should be rendered (mocked as stub)
    expect(screen.getByTestId("dialog")).toBeDefined();
  });
});

// ══════════════════════════════════════════════════════════════
// EditBookingDialog
// ══════════════════════════════════════════════════════════════
describe("EditBookingDialog", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFormState = { success: false };
  });

  it("renders dialog title and description when open", () => {
    const booking = makeBooking();
    render(
      <EditBookingDialog
        booking={booking}
        mailboxOptions={mailboxOpts}
        open={true}
        onOpenChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Edit Booking")).toBeDefined();
    expect(screen.getByText(/Update the meeting details/)).toBeDefined();
  });

  it("does not render when open is false", () => {
    const booking = makeBooking();
    render(
      <EditBookingDialog
        booking={booking}
        mailboxOptions={mailboxOpts}
        open={false}
        onOpenChange={jest.fn<any>()}
      />,
    );
    expect(screen.queryByText("Edit Booking")).toBeNull();
  });

  it("renders BookingForm with initialData", () => {
    const booking = makeBooking();
    render(
      <EditBookingDialog
        booking={booking}
        mailboxOptions={mailboxOpts}
        open={true}
        onOpenChange={jest.fn<any>()}
      />,
    );
    // BookingForm with initialData shows Update button
    expect(screen.getByText("Update & Resend Invite")).toBeDefined();
  });
});

// ══════════════════════════════════════════════════════════════
// ToEmailsField — addEmail (real component, not mocked)
// ══════════════════════════════════════════════════════════════
describe("ToEmailsField – addEmail validation", () => {
  // Need to use the REAL component, not the mock.
  // We imported it before mocking booking-form-fields, so the mock
  // applies to BookingForm only. Direct import uses requireActual.
  const RealToEmailsField = jest.requireActual<any>("@/components/bookings/booking-form-fields").ToEmailsField;

  beforeEach(() => { jest.clearAllMocks(); });

  it("renders existing email badges", () => {
    render(
      <RealToEmailsField
        toEmails={["a@b.com", "c@d.com"]}
        emailInput=""
        onToEmailsChange={jest.fn<any>()}
        onEmailInputChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("a@b.com")).toBeDefined();
    expect(screen.getByText("c@d.com")).toBeDefined();
  });

  it("calls addEmail on Enter key with valid email", () => {
    const onEmailsChange = jest.fn<any>();
    const onInputChange = jest.fn<any>();
    render(
      <RealToEmailsField
        toEmails={[]}
        emailInput="test@example.com"
        onToEmailsChange={onEmailsChange}
        onEmailInputChange={onInputChange}
      />,
    );
    const input = screen.getByPlaceholderText("Enter email and press Enter");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onEmailsChange).toHaveBeenCalledWith(["test@example.com"]);
    expect(onInputChange).toHaveBeenCalledWith("");
  });

  it("calls addEmail on comma key", () => {
    const onEmailsChange = jest.fn<any>();
    const onInputChange = jest.fn<any>();
    render(
      <RealToEmailsField
        toEmails={[]}
        emailInput="x@y.com"
        onToEmailsChange={onEmailsChange}
        onEmailInputChange={onInputChange}
      />,
    );
    const input = screen.getByPlaceholderText("Enter email and press Enter");
    fireEvent.keyDown(input, { key: "," });
    expect(onEmailsChange).toHaveBeenCalledWith(["x@y.com"]);
  });

  it("shows error toast for invalid email on Enter", () => {
    render(
      <RealToEmailsField
        toEmails={[]}
        emailInput="not-an-email"
        onToEmailsChange={jest.fn<any>()}
        onEmailInputChange={jest.fn<any>()}
      />,
    );
    const input = screen.getByPlaceholderText("Enter email and press Enter");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(mockToast.error).toHaveBeenCalledWith("Please enter a valid email address.");
  });

  it("shows error toast for duplicate email", () => {
    render(
      <RealToEmailsField
        toEmails={["dup@example.com"]}
        emailInput="dup@example.com"
        onToEmailsChange={jest.fn<any>()}
        onEmailInputChange={jest.fn<any>()}
      />,
    );
    const input = screen.getByPlaceholderText("Enter email and press Enter");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(mockToast.error).toHaveBeenCalledWith("Email already added.");
  });

  it("does nothing when email input is empty", () => {
    const onEmailsChange = jest.fn<any>();
    render(
      <RealToEmailsField
        toEmails={[]}
        emailInput=""
        onToEmailsChange={onEmailsChange}
        onEmailInputChange={jest.fn<any>()}
      />,
    );
    const input = screen.getByPlaceholderText("Enter email and press Enter");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onEmailsChange).not.toHaveBeenCalled();
  });

  it("removes an email when X button is clicked", () => {
    const onEmailsChange = jest.fn<any>();
    render(
      <RealToEmailsField
        toEmails={["a@b.com", "c@d.com"]}
        emailInput=""
        onToEmailsChange={onEmailsChange}
        onEmailInputChange={jest.fn<any>()}
      />,
    );
    // Click the first X button
    const xButtons = screen.getAllByTestId("icon-IconX");
    fireEvent.click(xButtons[0].closest("button")!);
    expect(onEmailsChange).toHaveBeenCalledWith(["c@d.com"]);
  });

  it("renders field errors when provided", () => {
    render(
      <RealToEmailsField
        toEmails={[]}
        emailInput=""
        onToEmailsChange={jest.fn<any>()}
        onEmailInputChange={jest.fn<any>()}
        fieldErrors={["At least one email required"]}
      />,
    );
    expect(screen.getByText("At least one email required")).toBeDefined();
  });
});

// ══════════════════════════════════════════════════════════════
// MeetingDetailsField — subject/message errors
// ══════════════════════════════════════════════════════════════
describe("MeetingDetailsField – field errors", () => {
  const RealMeetingDetailsField = jest.requireActual<any>(
    "@/components/bookings/booking-form-fields",
  ).MeetingDetailsField;

  const baseProps = {
    meetLink: "https://meet.jit.si/test",
    subject: "Test Meeting",
    message: "Hello!",
    includeUserAsGuest: false,
    onMeetLinkChange: jest.fn<any>(),
    onMeetLinkManualEdit: jest.fn<any>(),
    onSubjectChange: jest.fn<any>(),
    onSubjectManualEdit: jest.fn<any>(),
    onMessageChange: jest.fn<any>(),
    onIncludeGuestChange: jest.fn<any>(),
  };

  beforeEach(() => { jest.clearAllMocks(); });

  it("displays subject field errors", () => {
    render(
      <RealMeetingDetailsField {...baseProps} subjectErrors={["Subject too long"]} />,
    );
    expect(screen.getByText("Subject too long")).toBeDefined();
  });

  it("displays message field errors", () => {
    render(
      <RealMeetingDetailsField {...baseProps} messageErrors={["Message is invalid"]} />,
    );
    expect(screen.getByText("Message is invalid")).toBeDefined();
  });

  it("displays meet link field errors", () => {
    render(
      <RealMeetingDetailsField {...baseProps} meetLinkErrors={["URL required"]} />,
    );
    expect(screen.getByText("URL required")).toBeDefined();
  });

  it("calls onMeetLinkChange and onMeetLinkManualEdit on input change", () => {
    render(<RealMeetingDetailsField {...baseProps} />);
    const meetInput = screen.getByDisplayValue("https://meet.jit.si/test");
    fireEvent.change(meetInput, { target: { value: "https://new.link" } });
    expect(baseProps.onMeetLinkChange).toHaveBeenCalledWith("https://new.link");
    expect(baseProps.onMeetLinkManualEdit).toHaveBeenCalled();
  });

  it("calls onSubjectChange and onSubjectManualEdit on input change", () => {
    render(<RealMeetingDetailsField {...baseProps} />);
    const subjectInput = screen.getByDisplayValue("Test Meeting");
    fireEvent.change(subjectInput, { target: { value: "New Subject" } });
    expect(baseProps.onSubjectChange).toHaveBeenCalledWith("New Subject");
    expect(baseProps.onSubjectManualEdit).toHaveBeenCalled();
  });

  it("calls onMessageChange on textarea change", () => {
    render(<RealMeetingDetailsField {...baseProps} />);
    const textarea = screen.getByDisplayValue("Hello!");
    fireEvent.change(textarea, { target: { value: "New message" } });
    expect(baseProps.onMessageChange).toHaveBeenCalledWith("New message");
  });

  it("calls onIncludeGuestChange when checkbox toggled", () => {
    render(<RealMeetingDetailsField {...baseProps} includeUserAsGuest={false} />);
    const cb = screen.getByTestId("checkbox") as HTMLInputElement;
    // Our mock Checkbox fires onCheckedChange(e.target.checked)
    fireEvent.click(cb);
    // The real component passes (checked === true) to onIncludeGuestChange
    expect(baseProps.onIncludeGuestChange).toHaveBeenCalledWith(true);
  });
});
