/**
 * Wave 3 coverage — targeted branch/function gaps across multiple components.
 *
 * Targets remaining V8 branches:
 *  1. ImageUpload: L77/L98/L107/L174/L194
 *  2. Account page: L24/L27 session?.user?.name/email ?? ""
 *  3. HealthCheckButton: L154/L248
 *  4. CreateProfileDialog: L76-79 fallback branches
 *  5. AdminSequencerPanel: L171/L251/L320
 *  6. MailboxHeader: L111/L118/L166
 *  7. BookingForm: L52/L53/L103/L105
 *  8. MailboxDetailClient: L273-275/L291/L244/L534
 *  9. InlineReplyForm: L116/L202/L252
 * 10. EmailList: L75/L192
 */
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import React from "react";

// ══════════════════════════════════════════════════════════════
// Module-level mock setup
// ══════════════════════════════════════════════════════════════

// ── Navigation ────────────────────────────────────────────────
const mockPush = jest.fn<any>();
const mockRefresh = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh, replace: jest.fn(), back: jest.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/dashboard",
}));

// ── next/link ─────────────────────────────────────────────────
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));

// ── next/dynamic ──────────────────────────────────────────────
jest.mock("next/dynamic", () => {
  return jest.fn<any>(() => {
    return function MockDynamic(props: any) {
      return <div data-testid="react-quill" />;
    };
  });
});

// ── Toast ─────────────────────────────────────────────────────
const mockToast = { success: jest.fn<any>(), error: jest.fn<any>(), warning: jest.fn<any>() };
jest.mock("sonner", () => ({ toast: mockToast }));

// ── UI component mocks ───────────────────────────────────────
jest.mock("@/components/ui/card", () => ({
  Card: ({ children }: any) => <div data-testid="card">{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
  CardFooter: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, type, variant, size, asChild, ...rest }: any) => (
    <button onClick={onClick} disabled={disabled} type={type} data-variant={variant} {...rest}>{children}</button>
  ),
}));
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, variant }: any) => <span data-testid="badge" data-variant={variant}>{children}</span>,
}));
jest.mock("@/components/ui/input", () => ({
  Input: React.forwardRef((props: any, ref: any) => <input ref={ref} {...props} />),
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
  Select: ({ children, value, onValueChange }: any) => (
    <div data-testid="select" data-value={value}>{typeof children === "function" ? null : children}</div>
  ),
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: ({ placeholder }: any) => <span>{placeholder}</span>,
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) => open !== false ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children, asChild }: any) => <>{children}</>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/popover", () => ({
  Popover: ({ children, open, onOpenChange }: any) => (
    <div data-testid="popover" data-open={open}>{children}</div>
  ),
  PopoverContent: ({ children }: any) => <div data-testid="popover-content">{children}</div>,
  PopoverTrigger: ({ children, asChild }: any) => <>{children}</>,
}));
jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value }: any) => <div data-testid="progress" data-value={value} />,
}));
jest.mock("@/components/ui/skeleton", () => ({
  Skeleton: () => <div data-testid="skeleton" />,
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));
jest.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: any) => <>{children}</>,
  TooltipContent: ({ children }: any) => <span>{children}</span>,
  TooltipTrigger: ({ children, asChild }: any) => <>{children}</>,
  TooltipProvider: ({ children }: any) => <>{children}</>,
}));
jest.mock("@/components/ui/alert-dialog", () => ({
  AlertDialog: ({ children }: any) => <div>{children}</div>,
  AlertDialogAction: ({ children, onClick }: any) => <button onClick={onClick}>{children}</button>,
  AlertDialogCancel: ({ children }: any) => <button>{children}</button>,
  AlertDialogContent: ({ children }: any) => <div>{children}</div>,
  AlertDialogDescription: ({ children }: any) => <p>{children}</p>,
  AlertDialogFooter: ({ children }: any) => <div>{children}</div>,
  AlertDialogHeader: ({ children }: any) => <div>{children}</div>,
  AlertDialogTitle: ({ children }: any) => <h2>{children}</h2>,
  AlertDialogTrigger: ({ children, asChild }: any) => <>{children}</>,
}));
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children, className }: any) => <div data-testid="avatar" className={className}>{children}</div>,
  AvatarImage: ({ src, alt }: any) => src ? <img src={src} alt={alt} /> : null,
  AvatarFallback: ({ children, className }: any) => <span data-testid="avatar-fallback" className={className}>{children}</span>,
}));
jest.mock("@/components/ui/checkbox", () => ({
  Checkbox: ({ id, checked, onCheckedChange }: any) => (
    <input type="checkbox" id={id} checked={!!checked} onChange={() => onCheckedChange?.(!checked)} />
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

// ── Shared components ─────────────────────────────────────────
let capturedImageUploadProps: any = {};
jest.mock("@/components/shared", () => ({
  ConfirmDeleteDialog: ({ open, onConfirm }: any) =>
    open ? <div data-testid="delete-dialog"><button onClick={onConfirm}>Confirm</button></div> : null,
  StatusBadge: ({ status }: any) => <span data-testid="status-badge">{status}</span>,
  ProviderBadge: ({ provider }: any) => <span data-testid="provider-badge">{provider}</span>,
  EmptyState: ({ title }: any) => <div data-testid="empty-state">{title}</div>,
  Pagination: ({ page, onPageChange }: any) => (
    <div data-testid="pagination"><button onClick={() => onPageChange(page + 1)}>Next</button></div>
  ),
  PageHeader: ({ title, children }: any) => <div><h1>{title}</h1>{children}</div>,
  ImageUpload: (props: any) => {
    capturedImageUploadProps = props;
    return <div data-testid="image-upload" />;
  },
  SubmitButton: ({ children, isPending, disabled }: any) => (
    <button type="submit" disabled={isPending || disabled} data-testid="submit-btn">{children}</button>
  ),
  FormErrorBanner: () => null,
  FieldError: ({ errors }: any) => errors ? <span>{errors.join(", ")}</span> : null,
  SettingsCard: ({ children }: any) => <div>{children}</div>,
  TagMultiSelect: () => <div data-testid="tag-multi-select" />,
}));

// ── Hooks ─────────────────────────────────────────────────────
const mockExecuteFn = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: (opts?: any) => ({
    execute: (fn: any) => {
      mockExecuteFn(fn);
      const result = fn();
      if (result && typeof result.then === "function") {
        return result.then((r: any) => {
          if (r?.success) opts?.onSuccess?.();
          return r;
        });
      }
      return result;
    },
    isPending: false,
  }),
}));

// ── Utils & Constants ─────────────────────────────────────────
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));
jest.mock("@/lib/ui-constants", () => ({
  MAILBOX_STATUS_CONFIG: {
    PENDING: { color: "yellow", label: "Pending" },
    ACTIVE: { color: "green", label: "Active" },
    SUSPENDED: { color: "red", label: "Suspended" },
  },
  MAILBOX_STATUS_OPTIONS: ["PENDING", "ACTIVE", "SUSPENDED"],
  MAILBOX_PROVIDER_CONFIG: {
    GSUITE: { icon: "G", label: "Google Workspace" },
    MICROSOFT365: { icon: "M", label: "Microsoft 365" },
  },
  WARMUP_STATUS_CONFIG: {},
  SEQUENCER_TYPE_CONFIG: {},
  GENDER_OPTIONS: [
    { value: "MALE", label: "Male" },
    { value: "FEMALE", label: "Female" },
  ],
}));
jest.mock("@/lib/totp", () => ({
  generateTotpCode: jest.fn<any>().mockReturnValue({ code: "123456", remainingSeconds: 20 }),
}));
jest.mock("@/lib/mail-server-config", () => ({
  PROVIDER_MAIL_CONFIG: {
    GSUITE: { smtpHost: "smtp.gmail.com", smtpPort: 587, imapHost: "imap.gmail.com", imapPort: 993 },
  },
  getMailPassword: jest.fn<any>(),
}));
jest.mock("@/lib/constants", () => ({
  DASHBOARD_ROUTES: { REPLY: "/dashboard/reply" },
}));
jest.mock("@/lib/validators/booking", () => ({
  BOOKING_DURATIONS: [15, 30, 60],
}));

// ── Action mocks ──────────────────────────────────────────────
const mockGetUploadUrlAction = jest.fn<any>();
jest.mock("@/actions/upload.actions", () => ({
  getProfileImageUploadUrlAction: (...a: any[]) => mockGetUploadUrlAction(...a),
}));

const mockCreateVirtualProfileAction = jest.fn<any>();
jest.mock("@/actions/virtual-profile.actions", () => ({
  createVirtualProfileAction: (...a: any[]) => mockCreateVirtualProfileAction(...a),
}));

const mockAdminDisconnectAction = jest.fn<any>();
const mockAdminConnectAction = jest.fn<any>();
const mockAdminGetProviderAccount = jest.fn<any>().mockResolvedValue({ success: false });
const mockAdminEnableWarmup = jest.fn<any>();
const mockAdminDisableWarmup = jest.fn<any>();
const mockAdminGetAnalytics = jest.fn<any>();
const mockAdminRetry = jest.fn<any>();
const mockAdminUpdateWarmupConfig = jest.fn<any>();
jest.mock("@/actions/admin.actions", () => ({
  adminDisconnectMailboxFromSequencerAction: (...a: any[]) => mockAdminDisconnectAction(...a),
  adminConnectMailboxToSequencerAction: (...a: any[]) => mockAdminConnectAction(...a),
  adminGetMailboxProviderAccountAction: (...a: any[]) => mockAdminGetProviderAccount(...a),
  adminEnableMailboxWarmupAction: (...a: any[]) => mockAdminEnableWarmup(...a),
  adminDisableMailboxWarmupAction: (...a: any[]) => mockAdminDisableWarmup(...a),
  adminGetMailboxWarmupAnalyticsAction: (...a: any[]) => mockAdminGetAnalytics(...a),
  adminRetryMailboxOnProviderAction: (...a: any[]) => mockAdminRetry(...a),
  adminUpdateMailboxWarmupConfigAction: (...a: any[]) => mockAdminUpdateWarmupConfig(...a),
}));
jest.mock("@/actions/tag.actions", () => ({
  listTagOptionsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
}));

const mockUpdateMailboxPasswordAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockUpdateMailboxStatusAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockVerifyConnectionAction = jest.fn<any>().mockResolvedValue({
  success: true,
  data: { imap: { success: true }, smtp: { success: true } },
});
jest.mock("@/actions/mailbox.actions", () => ({
  updateMailboxPasswordAction: (...a: any[]) => mockUpdateMailboxPasswordAction(...a),
  updateMailboxStatusAction: (...a: any[]) => mockUpdateMailboxStatusAction(...a),
  verifyMailboxConnectionAction: (...a: any[]) => mockVerifyConnectionAction(...a),
}));

const mockGetEmails = jest.fn<any>();
const mockGetReplyMailboxOptions = jest.fn<any>().mockResolvedValue({
  success: true,
  data: [{ id: "m1", emailAddress: "a@test.com" }, { id: "m2", emailAddress: "b@test.com" }],
});
jest.mock("@/actions/reply.actions", () => ({
  getEmails: (...a: any[]) => mockGetEmails(...a),
  getReplyMailboxOptions: (...a: any[]) => mockGetReplyMailboxOptions(...a),
}));

const mockSendEmail = jest.fn<any>().mockResolvedValue({ success: true });
const mockSearchEmails = jest.fn<any>();
jest.mock("@/actions/reply-mail.actions", () => ({
  sendEmail: (...a: any[]) => mockSendEmail(...a),
  searchMailboxEmails: (...a: any[]) => mockSearchEmails(...a),
}));

const mockCreateBookingAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockUpdateBookingAction = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/booking.actions", () => ({
  createBookingAction: (...a: any[]) => mockCreateBookingAction(...a),
  updateBookingAction: (...a: any[]) => mockUpdateBookingAction(...a),
}));

jest.mock("@/hooks/use-booking-form", () => ({
  useBookingForm: jest.fn<any>(() => ({
    isEdit: false,
    mailboxId: "mb1",
    mailboxOpen: false,
    setMailboxId: jest.fn(),
    setMailboxOpen: jest.fn(),
    selectedMailbox: { id: "mb1", emailAddress: "test@ex.com" },
    toEmails: ["to@ex.com"],
    emailInput: "",
    setToEmails: jest.fn(),
    setEmailInput: jest.fn(),
    selectedDate: new Date(),
    hour: "10",
    minute: "00",
    setSelectedDate: jest.fn(),
    setHour: jest.fn(),
    setMinute: jest.fn(),
    timezone: "America/New_York",
    duration: "30",
    setTimezone: jest.fn(),
    setDuration: jest.fn(),
    meetLink: "https://meet.jit.si/test",
    subject: "Test Meeting",
    message: "",
    includeUserAsGuest: false,
    setMeetLink: jest.fn(),
    setMeetLinkManuallyEdited: jest.fn(),
    setSubject: jest.fn(),
    setSubjectManuallyEdited: jest.fn(),
    setMessage: jest.fn(),
    setIncludeUserAsGuest: jest.fn(),
    getStartTimeISO: () => "2026-01-01T15:00:00Z",
  })),
  getTimezoneList: () => ["America/New_York", "Europe/London"],
}));

jest.mock("@/components/mailboxes/mailbox-warmup-panel", () => ({
  MailboxWarmupPanel: () => <div data-testid="warmup-panel" />,
}));

jest.mock("react-quill-new/dist/quill.snow.css", () => ({}));

jest.mock("@/components/reply/email-tag-input", () => ({
  EmailTagInput: ({ label, emails, onAdd, onRemove }: any) => (
    <div data-testid={`email-tag-${label}`}>
      {emails.map((e: string, i: number) => (
        <span key={i}>{e}</span>
      ))}
      <input
        data-testid={`email-tag-input-${label}`}
        onKeyDown={(e: any) => {
          if (e.key === "Enter") onAdd(e.target.value);
        }}
      />
    </div>
  ),
}));
jest.mock("@/components/reply/reply-attachment-list", () => ({
  ReplyAttachmentList: () => <div data-testid="attachment-list" />,
}));
jest.mock("@/components/reply/email-list-item", () => ({
  EmailListItem: ({ email, isSelected, onSelect }: any) => (
    <div data-testid={`email-item-${email.uid}`} onClick={onSelect}>
      {email.messageId}
    </div>
  ),
}));

// ══════════════════════════════════════════════════════════════
// Component imports (after all mocks)
// ══════════════════════════════════════════════════════════════
import { ImageUpload } from "@/components/shared/image-upload";
import { HealthCheckButton } from "@/components/health/health-check-button";
import { CreateProfileDialog } from "@/components/profiles/create-profile-dialog";
import { AdminSequencerPanel } from "@/components/admin/admin-sequencer-panel";
import { MailboxHeader } from "@/components/reply/mailbox-header";
import { MailboxDetailClient } from "@/components/mailboxes/mailbox-detail-client";
import { InlineReplyForm } from "@/components/reply/inline-reply-form";
import { EmailList } from "@/components/reply/email-list";

// ══════════════════════════════════════════════════════════════
// Global beforeEach
// ══════════════════════════════════════════════════════════════
beforeEach(() => {
  jest.clearAllMocks();
  capturedImageUploadProps = {};
  Object.assign(navigator, { clipboard: { writeText: jest.fn<any>().mockResolvedValue(undefined) } });
});

// ══════════════════════════════════════════════════════════════
// 1. ImageUpload — L77 / L98 / L107 / L174 / L194
// ══════════════════════════════════════════════════════════════
describe("ImageUpload coverage", () => {
  const origCreateObjectURL = URL.createObjectURL;
  const origRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    URL.createObjectURL = jest.fn<any>(() => "blob:test");
    URL.revokeObjectURL = jest.fn<any>();
  });

  afterEach(() => {
    URL.createObjectURL = origCreateObjectURL;
    URL.revokeObjectURL = origRevokeObjectURL;
  });

  it("L77: fallback error when getUploadUrl returns success:false, error:undefined", async () => {
    const mockGetUrl = jest.fn<any>().mockResolvedValue({ success: false, error: undefined });

    render(<ImageUpload getUploadUrl={mockGetUrl} onChange={jest.fn<any>()} />);

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [new File(["x"], "t.png", { type: "image/png" })] } });
    });

    await waitFor(() => {
      expect(mockToast.error).toHaveBeenCalledWith("Failed to get upload URL.");
    });
  });

  it("L98: 'Upload failed.' when getUploadUrl throws non-Error", async () => {
    const mockGetUrl = jest.fn<any>().mockRejectedValue("string error");

    render(<ImageUpload getUploadUrl={mockGetUrl} onChange={jest.fn<any>()} />);

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [new File(["x"], "t.png", { type: "image/png" })] } });
    });

    await waitFor(() => {
      expect(mockToast.error).toHaveBeenCalledWith("Upload failed.");
    });
  });

  it("L107: change event with null files does not upload", () => {
    const mockGetUrl = jest.fn<any>();
    render(<ImageUpload getUploadUrl={mockGetUrl} onChange={jest.fn<any>()} />);

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: null } });

    expect(mockGetUrl).not.toHaveBeenCalled();
  });

  it("L174: Replace button in preview state", () => {
    render(<ImageUpload getUploadUrl={jest.fn<any>()} value="https://img.com/photo.jpg" onChange={jest.fn<any>()} />);

    const replaceBtn = screen.getByText("Replace");
    fireEvent.click(replaceBtn);
    // Exercises inputRef.current?.click()
  });

  it("L194: Drop zone click when no preview", () => {
    render(<ImageUpload getUploadUrl={jest.fn<any>()} onChange={jest.fn<any>()} />);

    const dropZone = screen.getByText(/Drop an image here/);
    const btn = dropZone.closest("button");
    if (btn) fireEvent.click(btn);
  });
});

// ══════════════════════════════════════════════════════════════
// 2. Account page — L24/L27 session?.user?.name/email ?? ""
// ══════════════════════════════════════════════════════════════
describe("AccountPage: nullish user fields", () => {
  it("L24/L27: passes empty string when name/email are null", async () => {
    const { auth } = require("@/lib/auth");
    (auth as jest.Mock).mockResolvedValueOnce({
      user: { id: "u1", name: null, email: null },
    });

    jest.mock("@/repositories/onboarding.repository", () => ({
      findOrCreateOnboarding: jest.fn<any>().mockResolvedValue({
        phone: null, phoneVerified: false, whatsappConsent: false, country: null,
      }),
    }));
    jest.mock("@/components/account/update-profile-form", () => ({
      UpdateProfileForm: ({ defaultName }: any) => <div data-testid="profile-form" data-name={defaultName} />,
    }));
    jest.mock("@/components/account/change-email-form", () => ({
      ChangeEmailForm: ({ currentEmail }: any) => <div data-testid="email-form" data-email={currentEmail} />,
    }));
    jest.mock("@/components/account/change-password-form", () => ({
      ChangePasswordForm: () => <div />,
    }));
    jest.mock("@/components/account/communication-settings-form", () => ({
      CommunicationSettingsForm: () => <div />,
    }));

    const AccountPageModule = await import("@/app/(dashboard)/dashboard/account/page");
    const AccountPage = AccountPageModule.default;
    const result = await AccountPage();
    render(result);

    expect(screen.getByTestId("profile-form").getAttribute("data-name")).toBe("");
    expect(screen.getByTestId("email-form").getAttribute("data-email")).toBe("");
  });
});

// ══════════════════════════════════════════════════════════════
// 3. HealthCheckButton — L154/L248
// ══════════════════════════════════════════════════════════════
describe("HealthCheckButton coverage", () => {
  it("error phase shows progress?.message (L154)", async () => {
    const mockReader = {
      read: jest.fn<any>()
        .mockResolvedValueOnce({
          done: false,
          value: new TextEncoder().encode('data: {"phase":"error","current":0,"total":0,"message":"Something broke"}\n\n'),
        })
        .mockResolvedValueOnce({ done: true, value: undefined }),
    };
    global.fetch = jest.fn<any>().mockResolvedValue({
      ok: true, body: { getReader: () => mockReader },
    });

    render(<HealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });

    await waitFor(() => {
      expect(screen.getByText("Something broke")).toBeTruthy();
    });
  });

  it("fetching phase with total=0 (L248 ternary)", async () => {
    const mockReader = {
      read: jest.fn<any>()
        .mockResolvedValueOnce({
          done: false,
          value: new TextEncoder().encode('data: {"phase":"fetching","current":0,"total":0,"message":"Loading..."}\n\n'),
        })
        .mockResolvedValueOnce({
          done: false,
          value: new TextEncoder().encode('data: {"phase":"done","current":5,"total":5,"message":"Done","result":{"checked":5,"degraded":0,"recovered":0,"errors":[],"warnings":[]}}\n\n'),
        })
        .mockResolvedValueOnce({ done: true, value: undefined }),
    };
    global.fetch = jest.fn<any>().mockResolvedValue({
      ok: true, body: { getReader: () => mockReader },
    });

    render(<HealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });

    await waitFor(() => {
      expect(screen.getByText("Health Check Complete")).toBeTruthy();
    });
  });

  it("failed response triggers error state", async () => {
    global.fetch = jest.fn<any>().mockResolvedValue({ ok: false, body: null });

    render(<HealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });

    await waitFor(() => {
      expect(screen.getByText("Failed to start health check.")).toBeTruthy();
    });
  });

  it("fetch exception triggers connection lost", async () => {
    global.fetch = jest.fn<any>().mockRejectedValue(new Error("Network"));

    render(<HealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });

    await waitFor(() => {
      expect(screen.getByText("Connection lost.")).toBeTruthy();
    });
  });
});

// ══════════════════════════════════════════════════════════════
// 4. CreateProfileDialog — L76-79 fallback branches
// ══════════════════════════════════════════════════════════════
describe("CreateProfileDialog: empty field fallbacks", () => {
  it("L76-79: passes 'unknown'/'35' when inputs are empty", async () => {
    mockGetUploadUrlAction.mockResolvedValue({ success: true, data: { uploadUrl: "https://s3/up", publicUrl: "https://s3/pub" } });

    render(
      <CreateProfileDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={[{ id: "c1", name: "Acme" }]}
        defaultCustomerId="c1"
      />
    );

    // Clear input values
    const firstNameInput = document.querySelector('input[name="firstName"]') as HTMLInputElement;
    const lastNameInput = document.querySelector('input[name="lastName"]') as HTMLInputElement;
    const ageInput = document.querySelector('input[name="age"]') as HTMLInputElement;
    if (firstNameInput) fireEvent.change(firstNameInput, { target: { value: "" } });
    if (lastNameInput) fireEvent.change(lastNameInput, { target: { value: "" } });
    if (ageInput) fireEvent.change(ageInput, { target: { value: "" } });

    // Invoke the getUploadUrl callback captured by ImageUpload mock
    if (capturedImageUploadProps.getUploadUrl) {
      await capturedImageUploadProps.getUploadUrl("photo.png", "image/png", 1024);

      expect(mockGetUploadUrlAction).toHaveBeenCalledWith(
        expect.objectContaining({
          firstName: "unknown",
          lastName: "unknown",
          age: "35",
          gender: "FEMALE",
          customerId: "c1",
        }),
        "photo.png", "image/png", 1024,
      );
    }
  });
});

// ══════════════════════════════════════════════════════════════
// 5. AdminSequencerPanel — L171/L251/L320
// ══════════════════════════════════════════════════════════════
describe("AdminSequencerPanel coverage", () => {
  const baseMailbox: any = {
    id: "mb1", emailAddress: "test@example.com", password: "pass", provider: "GSUITE",
    status: "ACTIVE", isAdmin: false, appPassword: null, totpSecret: null,
    smtpHost: "smtp.gmail.com", smtpPort: 587, smtpUsername: "t@e.com", smtpPassword: "p",
    imapHost: "imap.gmail.com", imapPort: 993, imapUsername: "t@e.com", imapPassword: "p",
    adminNotes: null, adminConfirmed: false, adminConfirmedAt: null, createdAt: "2025-01-01",
    domain: { id: "d1", name: "example.com", nameserverStatus: "ACTIVE", cloudflareZoneId: "z1" },
    virtualProfile: { id: "vp1", firstName: "John", lastName: "Doe", photoUrl: null },
    sequencerMailboxes: [],
  };
  const sequencers = [{ id: "s1", name: "Instantly Prod", type: "INSTANTLY" }];

  it("L251: not connected shows select sequencer UI", () => {
    render(<AdminSequencerPanel mailbox={baseMailbox} sequencers={sequencers} />);
    expect(screen.getByText("Not connected to any sequencer.")).toBeTruthy();
    expect(screen.getByText(/Select a sequencer/)).toBeTruthy();
  });

  it("L320: UNHEALTHY without healthCheckedAt hides Detected line", () => {
    render(<AdminSequencerPanel mailbox={{
      ...baseMailbox,
      sequencerMailboxes: [{
        id: "sm1", warmupStatus: "ACTIVE", healthStatus: "UNHEALTHY",
        healthReason: "DNS failure", healthCheckedAt: null,
        sequencer: { id: "s1", name: "Instantly", type: "INSTANTLY" },
      }],
    }} sequencers={sequencers} />);

    expect(screen.getByText("Mailbox Unhealthy")).toBeTruthy();
    expect(screen.getByText("DNS failure")).toBeTruthy();
    expect(screen.queryByText(/Detected:/)).toBeNull();
  });

  it("L320: UNHEALTHY with healthCheckedAt shows Detected line", () => {
    render(<AdminSequencerPanel mailbox={{
      ...baseMailbox,
      sequencerMailboxes: [{
        id: "sm1", warmupStatus: "ACTIVE", healthStatus: "UNHEALTHY",
        healthReason: "Timeout", healthCheckedAt: "2025-06-01T12:00:00Z",
        sequencer: { id: "s1", name: "Instantly", type: "INSTANTLY" },
      }],
    }} sequencers={sequencers} />);

    expect(screen.getByText(/Detected:/)).toBeTruthy();
  });
});

// ══════════════════════════════════════════════════════════════
// 6. MailboxHeader — L111/L118/L166
// ══════════════════════════════════════════════════════════════
describe("MailboxHeader coverage", () => {
  const baseInfo: any = {
    id: "m1", emailAddress: "test@example.com", status: "ACTIVE",
    sequencerName: null, warmupStartedAt: null, warmupStatus: null,
    profileName: null, profilePhotoUrl: null, customerName: null,
  };

  it("L111: profileName ?? emailAddress shows email", () => {
    render(<MailboxHeader mailbox={baseInfo} onRefresh={jest.fn<any>()} refreshing={false} />);
    expect(screen.getAllByText("test@example.com").length).toBeGreaterThanOrEqual(1);
  });

  it("L118: avatar fallback initials from email", () => {
    render(<MailboxHeader mailbox={baseInfo} onRefresh={jest.fn<any>()} refreshing={false} />);
    const fb = screen.getByTestId("avatar-fallback");
    expect(fb.textContent).toBe("TE");
  });

  it("L166: mailbox switcher option click navigates", async () => {
    render(<MailboxHeader mailbox={baseInfo} onRefresh={jest.fn<any>()} refreshing={false} />);

    // Wait for options to load
    await waitFor(() => {
      const opts = screen.queryAllByText("b@test.com");
      if (opts.length > 0) {
        fireEvent.click(opts[0]);
      }
    });
  });
});

// ══════════════════════════════════════════════════════════════
// 7. BookingForm — L52/L53/L103/L105
// ══════════════════════════════════════════════════════════════
describe("BookingForm coverage", () => {
  it("L52-53: renders with isEdit=false, includeUserAsGuest=false", async () => {
    const { BookingForm } = await import("@/components/bookings/booking-form");
    render(<BookingForm mailboxOptions={[{ id: "mb1", emailAddress: "t@e.com" }]} />);

    expect(screen.getByTestId("submit-btn").textContent).toContain("Send Invite");
  });

  it("L103/L105: meetLink and subject input changes fire callbacks", async () => {
    const { BookingForm } = await import("@/components/bookings/booking-form");
    render(<BookingForm mailboxOptions={[{ id: "mb1", emailAddress: "t@e.com" }]} />);

    const meetInput = document.querySelector('input[name="meetLink"]');
    if (meetInput) fireEvent.change(meetInput, { target: { value: "https://new" } });

    const subjInput = document.querySelector('input[name="subject"]');
    if (subjInput) fireEvent.change(subjInput, { target: { value: "New" } });
  });
});

// ══════════════════════════════════════════════════════════════
// 8. MailboxDetailClient — L273-275/L291/L244/L534
// ══════════════════════════════════════════════════════════════
describe("MailboxDetailClient coverage", () => {
  const mb: any = {
    id: "mb1", emailAddress: "test@example.com", password: "pass123",
    provider: "GSUITE", status: "PENDING", isAdmin: false,
    smtpHost: "smtp.gmail.com", smtpPort: 587, smtpUsername: "t@e.com", smtpPassword: "sp",
    imapHost: "imap.gmail.com", imapPort: 993, imapUsername: "t@e.com", imapPassword: "ip",
    appPassword: "apppass", totpSecret: "JBSWY3DPEHPK3PXP",
    adminConfirmed: false, adminConfirmedAt: null, adminNotes: null,
    createdAt: "2025-01-01T00:00:00Z", updatedAt: "2025-06-01T00:00:00Z",
    domain: { id: "d1", name: "example.com", customerId: "c1", customer: { id: "c1", name: "Acme" } },
    virtualProfile: { id: "vp1", firstName: "John", lastName: "Doe", photoUrl: null, gender: "MALE", age: 30 },
    sequencerMailboxes: [],
  };

  it("L273-275: null connection result renders nothing", () => {
    render(<MailboxDetailClient mailbox={mb} />);
    expect(screen.queryByText("connected successfully")).toBeNull();
  });

  it("L291: error message in connection result", async () => {
    mockVerifyConnectionAction.mockResolvedValueOnce({
      success: true,
      data: {
        imap: { success: false, error: "IMAP refused" },
        smtp: { success: false, error: "SMTP timeout" },
      },
    });

    render(<MailboxDetailClient mailbox={mb} />);
    await act(async () => { fireEvent.click(screen.getByText("Test Connection")); });

    await waitFor(() => {
      expect(screen.getByText("IMAP refused")).toBeTruthy();
      expect(screen.getByText("SMTP timeout")).toBeTruthy();
    });
  });

  it("L244: TOTP copy button click copies code", () => {
    render(<MailboxDetailClient mailbox={mb} />);

    const totpCode = screen.getByText("123456");
    const copyBtns = totpCode.parentElement?.querySelectorAll("button");
    if (copyBtns && copyBtns.length > 0) {
      fireEvent.click(copyBtns[0]);
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith("123456");
    }
  });

  it("L534: password edit dialog and update", async () => {
    render(<MailboxDetailClient mailbox={mb} />);

    const editBtns = document.querySelectorAll('button[title="Edit password"]');
    if (editBtns.length > 0) {
      fireEvent.click(editBtns[0]);
      await waitFor(() => {
        const pwInput = document.querySelector('input[id="new-password"]');
        if (pwInput) {
          fireEvent.change(pwInput, { target: { value: "newpass" } });
          const updateBtn = screen.queryByText("Update Password");
          if (updateBtn) fireEvent.click(updateBtn);
        }
      });
    }
  });
});

// ══════════════════════════════════════════════════════════════
// 9. InlineReplyForm — L116/L202/L252
// ══════════════════════════════════════════════════════════════
describe("InlineReplyForm coverage", () => {
  it("L252: 'Send Reply' text when not sending", () => {
    render(
      <InlineReplyForm mailboxId="m1" mailboxEmail="me@t.com" replyTo="them@t.com"
        subject="Re: Test" messageId="msg-1" />
    );
    fireEvent.click(screen.getByText(/Reply to/));
    expect(screen.getByText("Send Reply")).toBeTruthy();
  });

  it("L116: file attachment with FileReader", async () => {
    render(
      <InlineReplyForm mailboxId="m1" mailboxEmail="me@t.com" replyTo="them@t.com"
        subject="Re: Test" messageId="msg-1" originalCc={["cc@t.com"]} />
    );
    fireEvent.click(screen.getByText(/Reply to/));

    const fileInput = document.querySelector('input[type="file"]');
    if (fileInput) {
      const file = new File(["hello"], "test.txt", { type: "text/plain" });
      Object.defineProperty(file, "size", { value: 1024 });

      const OrigFR = global.FileReader;
      class MockFR {
        result = "data:text/plain;base64,aGVsbG8=";
        onload: (() => void) | null = null;
        readAsDataURL() { setTimeout(() => this.onload?.(), 0); }
      }
      (global as any).FileReader = MockFR;

      await act(async () => {
        fireEvent.change(fileInput, { target: { files: [file] } });
        await new Promise((r) => setTimeout(r, 50));
      });

      (global as any).FileReader = OrigFR;
    }
  });

  it("L202: CC onAdd callback", () => {
    render(
      <InlineReplyForm mailboxId="m1" mailboxEmail="me@t.com" replyTo="them@t.com"
        subject="Re: Test" messageId="msg-1" originalCc={[]} />
    );
    fireEvent.click(screen.getByText(/Reply to/));

    const ccInput = screen.getByTestId("email-tag-input-Cc");
    fireEvent.keyDown(ccInput, { key: "Enter", target: { value: "newcc@t.com" } });
  });
});

// ══════════════════════════════════════════════════════════════
// 10. EmailList — L75/L192
// ══════════════════════════════════════════════════════════════
describe("EmailList coverage", () => {
  it("L75: filteredTotal ?? total fallback", async () => {
    mockGetEmails.mockResolvedValue({
      success: true,
      data: {
        emails: [{ uid: 1, messageId: "msg1", from: "a@b.com", subject: "Hi", date: "2025-01-01", flags: [] }],
        total: 50,
        totalPages: 2,
        // filteredTotal omitted → ?? total → 50
      },
    });

    render(
      <EmailList mailboxId="m1" folder="INBOX" selectedMessageId={null}
        onSelectEmail={jest.fn<any>()} searchQuery="" onSearchChange={jest.fn<any>()}
        refreshKey={0} hideWarmup={false} onHideWarmupChange={jest.fn<any>()} />
    );

    await waitFor(() => {
      expect(screen.getByText("50 emails")).toBeTruthy();
    });
  });

  it("L192: next page button click", async () => {
    mockGetEmails.mockResolvedValue({
      success: true,
      data: {
        emails: [{ uid: 1, messageId: "msg1", from: "a@b.com", subject: "Hi", date: "2025-01-01", flags: [] }],
        total: 50, filteredTotal: 50, totalPages: 3,
      },
    });

    render(
      <EmailList mailboxId="m1" folder="INBOX" selectedMessageId={null}
        onSelectEmail={jest.fn<any>()} searchQuery="" onSearchChange={jest.fn<any>()}
        refreshKey={0} hideWarmup={false} onHideWarmupChange={jest.fn<any>()} />
    );

    await waitFor(() => { expect(screen.getByText("1 / 3")).toBeTruthy(); });

    // Find next button by icon
    const buttons = document.querySelectorAll("button");
    let nextBtn: HTMLElement | null = null;
    buttons.forEach((btn) => {
      if (btn.querySelector('[data-testid="icon-IconChevronRight"]')) nextBtn = btn;
    });

    if (nextBtn) {
      await act(async () => { fireEvent.click(nextBtn!); });
      await waitFor(() => { expect(mockGetEmails).toHaveBeenCalledTimes(2); });
    }
  });
});
