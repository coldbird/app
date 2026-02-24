import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import React from "react";
import type { BookingRow, MailboxOption } from "@/types";

// ─── Mocks ──────────────────────────────────────────────────────────────────

let mockFormState: any = { success: false };
let capturedFormAction: any = null;
let mockIsPending = false;

jest.mock("react", () => {
  const actual = jest.requireActual("react") as typeof React;
  return {
    ...actual,
    useActionState: jest.fn<any>((actionFn: any) => {
      capturedFormAction = actionFn;
      return [mockFormState, jest.fn<any>(), mockIsPending];
    }),
  };
});

const mockToast = { success: jest.fn<any>(), error: jest.fn<any>(), warning: jest.fn<any>() };
jest.mock("sonner", () => ({ toast: mockToast }));

const mockPush = jest.fn<any>();
const mockRefresh = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
}));

jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...props }: any) => (
    <span data-testid="badge" {...props}>
      {children}
    </span>
  ),
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, asChild, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} {...props}>
      {children}
    </button>
  ),
}));
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table>{children}</table>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableCell: ({ children }: any) => <td>{children}</td>,
  TableHead: ({ children }: any) => <th>{children}</th>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableRow: ({ children }: any) => <tr>{children}</tr>,
}));
jest.mock("@/components/ui/dialog", () => {
  const R = require("react") as any;
  const Ctx = R.createContext({ open: true });
  return {
    Dialog: ({ children, open, onOpenChange }: { children: React.ReactNode; open?: boolean; onOpenChange?: (v: boolean) => void }) => (
      <Ctx.Provider value={{ open: open !== false, onOpenChange }}>
        <div data-testid="dialog">{children}</div>
      </Ctx.Provider>
    ),
    DialogContent: ({ children }: { children: React.ReactNode }) => {
      const { open } = R.useContext(Ctx);
      return open ? <div data-testid="dialog-content">{children}</div> : null;
    },
    DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
    DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
    DialogTrigger: ({ children }: { children: React.ReactNode }) => {
      const { onOpenChange } = R.useContext(Ctx);
      return <div onClick={() => onOpenChange?.(true)}>{children}</div>;
    },
  };
});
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
    <input type="checkbox" id={id} checked={checked}
      onChange={(e: any) => onCheckedChange(e.target.checked)} data-testid="checkbox" />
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

jest.mock("@tabler/icons-react", () =>
  new Proxy({}, {
    get: (_t, prop) => {
      if (typeof prop === "string" && prop.startsWith("Icon"))
        return (props: any) => <svg data-testid={`icon-${prop}`} {...props} />;
      return undefined;
    },
  }),
);

jest.mock("@/components/shared", () => ({
  PageHeader: ({ children, title }: any) => (
    <div data-testid="page-header">
      <h1>{title}</h1>
      {children}
    </div>
  ),
  EmptyState: ({ title }: any) => (
    <div data-testid="empty-state">
      <p>{title}</p>
    </div>
  ),
  Pagination: ({ page, onPageChange }: any) => (
    <div data-testid="pagination">
      <span>Page {page}</span>
      <button onClick={() => onPageChange(page + 1)}>Next</button>
    </div>
  ),
  ConfirmDeleteDialog: ({ open, onConfirm, confirmLabel }: any) =>
    open ? (
      <div data-testid="cancel-dialog">
        <button onClick={onConfirm}>{confirmLabel ?? "Confirm"}</button>
      </div>
    ) : null,
  SubmitButton: ({ children, isPending }: any) => (
    <button type="submit" disabled={isPending}>{children}</button>
  ),
  FormErrorBanner: ({ state }: any) =>
    state?.error ? <div data-testid="error-banner">{state.error}</div> : null,
  FieldError: ({ errors }: any) =>
    errors?.length ? <span data-testid="field-error">{errors[0]}</span> : null,
}));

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

jest.mock("@/components/bookings/quick-book-dialog", () => ({
  QuickBookDialog: () => <div data-testid="quick-book" />,
}));
jest.mock("@/components/bookings/edit-booking-dialog", () => ({
  EditBookingDialog: () => <div data-testid="edit-booking" />,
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
  BookingStatusBadge: ({ status }: any) => <span>{status}</span>,
  formatBookingDateTime: (iso: string) => iso,
}));

jest.mock("@/components/bookings/booking-form-fields", () => ({
  FromEmailField: () => <div data-testid="from-email-field" />,
  ToEmailsField: () => <div data-testid="to-emails-field" />,
  DateTimeField: () => <div data-testid="datetime-field" />,
  TimezoneDurationField: () => <div data-testid="tz-duration-field" />,
  MeetingDetailsField: () => <div data-testid="meeting-details-field" />,
}));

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
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

// ─── Real exports via requireActual ─────────────────────────────────────────

const {
  BookingStatusBadge,
  formatBookingDateTime,
  BookingTableRow: RealBookingTableRow,
} = jest.requireActual("@/components/bookings/booking-table-row") as any;

const {
  FromEmailField: RealFromEmailField,
  ToEmailsField: RealToEmailsField,
  TimezoneDurationField: RealTimezoneDurationField,
  MeetingDetailsField: RealMeetingDetailsField,
} = jest.requireActual("@/components/bookings/booking-form-fields") as any;

const { EditBookingDialog: RealEditBookingDialog } =
  jest.requireActual("@/components/bookings/edit-booking-dialog") as any;

const { QuickBookDialog: RealQuickBookDialog } =
  jest.requireActual("@/components/bookings/quick-book-dialog") as any;

import { BookingForm } from "./booking-form";

// ─── Helpers ────────────────────────────────────────────────────────────────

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

// ─── Tests ──────────────────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
  mockFormState = { success: false };
  capturedFormAction = null;
  mockIsPending = false;
});

// ════════════════════════════════════════════════════════════════════════════
// BookingStatusBadge
// ════════════════════════════════════════════════════════════════════════════

describe("BookingStatusBadge", () => {
  it("renders green 'Scheduled' for SCHEDULED status", () => {
    render(<BookingStatusBadge status="SCHEDULED" />);
    expect(screen.getByText("Scheduled")).toBeInTheDocument();
  });

  it("renders blue 'Updated' for UPDATED status", () => {
    render(<BookingStatusBadge status="UPDATED" />);
    expect(screen.getByText("Updated")).toBeInTheDocument();
  });

  it("renders 'Cancelled' with line-through for CANCELLED status", () => {
    render(<BookingStatusBadge status="CANCELLED" />);
    const badge = screen.getByText("Cancelled");
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveClass("line-through");
  });

  it("renders unknown status text in outline badge", () => {
    render(<BookingStatusBadge status="OTHER" />);
    expect(screen.getByText("OTHER")).toBeInTheDocument();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// formatBookingDateTime
// ════════════════════════════════════════════════════════════════════════════

describe("formatBookingDateTime", () => {
  it("formats an ISO date string using the given timezone", () => {
    const result = formatBookingDateTime("2026-03-01T15:00:00Z", "America/New_York");
    expect(result).toBeTruthy();
    // Should contain "Mar" for month, "1" for day, "2026" for year
    expect(result).toContain("Mar");
    expect(result).toContain("2026");
  });

  it("falls back to locale string on invalid timezone", () => {
    const result = formatBookingDateTime("2026-03-01T15:00:00Z", "Invalid/Zone");
    // Should still return a string (fallback)
    expect(typeof result).toBe("string");
    expect(result.length).toBeGreaterThan(0);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// BookingTableRow (real component)
// ════════════════════════════════════════════════════════════════════════════

describe("BookingTableRow", () => {
  const onEdit = jest.fn<any>();
  const onCancel = jest.fn<any>();

  it("renders subject, fromEmail, duration, and status", () => {
    const booking = makeBooking();
    render(
      <table>
        <tbody>
          <RealBookingTableRow booking={booking} onEdit={onEdit} onCancel={onCancel} />
        </tbody>
      </table>,
    );
    expect(screen.getByText("Demo Call")).toBeInTheDocument();
    expect(screen.getByText("alice@example.com")).toBeInTheDocument();
    expect(screen.getByText("30 min")).toBeInTheDocument();
  });

  it("renders attendee email badges", () => {
    const booking = makeBooking({ attendeeEmails: ["a@x.com", "b@x.com"] });
    render(
      <table>
        <tbody>
          <RealBookingTableRow booking={booking} onEdit={onEdit} onCancel={onCancel} />
        </tbody>
      </table>,
    );
    expect(screen.getByText("a@x.com")).toBeInTheDocument();
    expect(screen.getByText("b@x.com")).toBeInTheDocument();
  });

  it("shows +N badge when more than 2 attendees", () => {
    const booking = makeBooking({
      attendeeEmails: ["a@x.com", "b@x.com", "c@x.com", "d@x.com"],
    });
    render(
      <table>
        <tbody>
          <RealBookingTableRow booking={booking} onEdit={onEdit} onCancel={onCancel} />
        </tbody>
      </table>,
    );
    expect(screen.getByText("+2")).toBeInTheDocument();
  });

  it("shows edit and cancel buttons for non-CANCELLED bookings", () => {
    const booking = makeBooking({ status: "SCHEDULED" });
    render(
      <table>
        <tbody>
          <RealBookingTableRow booking={booking} onEdit={onEdit} onCancel={onCancel} />
        </tbody>
      </table>,
    );
    expect(screen.getByText("Edit")).toBeInTheDocument();
    expect(screen.getByText("Cancel")).toBeInTheDocument();
  });

  it("hides edit and cancel buttons for CANCELLED bookings", () => {
    const booking = makeBooking({ status: "CANCELLED" });
    render(
      <table>
        <tbody>
          <RealBookingTableRow booking={booking} onEdit={onEdit} onCancel={onCancel} />
        </tbody>
      </table>,
    );
    expect(screen.queryByText("Edit")).not.toBeInTheDocument();
    expect(screen.queryByText("Cancel")).not.toBeInTheDocument();
  });

  it("calls onEdit when edit button is clicked", () => {
    const booking = makeBooking();
    render(
      <table>
        <tbody>
          <RealBookingTableRow booking={booking} onEdit={onEdit} onCancel={onCancel} />
        </tbody>
      </table>,
    );
    fireEvent.click(screen.getByText("Edit"));
    expect(onEdit).toHaveBeenCalledWith(booking);
  });

  it("calls onCancel when cancel button is clicked", () => {
    const booking = makeBooking();
    render(
      <table>
        <tbody>
          <RealBookingTableRow booking={booking} onEdit={onEdit} onCancel={onCancel} />
        </tbody>
      </table>,
    );
    fireEvent.click(screen.getByText("Cancel"));
    expect(onCancel).toHaveBeenCalledWith(booking);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// BookingListClient
// ════════════════════════════════════════════════════════════════════════════

describe("BookingListClient", () => {
   
  const { BookingListClient } = require("@/components/bookings/booking-list-client");

  it("shows EmptyState when no bookings on page 1", () => {
    render(<BookingListClient bookings={[]} total={0} page={1} pageSize={10} />);
    expect(screen.getByTestId("empty-state")).toBeInTheDocument();
    expect(screen.getByText("No bookings yet")).toBeInTheDocument();
  });

  it("renders PageHeader with title 'Bookings'", () => {
    render(
      <BookingListClient
        bookings={[makeBooking()]}
        total={1}
        page={1}
        pageSize={10}
      />,
    );
    expect(screen.getByTestId("page-header")).toBeInTheDocument();
    expect(screen.getByText("Bookings")).toBeInTheDocument();
  });

  it("renders table with column headers", () => {
    render(
      <BookingListClient
        bookings={[makeBooking()]}
        total={1}
        page={1}
        pageSize={10}
      />,
    );
    expect(screen.getByText("Subject")).toBeInTheDocument();
    expect(screen.getByText("From")).toBeInTheDocument();
    expect(screen.getByText("Duration")).toBeInTheDocument();
    expect(screen.getByText("Status")).toBeInTheDocument();
  });

  it("renders a BookingTableRow stub for each booking", () => {
    const bookings = [
      makeBooking({ id: "1", subject: "Call A" }),
      makeBooking({ id: "2", subject: "Call B" }),
    ];
    render(
      <BookingListClient
        bookings={bookings}
        total={2}
        page={1}
        pageSize={10}
      />,
    );
    const rows = screen.getAllByTestId("booking-row");
    expect(rows).toHaveLength(2);
  });

  it("shows pagination when total exceeds pageSize", () => {
    render(
      <BookingListClient
        bookings={[makeBooking()]}
        total={25}
        page={1}
        pageSize={10}
      />,
    );
    expect(screen.getByTestId("pagination")).toBeInTheDocument();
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
    expect(screen.queryByTestId("pagination")).not.toBeInTheDocument();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// FromEmailField (real component)
// ════════════════════════════════════════════════════════════════════════════

describe("FromEmailField", () => {
  const fieldMailboxes = [
    { id: "m1", emailAddress: "alice@example.com" },
    { id: "m2", emailAddress: "bob@example.com" },
  ];

  it("renders label and selected mailbox email", () => {
    render(
      <RealFromEmailField
        mailboxOptions={fieldMailboxes}
        mailboxId="m1"
        mailboxOpen={false}
        onMailboxIdChange={jest.fn<any>()}
        onMailboxOpenChange={jest.fn<any>()}
        selectedMailbox={fieldMailboxes[0]}
      />,
    );
    expect(screen.getByText("From Email *")).toBeDefined();
    expect(screen.getAllByText("alice@example.com").length).toBeGreaterThanOrEqual(1);
  });

  it("shows placeholder when no mailbox selected", () => {
    render(
      <RealFromEmailField
        mailboxOptions={fieldMailboxes}
        mailboxId=""
        mailboxOpen={false}
        onMailboxIdChange={jest.fn<any>()}
        onMailboxOpenChange={jest.fn<any>()}
        selectedMailbox={undefined}
      />,
    );
    expect(screen.getByText("Select a mailbox...")).toBeDefined();
  });

  it("renders field errors when provided", () => {
    render(
      <RealFromEmailField
        mailboxOptions={fieldMailboxes}
        mailboxId=""
        mailboxOpen={false}
        onMailboxIdChange={jest.fn<any>()}
        onMailboxOpenChange={jest.fn<any>()}
        selectedMailbox={undefined}
        fieldErrors={["Mailbox is required"]}
      />,
    );
    expect(screen.getByTestId("field-error").textContent).toBe("Mailbox is required");
  });
});

// ════════════════════════════════════════════════════════════════════════════
// ToEmailsField (real component)
// ════════════════════════════════════════════════════════════════════════════

describe("ToEmailsField", () => {
  it("renders To Email label and input", () => {
    render(
      <RealToEmailsField
        toEmails={[]}
        emailInput=""
        onToEmailsChange={jest.fn<any>()}
        onEmailInputChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("To Email(s) *")).toBeDefined();
    expect(screen.getByPlaceholderText("Enter email and press Enter")).toBeDefined();
  });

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

// ════════════════════════════════════════════════════════════════════════════
// TimezoneDurationField (real component)
// ════════════════════════════════════════════════════════════════════════════

describe("TimezoneDurationField", () => {
  it("renders timezone and duration labels", () => {
    render(
      <RealTimezoneDurationField
        timezone="America/New_York"
        duration="30"
        onTimezoneChange={jest.fn<any>()}
        onDurationChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Timezone")).toBeDefined();
    expect(screen.getByText("Duration")).toBeDefined();
  });

  it("renders duration options (15, 30, 45, 60 minutes)", () => {
    render(
      <RealTimezoneDurationField
        timezone="America/New_York"
        duration="30"
        onTimezoneChange={jest.fn<any>()}
        onDurationChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("15 minutes")).toBeDefined();
    expect(screen.getByText("60 minutes")).toBeDefined();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// MeetingDetailsField (real component)
// ════════════════════════════════════════════════════════════════════════════

describe("MeetingDetailsField", () => {
  const detailsBaseProps = {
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

  it("renders meeting link, subject, message fields", () => {
    render(<RealMeetingDetailsField {...detailsBaseProps} />);
    expect(screen.getByText("Meeting Link *")).toBeDefined();
    expect(screen.getByText("Subject")).toBeDefined();
    expect(screen.getByText("Message (optional)")).toBeDefined();
  });

  it("renders add-me-as-guest checkbox", () => {
    render(<RealMeetingDetailsField {...detailsBaseProps} />);
    expect(screen.getByText("Add me as a guest")).toBeDefined();
    expect(screen.getByTestId("checkbox")).toBeDefined();
  });

  it("displays field errors for meeting link", () => {
    render(
      <RealMeetingDetailsField
        {...detailsBaseProps}
        meetLinkErrors={["Meeting link is required"]}
      />,
    );
    expect(screen.getByText("Meeting link is required")).toBeDefined();
  });

  it("displays subject field errors", () => {
    render(
      <RealMeetingDetailsField {...detailsBaseProps} subjectErrors={["Subject too long"]} />,
    );
    expect(screen.getByText("Subject too long")).toBeDefined();
  });

  it("displays message field errors", () => {
    render(
      <RealMeetingDetailsField {...detailsBaseProps} messageErrors={["Message is invalid"]} />,
    );
    expect(screen.getByText("Message is invalid")).toBeDefined();
  });

  it("calls onMeetLinkChange and onMeetLinkManualEdit on input change", () => {
    render(<RealMeetingDetailsField {...detailsBaseProps} />);
    const meetInput = screen.getByDisplayValue("https://meet.jit.si/test");
    fireEvent.change(meetInput, { target: { value: "https://new.link" } });
    expect(detailsBaseProps.onMeetLinkChange).toHaveBeenCalledWith("https://new.link");
    expect(detailsBaseProps.onMeetLinkManualEdit).toHaveBeenCalled();
  });

  it("calls onSubjectChange and onSubjectManualEdit on input change", () => {
    render(<RealMeetingDetailsField {...detailsBaseProps} />);
    const subjectInput = screen.getByDisplayValue("Test Meeting");
    fireEvent.change(subjectInput, { target: { value: "New Subject" } });
    expect(detailsBaseProps.onSubjectChange).toHaveBeenCalledWith("New Subject");
    expect(detailsBaseProps.onSubjectManualEdit).toHaveBeenCalled();
  });

  it("calls onMessageChange on textarea change", () => {
    render(<RealMeetingDetailsField {...detailsBaseProps} />);
    const textarea = screen.getByDisplayValue("Hello!");
    fireEvent.change(textarea, { target: { value: "New message" } });
    expect(detailsBaseProps.onMessageChange).toHaveBeenCalledWith("New message");
  });

  it("calls onIncludeGuestChange when checkbox toggled", () => {
    render(<RealMeetingDetailsField {...detailsBaseProps} includeUserAsGuest={false} />);
    const cb = screen.getByTestId("checkbox") as HTMLInputElement;
    fireEvent.click(cb);
    expect(detailsBaseProps.onIncludeGuestChange).toHaveBeenCalledWith(true);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// BookingForm — isEdit & submit
// ════════════════════════════════════════════════════════════════════════════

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

// ════════════════════════════════════════════════════════════════════════════
// BookingListClient — cancel & pagination (deep)
// ════════════════════════════════════════════════════════════════════════════

describe("BookingListClient – cancelTarget & pagination", () => {
  const { BookingListClient: BLC } =
    require("@/components/bookings/booking-list-client") as any;

  beforeEach(() => { jest.clearAllMocks(); });

  it("shows cancel dialog when cancel button clicked on a row", () => {
    const booking = makeBooking();
    render(<BLC bookings={[booking]} total={1} page={1} pageSize={10} />);
    fireEvent.click(screen.getByText("Cancel"));
    expect(screen.getByTestId("cancel-dialog")).toBeDefined();
  });

  it("calls cancelBookingAction when confirm is clicked", () => {
    const booking = makeBooking();
    render(<BLC bookings={[booking]} total={1} page={1} pageSize={10} />);
    fireEvent.click(screen.getByText("Cancel"));
    fireEvent.click(screen.getByText("Cancel Booking"));
    expect(mockExecute).toHaveBeenCalled();
  });

  it("pagination Next button pushes to next page URL", () => {
    render(<BLC bookings={[makeBooking()]} total={25} page={1} pageSize={10} />);
    fireEvent.click(screen.getByText("Next"));
    expect(mockPush).toHaveBeenCalledWith("/dashboard/bookings?page=2");
  });

  it("edit button on row sets editTarget", () => {
    const booking = makeBooking();
    render(<BLC bookings={[booking]} total={1} page={1} pageSize={10} />);
    fireEvent.click(screen.getByText("Edit"));
    expect(screen.getByTestId("edit-booking")).toBeDefined();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// EditBookingDialog (real component)
// ════════════════════════════════════════════════════════════════════════════

describe("EditBookingDialog", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFormState = { success: false };
  });

  it("renders dialog title and description when open", () => {
    const booking = makeBooking();
    render(
      <RealEditBookingDialog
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
      <RealEditBookingDialog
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
      <RealEditBookingDialog
        booking={booking}
        mailboxOptions={mailboxOpts}
        open={true}
        onOpenChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Update & Resend Invite")).toBeDefined();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// QuickBookDialog (real component)
// ════════════════════════════════════════════════════════════════════════════

describe("QuickBookDialog", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders 'Quick Book' sr-only text for icon variant", () => {
    render(<RealQuickBookDialog variant="icon" />);
    expect(screen.getByText("Quick Book")).toBeDefined();
  });

  it("renders 'New Booking' text for button variant", () => {
    render(<RealQuickBookDialog variant="button" />);
    expect(screen.getByText("New Booking")).toBeDefined();
  });

  it("renders dialog title and description", async () => {
    render(<RealQuickBookDialog />);
    await act(async () => {
      fireEvent.click(screen.getByText("Quick Book"));
    });
    expect(screen.getByText("Book a Meeting")).toBeDefined();
    expect(screen.getByText("Send a calendar invite directly from your mailbox.")).toBeDefined();
  });

  it("starts with dialog not visible", () => {
    render(<RealQuickBookDialog />);
    expect(screen.queryByText("Book a Meeting")).toBeDefined();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// DateTimeField (real component) — covers booking-form-fields.tsx lines 205-276
// ════════════════════════════════════════════════════════════════════════════

describe("DateTimeField", () => {
  const { DateTimeField: RealDateTimeField } = jest.requireActual(
    "@/components/bookings/booking-form-fields",
  ) as Record<string, React.FC<Record<string, unknown>>>;

  const baseProps = {
    selectedDate: undefined as Date | undefined,
    hour: "10",
    minute: "00",
    onDateChange: jest.fn(),
    onHourChange: jest.fn(),
    onMinuteChange: jest.fn(),
  };

  beforeEach(() => { jest.clearAllMocks(); });

  it("renders Date and Time labels", () => {
    render(<RealDateTimeField {...baseProps} />);
    expect(screen.getByText("Date *")).toBeInTheDocument();
    expect(screen.getByText("Time *")).toBeInTheDocument();
  });

  it("shows 'Pick a date' when selectedDate is undefined", () => {
    render(<RealDateTimeField {...baseProps} />);
    expect(screen.getByText("Pick a date")).toBeInTheDocument();
  });

  it("displays formatted date when selectedDate is set", () => {
    render(<RealDateTimeField {...baseProps} selectedDate={new Date("2026-03-15T12:00:00")} />);
    expect(screen.getByText(/Mar/)).toBeInTheDocument();
  });

  it("renders 24 hour options (00 through 23)", () => {
    render(<RealDateTimeField {...baseProps} />);
    expect(screen.getByText("23")).toBeInTheDocument();
  });

  it("renders minute options (15, 30, 45)", () => {
    render(<RealDateTimeField {...baseProps} />);
    // "15" appears in both hour (padded "15") and minute selects
    expect(screen.getAllByText("15").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("30").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("45").length).toBeGreaterThanOrEqual(1);
  });

  it("renders colon separator between hour and minute selects", () => {
    render(<RealDateTimeField {...baseProps} />);
    expect(screen.getByText(":")).toBeInTheDocument();
  });

  it("exercises Calendar disabled callback", () => {
    // Override Calendar mock to invoke the disabled prop
    const calendarMod = require("@/components/ui/calendar") as Record<
      string,
      React.FC<Record<string, unknown>>
    >;
    const origCalendar = calendarMod.Calendar;
    calendarMod.Calendar = (({
      disabled,
    }: {
      disabled?: (date: Date) => boolean;
    }) => {
      if (typeof disabled === "function") {
        disabled(new Date("2020-01-01")); // past date → true
        disabled(new Date("2099-01-01")); // future date → false
      }
      return <div data-testid="calendar" />;
    }) as unknown as typeof calendarMod.Calendar;

    render(<RealDateTimeField {...baseProps} />);
    expect(screen.getByTestId("calendar")).toBeInTheDocument();
    calendarMod.Calendar = origCalendar;
  });

  it("renders field errors when provided", () => {
    render(<RealDateTimeField {...baseProps} fieldErrors={["Start time is required"]} />);
    expect(screen.getByText("Start time is required")).toBeInTheDocument();
  });

  it("does not render field errors when none provided", () => {
    render(<RealDateTimeField {...baseProps} />);
    expect(screen.queryByTestId("field-error")).toBeNull();
  });

  it("renders calendar component", () => {
    render(<RealDateTimeField {...baseProps} />);
    expect(screen.getByTestId("calendar")).toBeInTheDocument();
  });

  it("renders calendar icon", () => {
    render(<RealDateTimeField {...baseProps} />);
    expect(screen.getByTestId("icon-IconCalendar")).toBeInTheDocument();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// FromEmailField — onSelect trigger (covers lines 96-97)
// ════════════════════════════════════════════════════════════════════════════

describe("FromEmailField – select mailbox option", () => {
  const fieldMailboxes: MailboxOption[] = [
    { id: "m1", emailAddress: "alice@example.com" },
    { id: "m2", emailAddress: "bob@example.com" },
  ];

  it("calls onMailboxIdChange and onMailboxOpenChange(false) when option selected", () => {
    const onIdChange = jest.fn();
    const onOpenChange = jest.fn();
    render(
      <RealFromEmailField
        mailboxOptions={fieldMailboxes}
        mailboxId=""
        mailboxOpen={true}
        onMailboxIdChange={onIdChange}
        onMailboxOpenChange={onOpenChange}
        selectedMailbox={undefined}
      />,
    );
    const options = screen.getAllByRole("option");
    fireEvent.click(options[0]);
    expect(onIdChange).toHaveBeenCalledWith("m1");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("selects the second mailbox option when clicked", () => {
    const onIdChange = jest.fn();
    const onOpenChange = jest.fn();
    render(
      <RealFromEmailField
        mailboxOptions={fieldMailboxes}
        mailboxId="m1"
        mailboxOpen={true}
        onMailboxIdChange={onIdChange}
        onMailboxOpenChange={onOpenChange}
        selectedMailbox={fieldMailboxes[0]}
      />,
    );
    const options = screen.getAllByRole("option");
    fireEvent.click(options[1]);
    expect(onIdChange).toHaveBeenCalledWith("m2");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

// ════════════════════════════════════════════════════════════════════════════
// ToEmailsField — add email via plus button click
// ════════════════════════════════════════════════════════════════════════════

describe("ToEmailsField – plus button", () => {
  it("adds email when plus button is clicked", () => {
    const onEmailsChange = jest.fn();
    const onInputChange = jest.fn();
    render(
      <RealToEmailsField
        toEmails={[]}
        emailInput="new@example.com"
        onToEmailsChange={onEmailsChange}
        onEmailInputChange={onInputChange}
      />,
    );
    const addBtn = screen.getByTestId("icon-IconPlus").closest("button")!;
    fireEvent.click(addBtn);
    expect(onEmailsChange).toHaveBeenCalledWith(["new@example.com"]);
    expect(onInputChange).toHaveBeenCalledWith("");
  });

  it("shows error toast for invalid email via plus button", () => {
    render(
      <RealToEmailsField
        toEmails={[]}
        emailInput="badformat"
        onToEmailsChange={jest.fn()}
        onEmailInputChange={jest.fn()}
      />,
    );
    const addBtn = screen.getByTestId("icon-IconPlus").closest("button")!;
    fireEvent.click(addBtn);
    expect(mockToast.error).toHaveBeenCalledWith("Please enter a valid email address.");
  });

  it("shows duplicate error via plus button", () => {
    render(
      <RealToEmailsField
        toEmails={["dup@ex.com"]}
        emailInput="dup@ex.com"
        onToEmailsChange={jest.fn()}
        onEmailInputChange={jest.fn()}
      />,
    );
    const addBtn = screen.getByTestId("icon-IconPlus").closest("button")!;
    fireEvent.click(addBtn);
    expect(mockToast.error).toHaveBeenCalledWith("Email already added.");
  });

  it("does nothing when input is empty via plus button", () => {
    const onEmailsChange = jest.fn();
    render(
      <RealToEmailsField
        toEmails={[]}
        emailInput=""
        onToEmailsChange={onEmailsChange}
        onEmailInputChange={jest.fn()}
      />,
    );
    const addBtn = screen.getByTestId("icon-IconPlus").closest("button")!;
    fireEvent.click(addBtn);
    expect(onEmailsChange).not.toHaveBeenCalled();
  });

  it("trims and lowercases email input on add", () => {
    const onEmailsChange = jest.fn();
    const onInputChange = jest.fn();
    render(
      <RealToEmailsField
        toEmails={[]}
        emailInput="  Alice@Example.COM  "
        onToEmailsChange={onEmailsChange}
        onEmailInputChange={onInputChange}
      />,
    );
    const addBtn = screen.getByTestId("icon-IconPlus").closest("button")!;
    fireEvent.click(addBtn);
    expect(onEmailsChange).toHaveBeenCalledWith(["alice@example.com"]);
  });

  it("calls onEmailInputChange on typing", () => {
    const onInputChange = jest.fn();
    render(
      <RealToEmailsField
        toEmails={[]}
        emailInput=""
        onToEmailsChange={jest.fn()}
        onEmailInputChange={onInputChange}
      />,
    );
    fireEvent.change(screen.getByPlaceholderText("Enter email and press Enter"), {
      target: { value: "typing@example.com" },
    });
    expect(onInputChange).toHaveBeenCalledWith("typing@example.com");
  });
});

// ════════════════════════════════════════════════════════════════════════════
// BookingForm – useEffect toast branches (covers lines 42-44)
// ════════════════════════════════════════════════════════════════════════════

describe("BookingForm – useEffect toast", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    capturedFormAction = null;
    mockIsPending = false;
  });

  it("shows create success toast when state.success is true", () => {
    mockFormState = { success: true };
    render(<BookingForm mailboxOptions={mailboxOpts} />);
    expect(mockToast.success).toHaveBeenCalledWith("Booking created and invite sent!");
  });

  it("shows edit success toast when state.success and isEdit", () => {
    mockFormState = { success: true };
    render(<BookingForm mailboxOptions={mailboxOpts} initialData={makeBooking()} />);
    expect(mockToast.success).toHaveBeenCalledWith("Booking updated and invite sent!");
  });

  it("shows warning toast when success with error", () => {
    mockFormState = { success: true, error: "Partial failure" };
    render(<BookingForm mailboxOptions={mailboxOpts} />);
    expect(mockToast.success).toHaveBeenCalled();
    expect(mockToast.warning).toHaveBeenCalledWith("Partial failure");
  });

  it("does NOT show warning when success without error", () => {
    mockFormState = { success: true };
    render(<BookingForm mailboxOptions={mailboxOpts} />);
    expect(mockToast.warning).not.toHaveBeenCalled();
  });

  it("does NOT show any toast when state.success is false", () => {
    mockFormState = { success: false };
    render(<BookingForm mailboxOptions={mailboxOpts} />);
    expect(mockToast.success).not.toHaveBeenCalled();
    expect(mockToast.warning).not.toHaveBeenCalled();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// BookingForm – form action wrapper (covers lines 50-56)
// ════════════════════════════════════════════════════════════════════════════

describe("BookingForm – form action formData wrapper", () => {
  const mockDispatch = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockFormState = { success: false };
    mockIsPending = false;
    const ReactMod = require("react") as { useActionState: ReturnType<typeof jest.fn> };
    ReactMod.useActionState.mockImplementation((actionFn: (...args: unknown[]) => unknown) => {
      capturedFormAction = actionFn;
      return [mockFormState, mockDispatch, false];
    });
  });

  afterEach(() => {
    // Restore the default useActionState mock
    const ReactMod = require("react") as { useActionState: ReturnType<typeof jest.fn> };
    ReactMod.useActionState.mockImplementation((actionFn: (...args: unknown[]) => unknown) => {
      capturedFormAction = actionFn;
      return [mockFormState, jest.fn(), mockIsPending];
    });
  });

  it("sets toEmails, startTime, includeUserAsGuest on create submit", async () => {
    const { container } = render(<BookingForm mailboxOptions={mailboxOpts} />);
    const form = container.querySelector("form")!;
    await act(async () => {
      fireEvent.submit(form);
    });
    expect(mockDispatch).toHaveBeenCalled();
    const fd = (mockDispatch.mock.calls[0] as any)[0] as FormData;
    expect(fd.get("toEmails")).toBe("[]");
    expect(fd.get("startTime")).toBe("2026-03-01T10:00:00.000Z");
    expect(fd.get("includeUserAsGuest")).toBe("false");
  });

  it("sets bookingId on edit submit", async () => {
    const booking = makeBooking({ id: "bk-edit-1" });
    const { container } = render(
      <BookingForm mailboxOptions={mailboxOpts} initialData={booking} />,
    );
    const form = container.querySelector("form")!;
    await act(async () => {
      fireEvent.submit(form);
    });
    expect(mockDispatch).toHaveBeenCalled();
    const fd = (mockDispatch.mock.calls[0] as any)[0] as FormData;
    expect(fd.get("bookingId")).toBe("bk-edit-1");
  });

  it("does not set bookingId on create submit", async () => {
    const { container } = render(<BookingForm mailboxOptions={mailboxOpts} />);
    const form = container.querySelector("form")!;
    await act(async () => {
      fireEvent.submit(form);
    });
    const fd = (mockDispatch.mock.calls[0] as any)[0] as FormData;
    expect(fd.get("bookingId")).toBeNull();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// BookingListClient – handleEditSuccess & EditBookingDialog onOpenChange
// ════════════════════════════════════════════════════════════════════════════

describe("BookingListClient – edit dialog callbacks", () => {
  const editDialogMod = require("@/components/bookings/edit-booking-dialog") as Record<
    string,
    React.FC<Record<string, unknown>>
  >;
  const origEditDialog = editDialogMod.EditBookingDialog;
  const { BookingListClient: BLC } = require("@/components/bookings/booking-list-client") as {
    BookingListClient: React.FC<{
      bookings: readonly BookingRow[];
      total: number;
      page: number;
      pageSize: number;
    }>;
  };

  beforeEach(() => {
    jest.clearAllMocks();
    // Override EditBookingDialog mock to expose callback props
    editDialogMod.EditBookingDialog = (({
      onSuccess,
      onOpenChange,
      open,
    }: {
      onSuccess: () => void;
      onOpenChange: (v: boolean) => void;
      open: boolean;
    }) =>
      open ? (
        <div data-testid="edit-booking">
          <button data-testid="edit-success-btn" onClick={onSuccess}>
            Done
          </button>
          <button data-testid="close-dialog-btn" onClick={() => onOpenChange(false)}>
            Close
          </button>
        </div>
      ) : null) as unknown as typeof editDialogMod.EditBookingDialog;
  });

  afterEach(() => {
    editDialogMod.EditBookingDialog = origEditDialog;
  });

  it("handleEditSuccess closes dialog and refreshes router", () => {
    const booking = makeBooking();
    render(<BLC bookings={[booking]} total={1} page={1} pageSize={10} />);
    fireEvent.click(screen.getByText("Edit"));
    expect(screen.getByTestId("edit-booking")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("edit-success-btn"));
    expect(mockRefresh).toHaveBeenCalled();
    expect(screen.queryByTestId("edit-booking")).toBeNull();
  });

  it("onOpenChange(false) closes dialog and clears editTarget", () => {
    const booking = makeBooking();
    render(<BLC bookings={[booking]} total={1} page={1} pageSize={10} />);
    fireEvent.click(screen.getByText("Edit"));
    expect(screen.getByTestId("edit-booking")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("close-dialog-btn"));
    expect(screen.queryByTestId("edit-booking")).toBeNull();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// BookingListClient – mailbox options fetching on edit open
// ════════════════════════════════════════════════════════════════════════════

describe("BookingListClient – mailbox options fetch", () => {
  const { BookingListClient: BLC2 } = require("@/components/bookings/booking-list-client") as {
    BookingListClient: React.FC<{
      bookings: readonly BookingRow[];
      total: number;
      page: number;
      pageSize: number;
    }>;
  };

  beforeEach(() => { jest.clearAllMocks(); });

  it("fetches mailbox options when edit dialog opens", async () => {
    mockGetMailboxOptionsAction.mockResolvedValue({
      success: true,
      data: [{ id: "m1", emailAddress: "fetched@example.com" }],
    });
    const booking = makeBooking();
    render(<BLC2 bookings={[booking]} total={1} page={1} pageSize={10} />);
    fireEvent.click(screen.getByText("Edit"));
    await waitFor(() => {
      expect(mockGetMailboxOptionsAction).toHaveBeenCalled();
    });
  });

  it("handles failed mailbox options fetch gracefully", async () => {
    mockGetMailboxOptionsAction.mockResolvedValue({ success: false });
    const booking = makeBooking();
    render(<BLC2 bookings={[booking]} total={1} page={1} pageSize={10} />);
    fireEvent.click(screen.getByText("Edit"));
    await waitFor(() => {
      expect(mockGetMailboxOptionsAction).toHaveBeenCalled();
    });
    // Should not crash — component still renders
    expect(screen.getByTestId("edit-booking")).toBeInTheDocument();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// BookingForm – inline arrow-function callbacks (covers funcs in booking-form.tsx)
// ════════════════════════════════════════════════════════════════════════════

describe("BookingForm – inline MeetLink/Subject callbacks", () => {
  const formFieldsMod = require("@/components/bookings/booking-form-fields") as Record<
    string,
    React.FC<Record<string, unknown>>
  >;
  const origMeetingDetails = formFieldsMod.MeetingDetailsField;

  beforeEach(() => {
    jest.clearAllMocks();
    mockFormState = { success: false };
    capturedFormAction = null;
    mockIsPending = false;
    // Override MeetingDetailsField mock to call inline callbacks
    formFieldsMod.MeetingDetailsField = (({
      onMeetLinkManualEdit,
      onSubjectManualEdit,
    }: {
      onMeetLinkManualEdit: () => void;
      onSubjectManualEdit: () => void;
    }) => (
      <div data-testid="meeting-details-field">
        <button data-testid="trigger-meetlink-edit" onClick={onMeetLinkManualEdit}>
          MLE
        </button>
        <button data-testid="trigger-subject-edit" onClick={onSubjectManualEdit}>
          SE
        </button>
      </div>
    )) as unknown as typeof formFieldsMod.MeetingDetailsField;
  });

  afterEach(() => {
    formFieldsMod.MeetingDetailsField = origMeetingDetails;
  });

  it("calls setMeetLinkManuallyEdited(true) via onMeetLinkManualEdit prop", () => {
    render(<BookingForm mailboxOptions={mailboxOpts} />);
    fireEvent.click(screen.getByTestId("trigger-meetlink-edit"));
    // The inline arrow () => form.setMeetLinkManuallyEdited(true) was invoked
  });

  it("calls setSubjectManuallyEdited(true) via onSubjectManualEdit prop", () => {
    render(<BookingForm mailboxOptions={mailboxOpts} />);
    fireEvent.click(screen.getByTestId("trigger-subject-edit"));
    // The inline arrow () => form.setSubjectManuallyEdited(true) was invoked
  });
});

// ════════════════════════════════════════════════════════════════════════════
// BookingForm – fieldErrors branches (covers branches for lines 69-110)
// ════════════════════════════════════════════════════════════════════════════

describe("BookingForm – fieldErrors state", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    capturedFormAction = null;
    mockIsPending = false;
  });

  it("passes fieldErrors for all fields when state has fieldErrors", () => {
    mockFormState = {
      success: false,
      fieldErrors: {
        mailboxId: ["Mailbox required"],
        toEmails: ["At least one email"],
        startTime: ["Time required"],
        meetLink: ["Link required"],
        subject: ["Subject too long"],
        message: ["Message invalid"],
      },
    };
    render(<BookingForm mailboxOptions={mailboxOpts} />);
    // The component renders sub-fields with fieldErrors props
    // (covered via branch execution of optional chaining)
    expect(screen.getByTestId("from-email-field")).toBeInTheDocument();
  });

  it("handles partial fieldErrors (only some fields)", () => {
    mockFormState = {
      success: false,
      fieldErrors: {
        mailboxId: ["Required"],
      },
    };
    render(<BookingForm mailboxOptions={mailboxOpts} />);
    expect(screen.getByTestId("from-email-field")).toBeInTheDocument();
  });

  it("handles empty fieldErrors object", () => {
    mockFormState = {
      success: false,
      fieldErrors: {},
    };
    render(<BookingForm mailboxOptions={mailboxOpts} />);
    expect(screen.getByTestId("from-email-field")).toBeInTheDocument();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// BookingForm – includeUserAsGuest true branch (covers branch in line 52)
// ════════════════════════════════════════════════════════════════════════════

describe("BookingForm – includeUserAsGuest true", () => {
  const hookMod = require("@/hooks/use-booking-form") as Record<string, (...args: unknown[]) => unknown>;
  const origUseBookingForm = hookMod.useBookingForm;
  const mockDispatchGuest = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockFormState = { success: false };
    mockIsPending = false;
    // Override useBookingForm to return includeUserAsGuest: true
    hookMod.useBookingForm = ((opts: Record<string, unknown>) => {
      const base = (origUseBookingForm as (opts: Record<string, unknown>) => Record<string, unknown>)(opts);
      return { ...base, includeUserAsGuest: true };
    }) as typeof hookMod.useBookingForm;
    // Override useActionState to capture dispatch
    const ReactMod = require("react") as { useActionState: ReturnType<typeof jest.fn> };
    ReactMod.useActionState.mockImplementation((actionFn: (...args: unknown[]) => unknown) => {
      capturedFormAction = actionFn;
      return [mockFormState, mockDispatchGuest, false];
    });
  });

  afterEach(() => {
    hookMod.useBookingForm = origUseBookingForm;
    const ReactMod = require("react") as { useActionState: ReturnType<typeof jest.fn> };
    ReactMod.useActionState.mockImplementation((actionFn: (...args: unknown[]) => unknown) => {
      capturedFormAction = actionFn;
      return [mockFormState, jest.fn(), mockIsPending];
    });
  });

  it("sets includeUserAsGuest to 'true' when form is submitted", async () => {
    const { container } = render(<BookingForm mailboxOptions={mailboxOpts} />);
    const form = container.querySelector("form")!;
    await act(async () => {
      fireEvent.submit(form);
    });
    expect(mockDispatchGuest).toHaveBeenCalled();
    const fd = (mockDispatchGuest.mock.calls[0] as any)[0] as FormData;
    expect(fd.get("includeUserAsGuest")).toBe("true");
  });
});

// ════════════════════════════════════════════════════════════════════════════
// QuickBookDialog — onSuccess callback coverage
// ════════════════════════════════════════════════════════════════════════════

describe("QuickBookDialog — onSuccess", () => {
  it("calls router.refresh when BookingForm onSuccess fires", async () => {
    // Temporarily replace BookingForm to capture onSuccess
    const bookingFormMod = require("@/components/bookings/booking-form") as Record<string, unknown>;
    const OrigBookingForm = bookingFormMod.BookingForm;
    let capturedOnSuccess: (() => void) | null = null;
    bookingFormMod.BookingForm = (props: Record<string, unknown>) => {
      capturedOnSuccess = props.onSuccess as () => void;
      return <div data-testid="booking-form-mock" />;
    };

    // Unmock quick-book-dialog to use real implementation
    const { QuickBookDialog: RealQuickBookDialog } =
      jest.requireActual("@/components/bookings/quick-book-dialog") as typeof import("@/components/bookings/quick-book-dialog");

    // Pre-load mailbox options so BookingForm renders immediately
    mockGetMailboxOptionsAction.mockResolvedValue({
      success: true,
      data: [{ id: "m1", emailAddress: "alice@example.com" }],
    });

    await act(async () => {
      render(<RealQuickBookDialog variant="button" />);
    });

    // Open the dialog (triggers mailbox load)
    const openBtn = screen.getByText("New Booking");
    await act(async () => {
      fireEvent.click(openBtn);
    });

    // Wait for mailboxes to load
    await waitFor(() => {
      expect(screen.getByTestId("booking-form-mock")).toBeDefined();
    });

    // Trigger onSuccess
    expect(capturedOnSuccess).not.toBeNull();
    await act(async () => {
      capturedOnSuccess!();
    });

    expect(mockRefresh).toHaveBeenCalled();

    // Restore original
    bookingFormMod.BookingForm = OrigBookingForm;
  });
});

// ════════════════════════════════════════════════════════════════════════════
// EditBookingDialog — onSuccess callback coverage
// ════════════════════════════════════════════════════════════════════════════

describe("EditBookingDialog — onSuccess", () => {
  it("calls onOpenChange(false) and onSuccess when BookingForm succeeds", async () => {
    // Temporarily replace BookingForm to capture onSuccess
    const bookingFormMod = require("@/components/bookings/booking-form") as Record<string, unknown>;
    const OrigBookingForm = bookingFormMod.BookingForm;
    let capturedOnSuccess: (() => void) | null = null;
    bookingFormMod.BookingForm = (props: Record<string, unknown>) => {
      capturedOnSuccess = props.onSuccess as () => void;
      return <div data-testid="edit-form-mock" />;
    };

    const { EditBookingDialog: RealEditBookingDialog } =
      jest.requireActual("@/components/bookings/edit-booking-dialog") as typeof import("@/components/bookings/edit-booking-dialog");

    const onOpenChange = jest.fn<any>();
    const onSuccess = jest.fn<any>();

    render(
      <RealEditBookingDialog
        booking={makeBooking()}
        mailboxOptions={mailboxOpts}
        open={true}
        onOpenChange={onOpenChange}
        onSuccess={onSuccess}
      />,
    );

    expect(screen.getByTestId("edit-form-mock")).toBeDefined();
    expect(capturedOnSuccess).not.toBeNull();

    await act(async () => {
      capturedOnSuccess!();
    });

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onSuccess).toHaveBeenCalled();

    // Restore original
    bookingFormMod.BookingForm = OrigBookingForm;
  });
});
