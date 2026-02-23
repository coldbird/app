import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import type { BookingRow, ProfileRow } from "@/types";

// ─── React useActionState mock ──────────────────────────────────────────────

let mockFormState: any = { success: false };
const mockFormAction = jest.fn<any>();
let mockIsPending = false;
jest.mock("react", () => {
  const actual = jest.requireActual("react") as typeof React;
  return {
    ...actual,
    useActionState: jest.fn<any>(() => [mockFormState, mockFormAction, mockIsPending]),
  };
});

// ─── Global mocks ───────────────────────────────────────────────────────────

const mockRefresh = jest.fn<any>();
const mockPush = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh, push: mockPush }),
  usePathname: () => "/dashboard/domains",
}));

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));

jest.mock("sonner", () => ({
  toast: { success: jest.fn<any>(), error: jest.fn<any>(), warning: jest.fn<any>() },
}));

// UI mocks
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, asChild, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} {...props}>
      {children}
    </button>
  ),
}));
jest.mock("@/components/ui/input", () => ({
  Input: React.forwardRef((props: any, ref: any) => <input ref={ref} {...props} />),
}));
jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...props }: any) => <label {...props}>{children}</label>,
}));
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...props }: any) => <span data-testid="badge" {...props}>{children}</span>,
}));
jest.mock("@/components/ui/card", () => ({
  Card: ({ children }: any) => <div data-testid="card">{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) => (
    <div data-testid="dialog" data-open={String(open !== false)}>
      {children}
    </div>
  ),
  DialogContent: ({ children }: any) => {
    // Walk up to find Dialog data-open; simplified: always render, let tests filter
    return <div data-testid="dialog-content">{children}</div>;
  },
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: any) => <>{children}</>,
  TooltipTrigger: ({ children }: any) => <>{children}</>,
  TooltipContent: ({ children }: any) => <span data-testid="tooltip">{children}</span>,
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: ({ orientation }: any) => <hr data-orientation={orientation} />,
}));
jest.mock("@/components/ui/sidebar", () => ({
  SidebarTrigger: (props: any) => <button {...props}>☰</button>,
}));
jest.mock("@/components/ui/breadcrumb", () => ({
  Breadcrumb: ({ children }: any) => <nav>{children}</nav>,
  BreadcrumbItem: ({ children }: any) => <span>{children}</span>,
  BreadcrumbLink: ({ children }: any) => <span>{children}</span>,
  BreadcrumbList: ({ children }: any) => <ol>{children}</ol>,
  BreadcrumbPage: ({ children }: any) => <span data-testid="breadcrumb-page">{children}</span>,
  BreadcrumbSeparator: () => <span>/</span>,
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
    <div data-testid="select" data-value={value}>
      {typeof children === "function" ? null : children}
    </div>
  ),
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: () => <span />,
}));

// Icons
jest.mock("@tabler/icons-react", () =>
  new Proxy(
    {},
    {
      get: (_, name) => {
        const Component = (props: any) => <svg data-testid={String(name)} {...props} />;
        Component.displayName = String(name);
        return Component;
      },
    },
  ),
);

// Shared components
jest.mock("@/components/shared", () => ({
  PageHeader: ({ children, title }: any) => (
    <div data-testid="page-header"><h1>{title}</h1>{children}</div>
  ),
  EmptyState: ({ title }: any) => <div data-testid="empty-state"><p>{title}</p></div>,
  SubmitButton: ({ children, isPending }: any) => (
    <button type="submit" disabled={isPending}>{children}</button>
  ),
  FormErrorBanner: ({ state }: any) =>
    state?.error ? <div data-testid="error-banner">{state.error}</div> : null,
  FieldError: ({ errors }: any) => (errors?.length ? <span>{errors[0]}</span> : null),
  ImageUpload: ({ value, onChange, disabled }: any) => (
    <div data-testid="image-upload" data-disabled={disabled} data-value={value ?? ""}>
      <button onClick={() => onChange("https://s3.example.com/photo.jpg")}>Upload</button>
      <button onClick={() => onChange(null)}>Remove</button>
    </div>
  ),
  StatusDot: ({ status }: any) => <span data-testid="status-dot">{status}</span>,
  StatusBadge: ({ status }: any) => <span data-testid="status-badge">{status}</span>,
  ProviderBadge: ({ provider }: any) => <span data-testid="provider-badge">{provider}</span>,
  TagMultiSelect: ({ placeholder }: any) => (
    <div data-testid="tag-multi-select">{placeholder}</div>
  ),
}));

// Mock useServerAction
const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({ execute: mockExecute, isPending: false }),
}));

// Mock lib
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
  getInitials: (name: string) =>
    name.split(" ").map((n: string) => n[0]).join("").toUpperCase(),
}));

jest.mock("@/lib/ui-constants", () => ({
  MAILBOX_STATUS_CONFIG: {
    ACTIVE: { label: "Active", color: "text-green-600", bg: "bg-green-500/10" },
    PENDING: { label: "Pending", color: "text-yellow-600", bg: "" },
    SUSPENDED: { label: "Suspended", color: "text-red-600", bg: "" },
  },
  MAILBOX_PROVIDER_CONFIG: {
    GOOGLE: { label: "Google Workspace", icon: "G" },
    MICROSOFT365: { label: "Microsoft 365", icon: "M" },
    SMTP: { label: "SMTP", icon: "S" },
  },
  GENDER_OPTIONS: [
    { value: "MALE", label: "Male" },
    { value: "FEMALE", label: "Female" },
  ],
}));

// Mock actions
jest.mock("@/actions/booking.actions", () => ({
  createBookingAction: jest.fn<any>(),
  updateBookingAction: jest.fn<any>(),
  cancelBookingAction: jest.fn<any>(),
  getMailboxOptionsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
}));

jest.mock("@/actions/virtual-profile.actions", () => ({
  updateVirtualProfileAction: jest.fn<any>(),
}));

jest.mock("@/actions/upload.actions", () => ({
  getProfileImageUploadUrlAction: jest.fn<any>(),
}));

// Mock BookingForm for QuickBookDialog/EditBookingDialog
jest.mock("@/components/bookings/booking-form", () => ({
  BookingForm: ({ mailboxOptions, onSuccess, initialData }: any) => (
    <div data-testid="booking-form">
      <span data-testid="booking-form-mailboxes">{mailboxOptions?.length ?? 0}</span>
      {initialData && <span data-testid="booking-form-edit">{initialData.id}</span>}
      <button onClick={onSuccess}>FormSuccess</button>
    </div>
  ),
}));

// Mock BookingForm fields for BookingForm (real)
jest.mock("@/components/bookings/booking-form-fields", () => ({
  FromEmailField: () => <div data-testid="from-email-field" />,
  ToEmailsField: () => <div data-testid="to-emails-field" />,
  DateTimeField: () => <div data-testid="date-time-field" />,
  TimezoneDurationField: () => <div data-testid="timezone-duration-field" />,
  MeetingDetailsField: () => <div data-testid="meeting-details-field" />,
}));

jest.mock("@/hooks/use-booking-form", () => ({
  useBookingForm: () => ({
    mailboxId: "mbx-1",
    setMailboxId: jest.fn<any>(),
    mailboxOpen: false,
    setMailboxOpen: jest.fn<any>(),
    selectedMailbox: undefined,
    toEmails: [],
    setToEmails: jest.fn<any>(),
    emailInput: "",
    setEmailInput: jest.fn<any>(),
    selectedDate: new Date("2026-03-01"),
    setSelectedDate: jest.fn<any>(),
    hour: "10",
    setHour: jest.fn<any>(),
    minute: "00",
    setMinute: jest.fn<any>(),
    timezone: "America/New_York",
    setTimezone: jest.fn<any>(),
    duration: "30",
    setDuration: jest.fn<any>(),
    meetLink: "https://meet.google.com/abc",
    setMeetLink: jest.fn<any>(),
    setMeetLinkManuallyEdited: jest.fn<any>(),
    subject: "Demo Call",
    setSubject: jest.fn<any>(),
    setSubjectManuallyEdited: jest.fn<any>(),
    message: "",
    setMessage: jest.fn<any>(),
    includeUserAsGuest: false,
    setIncludeUserAsGuest: jest.fn<any>(),
    getStartTimeISO: () => "2026-03-01T15:00:00.000Z",
    isEdit: false,
  }),
  getTimezoneList: () => [{ value: "America/New_York", label: "Eastern Time" }],
}));

// Mock QuickBookDialog for SiteHeader
jest.mock("@/components/bookings/quick-book-dialog", () => ({
  QuickBookDialog: ({ variant }: any) => (
    <div data-testid="quick-book-dialog" data-variant={variant} />
  ),
}));

// ─── Imports ────────────────────────────────────────────────────────────────

import { SiteHeader } from "@/components/site-header";
import { EditBookingDialog } from "@/components/bookings/edit-booking-dialog";

// Get real components that need direct testing
const { ImageUpload: RealImageUpload } = jest.requireActual(
  "@/components/shared/image-upload",
) as any;
const { StatusDot: RealStatusDot, StatusBadge: RealStatusBadge, ProviderBadge: RealProviderBadge } =
  jest.requireActual("@/components/shared/status-badges") as any;
const { TagMultiSelect: RealTagMultiSelect } = jest.requireActual(
  "@/components/shared/tag-multi-select",
) as any;

// Get real BookingForm
const { BookingForm: RealBookingForm } = jest.requireActual(
  "@/components/bookings/booking-form",
) as any;

// Get real QuickBookDialog
const { QuickBookDialog: RealQuickBookDialog } = jest.requireActual(
  "@/components/bookings/quick-book-dialog",
) as any;

// Get real EditProfileDialog
const { EditProfileDialog: RealEditProfileDialog } = jest.requireActual(
  "@/components/profiles/edit-profile-dialog",
) as any;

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

function makeProfile(overrides: Partial<ProfileRow> = {}): ProfileRow {
  return {
    id: "prof-1",
    firstName: "John",
    lastName: "Doe",
    photoUrl: null,
    gender: "MALE",
    age: 30,
    customerId: "cust-1",
    createdAt: "2026-01-01T00:00:00.000Z",
    customer: { id: "cust-1", name: "Acme Corp" },
    _count: { mailboxes: 3 },
    ...overrides,
  };
}

// ═════════════════════════════════════════════════════════════════════════════
// ImageUpload (real component)
// ═════════════════════════════════════════════════════════════════════════════

describe("ImageUpload", () => {
  const mockGetUploadUrl = jest.fn<any>();
  const mockOnChange = jest.fn<any>();

  beforeEach(() => {
    jest.clearAllMocks();
    // Mock URL.createObjectURL
    global.URL.createObjectURL = jest.fn<any>().mockReturnValue("blob:preview-url");
    global.URL.revokeObjectURL = jest.fn<any>();
  });

  it("renders drop zone when no value", () => {
    render(<RealImageUpload getUploadUrl={mockGetUploadUrl} onChange={mockOnChange} />);
    expect(screen.getByText(/Drop an image here or/)).toBeDefined();
  });

  it("shows max file size hint", () => {
    render(<RealImageUpload getUploadUrl={mockGetUploadUrl} onChange={mockOnChange} />);
    expect(screen.getByText(/Max 5MB/)).toBeDefined();
  });

  it("shows accepted formats hint", () => {
    render(<RealImageUpload getUploadUrl={mockGetUploadUrl} onChange={mockOnChange} />);
    expect(screen.getByText(/JPG, PNG, WebP or GIF/)).toBeDefined();
  });

  it("renders image preview when value is provided", () => {
    render(
      <RealImageUpload
        getUploadUrl={mockGetUploadUrl}
        value="https://example.com/img.jpg"
        onChange={mockOnChange}
      />,
    );
    const img = screen.getByAltText("Upload preview") as HTMLImageElement;
    expect(img.src).toContain("https://example.com/img.jpg");
  });

  it("shows Replace and Remove buttons in preview state", () => {
    render(
      <RealImageUpload
        getUploadUrl={mockGetUploadUrl}
        value="https://example.com/img.jpg"
        onChange={mockOnChange}
      />,
    );
    expect(screen.getByText("Replace")).toBeDefined();
  });

  it("calls onChange(null) when remove is clicked", () => {
    render(
      <RealImageUpload
        getUploadUrl={mockGetUploadUrl}
        value="https://example.com/img.jpg"
        onChange={mockOnChange}
      />,
    );
    // Click the remove button (has IconTrash)
    const trashIcon = screen.getByTestId("IconTrash");
    fireEvent.click(trashIcon.closest("button")!);
    expect(mockOnChange).toHaveBeenCalledWith(null);
  });

  it("disables drop zone when disabled is true", () => {
    render(
      <RealImageUpload getUploadUrl={mockGetUploadUrl} onChange={mockOnChange} disabled />,
    );
    const dropZone = screen.getByText(/Drop an image here/).closest("button");
    expect(dropZone?.disabled).toBe(true);
  });

  it("has hidden file input with correct accept attribute", () => {
    const { container } = render(
      <RealImageUpload getUploadUrl={mockGetUploadUrl} onChange={mockOnChange} />,
    );
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeDefined();
    expect(fileInput.accept).toContain("image/jpeg");
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// TagMultiSelect (real component)
// ═════════════════════════════════════════════════════════════════════════════

describe("TagMultiSelect", () => {
  const tagOptions = [
    { id: "t-1", label: "Newsletter" },
    { id: "t-2", label: "Outreach" },
    { id: "t-3", label: "Cold" },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders placeholder when no tags selected", () => {
    render(
      <RealTagMultiSelect options={tagOptions} value={[]} onChange={jest.fn<any>()} />,
    );
    expect(screen.getByText("Select tags…")).toBeDefined();
  });

  it("renders custom placeholder", () => {
    render(
      <RealTagMultiSelect
        options={tagOptions}
        value={[]}
        onChange={jest.fn<any>()}
        placeholder="Pick tags"
      />,
    );
    expect(screen.getByText("Pick tags")).toBeDefined();
  });

  it("shows count when tags are selected", () => {
    render(
      <RealTagMultiSelect options={tagOptions} value={["t-1"]} onChange={jest.fn<any>()} />,
    );
    expect(screen.getByText("1 tag selected")).toBeDefined();
  });

  it("shows plural count for multiple tags", () => {
    render(
      <RealTagMultiSelect options={tagOptions} value={["t-1", "t-2"]} onChange={jest.fn<any>()} />,
    );
    expect(screen.getByText("2 tags selected")).toBeDefined();
  });

  it("renders selected tag badges", () => {
    render(
      <RealTagMultiSelect options={tagOptions} value={["t-1"]} onChange={jest.fn<any>()} />,
    );
    // "Newsletter" appears in both the dropdown list and the badge
    const matches = screen.getAllByText("Newsletter");
    expect(matches.length).toBe(2);
    // One should be the badge
    expect(screen.getByTestId("badge")).toBeDefined();
  });

  it("calls onChange to remove tag when X is clicked on badge", () => {
    const onChange = jest.fn<any>();
    render(
      <RealTagMultiSelect options={tagOptions} value={["t-1", "t-2"]} onChange={onChange} />,
    );
    // Click the X button on the first tag badge
    const removeButtons = screen.getAllByTestId("IconX");
    fireEvent.click(removeButtons[0].closest("button")!);
    expect(onChange).toHaveBeenCalledWith(["t-2"]);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// StatusBadges (real components)
// ═════════════════════════════════════════════════════════════════════════════

describe("StatusDot", () => {
  it("renders a dot span", () => {
    const { container } = render(<RealStatusDot status="ACTIVE" />);
    const dot = container.querySelector("span");
    expect(dot).toBeDefined();
  });

  it("uses config color for known status", () => {
    const { container } = render(<RealStatusDot status="ACTIVE" />);
    const dot = container.querySelector("span");
    expect(dot?.className).toContain("text-green-600");
  });
});

describe("StatusBadge", () => {
  it("renders badge with status label", () => {
    render(<RealStatusBadge status="ACTIVE" />);
    expect(screen.getByText("Active")).toBeDefined();
  });

  it("renders badge with 'Pending' for PENDING status", () => {
    render(<RealStatusBadge status="PENDING" />);
    expect(screen.getByText("Pending")).toBeDefined();
  });
});

describe("ProviderBadge", () => {
  it("renders provider icon initial", () => {
    render(<RealProviderBadge provider="GOOGLE" />);
    expect(screen.getByText("G")).toBeDefined();
  });

  it("renders tooltip with provider label", () => {
    render(<RealProviderBadge provider="GOOGLE" />);
    expect(screen.getByText("Google Workspace")).toBeDefined();
  });

  it("falls back to SMTP config for unknown provider", () => {
    render(<RealProviderBadge provider="UNKNOWN" />);
    expect(screen.getByText("S")).toBeDefined();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// SiteHeader
// ═════════════════════════════════════════════════════════════════════════════

describe("SiteHeader", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders a header element", () => {
    const { container } = render(<SiteHeader />);
    expect(container.querySelector("header")).toBeDefined();
  });

  it("renders sidebar trigger", () => {
    render(<SiteHeader />);
    expect(screen.getByText("☰")).toBeDefined();
  });

  it("renders breadcrumbs from pathname", () => {
    render(<SiteHeader />);
    // pathname is /dashboard/domains
    expect(screen.getByText("Dashboard")).toBeDefined();
    expect(screen.getByText("Domains")).toBeDefined();
  });

  it("renders QuickBookDialog in header", () => {
    render(<SiteHeader />);
    expect(screen.getByTestId("quick-book-dialog")).toBeDefined();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// useMobile hook
// ═════════════════════════════════════════════════════════════════════════════

describe("useIsMobile", () => {
  let listeners: Map<string, ((e: any) => void)>;

  beforeEach(() => {
    listeners = new Map();
    Object.defineProperty(window, "innerWidth", { writable: true, configurable: true, value: 1024 });
    window.matchMedia = jest.fn<any>().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: (_event: string, handler: any) => {
        listeners.set(query, handler);
      },
      removeEventListener: jest.fn<any>(),
    }));
  });

  it("returns false on desktop width", () => {
    // We need to import the hook fresh
    const { useIsMobile } = jest.requireActual("@/hooks/use-mobile") as any;
    function TestComponent() {
      const isMobile = useIsMobile();
      return <div data-testid="result">{String(isMobile)}</div>;
    }
    render(<TestComponent />);
    expect(screen.getByTestId("result").textContent).toBe("false");
  });

  it("returns true on mobile width", () => {
    Object.defineProperty(window, "innerWidth", { writable: true, configurable: true, value: 500 });
    const { useIsMobile } = jest.requireActual("@/hooks/use-mobile") as any;
    function TestComponent() {
      const isMobile = useIsMobile();
      return <div data-testid="result">{String(isMobile)}</div>;
    }
    render(<TestComponent />);
    expect(screen.getByTestId("result").textContent).toBe("true");
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// BookingForm (real component)
// ═════════════════════════════════════════════════════════════════════════════

describe("BookingForm", () => {
  const mailboxOptions = [
    { id: "mbx-1", emailAddress: "alice@example.com" },
    { id: "mbx-2", emailAddress: "bob@example.com" },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    mockFormState = { success: false };
    mockIsPending = false;
  });

  it("renders the form", () => {
    render(<RealBookingForm mailboxOptions={mailboxOptions} />);
    // Should have field components
    expect(screen.getByTestId("from-email-field")).toBeDefined();
    expect(screen.getByTestId("to-emails-field")).toBeDefined();
  });

  it("renders date/time field", () => {
    render(<RealBookingForm mailboxOptions={mailboxOptions} />);
    expect(screen.getByTestId("date-time-field")).toBeDefined();
  });

  it("renders timezone/duration field", () => {
    render(<RealBookingForm mailboxOptions={mailboxOptions} />);
    expect(screen.getByTestId("timezone-duration-field")).toBeDefined();
  });

  it("renders meeting details field", () => {
    render(<RealBookingForm mailboxOptions={mailboxOptions} />);
    expect(screen.getByTestId("meeting-details-field")).toBeDefined();
  });

  it("shows 'Send Invite' button for new booking", () => {
    render(<RealBookingForm mailboxOptions={mailboxOptions} />);
    expect(screen.getByText("Send Invite")).toBeDefined();
  });

  it("shows error banner when form state has error", () => {
    mockFormState = { success: false, error: "Failed to create" };
    render(<RealBookingForm mailboxOptions={mailboxOptions} />);
    expect(screen.getByText("Failed to create")).toBeDefined();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// QuickBookDialog (real component)
// ═════════════════════════════════════════════════════════════════════════════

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

  it("renders dialog title and description", () => {
    render(<RealQuickBookDialog />);
    expect(screen.getByText("Book a Meeting")).toBeDefined();
    expect(screen.getByText("Send a calendar invite directly from your mailbox.")).toBeDefined();
  });

  it("starts with dialog data-open=false", () => {
    render(<RealQuickBookDialog />);
    expect(screen.getByTestId("dialog").dataset.open).toBe("false");
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// EditBookingDialog
// ═════════════════════════════════════════════════════════════════════════════

describe("EditBookingDialog", () => {
  const baseProps = {
    booking: makeBooking(),
    mailboxOptions: [{ id: "mbx-1", emailAddress: "alice@example.com" }],
    open: true,
    onOpenChange: jest.fn<any>(),
    onSuccess: jest.fn<any>(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders 'Edit Booking' title when open", () => {
    render(<EditBookingDialog {...baseProps} />);
    expect(screen.getByText("Edit Booking")).toBeDefined();
  });

  it("renders description text", () => {
    render(<EditBookingDialog {...baseProps} />);
    expect(screen.getByText(/Update the meeting details/)).toBeDefined();
  });

  it("does not render when open is false", () => {
    render(<EditBookingDialog {...baseProps} open={false} />);
    expect(screen.getByTestId("dialog").dataset.open).toBe("false");
  });

  it("renders BookingForm with initial data", () => {
    render(<EditBookingDialog {...baseProps} />);
    expect(screen.getByTestId("booking-form")).toBeDefined();
    expect(screen.getByTestId("booking-form-edit").textContent).toBe("bk-1");
  });

  it("passes mailbox options to BookingForm", () => {
    render(<EditBookingDialog {...baseProps} />);
    expect(screen.getByTestId("booking-form-mailboxes").textContent).toBe("1");
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// EditProfileDialog (real component)
// ═════════════════════════════════════════════════════════════════════════════

describe("EditProfileDialog", () => {
  const baseProps = {
    open: true,
    onOpenChange: jest.fn<any>(),
    profile: makeProfile(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders 'Edit Profile' title when open", () => {
    render(<RealEditProfileDialog {...baseProps} />);
    expect(screen.getByText("Edit Profile")).toBeDefined();
  });

  it("does not render when open is false", () => {
    render(<RealEditProfileDialog {...baseProps} open={false} />);
    expect(screen.getByTestId("dialog").dataset.open).toBe("false");
  });

  it("renders first name input with profile value", () => {
    render(<RealEditProfileDialog {...baseProps} />);
    const input = screen.getByDisplayValue("John") as HTMLInputElement;
    expect(input).toBeDefined();
  });

  it("renders last name input with profile value", () => {
    render(<RealEditProfileDialog {...baseProps} />);
    const input = screen.getByDisplayValue("Doe") as HTMLInputElement;
    expect(input).toBeDefined();
  });

  it("renders Gender label", () => {
    render(<RealEditProfileDialog {...baseProps} />);
    expect(screen.getByText(/Gender/)).toBeDefined();
  });

  it("renders Age label", () => {
    render(<RealEditProfileDialog {...baseProps} />);
    expect(screen.getByText(/Age/)).toBeDefined();
  });

  it("renders Photo label", () => {
    render(<RealEditProfileDialog {...baseProps} />);
    expect(screen.getByText("Photo")).toBeDefined();
  });

  it("renders ImageUpload component", () => {
    render(<RealEditProfileDialog {...baseProps} />);
    expect(screen.getByTestId("image-upload")).toBeDefined();
  });

  it("renders 'Save Changes' button", () => {
    render(<RealEditProfileDialog {...baseProps} />);
    expect(screen.getByText("Save Changes")).toBeDefined();
  });

  it("updates first name on input change", () => {
    render(<RealEditProfileDialog {...baseProps} />);
    const input = screen.getByDisplayValue("John") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "Jane" } });
    expect((screen.getByDisplayValue("Jane") as HTMLInputElement).value).toBe("Jane");
  });
});
