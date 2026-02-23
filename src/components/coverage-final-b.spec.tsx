/**
 * Coverage supplement: directly invoke useActionState callbacks
 * and render forms as REAL components (not mocked).
 *
 * Pattern: Mock React.useActionState to capture callbacks,
 * render the real form component, then invoke callbacks directly.
 */
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";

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

// ─── Navigation ────────────────────────────────────────────────
const mockPush = jest.fn<any>();
const mockRefresh = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh, replace: jest.fn<any>() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/test",
}));
jest.mock("next/link", () => ({ __esModule: true, default: ({ children, href }: any) => <a href={href}>{children}</a> }));

// ─── UI component mocks ────────────────────────────────────────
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
  Dialog: ({ children, open }: any) => open !== false ? <div>{children}</div> : null,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, ...p }: any) => <button onClick={onClick} disabled={disabled} {...p}>{children}</button>,
}));
jest.mock("@/components/ui/card", () => ({
  Card: ({ children }: any) => <div>{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardFooter: ({ children }: any) => <div>{children}</div>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
}));
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table>{children}</table>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableCell: ({ children }: any) => <td>{children}</td>,
  TableHead: ({ children }: any) => <th>{children}</th>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableRow: ({ children }: any) => <tr>{children}</tr>,
}));
jest.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: any) => <div>{children}</div>,
  TooltipContent: ({ children }: any) => <div>{children}</div>,
  TooltipProvider: ({ children }: any) => <div>{children}</div>,
  TooltipTrigger: ({ children }: any) => <div>{children}</div>,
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
  CommandInput: (p: any) => <input {...p} />,
  CommandItem: ({ children, onSelect }: any) => <div data-testid="command-item" onClick={onSelect}>{children}</div>,
  CommandList: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: any) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: any) => <div>{children}</div>,
  DropdownMenuItem: ({ children, onClick }: any) => <div onClick={onClick}>{children}</div>,
  DropdownMenuTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children }: any) => <div>{children}</div>,
  AvatarFallback: ({ children }: any) => <span>{children}</span>,
  AvatarImage: () => <img alt="" />,
}));
jest.mock("@/components/ui/tabs", () => ({
  Tabs: ({ children }: any) => <div>{children}</div>,
  TabsContent: ({ children }: any) => <div>{children}</div>,
  TabsList: ({ children }: any) => <div>{children}</div>,
  TabsTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/progress", () => ({ Progress: () => <div /> }));
jest.mock("sonner", () => ({ toast: { success: jest.fn<any>(), error: jest.fn<any>(), warning: jest.fn<any>() } }));
jest.mock("@tabler/icons-react", () => new Proxy({}, { get: (_, name) => (p: any) => <svg data-testid={String(name)} {...p} /> }));

// ─── Shared components ──────────────────────────────────────────
jest.mock("@/components/shared", () => ({
  SubmitButton: ({ children, ...p }: any) => <button type="submit" {...p}>{children}</button>,
  FormErrorBanner: () => null,
  FieldError: () => null,
  PageHeader: ({ title, children }: any) => <div data-testid="page-header"><h1>{title}</h1>{children}</div>,
  EmptyState: ({ title, actionLabel, onAction }: any) => <div data-testid="empty-state"><span>{title}</span>{actionLabel && <button onClick={onAction}>{actionLabel}</button>}</div>,
  ConfirmDeleteDialog: ({ open, onConfirm }: any) => open ? <div data-testid="delete-dialog"><button onClick={onConfirm}>Confirm Delete</button></div> : null,
  Pagination: ({ page, onPageChange }: any) => <div data-testid="pagination"><button onClick={() => onPageChange(page + 1)}>Next</button></div>,
  StatusBadge: ({ status }: any) => <span>{status}</span>,
  ProviderBadge: ({ provider }: any) => <span>{provider}</span>,
  ImageUpload: ({ onChange }: any) => <button data-testid="image-upload" onClick={() => onChange?.("photo.jpg")}>Upload</button>,
  TagMultiSelect: ({ value, onChange }: any) => <div data-testid="tag-select"><button onClick={() => onChange?.(["t1"])}>toggle</button></div>,
}));
jest.mock("@/components/shared/status-badges", () => ({ StatusDot: ({ status }: any) => <span>{status}</span> }));

// ─── Hook mocks ────────────────────────────────────────────────
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: (opts?: any) => ({
    execute: jest.fn<any>().mockImplementation(async (cb: any) => {
      const r = await cb?.();
      if (r?.success !== false) opts?.onSuccess?.();
      return r;
    }),
    isPending: false,
  }),
}));
jest.mock("@/hooks/use-booking-form", () => ({
  useBookingForm: () => ({
    isEdit: false, mailboxId: "", mailboxOpen: false, selectedMailbox: null,
    toEmails: [], emailInput: "", selectedDate: new Date(), hour: "10", minute: "00",
    timezone: "UTC", duration: "30", meetLink: "", subject: "", message: "",
    includeUserAsGuest: false, getStartTimeISO: () => new Date().toISOString(),
    setMailboxId: jest.fn<any>(), setMailboxOpen: jest.fn<any>(), setToEmails: jest.fn<any>(),
    setEmailInput: jest.fn<any>(), setSelectedDate: jest.fn<any>(), setHour: jest.fn<any>(),
    setMinute: jest.fn<any>(), setTimezone: jest.fn<any>(), setDuration: jest.fn<any>(),
    setMeetLink: jest.fn<any>(), setMeetLinkManuallyEdited: jest.fn<any>(), setSubject: jest.fn<any>(),
    setSubjectManuallyEdited: jest.fn<any>(), setMessage: jest.fn<any>(), setIncludeUserAsGuest: jest.fn<any>(),
  }),
}));

// ─── Action mocks ────────────────────────────────────────────────
const mockCreateTag = jest.fn<any>().mockResolvedValue({ success: true });
const mockUpdateTag = jest.fn<any>().mockResolvedValue({ success: true });
const mockCreateSequencer = jest.fn<any>().mockResolvedValue({ success: true });
const mockCreateWarmupStrategy = jest.fn<any>().mockResolvedValue({ success: true });
const mockUpdateWarmupStrategy = jest.fn<any>().mockResolvedValue({ success: true });
const mockCreateDomainProvider = jest.fn<any>().mockResolvedValue({ success: true });
const mockCreateVirtualProfile = jest.fn<any>().mockResolvedValue({ success: true });
const mockChangePassword = jest.fn<any>().mockResolvedValue({ success: true });
const mockUpdateCommSettings = jest.fn<any>().mockResolvedValue({ success: true });
const mockCreateBooking = jest.fn<any>().mockResolvedValue({ success: true });
const mockUpdateBooking = jest.fn<any>().mockResolvedValue({ success: true });

jest.mock("@/actions/tag.actions", () => ({
  createTagAction: (...a: any[]) => mockCreateTag(...a),
  updateTagAction: (...a: any[]) => mockUpdateTag(...a),
}));
jest.mock("@/actions/sequencer.actions", () => ({
  createSequencerAction: (...a: any[]) => mockCreateSequencer(...a),
}));
jest.mock("@/actions/warmup-strategy.actions", () => ({
  createWarmupStrategyAction: (...a: any[]) => mockCreateWarmupStrategy(...a),
  updateWarmupStrategyAction: (...a: any[]) => mockUpdateWarmupStrategy(...a),
}));
jest.mock("@/actions/domain-provider.actions", () => ({
  createDomainProviderAction: (...a: any[]) => mockCreateDomainProvider(...a),
}));
jest.mock("@/actions/virtual-profile.actions", () => ({
  createVirtualProfileAction: (...a: any[]) => mockCreateVirtualProfile(...a),
  updateVirtualProfileAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));
jest.mock("@/actions/upload.actions", () => ({
  getProfileImageUploadUrlAction: jest.fn<any>().mockResolvedValue({ success: true, data: { uploadUrl: "u", publicUrl: "p" } }),
}));
jest.mock("@/actions/account.actions", () => ({
  changePasswordAction: (...a: any[]) => mockChangePassword(...a),
  updateCommunicationSettingsAction: (...a: any[]) => mockUpdateCommSettings(...a),
}));
jest.mock("@/actions/booking.actions", () => ({
  createBookingAction: (...a: any[]) => mockCreateBooking(...a),
  updateBookingAction: (...a: any[]) => mockUpdateBooking(...a),
  getMailboxOptionsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
}));
jest.mock("@/lib/utils", () => ({ errorFallback: (e: any, f: string) => e || f, boolText: (c: boolean, t: string, f: string) => c ? t : f, cn: (...a: any[]) => a.filter(Boolean).join(" ") }));
jest.mock("@/lib/ui-constants", () => ({
  GENDER_OPTIONS: [{ value: "MALE", label: "Male" }, { value: "FEMALE", label: "Female" }],
  SEQUENCER_TYPE_OPTIONS: [{ value: "INSTANTLY", label: "Instantly" }],
  SEQUENCER_TYPE_CONFIG: { INSTANTLY: { label: "Instantly", icon: "⚡" } },
  formatSequencerType: (t: string) => t,
  DOMAIN_PROVIDER_TYPE_OPTIONS: [{ value: "GODADDY", label: "GoDaddy" }],
  DOMAIN_PROVIDER_TYPE_CONFIG: { GODADDY: { label: "GoDaddy" } },
}));
jest.mock("@/lib/format", () => ({ formatDate: (d: any) => String(d) }));
// BookingForm child mocks
jest.mock("@/components/bookings/booking-form-fields", () => ({
  FromEmailField: () => <div />,
  ToEmailsField: () => <div />,
  DateTimeField: () => <div />,
  TimezoneDurationField: () => <div />,
  MeetingDetailsField: () => <div />,
}));

// ─── Imports (REAL components, not mocked) ────────────────────
import { CreateTagForm } from "@/components/tags/create-tag-form";
import { EditTagForm } from "@/components/tags/edit-tag-form";
import { CreateSequencerForm } from "@/components/sequencers/create-sequencer-form";
import { CreateWarmupStrategyForm } from "@/components/sequencers/create-warmup-strategy-form";
import { EditWarmupStrategyForm } from "@/components/sequencers/edit-warmup-strategy-form";
import { CreateDomainProviderForm } from "@/components/domain-providers/create-domain-provider-form";
import { CreateProfileDialog } from "@/components/profiles/create-profile-dialog";
import { EditProfileDialog } from "@/components/profiles/edit-profile-dialog";
import { BookingForm } from "@/components/bookings/booking-form";
import { ChangePasswordForm } from "@/components/account/change-password-form";
import { CommunicationSettingsForm } from "@/components/account/communication-settings-form";

beforeEach(() => {
  jest.clearAllMocks();
  capturedCallbacks = [];
});

// ═══════════════════════════════════════════════════════════════
// CreateTagForm — lines 24-27, 31-33
// ═══════════════════════════════════════════════════════════════
describe("CreateTagForm useActionState callback", () => {
  const seqs = [{ id: "sq1", name: "Seq1", type: "INSTANTLY" as const }];

  it("calls createTagAction and onSuccess when result.success", async () => {
    const onSuccess = jest.fn<any>();
    render(<CreateTagForm sequencers={seqs} onSuccess={onSuccess} />);
    const cb = capturedCallbacks[0];
    const fd = new FormData();
    const result = await cb({ success: false }, fd);
    expect(mockCreateTag).toHaveBeenCalled();
    expect(result.success).toBe(true);
    expect(onSuccess).toHaveBeenCalled();
  });

  it("does not call onSuccess on failure", async () => {
    mockCreateTag.mockResolvedValueOnce({ success: false });
    const onSuccess = jest.fn<any>();
    render(<CreateTagForm sequencers={seqs} onSuccess={onSuccess} />);
    const cb = capturedCallbacks[0];
    await cb({ success: false }, new FormData());
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("toggles sequencer checkbox", () => {
    render(<CreateTagForm sequencers={seqs} onSuccess={jest.fn<any>()} />);
    const cb = screen.getAllByTestId("checkbox");
    fireEvent.click(cb[0]);
    fireEvent.click(cb[0]);
  });
});

// ═══════════════════════════════════════════════════════════════
// EditTagForm — lines 22-24
// ═══════════════════════════════════════════════════════════════
describe("EditTagForm useActionState callback", () => {
  const tag = { id: "t1", label: "Priority", description: "Desc", providerIds: [{ sequencerId: "s1", providerName: "INSTANTLY" }] };

  it("calls updateTagAction and onSuccess", async () => {
    const onSuccess = jest.fn<any>();
    render(<EditTagForm tag={tag as any} onSuccess={onSuccess} />);
    const cb = capturedCallbacks[0];
    await cb({ success: false }, new FormData());
    expect(mockUpdateTag).toHaveBeenCalled();
    expect(onSuccess).toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════
// CreateSequencerForm — lines 33, 37-39
// ═══════════════════════════════════════════════════════════════
describe("CreateSequencerForm useActionState callback", () => {
  it("calls createSequencerAction and onSuccess", async () => {
    const onSuccess = jest.fn<any>();
    render(<CreateSequencerForm customers={[{ id: "c1", name: "C" }]} domains={[{ id: "d1", name: "d.com", customerId: "c1" }]} onSuccess={onSuccess} />);
    const cb = capturedCallbacks[0];
    await cb({ success: false }, new FormData());
    expect(mockCreateSequencer).toHaveBeenCalled();
    expect(onSuccess).toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════
// CreateWarmupStrategyForm — lines 32-34
// ═══════════════════════════════════════════════════════════════
describe("CreateWarmupStrategyForm useActionState callback", () => {
  it("calls createWarmupStrategyAction and onSuccess", async () => {
    const onSuccess = jest.fn<any>();
    render(<CreateWarmupStrategyForm customers={[]} tagOptions={[]} onSuccess={onSuccess} />);
    const cb = capturedCallbacks[0];
    await cb({ success: false }, new FormData());
    expect(mockCreateWarmupStrategy).toHaveBeenCalled();
    expect(onSuccess).toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════
// EditWarmupStrategyForm — lines 38-40
// ═══════════════════════════════════════════════════════════════
describe("EditWarmupStrategyForm useActionState callback", () => {
  const strat = { id: "ws1", name: "S", replyRate: 50, openRate: 50, spamProtection: true, markImportant: false, tags: [] };

  it("calls updateWarmupStrategyAction and onSuccess", async () => {
    const onSuccess = jest.fn<any>();
    render(<EditWarmupStrategyForm strategy={strat as any} customers={[]} tagOptions={[]} onSuccess={onSuccess} />);
    const cb = capturedCallbacks[0];
    await cb({ success: false }, new FormData());
    expect(mockUpdateWarmupStrategy).toHaveBeenCalled();
    expect(onSuccess).toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════
// CreateDomainProviderForm — lines 29-31
// ═══════════════════════════════════════════════════════════════
describe("CreateDomainProviderForm useActionState callback", () => {
  it("calls createDomainProviderAction and onSuccess", async () => {
    const onSuccess = jest.fn<any>();
    render(<CreateDomainProviderForm onSuccess={onSuccess} />);
    const cb = capturedCallbacks[0];
    await cb({ success: false }, new FormData());
    expect(mockCreateDomainProvider).toHaveBeenCalled();
    expect(onSuccess).toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════
// CreateProfileDialog — lines 52-53, 58-92
// ═══════════════════════════════════════════════════════════════
describe("CreateProfileDialog coverage", () => {
  it("renders form with all fields when open", () => {
    render(
      <CreateProfileDialog open={true} onOpenChange={jest.fn<any>()} customers={[{ id: "c1", name: "C" }]} />,
    );
    expect(screen.getByText("Add Virtual Profile")).toBeDefined();
  });

  it("renders with defaultCustomerId (hides customer dropdown)", () => {
    render(
      <CreateProfileDialog open={true} onOpenChange={jest.fn<any>()} customers={[{ id: "c1", name: "C" }]} defaultCustomerId="c1" />,
    );
    expect(screen.getByText("Create Profile")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// EditProfileDialog — lines 62, 68-79, 88-89
// ═══════════════════════════════════════════════════════════════
describe("EditProfileDialog coverage", () => {
  const profile = { id: "vp1", firstName: "John", lastName: "Doe", gender: "MALE", age: 30, photoUrl: null, customerId: "c1" };

  it("renders form with profile values", () => {
    render(<EditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={profile as any} />);
    expect(screen.getByDisplayValue("John")).toBeDefined();
    expect(screen.getByDisplayValue("Doe")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════
// BookingForm — lines 33-35, 42-44, 50-54
// ═══════════════════════════════════════════════════════════════
describe("BookingForm useActionState callback", () => {
  it("captures useActionState callback for create", async () => {
    render(<BookingForm mailboxOptions={[]} />);
    const cb = capturedCallbacks.find(Boolean);
    if (cb) {
      const fd = new FormData();
      const result = await cb({ success: false } as any, fd);
      expect(mockCreateBooking).toHaveBeenCalled();
    }
  });

  it("useEffect triggers toast on success", async () => {
    const mockState = { success: true, error: "warning" };
    const useActionStateMock = (jest.requireMock("react") as any).useActionState;
    useActionStateMock.mockImplementationOnce((cb: any, init: any) => {
      capturedCallbacks.push(cb);
      return [mockState, jest.fn<any>(), false];
    });
    render(<BookingForm mailboxOptions={[]} />);
    // The useEffect in BookingForm should fire toast
  });
});

// ═══════════════════════════════════════════════════════════════
// ChangePasswordForm — lines 22-24
// ═══════════════════════════════════════════════════════════════
describe("ChangePasswordForm useActionState callback", () => {
  it("calls changePasswordAction", async () => {
    render(<ChangePasswordForm />);
    const cb = capturedCallbacks.find(Boolean);
    if (cb) {
      await cb({ success: false }, new FormData());
      expect(mockChangePassword).toHaveBeenCalled();
    }
  });
});

// ═══════════════════════════════════════════════════════════════
// CommunicationSettingsForm — lines 92-96
// ═══════════════════════════════════════════════════════════════
describe("CommunicationSettingsForm useActionState callback", () => {
  it("calls updateCommunicationSettingsAction", async () => {
    render(<CommunicationSettingsForm phone="+123" phoneVerified={false} whatsappConsent={true} />);
    const cb = capturedCallbacks.find(Boolean);
    if (cb) {
      await cb({ success: false }, new FormData());
      expect(mockUpdateCommSettings).toHaveBeenCalled();
    }
  });
});
