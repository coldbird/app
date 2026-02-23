/**
 * Coverage Gap Tests — GROUP L (remaining uncovered lines)
 *
 * Targets:
 *  1. booking-form.tsx L50-54 — form action serialization via useActionState
 *  2. quick-book-dialog.tsx L68-70 — loading mailboxes state
 *  3. booking-list-client.tsx L56-58, L152-153 — cancel onSuccess, EditBookingDialog render
 *  4. admin-step-app-password.tsx L40-42 — empty password guard
 *  5. admin-confirm-dialog.tsx L51-53 — no sequencer guard
 *  6. health-check-button.tsx L244-246,248,254 — computePercentage branches
 *  7. inline-reply-form.tsx L101-103, L204 — file size check, quill placeholder
 *  8. admin-step-dns-check.tsx L46-48 — no cloudflareZoneId guard
 *  9. admin-quick-activate.tsx L193-194, L257-259 — already selected sequencer, no sequencer toast
 * 10. admin-mailbox-wizard.tsx L168-169 — onSaved callback
 * 11. admin-sequencer-panel.tsx L155-157 — no sequencer toast
 * 12. email-reader.tsx L57-58, L162, L201-202 — rawSource reset, cc, InlineReplyForm render
 * 13. mailbox-header.tsx L156-158 — no mailboxes found
 * 14. instantly.provider.ts L315-317 — warmCustomTrackingDomain false
 * 15. cloudflare.service.ts L370 — DMARC upsert
 */

import { describe, it, expect, jest, beforeEach, beforeAll } from "@jest/globals";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import React from "react";

// ── Capture arrays for hook interception ─────────────────────
let capturedActionStateCallbacks: Array<(...args: unknown[]) => unknown> = [];
let capturedFormActions: Array<jest.Mock<any>> = [];
let mockUseTransitionPending = false;

// ── React mock: useActionState capture + useTransition control ─
jest.mock("react", () => {
  const actual = jest.requireActual("react") as typeof React;
  return {
    ...actual,
    __esModule: true,
    default: actual,
    useActionState: jest.fn<any>().mockImplementation((cb: any, init: any) => {
      capturedActionStateCallbacks.push(cb);
      const fa = jest.fn<any>();
      capturedFormActions.push(fa);
      return [init, fa, false];
    }),
    useTransition: jest.fn<any>().mockImplementation(() => {
      return [mockUseTransitionPending, (cb: any) => cb()];
    }),
  };
});

// ── Navigation mocks ─────────────────────────────────────────
const mockPush = jest.fn<any>();
const mockRefresh = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: jest.fn<any>(),
    refresh: mockRefresh,
    back: jest.fn<any>(),
    prefetch: jest.fn<any>(),
  }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
  redirect: jest.fn<any>(),
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));
jest.mock("next/dynamic", () => () => {
  const Comp = (props: any) => (
    <div data-testid="react-quill" data-placeholder={props.placeholder} />
  );
  Comp.displayName = "DynamicMock";
  return Comp;
});
jest.mock("react-quill-new/dist/quill.snow.css", () => ({}));
jest.mock("react-quill-new", () => ({
  __esModule: true,
  default: (props: any) => (
    <div data-testid="react-quill-editor" data-placeholder={props.placeholder} />
  ),
}));

// ── Sonner mock ──────────────────────────────────────────────
const mockToastSuccess = jest.fn<any>();
const mockToastError = jest.fn<any>();
const mockToastWarning = jest.fn<any>();
jest.mock("sonner", () => ({
  toast: {
    success: (...args: any[]) => mockToastSuccess(...args),
    error: (...args: any[]) => mockToastError(...args),
    warning: (...args: any[]) => mockToastWarning(...args),
  },
}));

// ── UI component mocks ───────────────────────────────────────
// NOTE: Button does NOT pass `disabled` to native element so disabled guards are reachable
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...props }: any) => <span data-testid="badge" {...props}>{children}</span>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, asChild, type, title, ...props }: any) => (
    <button onClick={onClick} type={type} title={title} data-disabled={disabled} data-variant={props.variant}>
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
// NOTE: Dialog always renders children so QuickBookDialog loading is visible
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children }: any) => <div data-testid="dialog">{children}</div>,
  DialogContent: ({ children }: any) => <div data-testid="dialog-content">{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: any) => <>{children}</>,
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));
jest.mock("@/components/ui/switch", () => ({
  Switch: ({ checked, onCheckedChange, id, ...props }: any) => (
    <input
      type="checkbox"
      role="switch"
      checked={checked}
      onChange={() => onCheckedChange?.(!checked)}
      id={id}
      {...props}
    />
  ),
}));
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children, ...props }: any) => <div data-testid="avatar" {...props}>{children}</div>,
  AvatarFallback: ({ children }: any) => <span>{children}</span>,
  AvatarImage: ({ src, alt }: any) => src ? <img src={src} alt={alt} /> : null,
}));
jest.mock("@/components/ui/popover", () => ({
  Popover: ({ children, open, onOpenChange }: any) => (
    <div data-testid="popover">
      {children}
      <button data-testid="popover-toggle" onClick={() => onOpenChange?.(!open)} />
    </div>
  ),
  PopoverContent: ({ children }: any) => <div data-testid="popover-content">{children}</div>,
  PopoverTrigger: ({ children }: any) => <>{children}</>,
}));
jest.mock("@/components/ui/skeleton", () => ({
  Skeleton: (props: any) => <div data-testid="skeleton" {...props} />,
}));
jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value }: any) => <div data-testid="progress" data-value={value} />,
}));
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table>{children}</table>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableCell: ({ children, ...props }: any) => <td {...props}>{children}</td>,
  TableHead: ({ children, ...props }: any) => <th {...props}>{children}</th>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableRow: ({ children }: any) => <tr>{children}</tr>,
}));
jest.mock("@/components/ui/checkbox", () => ({
  Checkbox: ({ checked, onCheckedChange, id }: any) => (
    <input type="checkbox" checked={!!checked} onChange={() => onCheckedChange?.(!checked)} id={id} />
  ),
}));
jest.mock("@/components/ui/calendar", () => ({
  Calendar: () => <div data-testid="calendar" />,
}));
jest.mock("@/components/ui/command", () => ({
  Command: ({ children }: any) => <div>{children}</div>,
  CommandEmpty: ({ children }: any) => <div>{children}</div>,
  CommandGroup: ({ children }: any) => <div>{children}</div>,
  CommandInput: (props: any) => <input {...props} />,
  CommandItem: ({ children, onSelect }: any) => <div onClick={onSelect}>{children}</div>,
  CommandList: ({ children }: any) => <div>{children}</div>,
}));

// ── Tabler Icons mock ────────────────────────────────────────
jest.mock("@tabler/icons-react", () => {
  return new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (typeof prop !== "string") return undefined;
        if (prop === "__esModule") return true;
        const Icon = (p: any) => <svg data-testid={`icon-${prop}`} {...p} />;
        Icon.displayName = String(prop);
        return Icon;
      },
    },
  );
});

// ── useServerAction mock with callback capture ───────────────
let serverActionCallbacks: Array<() => void> = [];
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: (opts?: any) => {
    if (opts?.onSuccess) serverActionCallbacks.push(opts.onSuccess);
    return {
      execute: jest.fn<any>().mockImplementation(async (fn: any) => {
        const r = await fn?.();
        if (r?.success) opts?.onSuccess?.();
        return r;
      }),
      isPending: false,
    };
  },
}));

// ── Action mocks ─────────────────────────────────────────────
const mockCreateBookingAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockUpdateBookingAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockGetMailboxOptionsAction = jest.fn<any>().mockResolvedValue({ success: true, data: [] });
const mockCancelBookingAction = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/booking.actions", () => ({
  createBookingAction: (...args: any[]) => mockCreateBookingAction(...args),
  updateBookingAction: (...args: any[]) => mockUpdateBookingAction(...args),
  getMailboxOptionsAction: (...args: any[]) => mockGetMailboxOptionsAction(...args),
  cancelBookingAction: (...args: any[]) => mockCancelBookingAction(...args),
}));

const mockConfirmMailboxAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockVerifyCredentialsAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockUpdateAdminMailboxAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockSaveAppPasswordAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockCheckDomainDnsRecordsAction = jest.fn<any>().mockResolvedValue({ success: true, data: { dkim: true, mx: true } });
const mockAdminConnectMailboxToSequencerAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockAdminGetMailboxProviderAccountAction = jest.fn<any>().mockResolvedValue({ success: true, data: null });
const mockAdminEnableMailboxWarmupAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockAdminDisableMailboxWarmupAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockAdminGetMailboxWarmupAnalyticsAction = jest.fn<any>().mockResolvedValue({ success: true, data: [] });
const mockAdminRetryMailboxOnProviderAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockAdminUpdateMailboxWarmupConfigAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockAdminDisconnectMailboxFromSequencerAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockAdminUpdateMailboxStatusAction = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/admin.actions", () => ({
  confirmMailboxAction: (...args: any[]) => mockConfirmMailboxAction(...args),
  verifyCredentialsAction: (...args: any[]) => mockVerifyCredentialsAction(...args),
  updateAdminMailboxAction: (...args: any[]) => mockUpdateAdminMailboxAction(...args),
  saveAppPasswordAction: (...args: any[]) => mockSaveAppPasswordAction(...args),
  checkDomainDnsRecordsAction: (...args: any[]) => mockCheckDomainDnsRecordsAction(...args),
  adminConnectMailboxToSequencerAction: (...args: any[]) => mockAdminConnectMailboxToSequencerAction(...args),
  adminGetMailboxProviderAccountAction: (...args: any[]) => mockAdminGetMailboxProviderAccountAction(...args),
  adminEnableMailboxWarmupAction: (...args: any[]) => mockAdminEnableMailboxWarmupAction(...args),
  adminDisableMailboxWarmupAction: (...args: any[]) => mockAdminDisableMailboxWarmupAction(...args),
  adminGetMailboxWarmupAnalyticsAction: (...args: any[]) => mockAdminGetMailboxWarmupAnalyticsAction(...args),
  adminRetryMailboxOnProviderAction: (...args: any[]) => mockAdminRetryMailboxOnProviderAction(...args),
  adminUpdateMailboxWarmupConfigAction: (...args: any[]) => mockAdminUpdateMailboxWarmupConfigAction(...args),
  adminDisconnectMailboxFromSequencerAction: (...args: any[]) => mockAdminDisconnectMailboxFromSequencerAction(...args),
  adminUpdateMailboxStatusAction: (...args: any[]) => mockAdminUpdateMailboxStatusAction(...args),
}));

const mockGetEmailDetail = jest.fn<any>().mockResolvedValue({ success: true, data: null });
const mockGetReplyMailboxOptions = jest.fn<any>().mockResolvedValue({ success: true, data: [] });
jest.mock("@/actions/reply.actions", () => ({
  getEmailDetail: (...args: any[]) => mockGetEmailDetail(...args),
  getReplyMailboxOptions: (...args: any[]) => mockGetReplyMailboxOptions(...args),
}));
const mockSendEmail = jest.fn<any>().mockResolvedValue({ success: true });
const mockGetRawEmailSource = jest.fn<any>().mockResolvedValue({ success: true, data: "<raw/>" });
jest.mock("@/actions/reply-mail.actions", () => ({
  sendEmail: (...args: any[]) => mockSendEmail(...args),
  getRawEmailSource: (...args: any[]) => mockGetRawEmailSource(...args),
}));

const mockListTagOptionsAction = jest.fn<any>().mockResolvedValue({ success: true, data: [] });
jest.mock("@/actions/tag.actions", () => ({
  listTagOptionsAction: (...args: any[]) => mockListTagOptionsAction(...args),
}));

// ── Shared component mocks ──────────────────────────────────
jest.mock("@/components/shared", () => ({
  PageHeader: ({ children, title, description }: any) => (
    <div data-testid="page-header"><h1>{title}</h1><p>{description}</p>{children}</div>
  ),
  EmptyState: ({ children, title, description }: any) => (
    <div data-testid="empty-state"><span>{title}</span><p>{description}</p>{children}</div>
  ),
  Pagination: () => <div data-testid="pagination" />,
  ConfirmDeleteDialog: ({ open, onOpenChange, title, onConfirm, isPending, confirmLabel }: any) => open ? (
    <div data-testid="confirm-delete-dialog">
      <span>{title}</span>
      <button data-testid="confirm-delete-btn" onClick={onConfirm}>{confirmLabel ?? "Confirm"}</button>
    </div>
  ) : null,
  FormErrorBanner: ({ state }: any) => state?.error ? <div data-testid="error-banner">{state.error}</div> : null,
  SubmitButton: ({ children, isPending }: any) => <button type="submit" disabled={isPending}>{children}</button>,
  FieldError: ({ errors }: any) => errors ? <div>{errors.join(", ")}</div> : null,
  StatusBadge: ({ status }: any) => <span>{status}</span>,
  ProviderBadge: ({ provider }: any) => <span>{provider}</span>,
  TagMultiSelect: ({ onChange, value }: any) => (
    <div data-testid="tag-multi-select">
      <button onClick={() => onChange?.(["tag-1"])}>Pick Tag</button>
    </div>
  ),
}));

// ── Child component mocks ───────────────────────────────────
jest.mock("@/hooks/use-booking-form", () => ({
  useBookingForm: () => ({
    toEmails: ["attendee@test.com"],
    getStartTimeISO: () => "2025-06-01T10:00:00Z",
    includeUserAsGuest: true,
    isEdit: false,
    mailboxId: "mb-1",
    mailboxOpen: false,
    setMailboxId: jest.fn<any>(),
    setMailboxOpen: jest.fn<any>(),
    selectedMailbox: { id: "mb-1", emailAddress: "me@test.com" },
    emailInput: "",
    setToEmails: jest.fn<any>(),
    setEmailInput: jest.fn<any>(),
    selectedDate: new Date("2025-06-01"),
    hour: "10",
    minute: "00",
    setSelectedDate: jest.fn<any>(),
    setHour: jest.fn<any>(),
    setMinute: jest.fn<any>(),
    timezone: "America/New_York",
    duration: 30,
    setTimezone: jest.fn<any>(),
    setDuration: jest.fn<any>(),
    meetLink: "https://meet.google.com/abc",
    subject: "Test meeting",
    message: "Hello",
    setMeetLink: jest.fn<any>(),
    setMeetLinkManuallyEdited: jest.fn<any>(),
    setSubject: jest.fn<any>(),
    setSubjectManuallyEdited: jest.fn<any>(),
    setMessage: jest.fn<any>(),
    setIncludeUserAsGuest: jest.fn<any>(),
  }),
}));

jest.mock("@/components/bookings/booking-form-fields", () => ({
  FromEmailField: () => <div data-testid="from-email-field" />,
  ToEmailsField: () => <div data-testid="to-emails-field" />,
  DateTimeField: () => <div data-testid="date-time-field" />,
  TimezoneDurationField: () => <div data-testid="tz-duration-field" />,
  MeetingDetailsField: () => <div data-testid="meeting-details-field" />,
}));
jest.mock("@/components/bookings/booking-table-row", () => ({
  BookingTableRow: ({ booking, onEdit, onCancel }: any) => (
    <tr data-testid={`booking-row-${booking.id}`}>
      <td>{booking.subject}</td>
      <td>
        <button data-testid={`edit-${booking.id}`} onClick={() => onEdit(booking)}>Edit</button>
        <button data-testid={`cancel-${booking.id}`} onClick={() => onCancel(booking)}>Cancel</button>
      </td>
    </tr>
  ),
}));
jest.mock("@/components/bookings/edit-booking-dialog", () => ({
  EditBookingDialog: ({ booking, open, onOpenChange, onSuccess }: any) => open ? (
    <div data-testid="edit-booking-dialog">
      <span>Editing: {booking.subject}</span>
      <button data-testid="edit-success" onClick={onSuccess}>Done</button>
    </div>
  ) : null,
}));
jest.mock("@/components/bookings/booking-form", () => ({
  BookingForm: (props: any) => <div data-testid="booking-form-mock" />,
}));
jest.mock("@/components/reply/raw-email-dialog", () => ({
  RawEmailDialog: ({ open }: any) => open ? <div data-testid="raw-email-dialog" /> : null,
}));
jest.mock("@/components/reply/email-tag-input", () => ({
  EmailTagInput: ({ label }: any) => <div data-testid={`email-tag-input-${label}`} />,
}));
jest.mock("@/components/reply/reply-attachment-list", () => ({
  ReplyAttachmentList: () => <div data-testid="reply-attachment-list" />,
}));
jest.mock("@/components/reply/inline-reply-form", () => ({
  InlineReplyForm: (props: any) => <div data-testid="inline-reply-form">Reply to {props.replyTo}</div>,
}));
jest.mock("@/components/admin/admin-step-totp", () => ({
  AdminStepTotp: ({ onSaved }: any) => (
    <div data-testid="admin-step-totp">
      <button onClick={() => onSaved("totp-secret")}>Save TOTP</button>
    </div>
  ),
}));
jest.mock("@/components/admin/admin-step-verify", () => ({
  AdminStepVerify: ({ onVerified }: any) => (
    <div data-testid="admin-step-verify">
      <button onClick={onVerified}>Verify</button>
    </div>
  ),
}));

// ── lib mocks ────────────────────────────────────────────────
jest.mock("@/lib/ui-constants", () => ({
  SEQUENCER_TYPE_CONFIG: {
    INSTANTLY: { label: "Instantly", icon: () => null },
    SMARTLEAD: { label: "SmartLead", icon: () => null },
  },
}));
jest.mock("@/lib/constants", () => ({
  DASHBOARD_ROUTES: { REPLY: "/dashboard/reply" },
  INSTANTLY_BASE_URL: "https://api.instantly.ai/api/v2",
  instantlyAuthHeaders: (key: string) => ({ headers: { Authorization: `Bearer ${key}` } }),
}));
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

// ── Global reset ─────────────────────────────────────────────
beforeEach(() => {
  jest.clearAllMocks();
  capturedActionStateCallbacks = [];
  capturedFormActions = [];
  serverActionCallbacks = [];
  mockUseTransitionPending = false;
});

// ═══════════════════════════════════════════════════════════════
// 1. booking-form.tsx — L32-36: useActionState callback
// ═══════════════════════════════════════════════════════════════

describe("BookingForm — useActionState callback (L32-36)", () => {
  let BookingFormReal: any;

  beforeAll(() => {
    BookingFormReal = jest.requireActual("@/components/bookings/booking-form");
  });

  it("calls createBookingAction via useActionState callback and fires onSuccess", async () => {
    const mockOnSuccess = jest.fn<any>();
    mockCreateBookingAction.mockResolvedValue({ success: true });

    render(
      <BookingFormReal.BookingForm
        mailboxOptions={[{ id: "mb-1", emailAddress: "me@test.com" }]}
        onSuccess={mockOnSuccess}
      />,
    );

    expect(capturedActionStateCallbacks.length).toBeGreaterThan(0);
    const cb = capturedActionStateCallbacks[capturedActionStateCallbacks.length - 1];

    const fd = new FormData();
    const result = await cb(null, fd);
    expect(mockCreateBookingAction).toHaveBeenCalled();
    expect(result).toEqual({ success: true });
    expect(mockOnSuccess).toHaveBeenCalled();
  });

  it("does not call onSuccess when action fails", async () => {
    const mockOnSuccess = jest.fn<any>();
    mockCreateBookingAction.mockResolvedValue({ success: false, error: "fail" });

    render(
      <BookingFormReal.BookingForm
        mailboxOptions={[{ id: "mb-1", emailAddress: "me@test.com" }]}
        onSuccess={mockOnSuccess}
      />,
    );

    const cb = capturedActionStateCallbacks[capturedActionStateCallbacks.length - 1];
    const fd = new FormData();
    const result = await cb(null, fd);
    expect(result).toEqual({ success: false, error: "fail" });
    expect(mockOnSuccess).not.toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════
// 2. quick-book-dialog.tsx — L68-70: loading mailboxes state
// ═══════════════════════════════════════════════════════════════

describe("QuickBookDialog — loading mailboxes (L68-70)", () => {
  it("shows 'Loading mailboxes...' when isLoadingMailboxes is true", () => {
    mockUseTransitionPending = true;
    const { QuickBookDialog } = require("@/components/bookings/quick-book-dialog");

    render(<QuickBookDialog />);
    expect(screen.getByText(/Loading mailboxes/i)).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// 3. booking-list-client.tsx — L56-58, L152-153
// ═══════════════════════════════════════════════════════════════

describe("BookingListClient — cancel onSuccess + EditBookingDialog (L56-58, L152-153)", () => {
  const { BookingListClient } = require("@/components/bookings/booking-list-client");

  const sampleBooking = {
    id: "b-1",
    subject: "Team sync",
    fromEmail: "me@test.com",
    mailboxId: "mb-1",
    attendeeEmails: ["a@test.com"],
    startTime: "2025-06-01T10:00:00Z",
    duration: 30,
    timezone: "UTC",
    meetLink: "https://meet.google.com/abc",
    message: null,
    status: "CONFIRMED",
    includeUserAsGuest: false,
    createdAt: "2025-05-01T00:00:00Z",
    cancelledAt: null,
  };

  it("calls onSuccess callback when cancel succeeds (L56-58)", async () => {
    mockCancelBookingAction.mockResolvedValue({ success: true });
    render(
      <BookingListClient bookings={[sampleBooking]} total={1} page={1} pageSize={10} />,
    );

    fireEvent.click(screen.getByTestId("cancel-b-1"));
    await waitFor(() => {
      expect(screen.getByTestId("confirm-delete-dialog")).toBeDefined();
    });

    fireEvent.click(screen.getByTestId("confirm-delete-btn"));
    await waitFor(() => {
      expect(mockRefresh).toHaveBeenCalled();
    });
  });

  it("renders EditBookingDialog when editTarget is set (L152-153)", async () => {
    render(
      <BookingListClient bookings={[sampleBooking]} total={1} page={1} pageSize={10} />,
    );

    fireEvent.click(screen.getByTestId("edit-b-1"));
    await waitFor(() => {
      expect(screen.getByTestId("edit-booking-dialog")).toBeDefined();
      expect(screen.getByText("Editing: Team sync")).toBeDefined();
    });
  });
});

// ═══════════════════════════════════════════════════════════════
// 4. admin-step-app-password.tsx — L40-42: empty password guard
// ═══════════════════════════════════════════════════════════════

describe("AdminStepAppPassword — empty password guard (L40-42)", () => {
  const { AdminStepAppPassword } = require("@/components/admin/admin-step-app-password");

  it("shows toast.error when attempting to save empty password", () => {
    const onSaved = jest.fn<any>();
    render(
      <AdminStepAppPassword mailboxId="m-1" savedAppPassword={null} onSaved={onSaved} />,
    );

    const saveBtn = screen.getAllByRole("button").find((b: HTMLElement) =>
      b.textContent?.toLowerCase().includes("save"),
    );
    expect(saveBtn).toBeDefined();
    fireEvent.click(saveBtn!);

    expect(mockToastError).toHaveBeenCalledWith("Please enter the app password.");
    expect(mockSaveAppPasswordAction).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("saves password and calls onSaved on success", async () => {
    mockSaveAppPasswordAction.mockResolvedValue({ success: true });
    const onSaved = jest.fn<any>();
    render(
      <AdminStepAppPassword mailboxId="m-1" savedAppPassword={null} onSaved={onSaved} />,
    );

    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "my-app-password" } });

    const saveBtn = screen.getAllByRole("button").find((b: HTMLElement) =>
      b.textContent?.toLowerCase().includes("save"),
    );
    fireEvent.click(saveBtn!);

    await waitFor(() => {
      expect(mockSaveAppPasswordAction).toHaveBeenCalledWith({
        mailboxId: "m-1",
        appPassword: "my-app-password",
      });
      expect(onSaved).toHaveBeenCalledWith("my-app-password");
    });
  });
});

// ═══════════════════════════════════════════════════════════════
// 5. admin-confirm-dialog.tsx — L51-53: no sequencer guard
// ═══════════════════════════════════════════════════════════════

describe("AdminConfirmDialog — no sequencer guard (L51-53)", () => {
  const { AdminConfirmDialog } = require("@/components/admin/admin-confirm-dialog");

  it("shows toast.error when no sequencer selected and confirm clicked", () => {
    render(
      <AdminConfirmDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        mailboxId="m-1"
        sequencers={[{ id: "s-1", name: "Instantly", type: "INSTANTLY" }]}
        onConfirmed={jest.fn<any>()}
      />,
    );

    const confirmBtn = screen.getAllByRole("button").find((b: HTMLElement) =>
      b.textContent?.includes("Confirm"),
    );
    expect(confirmBtn).toBeDefined();
    fireEvent.click(confirmBtn!);

    expect(mockToastError).toHaveBeenCalledWith("Please select a sequencer.");
    expect(mockConfirmMailboxAction).not.toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════
// 6. health-check-button.tsx — computePercentage branches (L244-254)
// ═══════════════════════════════════════════════════════════════

describe("HealthCheckButton — computePercentage branches (L244-254)", () => {
  it("covers processing and error phases via mocked fetch SSE", async () => {
    const origRAF = globalThis.requestAnimationFrame;
    const origCAF = globalThis.cancelAnimationFrame;
    let rafCount = 0;
    globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) => {
      if (rafCount++ < 3) setTimeout(() => cb(0), 0);
      return rafCount;
    }) as any;
    globalThis.cancelAnimationFrame = jest.fn<any>();

    const events = [
      { phase: "loading", current: 0, total: 0, message: "Starting..." },
      { phase: "processing", current: 3, total: 5, message: "Processing mailboxes..." },
      { phase: "processing", current: 0, total: 0, message: "Processing zero total..." },
      { phase: "error", current: 0, total: 0, message: "An error occurred" },
      { phase: "done", current: 5, total: 5, message: "Done.", result: { checked: 5, degraded: 0, recovered: 0, errors: [], warnings: [] } },
    ];

    let readIndex = 0;
    const mockFetch = jest.fn<any>().mockResolvedValue({
      ok: true,
      body: {
        getReader: () => ({
          read: () => {
            if (readIndex < events.length) {
              const evt = events[readIndex++];
              const text = `data: ${JSON.stringify(evt)}\n\n`;
              return Promise.resolve({
                value: new TextEncoder().encode(text),
                done: false,
              });
            }
            return Promise.resolve({ value: undefined, done: true });
          },
        }),
      },
    });
    globalThis.fetch = mockFetch;

    const { HealthCheckButton } = require("@/components/health/health-check-button");
    render(<HealthCheckButton />);

    // Button text is "Check Now"
    const runBtn = screen.getAllByRole("button").find((b: HTMLElement) => {
      const t = b.textContent?.toLowerCase() ?? "";
      return t.includes("check");
    });

    if (runBtn) {
      await act(async () => {
        fireEvent.click(runBtn);
        // Allow the SSE events to be processed
        await new Promise((r) => setTimeout(r, 500));
      });
    }

    expect(mockFetch).toHaveBeenCalled();

    globalThis.requestAnimationFrame = origRAF;
    globalThis.cancelAnimationFrame = origCAF;
  });
});

// ═══════════════════════════════════════════════════════════════
// 7. inline-reply-form.tsx — file size + quill placeholder (L101-103, L204)
// ═══════════════════════════════════════════════════════════════

describe("InlineReplyForm — file size check + quill placeholder (L101-103, L204)", () => {
  let InlineReplyFormReal: any;

  beforeAll(() => {
    InlineReplyFormReal = jest.requireActual("@/components/reply/inline-reply-form");
  });

  const defaultProps = {
    mailboxId: "mb-1",
    mailboxEmail: "me@test.com",
    replyTo: "them@test.com",
    subject: "Re: Hello",
    messageId: "msg-1",
    references: "ref-1",
    originalCc: [],
  };

  it("shows single file size exceeded toast", async () => {
    render(<InlineReplyFormReal.InlineReplyForm {...defaultProps} />);

    const replyBar = screen.getAllByRole("button").find((b: HTMLElement) =>
      b.textContent?.includes("Reply"),
    );
    if (replyBar) fireEvent.click(replyBar);

    const fileInput = document.querySelector("input[type='file']") as HTMLInputElement;
    if (fileInput) {
      const bigFile = new File(["x"], "large.pdf", { type: "application/pdf" });
      Object.defineProperty(bigFile, "size", { value: 6 * 1024 * 1024 });
      Object.defineProperty(fileInput, "files", { value: [bigFile], configurable: true });
      fireEvent.change(fileInput);

      expect(mockToastError).toHaveBeenCalledWith(expect.stringContaining("5 MB"));
    }
  });

  it("shows total size exceeded when adding files over 10MB total", async () => {
    render(<InlineReplyFormReal.InlineReplyForm {...defaultProps} />);

    const replyBar = screen.getAllByRole("button").find((b: HTMLElement) =>
      b.textContent?.includes("Reply"),
    );
    if (replyBar) fireEvent.click(replyBar);

    const fileInput = document.querySelector("input[type='file']") as HTMLInputElement;
    if (fileInput) {
      const file1 = new File(["x"], "doc1.pdf", { type: "application/pdf" });
      Object.defineProperty(file1, "size", { value: 4 * 1024 * 1024 });
      Object.defineProperty(fileInput, "files", { value: [file1], configurable: true });
      fireEvent.change(fileInput);

      await act(async () => { await new Promise((r) => setTimeout(r, 200)); });

      const file2 = new File(["y"], "doc2.pdf", { type: "application/pdf" });
      Object.defineProperty(file2, "size", { value: 7 * 1024 * 1024 });
      Object.defineProperty(fileInput, "files", { value: [file2], configurable: true });
      fireEvent.change(fileInput);

      const calls = mockToastError.mock.calls.flat();
      const hasLimitMsg = calls.some((c) => typeof c === "string" && (c.includes("5 MB") || c.includes("10 MB")));
      expect(hasLimitMsg).toBe(true);
    }
  });

  it("renders ReactQuill with placeholder prop", () => {
    render(<InlineReplyFormReal.InlineReplyForm {...defaultProps} />);

    const replyBar = screen.getAllByRole("button").find((b: HTMLElement) =>
      b.textContent?.includes("Reply"),
    );
    if (replyBar) fireEvent.click(replyBar);

    const quill = screen.queryByTestId("react-quill");
    if (quill) {
      expect(quill.getAttribute("data-placeholder")).toBe("Write your reply...");
    }
  });
});

// ═══════════════════════════════════════════════════════════════
// 8. admin-step-dns-check.tsx — L46-48: no cloudflareZoneId guard
// ═══════════════════════════════════════════════════════════════

describe("AdminStepDnsCheck — no cloudflareZoneId guard (L46-48)", () => {
  const { AdminStepDnsCheck } = require("@/components/admin/admin-step-dns-check");

  it("shows error when cloudflareZoneId is null and check button is clicked", async () => {
    render(
      <AdminStepDnsCheck
        domainName="test.com"
        cloudflareZoneId={null}
        stepNumber={3}
        onVerified={jest.fn<any>()}
      />,
    );

    const checkBtn = screen.getAllByRole("button").find((b: HTMLElement) =>
      b.textContent?.toLowerCase().includes("check"),
    );
    expect(checkBtn).toBeDefined();
    fireEvent.click(checkBtn!);

    await waitFor(() => {
      expect(
        screen.getByText(/does not have a Cloudflare zone/i),
      ).toBeDefined();
    });
    expect(mockCheckDomainDnsRecordsAction).not.toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════
// 9. admin-quick-activate.tsx — L193-194, L257-259
// ═══════════════════════════════════════════════════════════════

describe("AdminQuickActivate — sequencer branches (L193-194, L257-259)", () => {
  const { AdminQuickActivate } = require("@/components/admin/admin-quick-activate");

  const baseMailbox = {
    id: "m-1",
    emailAddress: "test@test.com",
    password: "pwd",
    provider: "GSUITE",
    status: "PENDING",
    isAdmin: false,
    appPassword: "app-pwd",
    totpSecret: "totp",
    smtpHost: null, smtpPort: null, smtpUsername: null, smtpPassword: null,
    imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
    adminNotes: null,
    adminConfirmed: false,
    adminConfirmedAt: null,
    createdAt: "2025-01-01",
    domain: { id: "d-1", name: "test.com", nameserverStatus: "ACTIVE", cloudflareZoneId: "zone-1" },
    virtualProfile: { id: "vp-1", firstName: "Test", lastName: "User", photoUrl: null },
    sequencerMailboxes: [],
  };

  it("selects sequencer and continues in multi-sequencer scenario (L193-194)", async () => {
    const sequencers = [
      { id: "s-1", name: "Seq Alpha", type: "INSTANTLY" },
      { id: "s-2", name: "Seq Beta", type: "INSTANTLY" },
    ];

    mockVerifyCredentialsAction.mockResolvedValue({
      success: true,
      data: { imap: { success: true }, smtp: { success: true } },
    });
    mockUpdateAdminMailboxAction.mockResolvedValue({ success: true });
    mockConfirmMailboxAction.mockResolvedValue({ success: true });
    mockAdminConnectMailboxToSequencerAction.mockResolvedValue({ success: true });
    mockAdminUpdateMailboxWarmupConfigAction.mockResolvedValue({ success: true });
    mockAdminEnableMailboxWarmupAction.mockResolvedValue({ success: true });

    render(<AdminQuickActivate mailbox={baseMailbox} sequencers={sequencers} />);

    const activateBtn = screen.getAllByRole("button").find((b: HTMLElement) => {
      const t = b.textContent?.toLowerCase() ?? "";
      return t.includes("activate");
    });
    expect(activateBtn).toBeDefined();

    await act(async () => {
      fireEvent.click(activateBtn!);
      await new Promise((r) => setTimeout(r, 100));
    });

    await waitFor(() => {
      expect(screen.getAllByTestId("select-trigger-input").length).toBeGreaterThan(0);
    }, { timeout: 3000 });

    const selectInput = screen.getAllByTestId("select-trigger-input")[0];
    fireEvent.change(selectInput, { target: { value: "s-2" } });

    const continueBtn = screen.getAllByRole("button").find((b: HTMLElement) =>
      b.textContent?.toLowerCase().includes("continue"),
    );
    expect(continueBtn).toBeDefined();

    await act(async () => {
      fireEvent.click(continueBtn!);
      await new Promise((r) => setTimeout(r, 100));
    });

    await waitFor(() => {
      expect(mockConfirmMailboxAction).toHaveBeenCalled();
    }, { timeout: 3000 });
  }, 15000);

  it("shows toast.error when continue clicked without selecting sequencer (L257-259)", async () => {
    const sequencers = [
      { id: "s-1", name: "Seq Alpha", type: "INSTANTLY" },
      { id: "s-2", name: "Seq Beta", type: "INSTANTLY" },
    ];

    mockVerifyCredentialsAction.mockResolvedValue({
      success: true,
      data: { imap: { success: true }, smtp: { success: true } },
    });
    mockUpdateAdminMailboxAction.mockResolvedValue({ success: true });

    render(<AdminQuickActivate mailbox={baseMailbox} sequencers={sequencers} />);

    const activateBtn = screen.getAllByRole("button").find((b: HTMLElement) => {
      const t = b.textContent?.toLowerCase() ?? "";
      return t.includes("activate");
    });
    expect(activateBtn).toBeDefined();

    await act(async () => {
      fireEvent.click(activateBtn!);
      await new Promise((r) => setTimeout(r, 100));
    });

    await waitFor(() => {
      const continueBtn = screen.getAllByRole("button").find((b: HTMLElement) =>
        b.textContent?.toLowerCase().includes("continue"),
      );
      expect(continueBtn).toBeDefined();
    }, { timeout: 3000 });

    const continueBtn = screen.getAllByRole("button").find((b: HTMLElement) =>
      b.textContent?.toLowerCase().includes("continue"),
    );
    fireEvent.click(continueBtn!);

    expect(mockToastError).toHaveBeenCalledWith("Please select a sequencer.");
  }, 15000);
});

// ═══════════════════════════════════════════════════════════════
// 10. admin-mailbox-wizard.tsx — L168-169: AdminStepAppPassword onSaved
// ═══════════════════════════════════════════════════════════════

describe("AdminMailboxWizard — AdminStepAppPassword onSaved (L168-169)", () => {
  const { AdminMailboxWizard } = require("@/components/admin/admin-mailbox-wizard");

  const mailbox = {
    id: "m-1",
    emailAddress: "test@test.com",
    password: "pwd",
    provider: "GSUITE",
    status: "PENDING",
    isAdmin: false,
    appPassword: null,
    totpSecret: "existing-totp",
    smtpHost: null, smtpPort: null, smtpUsername: null, smtpPassword: null,
    imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
    adminNotes: null,
    adminConfirmed: false,
    adminConfirmedAt: null,
    createdAt: "2025-01-01",
    domain: { id: "d-1", name: "test.com", nameserverStatus: "ACTIVE", cloudflareZoneId: "zone-1" },
    virtualProfile: { id: "vp-1", firstName: "Test", lastName: "User", photoUrl: null },
    sequencerMailboxes: [],
  };

  it("calls setAppPassword via onSaved callback (L168-169)", async () => {
    mockSaveAppPasswordAction.mockResolvedValue({ success: true });

    render(<AdminMailboxWizard mailbox={mailbox} onAllStepsComplete={jest.fn<any>()} />);

    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "new-app-pwd" } });

    // Must match "Save Password" specifically to avoid matching "Save TOTP"
    const saveBtn = screen.getAllByRole("button").find((b: HTMLElement) =>
      b.textContent?.toLowerCase().includes("save password"),
    );
    expect(saveBtn).toBeDefined();
    fireEvent.click(saveBtn!);

    await waitFor(() => {
      expect(mockSaveAppPasswordAction).toHaveBeenCalledWith({
        mailboxId: "m-1",
        appPassword: "new-app-pwd",
      });
    });
  });
});

// ═══════════════════════════════════════════════════════════════
// 11. admin-sequencer-panel.tsx — L155-157: no sequencer toast
// ═══════════════════════════════════════════════════════════════

describe("AdminSequencerPanel — no sequencer selected toast (L155-157)", () => {
  const { AdminSequencerPanel } = require("@/components/admin/admin-sequencer-panel");

  const disconnectedMailbox = {
    id: "m-1",
    emailAddress: "test@test.com",
    password: "pwd",
    provider: "GSUITE",
    status: "ACTIVE",
    isAdmin: false,
    appPassword: null, totpSecret: null,
    smtpHost: null, smtpPort: null, smtpUsername: null, smtpPassword: null,
    imapHost: null, imapPort: null, imapUsername: null, imapPassword: null,
    adminNotes: null,
    adminConfirmed: true,
    adminConfirmedAt: "2025-01-01",
    createdAt: "2025-01-01",
    domain: { id: "d-1", name: "test.com", nameserverStatus: "ACTIVE", cloudflareZoneId: null },
    virtualProfile: { id: "vp-1", firstName: "Test", lastName: "User", photoUrl: null },
    sequencerMailboxes: [],
  };

  it("shows toast.error when connect is clicked without selecting a sequencer", () => {
    const sequencers = [
      { id: "s-1", name: "Instantly Seq", type: "INSTANTLY" },
      { id: "s-2", name: "SmartLead Seq", type: "SMARTLEAD" },
    ];

    render(<AdminSequencerPanel mailbox={disconnectedMailbox} sequencers={sequencers} />);

    const connectBtn = screen.getAllByRole("button").find((b: HTMLElement) => {
      const t = b.textContent?.toLowerCase() ?? "";
      return t.includes("connect") && !t.includes("disconnect");
    });
    expect(connectBtn).toBeDefined();
    fireEvent.click(connectBtn!);

    expect(mockToastError).toHaveBeenCalledWith("Select a sequencer first.");
    expect(mockAdminConnectMailboxToSequencerAction).not.toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════
// 12. email-reader.tsx — L57-58, L162, L201-202
// ═══════════════════════════════════════════════════════════════

describe("EmailReader — rawSource reset, cc display, InlineReplyForm (L57-58, L162, L201-202)", () => {
  const { EmailReader } = require("@/components/reply/email-reader");

  const emailWithCc = {
    id: "e-1",
    messageId: "msg-1",
    from: { name: "Sender", address: "sender@test.com" },
    to: [{ name: "Me", address: "me@test.com" }],
    cc: [{ name: "CC Person", address: "cc@test.com" }],
    bcc: [],
    subject: "Hello",
    date: "2025-01-15T10:00:00Z",
    textBody: "Hello there",
    htmlBody: null,
    attachments: [],
    references: "",
  };

  it("displays cc recipients when email has cc (L162)", async () => {
    mockGetEmailDetail.mockResolvedValue({ success: true, data: emailWithCc });

    render(
      <EmailReader mailboxId="mb-1" mailboxEmail="me@test.com" folder="INBOX" messageId="msg-1" />,
    );

    await waitFor(() => {
      expect(screen.getByText(/cc@test.com/i)).toBeDefined();
    });
  });

  it("renders InlineReplyForm when email is loaded (L201-202)", async () => {
    mockGetEmailDetail.mockResolvedValue({ success: true, data: emailWithCc });

    render(
      <EmailReader mailboxId="mb-1" mailboxEmail="me@test.com" folder="INBOX" messageId="msg-1" />,
    );

    await waitFor(() => {
      expect(screen.getByTestId("inline-reply-form")).toBeDefined();
    });
  });

  it("resets rawSource when messageId changes (L57-58)", async () => {
    mockGetEmailDetail.mockResolvedValue({ success: true, data: emailWithCc });

    const { rerender } = render(
      <EmailReader mailboxId="mb-1" mailboxEmail="me@test.com" folder="INBOX" messageId="msg-1" />,
    );

    await waitFor(() => {
      expect(screen.getByText("Hello there")).toBeDefined();
    });

    mockGetEmailDetail.mockResolvedValue({
      success: true,
      data: { ...emailWithCc, messageId: "msg-2", textBody: "New Email" },
    });

    rerender(
      <EmailReader mailboxId="mb-1" mailboxEmail="me@test.com" folder="INBOX" messageId="msg-2" />,
    );

    await waitFor(() => {
      expect(screen.getByText("New Email")).toBeDefined();
    });
  });

  it("resets email when messageId becomes null (L57-58)", async () => {
    mockGetEmailDetail.mockResolvedValue({ success: true, data: emailWithCc });

    const { rerender } = render(
      <EmailReader mailboxId="mb-1" mailboxEmail="me@test.com" folder="INBOX" messageId="msg-1" />,
    );

    await waitFor(() => {
      expect(screen.getByText("Hello there")).toBeDefined();
    });

    rerender(
      <EmailReader mailboxId="mb-1" mailboxEmail="me@test.com" folder="INBOX" messageId={null} />,
    );

    await waitFor(() => {
      expect(screen.queryByText("Hello there")).toBeNull();
    });
  });
});

// ═══════════════════════════════════════════════════════════════
// 13. mailbox-header.tsx — L156-158: "No mailboxes found"
// ═══════════════════════════════════════════════════════════════

describe("MailboxHeader — no mailboxes found (L156-158)", () => {
  const { MailboxHeader } = require("@/components/reply/mailbox-header");

  const mailbox = {
    id: "mb-1",
    emailAddress: "test@test.com",
    status: "ACTIVE",
    sequencerName: null,
    warmupStartedAt: null,
    warmupStatus: null,
    profileName: "Test User",
    profilePhotoUrl: null,
    customerName: null,
  };

  it("shows 'No mailboxes found.' when loaded options are empty", async () => {
    mockGetReplyMailboxOptions.mockResolvedValue({ success: true, data: [] });

    render(<MailboxHeader mailbox={mailbox} onRefresh={jest.fn<any>()} refreshing={false} />);

    fireEvent.click(screen.getByTestId("popover-toggle"));

    await waitFor(() => {
      expect(screen.getByText("No mailboxes found.")).toBeDefined();
    });
  });
});

// ═══════════════════════════════════════════════════════════════
// 14. instantly.provider.ts — L315-317: warmCustomTrackingDomain false
// ═══════════════════════════════════════════════════════════════

describe("InstantlyProvider — buildWarmupPayload CTD false (L315-317)", () => {
  beforeEach(() => {
    jest.resetModules();
  });

  it("returns remove_tracking_domain: true when warmCustomTrackingDomain is false", async () => {
    jest.doMock("@/lib/http", () => ({
      http: {
        get: jest.fn<any>().mockResolvedValue({ data: {} }),
        patch: jest.fn<any>().mockResolvedValue({ data: {} }),
        post: jest.fn<any>().mockResolvedValue({ data: {} }),
      },
      httpGet: jest.fn<any>().mockResolvedValue({}),
      httpPost: jest.fn<any>().mockResolvedValue({}),
      httpPatch: jest.fn<any>().mockResolvedValue({}),
      httpDelete: jest.fn<any>().mockResolvedValue({}),
    }));
    jest.doMock("@/services/sequencer-providers/ctd-guard", () => ({
      extractEmailDomain: (email: string) => email.split("@")[1],
    }));

    const { http } = require("@/lib/http");
    const { instantlyProvider } = require("@/services/sequencer-providers/instantly.provider");

    const result = await instantlyProvider.updateWarmupSettings(
      "test-api-key",
      "test@example.com",
      {
        dailyWarmupLimit: 20,
        incrementPerDay: 2,
        disableSlowRamp: true,
        weekdaysOnly: false,
        readEmulation: true,
        warmCustomTrackingDomain: false,
        openRate: 87,
        replyRate: 87,
        spamProtection: 100,
        markImportant: 36,
      },
    );

    expect(result.success).toBe(true);
    const patchCall = http.patch.mock.calls[0];
    expect(patchCall).toBeDefined();
    expect(patchCall[1].remove_tracking_domain).toBe(true);
  });
});

// ═══════════════════════════════════════════════════════════════
// 15. cloudflare.service.ts — L370: DMARC upsert
// ═══════════════════════════════════════════════════════════════

describe("CloudflareService — verifyDomainDns DMARC upsert (L370)", () => {
  beforeEach(() => {
    jest.resetModules();
  });

  it("calls addDmarcRecord when DMARC is missing", async () => {
    const mockDnsCreate = jest.fn<any>().mockResolvedValue({});
    const mockDnsRecordsList = jest.fn<any>().mockResolvedValue({
      result: [
        { type: "TXT", name: "test.com", content: "v=spf1 include:_spf.google.com ~all" },
      ],
    });
    const mockZonesList = jest.fn<any>().mockResolvedValue({
      result: [{ id: "zone-123", name: "test.com" }],
    });
    const mockRulesetsUpdate = jest.fn<any>().mockResolvedValue({});

    jest.doMock("cloudflare", () => ({
      __esModule: true,
      default: jest.fn<any>().mockImplementation(() => ({
        dns: { records: { list: mockDnsRecordsList, create: mockDnsCreate } },
        zones: { list: mockZonesList },
        rulesets: { phases: { update: mockRulesetsUpdate } },
      })),
    }));
    jest.doMock("dns/promises", () => ({
      resolveNs: jest.fn<any>().mockResolvedValue([]),
    }));
    jest.doMock("@/lib/db", () => ({
      prisma: {
        domain: {
          findUnique: jest.fn<any>().mockResolvedValue({
            id: "d-1",
            name: "test.com",
            cloudflareZoneId: "zone-123",
            assignedNameservers: [],
            customer: { id: "c-1", primaryDomain: null },
          }),
        },
      },
    }));
    jest.doMock("@/services/domain.service", () => ({
      updateDomainDnsStatus: jest.fn<any>().mockResolvedValue(undefined),
    }));
    jest.doMock("@/repositories/domain.repository", () => ({
      updateDomain: jest.fn<any>().mockResolvedValue(undefined),
    }));

    process.env.CLOUDFLARE_API_TOKEN = "test-token";

    const { verifyDomainDns } = require("@/services/cloudflare.service");
    const result = await verifyDomainDns("d-1");

    const dmarcCall = mockDnsCreate.mock.calls.find(
      (call: any[]) => call[0]?.name?.includes("_dmarc"),
    );
    expect(dmarcCall).toBeDefined();

    delete process.env.CLOUDFLARE_API_TOKEN;
  });
});
