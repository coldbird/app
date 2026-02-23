import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import type { BookingRow } from "@/types";

// ─── Mocks ──────────────────────────────────────────────────────────────────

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

jest.mock("@tabler/icons-react", () => ({
  IconCalendarEvent: () => <svg />,
  IconEdit: () => <svg data-testid="icon-edit" />,
  IconX: () => <svg data-testid="icon-x" />,
  IconExternalLink: () => <svg data-testid="icon-external" />,
}));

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
  Pagination: ({ page }: any) => (
    <div data-testid="pagination">Page {page}</div>
  ),
  ConfirmDeleteDialog: ({ open, onConfirm }: any) =>
    open ? (
      <div data-testid="delete-dialog">
        <button onClick={onConfirm}>Confirm</button>
      </div>
    ) : null,
}));

const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({ execute: mockExecute, isPending: false }),
}));

jest.mock("@/actions/booking.actions", () => ({
  cancelBookingAction: jest.fn<any>(),
  getMailboxOptionsAction: jest
    .fn<any>()
    .mockResolvedValue({ success: true, data: [] }),
}));

jest.mock("@/components/bookings/quick-book-dialog", () => ({
  QuickBookDialog: () => <div data-testid="quick-book" />,
}));
jest.mock("@/components/bookings/edit-booking-dialog", () => ({
  EditBookingDialog: () => <div data-testid="edit-booking" />,
}));

// Mock booking-table-row so BookingListClient gets a stub child,
// but we use jest.requireActual to test the real exports directly.
jest.mock("@/components/bookings/booking-table-row", () => ({
  BookingTableRow: ({ booking }: any) => (
    <tr data-testid="booking-row">
      <td>{booking.subject}</td>
    </tr>
  ),
  BookingStatusBadge: ({ status }: any) => <span>{status}</span>,
  formatBookingDateTime: (iso: string) => iso,
}));

// ─── Real exports via requireActual ─────────────────────────────────────────

const {
  BookingStatusBadge,
  formatBookingDateTime,
  BookingTableRow: RealBookingTableRow,
} = jest.requireActual("@/components/bookings/booking-table-row") as any;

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

// ─── Tests ──────────────────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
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
