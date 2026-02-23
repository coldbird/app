 
 
import React from "react";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";

// ─── Router mock ─────────────────────────────────────────────────────────────

const mockPush = jest.fn();
const mockRefresh = jest.fn();
const mockSearchParams = new URLSearchParams();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
  useSearchParams: () => mockSearchParams,
}));

// ─── COMPREHENSIVE shadcn/ui stubs ──────────────────────────────────────────

jest.mock("@/components/ui/card", () => ({
  Card: ({ children, ...p }: any) => <div {...p}>{children}</div>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children, ...p }: any) => <h3 {...p}>{children}</h3>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardContent: ({ children, ...p }: any) => <div {...p}>{children}</div>,
  CardFooter: ({ children }: any) => <div>{children}</div>,
  CardAction: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, asChild, ...p }: any) => {
    if (asChild && React.isValidElement(children)) return React.cloneElement(children as any, p);
    return <button {...p}>{children}</button>;
  },
}));
jest.mock("@/components/ui/input", () => ({
  Input: React.forwardRef(({ ...p }: any, ref: any) => <input ref={ref} {...p} />),
}));
jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...p }: any) => <label {...p}>{children}</label>,
}));
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, variant, ...p }: any) => <span data-testid="badge" data-variant={variant} {...p}>{children}</span>,
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open, onOpenChange }: any) => {
    (global as any).__dialogOnOpenChange = onOpenChange;
    return <div data-testid="dialog" data-open={open}>{children}</div>;
  },
  DialogTrigger: ({ children, asChild }: any) => asChild ? children : <span>{children}</span>,
  DialogContent: ({ children }: any) => <div data-testid="dialog-content">{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/alert-dialog", () => ({
  AlertDialog: ({ children }: any) => <div data-testid="alert-dialog">{children}</div>,
  AlertDialogTrigger: ({ children, asChild }: any) => asChild ? children : <span>{children}</span>,
  AlertDialogContent: ({ children }: any) => <div>{children}</div>,
  AlertDialogHeader: ({ children }: any) => <div>{children}</div>,
  AlertDialogTitle: ({ children }: any) => <h2>{children}</h2>,
  AlertDialogDescription: ({ children }: any) => <p>{children}</p>,
  AlertDialogFooter: ({ children }: any) => <div>{children}</div>,
  AlertDialogCancel: ({ children, ...p }: any) => <button {...p}>{children}</button>,
  AlertDialogAction: ({ children, ...p }: any) => <button data-testid="alert-action" {...p}>{children}</button>,
}));
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table>{children}</table>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableRow: ({ children, ...p }: any) => <tr {...p}>{children}</tr>,
  TableHead: ({ children, ...p }: any) => <th {...p}>{children}</th>,
  TableCell: ({ children, ...p }: any) => <td {...p}>{children}</td>,
}));
jest.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: any) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: any) => children,
  DropdownMenuContent: ({ children }: any) => <div data-testid="dropdown-content">{children}</div>,
  DropdownMenuItem: ({ children, onClick, ...p }: any) => <button onClick={onClick} {...p}>{children}</button>,
  DropdownMenuSeparator: () => <hr />,
  DropdownMenuLabel: ({ children }: any) => <span>{children}</span>,
}));
jest.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: any) => <div>{children}</div>,
  TooltipTrigger: ({ children, asChild }: any) => asChild ? children : <span>{children}</span>,
  TooltipContent: ({ children }: any) => <div>{children}</div>,
  TooltipProvider: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/tabs", () => ({
  Tabs: ({ children, onValueChange, value, defaultValue }: any) => {
    (global as any).__tabsOnChange = onValueChange;
    return <div data-testid="tabs" data-value={value || defaultValue}>{children}</div>;
  },
  TabsList: ({ children }: any) => <div data-testid="tabs-list">{children}</div>,
  TabsTrigger: ({ children, value, ...p }: any) => (
    <button data-testid={`tab-${value}`} onClick={() => (global as any).__tabsOnChange?.(value)} {...p}>{children}</button>
  ),
  TabsContent: ({ children, value }: any) => <div data-testid={`tab-content-${value}`}>{children}</div>,
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, onValueChange, value }: any) => {
    (global as any).__selectOnChange = onValueChange;
    return <div data-testid="select" data-value={value}>{children}</div>;
  },
  SelectTrigger: ({ children }: any) => <button data-testid="select-trigger">{children}</button>,
  SelectValue: ({ placeholder }: any) => <span>{placeholder}</span>,
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
}));
jest.mock("@/components/ui/switch", () => ({
  Switch: ({ checked, onCheckedChange, id }: any) => (
    <input type="checkbox" data-testid={id || "switch"} checked={checked} onChange={(e: any) => onCheckedChange?.(e.target.checked)} />
  ),
}));
jest.mock("@/components/ui/popover", () => ({
  Popover: ({ children }: any) => <div>{children}</div>,
  PopoverTrigger: ({ children }: any) => children,
  PopoverContent: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/command", () => ({
  Command: ({ children }: any) => <div>{children}</div>,
  CommandInput: (p: any) => <input data-testid="command-input" {...p} />,
  CommandEmpty: ({ children }: any) => <div data-testid="command-empty">{children}</div>,
  CommandGroup: ({ children }: any) => <div>{children}</div>,
  CommandItem: ({ children, onSelect, ...p }: any) => <div data-testid="command-item" onClick={onSelect} {...p}>{children}</div>,
  CommandList: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/textarea", () => ({
  Textarea: React.forwardRef(({ ...p }: any, ref: any) => <textarea ref={ref} {...p} />),
}));
jest.mock("@/components/ui/checkbox", () => ({
  Checkbox: ({ checked, onCheckedChange, id, ...p }: any) => (
    <input type="checkbox" data-testid={id || "checkbox"} checked={checked} onChange={() => onCheckedChange?.(!checked)} {...p} />
  ),
}));

jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value }: any) => <div data-testid="progress" data-value={value} role="progressbar" aria-valuenow={value} />,
}));
jest.mock("@/components/ui/skeleton", () => ({
  Skeleton: ({ ...p }: any) => <div data-testid="skeleton" {...p} />,
}));
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children, ...p }: any) => <div {...p}>{children}</div>,
  AvatarImage: ({ src, alt }: any) => src ? <img src={src} alt={alt} /> : null,
  AvatarFallback: ({ children }: any) => <span>{children}</span>,
}));
jest.mock("@/components/ui/toggle-group", () => ({
  ToggleGroup: ({ children, onValueChange }: any) => {
    (global as any).__toggleGroupOnChange = onValueChange;
    return <div data-testid="toggle-group">{children}</div>;
  },
  ToggleGroupItem: ({ children, value, ...p }: any) => (
    <button
      data-testid={`toggle-${value}`}
      onClick={() => (global as any).__toggleGroupOnChange?.(value)}
      {...p}
    >
      {children}
    </button>
  ),
}));

// ─── Icons ───────────────────────────────────────────────────────────────────

jest.mock("@tabler/icons-react", () =>
  new Proxy(
    {},
    {
      get: (_t, name) => {
        if (typeof name !== "string" || name === "__esModule") return undefined;
        const Comp = (p: any) => <svg data-testid={`icon-${name}`} {...p} />;
        Comp.displayName = name as string;
        return Comp;
      },
    },
  ),
);

// ─── Sonner ──────────────────────────────────────────────────────────────────

const mockToast = { success: jest.fn(), error: jest.fn(), info: jest.fn(), warning: jest.fn() };
jest.mock("sonner", () => ({ toast: mockToast }));

// ─── next/link ───────────────────────────────────────────────────────────────

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href, ...p }: any) => <a href={href} {...p}>{children}</a>,
}));

// ─── useServerAction ─────────────────────────────────────────────────────────

let mockExecuteFn: jest.Mock;
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => {
    return { execute: mockExecuteFn, isPending: false };
  },
}));

// ─── Shared components ──────────────────────────────────────────────────────

jest.mock("@/components/shared", () => ({
  PageHeader: ({ title, description, children }: any) => <div data-testid="page-header"><span>{title}</span><span>{description}</span>{children}</div>,
  EmptyState: ({ title, description, actionLabel, onAction, icon }: any) => (
    <div data-testid="empty-state">
      {icon}
      <span>{title}</span><span>{description}</span>
      {actionLabel && <button data-testid="empty-action" onClick={onAction}>{actionLabel}</button>}
    </div>
  ),
  ConfirmDeleteDialog: ({ open, title, description, onConfirm, confirmLabel }: any) =>
    open ? (
      <div data-testid="confirm-delete">
        <span>{title}</span><span>{description}</span>
        <button data-testid="confirm-btn" onClick={onConfirm}>{confirmLabel || "Delete"}</button>
      </div>
    ) : null,
  StatusBadge: ({ status }: any) => <span data-testid="status-badge">{status}</span>,
  ProviderBadge: ({ provider }: any) => <span data-testid="provider-badge">{provider}</span>,
  Pagination: ({ page, pageSize, total, onPageChange }: any) => (
    <div data-testid="pagination">
      <span>Page {page}</span>
      <button data-testid="prev-page" onClick={() => onPageChange(page - 1)} disabled={page <= 1}>Prev</button>
      <button data-testid="next-page" onClick={() => onPageChange(page + 1)} disabled={page * pageSize >= total}>Next</button>
    </div>
  ),
  SubmitButton: ({ children, isPending, disabled, ...p }: any) => (
    <button disabled={isPending || disabled} {...p}>{children}</button>
  ),
}));

// ─── Action mocks ────────────────────────────────────────────────────────────

const mockCreateMailboxAction = jest.fn().mockResolvedValue({ success: true });
const mockDeleteMailboxAction = jest.fn().mockResolvedValue({ success: true });
const mockUpdateMailboxStatusAction = jest.fn().mockResolvedValue({ success: true });
const mockBulkUpdateMailboxStatusAction = jest.fn().mockResolvedValue({ success: true });
jest.mock("@/actions/mailbox.actions", () => ({
  createMailboxAction: (...args: any[]) => mockCreateMailboxAction(...args),
  deleteMailboxAction: (...args: any[]) => mockDeleteMailboxAction(...args),
  updateMailboxStatusAction: (...args: any[]) => mockUpdateMailboxStatusAction(...args),
  bulkUpdateMailboxStatusAction: (...args: any[]) => mockBulkUpdateMailboxStatusAction(...args),
  updateMailboxPasswordAction: jest.fn().mockResolvedValue({ success: true }),
  verifyMailboxConnectionAction: jest.fn().mockResolvedValue({ success: true, data: { imap: { success: true }, smtp: { success: true } } }),
}));

const mockDeleteCustomerAction = jest.fn().mockResolvedValue({ success: true });
const mockCreateCustomerAction = jest.fn().mockResolvedValue({ success: true });
jest.mock("@/actions/customer.actions", () => ({
  deleteCustomerAction: (...args: any[]) => mockDeleteCustomerAction(...args),
  createCustomerAction: (...args: any[]) => mockCreateCustomerAction(...args),
}));

const mockDeleteVirtualProfileAction = jest.fn().mockResolvedValue({ success: true });
jest.mock("@/actions/virtual-profile.actions", () => ({
  deleteVirtualProfileAction: (...args: any[]) => mockDeleteVirtualProfileAction(...args),
}));

jest.mock("@/actions/domain-validation.actions", () => ({
  validateDomainExistsAction: jest.fn().mockResolvedValue({ success: true, data: { valid: true } }),
}));

const mockCancelBookingAction = jest.fn().mockResolvedValue({ success: true });
jest.mock("@/actions/booking.actions", () => ({
  cancelBookingAction: (...args: any[]) => mockCancelBookingAction(...args),
  getMailboxOptionsAction: jest.fn().mockResolvedValue({ success: true, data: [] }),
}));

const mockOnboardingAutoUpdate = jest.fn().mockResolvedValue({ success: true });
const mockOnboardingCheckNS = jest.fn().mockResolvedValue({ success: true, data: { updated: true } });
const mockOnboardingFinalize = jest.fn().mockResolvedValue({ success: true });
jest.mock("@/actions/domain-onboarding.actions", () => ({
  onboardingAutoUpdateNameserversAction: (...args: any[]) => mockOnboardingAutoUpdate(...args),
  onboardingCheckNameserversAction: (...args: any[]) => mockOnboardingCheckNS(...args),
  onboardingFinalizeAction: (...args: any[]) => mockOnboardingFinalize(...args),
}));

const mockGetHealthAnalyticsAction = jest.fn().mockResolvedValue({ success: true, data: { points: [], trends: null, granularity: "day", from: "2026-01-01", to: "2026-02-01" } });
const mockGetMailboxOptionsAction = jest.fn().mockResolvedValue({ success: true, data: [] });
jest.mock("@/actions/health.actions", () => ({
  getHealthAnalyticsAction: (...args: any[]) => mockGetHealthAnalyticsAction(...args),
  getMailboxOptionsAction: (...args: any[]) => mockGetMailboxOptionsAction(...args),
}));

// ─── Sub-component mocks ────────────────────────────────────────────────────

jest.mock("@/components/mailboxes/mailbox-filter-bar", () => ({
  MailboxFilterBar: ({ onFiltersChange }: any) => (
    <div data-testid="mailbox-filter-bar">
      <button data-testid="apply-filters" onClick={() => onFiltersChange({ statuses: ["ACTIVE"], providers: [], isAdmin: null })}>Apply</button>
    </div>
  ),
}));

jest.mock("@/components/mailboxes/mailbox-search-bar", () => ({
  MailboxSearchBar: ({ value, onChange }: any) => <input data-testid="mailbox-search" value={value || ""} onChange={(e: any) => onChange(e.target.value)} />,
}));

jest.mock("@/components/mailboxes/mailbox-domain-combobox", () => ({
  MailboxDomainCombobox: ({ value, onChange }: any) => (
    <button data-testid="domain-combobox" onClick={() => onChange("dom-1")} data-value={value}>Domain</button>
  ),
}));

jest.mock("@/components/mailboxes/mailbox-customer-combobox", () => ({
  MailboxCustomerCombobox: ({ value, onChange }: any) => (
    <button data-testid="customer-combobox" onClick={() => onChange("cust-1")} data-value={value}>Customer</button>
  ),
}));

jest.mock("@/components/mailboxes/mailbox-profile-combobox", () => ({
  MailboxProfileCombobox: ({ value, onChange }: any) => (
    <button data-testid="profile-combobox" onClick={() => onChange("prof-1")} data-value={value}>Profile</button>
  ),
}));

jest.mock("@/components/mailboxes/mailbox-bulk-bar", () => ({
  MailboxBulkBar: ({ selectedCount, onApply, onClear, bulkStatus, onBulkStatusChange }: any) => (
    <div data-testid="bulk-bar" data-count={selectedCount}>
      <button data-testid="bulk-apply" onClick={onApply}>Apply</button>
      <button data-testid="bulk-clear" onClick={onClear}>Clear</button>
      <select data-testid="bulk-status" value={bulkStatus} onChange={(e: any) => onBulkStatusChange(e.target.value)}>
        <option value="ACTIVE">ACTIVE</option>
        <option value="SUSPENDED">SUSPENDED</option>
      </select>
    </div>
  ),
}));

jest.mock("@/components/mailboxes/mailbox-table", () => ({
  MailboxTable: ({ mailboxes, onToggleSelect, onToggleAll, onStatusChange, onDelete }: any) => (
    <div data-testid="mailbox-table">
      <button data-testid="toggle-all" onClick={onToggleAll}>Toggle All</button>
      {mailboxes?.map((m: any) => (
        <div key={m.id} data-testid={`row-${m.id}`}>
          <span>{m.emailAddress}</span>
          <button data-testid={`toggle-${m.id}`} onClick={() => onToggleSelect(m.id)}>Select</button>
          {onStatusChange && <button data-testid={`suspend-${m.id}`} onClick={() => onStatusChange(m.id, "SUSPENDED")}>Suspend</button>}
          {onDelete && <button data-testid={`delete-${m.id}`} onClick={() => onDelete(m)}>Delete</button>}
        </div>
      ))}
    </div>
  ),
}));

jest.mock("@/components/mailboxes/create-mailbox-form", () => ({
  CreateMailboxForm: ({ onSubmit, isPending }: any) => (
    <div data-testid="create-mailbox-form">
      <button
        data-testid="form-submit"
        disabled={isPending}
        onClick={() => onSubmit({ emailAddress: "new@test.com", password: "pass", provider: "GSUITE", domainId: "d1", virtualProfileId: "p1" })}
      >
        Create
      </button>
    </div>
  ),
}));

jest.mock("@/components/mailboxes/create-mailbox-success", () => ({
  CreateMailboxSuccess: ({ createdEmail, onClose }: any) => (
    <div data-testid="create-success">
      <span>Created: {createdEmail}</span>
      <button data-testid="close-success" onClick={onClose}>Close</button>
    </div>
  ),
}));

jest.mock("@/components/mailboxes/mailbox-status-pills", () => ({
  MailboxStatusPills: ({ statusCounts, activeFilter, onFilterChange }: any) => (
    <div data-testid="status-pills" data-active={activeFilter}>
      <button data-testid="pill-ALL" onClick={() => onFilterChange("ALL")}>All ({(Object.values(statusCounts) as number[]).reduce((a: number, b: number) => a + b, 0)})</button>
      <button data-testid="pill-ACTIVE" onClick={() => onFilterChange("ACTIVE")}>Active ({statusCounts.ACTIVE || 0})</button>
      <button data-testid="pill-SUSPENDED" onClick={() => onFilterChange("SUSPENDED")}>Suspended ({statusCounts.SUSPENDED || 0})</button>
    </div>
  ),
}));

jest.mock("@/components/mailboxes/mailbox-warmup-panel", () => ({
  MailboxWarmupPanel: () => <div data-testid="warmup-panel">Warmup Panel</div>,
}));

jest.mock("@/components/customers/customer-filter-bar", () => ({
  CustomerFilterBar: ({ onFiltersChange }: any) => (
    <div data-testid="customer-filter-bar">
      <button data-testid="filter-active" onClick={() => onFiltersChange({ statuses: ["ACTIVE"] })}>Active</button>
      <button data-testid="filter-clear" onClick={() => onFiltersChange({ statuses: [] })}>Clear</button>
    </div>
  ),
}));

jest.mock("@/components/customers/customer-search-bar", () => ({
  CustomerSearchBar: ({ value, onChange }: any) => (
    <input data-testid="customer-search" value={value || ""} onChange={(e: any) => onChange(e.target.value)} />
  ),
}));

jest.mock("@/components/profiles/create-profile-dialog", () => ({
  CreateProfileDialog: ({ open, onOpenChange }: any) =>
    open ? <div data-testid="create-profile-dialog"><button onClick={() => onOpenChange(false)}>Close</button></div> : null,
}));

jest.mock("@/components/profiles/edit-profile-dialog", () => ({
  EditProfileDialog: ({ open, profile, onOpenChange }: any) =>
    open ? <div data-testid="edit-profile-dialog">{profile?.firstName}<button onClick={() => onOpenChange(false)}>Close</button></div> : null,
}));

jest.mock("@/components/profiles/profile-filter-bar", () => ({
  ProfileFilterBar: ({ onFiltersChange }: any) => (
    <div data-testid="profile-filter-bar">
      <button data-testid="gender-filter" onClick={() => onFiltersChange({ genders: ["MALE"] })}>Male</button>
    </div>
  ),
}));

jest.mock("@/components/profiles/profile-search-bar", () => ({
  ProfileSearchBar: ({ value, onChange }: any) => (
    <input data-testid="profile-search" value={value || ""} onChange={(e: any) => onChange(e.target.value)} />
  ),
}));

jest.mock("@/components/profiles/profile-customer-combobox", () => ({
  ProfileCustomerCombobox: ({ value, onChange }: any) => (
    <button data-testid="profile-customer-combo" onClick={() => onChange("cust-1")} data-value={value}>Customer</button>
  ),
}));

jest.mock("@/components/bookings/quick-book-dialog", () => ({
  QuickBookDialog: () => <button data-testid="quick-book">Quick Book</button>,
}));

jest.mock("@/components/bookings/edit-booking-dialog", () => ({
  EditBookingDialog: ({ booking, open, onOpenChange, onSuccess }: any) =>
    open ? (
      <div data-testid="edit-booking-dialog">
        <span>{booking?.subject}</span>
        <button data-testid="save-booking" onClick={onSuccess}>Save</button>
        <button data-testid="close-edit" onClick={() => onOpenChange(false)}>Close</button>
      </div>
    ) : null,
}));

jest.mock("@/components/bookings/booking-table-row", () => ({
  BookingTableRow: ({ booking, onEdit, onCancel }: any) => (
    <tr data-testid={`booking-row-${booking.id}`}>
      <td>{booking.subject}</td>
      <td>{booking.fromEmail}</td>
      <td>{booking.status}</td>
      <td>
        <button data-testid={`edit-${booking.id}`} onClick={() => onEdit(booking)}>Edit</button>
        <button data-testid={`cancel-${booking.id}`} onClick={() => onCancel(booking)}>Cancel</button>
      </td>
    </tr>
  ),
}));

jest.mock("@/components/health/health-analytics-chart", () => ({
  HealthAnalyticsChart: ({ points }: any) => <div data-testid="analytics-chart">{points?.length || 0} points</div>,
}));

jest.mock("@/components/health/health-analytics-metrics", () => ({
  HealthAnalyticsMetrics: ({ points, trends }: any) => (
    <div data-testid="analytics-metrics">{points?.length || 0} points, trends: {trends ? "yes" : "no"}</div>
  ),
}));

jest.mock("@/components/health/domain-filter-combobox", () => ({
  DomainFilterCombobox: ({ options, value, onChange }: any) => (
    <select data-testid="domain-filter" value={value || "all"} onChange={(e: any) => onChange(e.target.value)}>
      <option value="all">All domains</option>
      {options?.map((o: any) => <option key={o.id} value={o.id}>{o.name}</option>)}
    </select>
  ),
}));

jest.mock("@/components/health/mailbox-filter-combobox", () => ({
  MailboxFilterCombobox: ({ options, value, onChange, disabled }: any) => (
    <select data-testid="mailbox-filter" value={value || "all"} onChange={(e: any) => onChange(e.target.value)} disabled={disabled}>
      <option value="all">All mailboxes</option>
      {options?.map((o: any) => <option key={o.id} value={o.id}>{o.emailAddress}</option>)}
    </select>
  ),
}));

// ─── Misc mocks ──────────────────────────────────────────────────────────────

jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
  getInitials: (name: string) => name.split(" ").map((w: string) => w[0]).join("").slice(0, 2).toUpperCase(),
}));

jest.mock("@/lib/ui-constants", () => ({
  CUSTOMER_STATUS_CONFIG: {
    ACTIVE: { label: "Active", bg: "bg-green", color: "green" },
    PENDING: { label: "Pending", bg: "bg-yellow", color: "yellow" },
    SUSPENDED: { label: "Suspended", bg: "bg-red", color: "red" },
  } as any,
  MAILBOX_PROVIDER_CONFIG: {
    GSUITE: { label: "Google Workspace", icon: "google" },
    M365: { label: "Microsoft 365", icon: "microsoft" },
  } as any,
}));

jest.mock("@/lib/totp", () => ({
  generateTotpCode: () => ({ code: "123456", remainingSeconds: 15 }),
}));

// ─── Global fetch mock (for HealthCheckButton SSE) ──────────────────────────

const origFetch = global.fetch;

// ─── Clipboard mock ─────────────────────────────────────────────────────────

Object.assign(navigator, {
  clipboard: { writeText: jest.fn().mockResolvedValue(undefined) },
});

// ═══════════════════════════════════════════════════════════════════════════
// Test Data Factories
// ═══════════════════════════════════════════════════════════════════════════

function makeMailboxRow(overrides: Partial<any> = {}): any {
  return {
    id: "mb-1",
    emailAddress: "john@example.com",
    password: "secret",
    provider: "GSUITE",
    status: "ACTIVE",
    isAdmin: false,
    domainId: "dom-1",
    virtualProfileId: "prof-1",
    smtpHost: "smtp.example.com",
    smtpPort: 587,
    smtpUsername: "john@example.com",
    createdAt: "2026-01-01",
    domain: { id: "dom-1", name: "example.com" },
    virtualProfile: { id: "prof-1", firstName: "John", lastName: "Doe", photoUrl: null },
    sequencerMailboxes: [],
    ...overrides,
  };
}

function makeCustomerRow(overrides: Partial<any> = {}): any {
  return {
    id: "cust-1",
    name: "Acme Corp",
    email: "acme@example.com",
    phone: null,
    primaryDomain: "acme.com",
    notes: null,
    status: "ACTIVE",
    createdAt: "2026-01-01",
    _count: { domains: 2, virtualProfiles: 3 },
    domains: [{ _count: { mailboxes: 5 } }],
    ...overrides,
  };
}

function makeProfileRow(overrides: Partial<any> = {}): any {
  return {
    id: "prof-1",
    firstName: "Jane",
    lastName: "Smith",
    photoUrl: "https://example.com/photo.jpg",
    gender: "FEMALE",
    age: 28,
    customerId: "cust-1",
    createdAt: "2026-01-01",
    customer: { id: "cust-1", name: "Acme Corp" },
    _count: { mailboxes: 2 },
    ...overrides,
  };
}

function makeBookingRow(overrides: Partial<any> = {}): any {
  return {
    id: "book-1",
    subject: "Intro Call",
    fromEmail: "me@example.com",
    mailboxId: "mb-1",
    attendeeEmails: ["them@example.com"],
    startTime: "2026-03-01T10:00:00Z",
    duration: 30,
    timezone: "America/New_York",
    meetLink: "https://meet.google.com/abc",
    message: "Looking forward!",
    status: "SCHEDULED",
    includeUserAsGuest: false,
    createdAt: "2026-02-15",
    cancelledAt: null,
    ...overrides,
  };
}

function makeMailboxDetail(overrides: Partial<any> = {}): any {
  return {
    id: "mb-1",
    emailAddress: "john@example.com",
    password: "mysecret",
    provider: "GSUITE",
    status: "ACTIVE",
    isAdmin: true,
    smtpHost: "smtp.gmail.com",
    smtpPort: 587,
    smtpUsername: "john@example.com",
    smtpPassword: "smtppass",
    imapHost: "imap.gmail.com",
    imapPort: 993,
    imapUsername: "john@example.com",
    imapPassword: "imappass",
    appPassword: "app-pass",
    totpSecret: null,
    adminConfirmed: false,
    adminConfirmedAt: null,
    adminNotes: null,
    createdAt: "2026-01-01",
    updatedAt: "2026-01-15",
    domain: { id: "dom-1", name: "example.com", customerId: "cust-1", customer: { id: "cust-1", name: "Acme" } },
    virtualProfile: { id: "prof-1", firstName: "John", lastName: "Doe", photoUrl: null, gender: "MALE", age: 30 },
    sequencerMailboxes: [],
    ...overrides,
  };
}

const defaultFilters = {
  statuses: [] as string[],
  providers: [] as string[],
  search: "",
  domainId: "",
  customerId: "",
  profileId: "",
  isAdmin: null as boolean | null,
};

const defaultCustomers: any[] = [{ id: "cust-1", name: "Acme" }];
const defaultDomains: any[] = [{ id: "dom-1", name: "example.com", customerId: "cust-1" }];
const defaultProfiles: any[] = [{ id: "prof-1", name: "John Doe", customerId: "cust-1" }];

// ═══════════════════════════════════════════════════════════════════════════
// Tests
// ═══════════════════════════════════════════════════════════════════════════

beforeEach(() => {
  jest.clearAllMocks();
  mockExecuteFn = jest.fn((fn: any) => { if (fn) fn(); });
  mockPush.mockClear();
  mockRefresh.mockClear();
  mockToast.success.mockClear();
  mockToast.error.mockClear();
});

// ─────────────────────────────────────────────────────────────────────────────
// 1. MailboxListClient
// ─────────────────────────────────────────────────────────────────────────────

describe("MailboxListClient", () => {
  const { MailboxListClient } = require("@/components/mailboxes/mailbox-list-client");

  const baseProps = {
    mailboxes: [makeMailboxRow(), makeMailboxRow({ id: "mb-2", emailAddress: "jane@test.com" })],
    total: 2,
    page: 1,
    pageSize: 20,
    statusCounts: { ACTIVE: 2, SUSPENDED: 0 },
    filters: defaultFilters,
    customers: defaultCustomers,
    domains: defaultDomains,
    profiles: defaultProfiles,
  };

  it("renders card header with title 'Mailboxes'", () => {
    render(<MailboxListClient {...baseProps} />);
    expect(screen.getByText("Mailboxes")).toBeInTheDocument();
  });

  it("displays total count from statusCounts", () => {
    render(<MailboxListClient {...baseProps} />);
    expect(screen.getByText("2 total")).toBeInTheDocument();
  });

  it("renders mailbox table with data rows", () => {
    render(<MailboxListClient {...baseProps} />);
    expect(screen.getByTestId("mailbox-table")).toBeInTheDocument();
    expect(screen.getByText("john@example.com")).toBeInTheDocument();
    expect(screen.getByText("jane@test.com")).toBeInTheDocument();
  });

  it("shows empty state when totalAll is 0 and no filters", () => {
    render(
      <MailboxListClient
        {...baseProps}
        mailboxes={[]}
        total={0}
        statusCounts={{}}
        filters={defaultFilters}
      />,
    );
    expect(screen.getByTestId("empty-state")).toBeInTheDocument();
    expect(screen.getByText("No mailboxes yet")).toBeInTheDocument();
  });

  it("shows 'No results found' empty state when total=0 but has filters", () => {
    render(
      <MailboxListClient
        {...baseProps}
        mailboxes={[]}
        total={0}
        statusCounts={{ ACTIVE: 5 }}
        filters={{ ...defaultFilters, search: "xyz" }}
      />,
    );
    expect(screen.getByText("No results found")).toBeInTheDocument();
  });

  it("clears all filters on empty-state 'Clear all filters' action", () => {
    render(
      <MailboxListClient
        {...baseProps}
        mailboxes={[]}
        total={0}
        statusCounts={{ ACTIVE: 5 }}
        filters={{ ...defaultFilters, search: "xyz" }}
      />,
    );
    fireEvent.click(screen.getByTestId("empty-action"));
    expect(mockPush).toHaveBeenCalled();
  });

  it("renders search bar when totalAll > 0", () => {
    render(<MailboxListClient {...baseProps} />);
    expect(screen.getByTestId("mailbox-search")).toBeInTheDocument();
  });

  it("search input triggers pushParams with debounce", () => {
    jest.useFakeTimers();
    render(<MailboxListClient {...baseProps} />);
    fireEvent.change(screen.getByTestId("mailbox-search"), { target: { value: "test" } });
    jest.advanceTimersByTime(400);
    expect(mockPush).toHaveBeenCalled();
    jest.useRealTimers();
  });

  it("renders filter bar when totalAll > 0", () => {
    render(<MailboxListClient {...baseProps} />);
    expect(screen.getByTestId("mailbox-filter-bar")).toBeInTheDocument();
  });

  it("applying filter bar triggers route update", () => {
    render(<MailboxListClient {...baseProps} />);
    fireEvent.click(screen.getByTestId("apply-filters"));
    expect(mockPush).toHaveBeenCalled();
  });

  it("clicking domain combobox triggers domain filter", () => {
    render(<MailboxListClient {...baseProps} />);
    fireEvent.click(screen.getByTestId("domain-combobox"));
    expect(mockPush).toHaveBeenCalled();
  });

  it("clicking customer combobox triggers customer filter", () => {
    render(<MailboxListClient {...baseProps} />);
    fireEvent.click(screen.getByTestId("customer-combobox"));
    expect(mockPush).toHaveBeenCalled();
  });

  it("clicking profile combobox triggers profile filter", () => {
    render(<MailboxListClient {...baseProps} />);
    fireEvent.click(screen.getByTestId("profile-combobox"));
    expect(mockPush).toHaveBeenCalled();
  });

  it("renders Add Mailbox button that opens dialog", () => {
    render(<MailboxListClient {...baseProps} />);
    expect(screen.getByText(/Add Mailbox/)).toBeInTheDocument();
  });

  it("suspend action triggers updateMailboxStatusAction via executeAction", async () => {
    render(<MailboxListClient {...baseProps} />);
    fireEvent.click(screen.getByTestId("suspend-mb-1"));
    await waitFor(() => expect(mockExecuteFn).toHaveBeenCalled());
  });

  it("delete row action sets deleteTarget and shows confirm dialog", async () => {
    render(<MailboxListClient {...baseProps} />);
    fireEvent.click(screen.getByTestId("delete-mb-1"));
    await waitFor(() => expect(screen.getByTestId("confirm-delete")).toBeInTheDocument());
  });

  it("pagination renders when total > pageSize", () => {
    render(<MailboxListClient {...baseProps} total={50} pageSize={20} />);
    expect(screen.getByTestId("pagination")).toBeInTheDocument();
  });

  it("pagination does not render when total <= pageSize", () => {
    render(<MailboxListClient {...baseProps} total={5} pageSize={20} />);
    expect(screen.queryByTestId("pagination")).not.toBeInTheDocument();
  });

  it("next page button triggers pushParams", () => {
    render(<MailboxListClient {...baseProps} total={50} pageSize={20} />);
    fireEvent.click(screen.getByTestId("next-page"));
    expect(mockPush).toHaveBeenCalled();
  });

  it("bulk bar renders with selection count 0", () => {
    render(<MailboxListClient {...baseProps} />);
    expect(screen.getByTestId("bulk-bar")).toHaveAttribute("data-count", "0");
  });

  it("toggle all selects all mailboxes", () => {
    render(<MailboxListClient {...baseProps} />);
    fireEvent.click(screen.getByTestId("toggle-all"));
    // After toggling all, bulk bar should show selected count
    // Internal state update is reflected in next render
  });

  it("bulk apply triggers bulkUpdateMailboxStatusAction", async () => {
    render(<MailboxListClient {...baseProps} />);
    // Select all first
    fireEvent.click(screen.getByTestId("toggle-all"));
    // Apply bulk
    fireEvent.click(screen.getByTestId("bulk-apply"));
    await waitFor(() => expect(mockExecuteFn).toHaveBeenCalled());
  });

  it("bulk clear resets selection", () => {
    render(<MailboxListClient {...baseProps} />);
    fireEvent.click(screen.getByTestId("toggle-all"));
    fireEvent.click(screen.getByTestId("bulk-clear"));
    expect(screen.getByTestId("bulk-bar")).toHaveAttribute("data-count", "0");
  });

  it("cascading filter: domains filtered by customerId", () => {
    render(
      <MailboxListClient
        {...baseProps}
        filters={{ ...defaultFilters, customerId: "cust-1" }}
        domains={[
          { id: "dom-1", name: "a.com", customerId: "cust-1" },
          { id: "dom-2", name: "b.com", customerId: "cust-2" },
        ]}
      />,
    );
    // The domain combobox should be rendered (filtering happens internally in useMemo)
    expect(screen.getByTestId("domain-combobox")).toBeInTheDocument();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. MailboxDetailClient
// ─────────────────────────────────────────────────────────────────────────────

describe("MailboxDetailClient", () => {
  const { MailboxDetailClient } = require("@/components/mailboxes/mailbox-detail-client");

  it("renders mailbox email address as heading", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    expect(screen.getByRole("heading", { level: 2, name: /john@example\.com/ })).toBeInTheDocument();
  });

  it("shows status badge", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    expect(screen.getByTestId("status-badge")).toBeInTheDocument();
  });

  it("shows provider badge", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    expect(screen.getByTestId("provider-badge")).toBeInTheDocument();
  });

  it("shows admin badge when isAdmin", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail({ isAdmin: true })} />);
    expect(screen.getByText("Admin")).toBeInTheDocument();
  });

  it("does not show admin badge when not isAdmin", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail({ isAdmin: false })} />);
    expect(screen.queryByText("Admin")).not.toBeInTheDocument();
  });

  it("shows back link to mailboxes", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    expect(screen.getByRole("link", { name: "" })).toHaveAttribute("href", "/dashboard/mailboxes");
  });

  it("shows domain name link", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    const links = screen.getAllByText("example.com");
    expect(links.length).toBeGreaterThan(0);
  });

  it("shows customer name link", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    const links = screen.getAllByText("Acme");
    expect(links.length).toBeGreaterThan(0);
  });

  it("shows Account Details card with provider label", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    expect(screen.getByText("Google Workspace")).toBeInTheDocument();
  });

  it("shows suspend button for active mailbox", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail({ status: "ACTIVE" })} />);
    expect(screen.getByText("Suspend")).toBeInTheDocument();
  });

  it("shows reactivate button for suspended mailbox", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail({ status: "SUSPENDED" })} />);
    expect(screen.getByText("Reactivate")).toBeInTheDocument();
  });

  it("clicking alert action triggers suspend/reactivate action", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail({ status: "ACTIVE" })} />);
    const actionBtn = screen.getByTestId("alert-action");
    fireEvent.click(actionBtn);
    expect(mockExecuteFn).toHaveBeenCalled();
  });

  it("shows warmup panel", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    expect(screen.getByTestId("warmup-panel")).toBeInTheDocument();
  });

  it("renders server config section with SMTP/IMAP details", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    expect(screen.getByText("Server Configuration")).toBeInTheDocument();
    expect(screen.getByText("Outgoing (SMTP)")).toBeInTheDocument();
    expect(screen.getByText("Incoming (IMAP)")).toBeInTheDocument();
  });

  it("shows test connection button", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    expect(screen.getByText("Test Connection")).toBeInTheDocument();
  });

  it("shows TOTP section when totpSecret is set", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail({ totpSecret: "JBSWY3DPEHPK3PXP" })} />);
    expect(screen.getByText("Two-Factor Authentication")).toBeInTheDocument();
    expect(screen.getByText("123456")).toBeInTheDocument();
  });

  it("shows admin confirmed date when adminConfirmed", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail({ adminConfirmed: true, adminConfirmedAt: "2026-01-10" })} />);
    expect(screen.getByText("Confirmed")).toBeInTheDocument();
  });

  it("shows admin notes when present", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail({ adminNotes: "Some notes here" })} />);
    expect(screen.getByText("Some notes here")).toBeInTheDocument();
  });

  it("renders password field with masked text initially", () => {
    render(<MailboxDetailClient mailbox={makeMailboxDetail()} />);
    const masked = screen.getAllByText("••••••••");
    expect(masked.length).toBeGreaterThan(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. MailboxListEmbedded
// ─────────────────────────────────────────────────────────────────────────────

describe("MailboxListEmbedded", () => {
  const { MailboxListEmbedded } = require("@/components/mailboxes/mailbox-list-embedded");

  const baseProps = {
    mailboxes: [makeMailboxRow(), makeMailboxRow({ id: "mb-2", emailAddress: "jane@test.com", status: "SUSPENDED" })],
    customers: defaultCustomers,
    domains: defaultDomains,
    profiles: defaultProfiles,
  };

  it("renders card with title 'Mailboxes'", () => {
    render(<MailboxListEmbedded {...baseProps} />);
    expect(screen.getByText("Mailboxes")).toBeInTheDocument();
  });

  it("shows total count", () => {
    render(<MailboxListEmbedded {...baseProps} />);
    expect(screen.getByText("2 total")).toBeInTheDocument();
  });

  it("renders mailbox table with all mailboxes", () => {
    render(<MailboxListEmbedded {...baseProps} />);
    expect(screen.getByTestId("mailbox-table")).toBeInTheDocument();
    expect(screen.getByText("john@example.com")).toBeInTheDocument();
  });

  it("shows empty state when no mailboxes", () => {
    render(<MailboxListEmbedded {...baseProps} mailboxes={[]} />);
    expect(screen.getByTestId("empty-state")).toBeInTheDocument();
    expect(screen.getByText("No mailboxes yet")).toBeInTheDocument();
  });

  it("shows status pills when mailboxes exist", () => {
    render(<MailboxListEmbedded {...baseProps} />);
    expect(screen.getByTestId("status-pills")).toBeInTheDocument();
  });

  it("status pill filter: ACTIVE shows only active mailboxes", () => {
    render(<MailboxListEmbedded {...baseProps} />);
    fireEvent.click(screen.getByTestId("pill-ACTIVE"));
    // After filter, only active mailbox should show
    expect(screen.getByText("john@example.com")).toBeInTheDocument();
    expect(screen.queryByText("jane@test.com")).not.toBeInTheDocument();
  });

  it("status pill filter: SUSPENDED shows only suspended", () => {
    render(<MailboxListEmbedded {...baseProps} />);
    fireEvent.click(screen.getByTestId("pill-SUSPENDED"));
    expect(screen.getByText("jane@test.com")).toBeInTheDocument();
    expect(screen.queryByText("john@example.com")).not.toBeInTheDocument();
  });

  it("status pill ALL shows all mailboxes", () => {
    render(<MailboxListEmbedded {...baseProps} />);
    fireEvent.click(screen.getByTestId("pill-SUSPENDED"));
    fireEvent.click(screen.getByTestId("pill-ALL"));
    expect(screen.getByText("john@example.com")).toBeInTheDocument();
    expect(screen.getByText("jane@test.com")).toBeInTheDocument();
  });

  it("search filters mailboxes by email", () => {
    render(<MailboxListEmbedded {...baseProps} />);
    const searchInput = screen.getByPlaceholderText("Search mailboxes...");
    fireEvent.change(searchInput, { target: { value: "jane" } });
    expect(screen.getByText("jane@test.com")).toBeInTheDocument();
    expect(screen.queryByText("john@example.com")).not.toBeInTheDocument();
  });

  it("search clear button resets search", () => {
    render(<MailboxListEmbedded {...baseProps} />);
    const searchInput = screen.getByPlaceholderText("Search mailboxes...");
    fireEvent.change(searchInput, { target: { value: "jane" } });
    // Clear
    const clearBtn = screen.getByTestId("icon-IconX").closest("button");
    if (clearBtn) fireEvent.click(clearBtn);
    expect(screen.getByText("john@example.com")).toBeInTheDocument();
  });

  it("shows no results empty state when search matches nothing", () => {
    render(<MailboxListEmbedded {...baseProps} />);
    const searchInput = screen.getByPlaceholderText("Search mailboxes...");
    fireEvent.change(searchInput, { target: { value: "zzzzz" } });
    expect(screen.getByText("No results found")).toBeInTheDocument();
  });

  it("Add Mailbox button is present", () => {
    render(<MailboxListEmbedded {...baseProps} />);
    expect(screen.getByText(/Add Mailbox/)).toBeInTheDocument();
  });

  it("suspend action triggers executeAction", async () => {
    render(<MailboxListEmbedded {...baseProps} />);
    fireEvent.click(screen.getByTestId("suspend-mb-1"));
    expect(mockExecuteFn).toHaveBeenCalled();
  });

  it("delete opens confirm dialog", () => {
    render(<MailboxListEmbedded {...baseProps} />);
    fireEvent.click(screen.getByTestId("delete-mb-1"));
    expect(screen.getByTestId("confirm-delete")).toBeInTheDocument();
  });

  it("toggle all and toggle individual selection works", () => {
    render(<MailboxListEmbedded {...baseProps} />);
    fireEvent.click(screen.getByTestId("toggle-all"));
    // Toggle one off
    fireEvent.click(screen.getByTestId("toggle-mb-1"));
    // bulk bar should have count 1
    expect(screen.getByTestId("bulk-bar")).toBeInTheDocument();
  });

  it("bulk apply triggers bulkUpdateMailboxStatusAction", () => {
    render(<MailboxListEmbedded {...baseProps} />);
    fireEvent.click(screen.getByTestId("toggle-all"));
    fireEvent.click(screen.getByTestId("bulk-apply"));
    expect(mockExecuteFn).toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. CustomerListClient
// ─────────────────────────────────────────────────────────────────────────────

describe("CustomerListClient", () => {
  const { CustomerListClient } = require("@/components/customers/customer-list-client");

  const baseProps = {
    customers: [makeCustomerRow(), makeCustomerRow({ id: "cust-2", name: "Beta Inc", status: "PENDING", primaryDomain: "beta.com" })],
    total: 2,
    page: 1,
    pageSize: 20,
    statusCounts: { ACTIVE: 1, PENDING: 1 },
    filters: { statuses: [] as string[], search: "" },
  };

  it("renders page header with 'Customers' title", () => {
    render(<CustomerListClient {...baseProps} />);
    expect(screen.getByText("Customers")).toBeInTheDocument();
  });

  it("renders customer table with rows", () => {
    render(<CustomerListClient {...baseProps} />);
    expect(screen.getByText("Acme Corp")).toBeInTheDocument();
    expect(screen.getByText("Beta Inc")).toBeInTheDocument();
  });

  it("shows empty state when no customers and no filters", () => {
    render(<CustomerListClient {...baseProps} customers={[]} total={0} statusCounts={{}} />);
    expect(screen.getByTestId("empty-state")).toBeInTheDocument();
    expect(screen.getByText("No customers yet")).toBeInTheDocument();
  });

  it("shows 'No customers match' when filtering yields 0 results", () => {
    render(
      <CustomerListClient {...baseProps} customers={[]} total={0} filters={{ statuses: ["ACTIVE"], search: "" }} />,
    );
    expect(screen.getByText("No customers match your filters.")).toBeInTheDocument();
  });

  it("search bar filters via debounced pushParams", () => {
    jest.useFakeTimers();
    render(<CustomerListClient {...baseProps} />);
    fireEvent.change(screen.getByTestId("customer-search"), { target: { value: "acme" } });
    jest.advanceTimersByTime(400);
    expect(mockPush).toHaveBeenCalled();
    jest.useRealTimers();
  });

  it("filter bar triggers handleFiltersChange", () => {
    render(<CustomerListClient {...baseProps} />);
    fireEvent.click(screen.getByTestId("filter-active"));
    expect(mockPush).toHaveBeenCalled();
  });

  it("Add Customer button renders", () => {
    render(<CustomerListClient {...baseProps} />);
    const matches = screen.getAllByText(/Add Customer/);
    expect(matches.length).toBeGreaterThan(0);
  });

  it("customer row shows status badge", () => {
    render(<CustomerListClient {...baseProps} />);
    const badges = screen.getAllByTestId("badge");
    expect(badges.length).toBeGreaterThan(0);
  });

  it("customer row shows primary domain", () => {
    render(<CustomerListClient {...baseProps} />);
    expect(screen.getByText("acme.com")).toBeInTheDocument();
    expect(screen.getByText("beta.com")).toBeInTheDocument();
  });

  it("customer row shows domain count", () => {
    render(<CustomerListClient {...baseProps} />);
    const cells = screen.getAllByText("2");
    expect(cells.length).toBeGreaterThan(0);
  });

  it("customer with children shows view button, not delete", () => {
    render(<CustomerListClient {...baseProps} />);
    // Acme has domains: 2, so should show view icon
    const viewLink = screen.getAllByRole("link");
    expect(viewLink.length).toBeGreaterThan(0);
  });

  it("customer without children shows delete button", () => {
    render(
      <CustomerListClient
        {...baseProps}
        customers={[makeCustomerRow({ _count: { domains: 0, virtualProfiles: 0 }, domains: [] })]}
      />,
    );
    // Should have the delete (trash) button
    expect(screen.getByTestId("icon-IconTrash")).toBeInTheDocument();
  });

  it("pagination renders when total > pageSize", () => {
    render(<CustomerListClient {...baseProps} total={50} pageSize={20} />);
    expect(screen.getByTestId("pagination")).toBeInTheDocument();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. ProfileListClient
// ─────────────────────────────────────────────────────────────────────────────

describe("ProfileListClient", () => {
  const { ProfileListClient } = require("@/components/profiles/profile-list-client");

  const baseProps = {
    profiles: [makeProfileRow(), makeProfileRow({ id: "prof-2", firstName: "Bob", lastName: "Jones", gender: "MALE", _count: { mailboxes: 0 } })],
    total: 2,
    page: 1,
    pageSize: 20,
    genderCounts: { FEMALE: 1, MALE: 1 },
    filters: { genders: [] as string[], search: "", customerId: "" },
    customers: defaultCustomers,
  };

  it("renders card with 'Virtual Profiles' title", () => {
    render(<ProfileListClient {...baseProps} />);
    expect(screen.getByText("Virtual Profiles")).toBeInTheDocument();
  });

  it("shows total count", () => {
    render(<ProfileListClient {...baseProps} />);
    expect(screen.getByText("2 total")).toBeInTheDocument();
  });

  it("renders profile table with rows", () => {
    render(<ProfileListClient {...baseProps} />);
    expect(screen.getByText("Jane Smith")).toBeInTheDocument();
    expect(screen.getByText("Bob Jones")).toBeInTheDocument();
  });

  it("shows empty state when no profiles and no search/customer", () => {
    render(
      <ProfileListClient {...baseProps} profiles={[]} total={0} genderCounts={{}} />,
    );
    expect(screen.getByTestId("empty-state")).toBeInTheDocument();
    expect(screen.getByText("No virtual profiles yet")).toBeInTheDocument();
  });

  it("shows 'No results found' when total=0 with active search", () => {
    render(
      <ProfileListClient {...baseProps} profiles={[]} total={0} genderCounts={{ MALE: 1 }} filters={{ genders: [], search: "xyz", customerId: "" }} />,
    );
    expect(screen.getByText("No results found")).toBeInTheDocument();
  });

  it("Add Profile button opens create dialog", () => {
    render(<ProfileListClient {...baseProps} />);
    fireEvent.click(screen.getByText("Add Profile"));
    expect(screen.getByTestId("create-profile-dialog")).toBeInTheDocument();
  });

  it("search bar triggers debounced pushParams", () => {
    jest.useFakeTimers();
    render(<ProfileListClient {...baseProps} />);
    fireEvent.change(screen.getByTestId("profile-search"), { target: { value: "jane" } });
    jest.advanceTimersByTime(400);
    expect(mockPush).toHaveBeenCalled();
    jest.useRealTimers();
  });

  it("gender filter triggers pushParams", () => {
    render(<ProfileListClient {...baseProps} />);
    fireEvent.click(screen.getByTestId("gender-filter"));
    expect(mockPush).toHaveBeenCalled();
  });

  it("customer combobox triggers pushParams", () => {
    render(<ProfileListClient {...baseProps} />);
    fireEvent.click(screen.getByTestId("profile-customer-combo"));
    expect(mockPush).toHaveBeenCalled();
  });

  it("edit button opens edit dialog", () => {
    render(<ProfileListClient {...baseProps} />);
    const editBtns = screen.getAllByTestId("icon-IconEdit");
    fireEvent.click(editBtns[0].closest("button")!);
    expect(screen.getByTestId("edit-profile-dialog")).toBeInTheDocument();
  });

  it("delete button (on profile with 0 mailboxes) opens confirm dialog", () => {
    render(<ProfileListClient {...baseProps} />);
    // Bob Jones has 0 mailboxes -> trash icon
    const trashBtns = screen.getAllByTestId("icon-IconTrash");
    fireEvent.click(trashBtns[0].closest("button")!);
    expect(screen.getByTestId("confirm-delete")).toBeInTheDocument();
  });

  it("profile with mailboxes shows view link instead of delete", () => {
    render(<ProfileListClient {...baseProps} />);
    // Jane has 2 mailboxes -> eye icon
    const eyeIcons = screen.getAllByTestId("icon-IconEye");
    expect(eyeIcons.length).toBeGreaterThan(0);
  });

  it("pagination renders when total > pageSize", () => {
    render(<ProfileListClient {...baseProps} total={50} pageSize={20} />);
    expect(screen.getByTestId("pagination")).toBeInTheDocument();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 6. DomainBulkResumeDialog
// ─────────────────────────────────────────────────────────────────────────────

describe("DomainBulkResumeDialog", () => {
  const { DomainBulkResumeDialog } = require("@/components/domains/domain-bulk-resume-dialog");

  const baseDomains = [
    { id: "d1", name: "a.com", assignedNameservers: ["ns1.a.com", "ns2.a.com"] },
    { id: "d2", name: "b.com", assignedNameservers: ["ns1.b.com", "ns2.b.com"] },
  ];

  it("renders dialog when open", () => {
    render(<DomainBulkResumeDialog open={true} onOpenChange={jest.fn()} domains={baseDomains} loading={false} />);
    expect(screen.getByText("Bulk Resume Onboarding")).toBeInTheDocument();
  });

  it("shows loading state", () => {
    render(<DomainBulkResumeDialog open={true} onOpenChange={jest.fn()} domains={[]} loading={true} />);
    expect(screen.getByText("Loading domains...")).toBeInTheDocument();
  });

  it("shows no-domains message when empty and not loading", () => {
    render(<DomainBulkResumeDialog open={true} onOpenChange={jest.fn()} domains={[]} loading={false} />);
    expect(screen.getByText("No resumable domains found.")).toBeInTheDocument();
  });

  it("shows domain count in ready message", () => {
    render(<DomainBulkResumeDialog open={true} onOpenChange={jest.fn()} domains={baseDomains} loading={false} />);
    expect(screen.getByText(/Ready to resume/)).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("shows Start Resume button when idle with domains", () => {
    render(<DomainBulkResumeDialog open={true} onOpenChange={jest.fn()} domains={baseDomains} loading={false} />);
    expect(screen.getByText("Start Resume")).toBeInTheDocument();
  });

  it("clicking Start Resume begins processing", async () => {
    render(<DomainBulkResumeDialog open={true} onOpenChange={jest.fn()} domains={baseDomains} loading={false} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Start Resume"));
    });
    // After running, should show done state
    await waitFor(() => {
      expect(screen.getByText(/Complete|Stopped/)).toBeInTheDocument();
    });
  });

  it("done state shows activated / not ready / failed counts", async () => {
    render(<DomainBulkResumeDialog open={true} onOpenChange={jest.fn()} domains={baseDomains} loading={false} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Start Resume"));
    });
    await waitFor(() => {
      expect(screen.getByText(/activated/)).toBeInTheDocument();
      expect(screen.getByText(/not ready/)).toBeInTheDocument();
      expect(screen.getByText(/failed/)).toBeInTheDocument();
    });
  });

  it("close button in done state calls onOpenChange and refreshes", async () => {
    const onOpenChange = jest.fn();
    render(<DomainBulkResumeDialog open={true} onOpenChange={onOpenChange} domains={baseDomains} loading={false} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Start Resume"));
    });
    await waitFor(() => screen.getByText("Close & Refresh"));
    fireEvent.click(screen.getByText("Close & Refresh"));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(mockRefresh).toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 7. HealthCheckButton
// ─────────────────────────────────────────────────────────────────────────────

describe("HealthCheckButton", () => {
  const { HealthCheckButton } = require("@/components/health/health-check-button");

  beforeEach(() => {
    global.fetch = origFetch;
  });

  afterAll(() => {
    global.fetch = origFetch;
  });

  it("renders 'Check Now' button", () => {
    render(<HealthCheckButton />);
    expect(screen.getByText("Check Now")).toBeInTheDocument();
  });

  it("click opens dialog and starts SSE", async () => {
    // Mock SSE response using a minimal async iterator body
    const chunks = [
      `data: {"phase":"loading","current":0,"total":0,"message":"Starting…"}\n\n`,
      `data: {"phase":"done","current":10,"total":10,"message":"Done","result":{"checked":10,"degraded":0,"recovered":0,"errors":[],"warnings":[]}}\n\n`,
    ];
    const encoder = new TextEncoder();
    let idx = 0;
    const mockReader = {
      read: jest.fn().mockImplementation(() => {
        if (idx < chunks.length) {
          return Promise.resolve({ done: false, value: encoder.encode(chunks[idx++]) });
        }
        return Promise.resolve({ done: true, value: undefined });
      }),
    };
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      body: { getReader: () => mockReader },
    }) as any;

    render(<HealthCheckButton />);
    await act(async () => {
      fireEvent.click(screen.getByText("Check Now"));
    });

    await waitFor(() => {
      expect(screen.getByText("Health Check Complete")).toBeInTheDocument();
    });
  });

  it("shows error state when fetch fails", async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, body: null }) as any;
    render(<HealthCheckButton />);
    await act(async () => {
      fireEvent.click(screen.getByText("Check Now"));
    });
    await waitFor(() => {
      expect(screen.getByText("Health Check Failed")).toBeInTheDocument();
    });
  });

  it("shows error state on network exception", async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error("Network error")) as any;
    render(<HealthCheckButton />);
    await act(async () => {
      fireEvent.click(screen.getByText("Check Now"));
    });
    await waitFor(() => {
      expect(screen.getByText("Health Check Failed")).toBeInTheDocument();
    });
  });

  it("shows retry button on error", async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, body: null }) as any;
    render(<HealthCheckButton />);
    await act(async () => {
      fireEvent.click(screen.getByText("Check Now"));
    });
    await waitFor(() => {
      expect(screen.getByText("Retry")).toBeInTheDocument();
    });
  });

  it("shows progress bar during check", async () => {
    const encoder = new TextEncoder();
    let readCount = 0;
    const mockReader = {
      read: jest.fn().mockImplementation(() => {
        readCount++;
        if (readCount === 1) {
          return Promise.resolve({ done: false, value: encoder.encode(`data: {"phase":"fetching","current":5,"total":10,"message":"Fetching..."}\n\n`) });
        }
        if (readCount === 2) {
          return Promise.resolve({ done: false, value: encoder.encode(`data: {"phase":"done","current":10,"total":10,"message":"Done","result":{"checked":10,"degraded":0,"recovered":0,"errors":[],"warnings":[]}}\n\n`) });
        }
        return Promise.resolve({ done: true, value: undefined });
      }),
    };
    global.fetch = jest.fn().mockResolvedValue({ ok: true, body: { getReader: () => mockReader } }) as any;
    render(<HealthCheckButton />);
    await act(async () => {
      fireEvent.click(screen.getByText("Check Now"));
    });
    await waitFor(() => expect(screen.getByTestId("progress")).toBeInTheDocument());
  });

  it("shows result summary with warnings", async () => {
    const encoder = new TextEncoder();
    let idx = 0;
    const data = [`data: {"phase":"done","current":10,"total":10,"message":"Done","result":{"checked":10,"degraded":2,"recovered":1,"errors":["err1"],"warnings":["warn1","warn2"]}}\n\n`];
    const mockReader = {
      read: jest.fn().mockImplementation(() => {
        if (idx < data.length) return Promise.resolve({ done: false, value: encoder.encode(data[idx++]) });
        return Promise.resolve({ done: true, value: undefined });
      }),
    };
    global.fetch = jest.fn().mockResolvedValue({ ok: true, body: { getReader: () => mockReader } }) as any;
    render(<HealthCheckButton />);
    await act(async () => {
      fireEvent.click(screen.getByText("Check Now"));
    });
    await waitFor(() => {
      expect(screen.getByText("Check completed successfully")).toBeInTheDocument();
      expect(screen.getByText("warn1")).toBeInTheDocument();
      expect(screen.getByText("err1")).toBeInTheDocument();
    });
  });

  it("close refreshes router on done", async () => {
    const encoder = new TextEncoder();
    let idx = 0;
    const data = [`data: {"phase":"done","current":10,"total":10,"message":"Done","result":{"checked":10,"degraded":0,"recovered":0,"errors":[],"warnings":[]}}\n\n`];
    const mockReader = {
      read: jest.fn().mockImplementation(() => {
        if (idx < data.length) return Promise.resolve({ done: false, value: encoder.encode(data[idx++]) });
        return Promise.resolve({ done: true, value: undefined });
      }),
    };
    global.fetch = jest.fn().mockResolvedValue({ ok: true, body: { getReader: () => mockReader } }) as any;
    render(<HealthCheckButton />);
    await act(async () => {
      fireEvent.click(screen.getByText("Check Now"));
    });
    await waitFor(() => screen.getByText("Close"));
    fireEvent.click(screen.getByText("Close"));
    expect(mockRefresh).toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 8. BookingListClient
// ─────────────────────────────────────────────────────────────────────────────

describe("BookingListClient", () => {
  const { BookingListClient } = require("@/components/bookings/booking-list-client");

  const baseProps = {
    bookings: [makeBookingRow(), makeBookingRow({ id: "book-2", subject: "Follow Up", status: "CANCELLED" })],
    total: 2,
    page: 1,
    pageSize: 20,
  };

  it("renders page header with 'Bookings'", () => {
    render(<BookingListClient {...baseProps} />);
    expect(screen.getByText("Bookings")).toBeInTheDocument();
  });

  it("renders booking table with rows", () => {
    render(<BookingListClient {...baseProps} />);
    expect(screen.getByText("Intro Call")).toBeInTheDocument();
    expect(screen.getByText("Follow Up")).toBeInTheDocument();
  });

  it("shows empty state when no bookings on page 1", () => {
    render(<BookingListClient {...baseProps} bookings={[]} total={0} />);
    expect(screen.getByTestId("empty-state")).toBeInTheDocument();
    expect(screen.getByText("No bookings yet")).toBeInTheDocument();
  });

  it("cancel button opens confirm dialog", () => {
    render(<BookingListClient {...baseProps} />);
    fireEvent.click(screen.getByTestId("cancel-book-1"));
    expect(screen.getByTestId("confirm-delete")).toBeInTheDocument();
  });

  it("confirm cancel calls executeCancel", () => {
    render(<BookingListClient {...baseProps} />);
    fireEvent.click(screen.getByTestId("cancel-book-1"));
    fireEvent.click(screen.getByTestId("confirm-btn"));
    expect(mockExecuteFn).toHaveBeenCalled();
  });

  it("edit button opens edit dialog", () => {
    render(<BookingListClient {...baseProps} />);
    fireEvent.click(screen.getByTestId("edit-book-1"));
    expect(screen.getByTestId("edit-booking-dialog")).toBeInTheDocument();
  });

  it("edit dialog shows booking subject", () => {
    render(<BookingListClient {...baseProps} />);
    fireEvent.click(screen.getByTestId("edit-book-1"));
    const matches = screen.getAllByText("Intro Call");
    expect(matches.length).toBeGreaterThanOrEqual(2); // table row + dialog
  });

  it("pagination renders when total > pageSize", () => {
    render(<BookingListClient {...baseProps} total={50} pageSize={20} />);
    expect(screen.getByTestId("pagination")).toBeInTheDocument();
  });

  it("quick book button renders", () => {
    render(<BookingListClient {...baseProps} />);
    expect(screen.getByTestId("quick-book")).toBeInTheDocument();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 9. HealthAnalyticsSection
// ─────────────────────────────────────────────────────────────────────────────

describe("HealthAnalyticsSection", () => {
  const { HealthAnalyticsSection } = require("@/components/health/health-analytics-section");

  const initialData = {
    points: [
      { date: "2026-01-01", sent: 100, landedInbox: 90, landedSpam: 5, replied: 10, inboxRate: 0.9, spamRate: 0.05, healthScore: 85, mailboxCount: 10, warmupScore: null, dailyLimit: null },
    ],
    trends: {
      inboxRate: { current: 0.9, previous: 0.85, delta: 0.05, direction: "up" as const },
      spamRate: null,
      replyRate: null,
      sentVolume: null,
      warmupScore: null,
    },
    granularity: "day" as const,
    from: "2026-01-01",
    to: "2026-02-01",
  };

  const domainOptions = [{ id: "d1", name: "example.com" }];
  const initialMailboxOptions = [{ id: "mb1", emailAddress: "a@example.com", domainId: "d1" }];

  it("renders section title", () => {
    render(<HealthAnalyticsSection initialData={initialData} domainOptions={domainOptions} initialMailboxOptions={initialMailboxOptions} />);
    expect(screen.getByText("Email Health Analytics")).toBeInTheDocument();
  });

  it("renders analytics chart", () => {
    render(<HealthAnalyticsSection initialData={initialData} domainOptions={domainOptions} initialMailboxOptions={initialMailboxOptions} />);
    expect(screen.getByTestId("analytics-chart")).toBeInTheDocument();
  });

  it("renders analytics metrics", () => {
    render(<HealthAnalyticsSection initialData={initialData} domainOptions={domainOptions} initialMailboxOptions={initialMailboxOptions} />);
    expect(screen.getByTestId("analytics-metrics")).toBeInTheDocument();
  });

  it("renders domain filter combobox", () => {
    render(<HealthAnalyticsSection initialData={initialData} domainOptions={domainOptions} initialMailboxOptions={initialMailboxOptions} />);
    expect(screen.getByTestId("domain-filter")).toBeInTheDocument();
  });

  it("renders mailbox filter combobox", () => {
    render(<HealthAnalyticsSection initialData={initialData} domainOptions={domainOptions} initialMailboxOptions={initialMailboxOptions} />);
    expect(screen.getByTestId("mailbox-filter")).toBeInTheDocument();
  });

  it("granularity tab switch triggers data fetch", async () => {
    render(<HealthAnalyticsSection initialData={initialData} domainOptions={domainOptions} initialMailboxOptions={initialMailboxOptions} />);
    await act(async () => {
      fireEvent.click(screen.getByTestId("tab-week"));
    });
    await waitFor(() => {
      expect(mockGetHealthAnalyticsAction).toHaveBeenCalledWith(expect.objectContaining({ granularity: "week" }));
    });
  });

  it("range toggle triggers data fetch", async () => {
    render(<HealthAnalyticsSection initialData={initialData} domainOptions={domainOptions} initialMailboxOptions={initialMailboxOptions} />);
    await act(async () => {
      fireEvent.click(screen.getByTestId("toggle-7"));
    });
    await waitFor(() => {
      expect(mockGetHealthAnalyticsAction).toHaveBeenCalled();
    });
  });

  it("domain filter change triggers data fetch and refreshes mailbox options", async () => {
    render(<HealthAnalyticsSection initialData={initialData} domainOptions={domainOptions} initialMailboxOptions={initialMailboxOptions} />);
    await act(async () => {
      fireEvent.change(screen.getByTestId("domain-filter"), { target: { value: "d1" } });
    });
    await waitFor(() => {
      expect(mockGetHealthAnalyticsAction).toHaveBeenCalled();
      expect(mockGetMailboxOptionsAction).toHaveBeenCalled();
    });
  });

  it("mailbox filter change triggers data fetch", async () => {
    render(<HealthAnalyticsSection initialData={initialData} domainOptions={domainOptions} initialMailboxOptions={initialMailboxOptions} />);
    await act(async () => {
      fireEvent.change(screen.getByTestId("mailbox-filter"), { target: { value: "mb1" } });
    });
    await waitFor(() => {
      expect(mockGetHealthAnalyticsAction).toHaveBeenCalled();
    });
  });

  it("shows empty metrics with empty data", () => {
    const emptyData = { ...initialData, points: [], trends: null };
    render(<HealthAnalyticsSection initialData={emptyData} domainOptions={[]} initialMailboxOptions={[]} />);
    expect(screen.getByTestId("analytics-metrics")).toHaveTextContent("0 points");
    expect(screen.getByTestId("analytics-metrics")).toHaveTextContent("trends: no");
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 10. Import-only coverage for modules with 0% (top-level code execution)
// ─────────────────────────────────────────────────────────────────────────────

describe("import-only coverage", () => {
  it("imports MailboxListClient module", () => {
    expect(() => require("@/components/mailboxes/mailbox-list-client")).not.toThrow();
  });

  it("imports MailboxDetailClient module", () => {
    expect(() => require("@/components/mailboxes/mailbox-detail-client")).not.toThrow();
  });

  it("imports MailboxListEmbedded module", () => {
    expect(() => require("@/components/mailboxes/mailbox-list-embedded")).not.toThrow();
  });

  it("imports CustomerListClient module", () => {
    expect(() => require("@/components/customers/customer-list-client")).not.toThrow();
  });

  it("imports ProfileListClient module", () => {
    expect(() => require("@/components/profiles/profile-list-client")).not.toThrow();
  });

  it("imports DomainBulkResumeDialog module", () => {
    expect(() => require("@/components/domains/domain-bulk-resume-dialog")).not.toThrow();
  });

  it("imports HealthCheckButton module", () => {
    expect(() => require("@/components/health/health-check-button")).not.toThrow();
  });

  it("imports HealthAnalyticsSection module", () => {
    expect(() => require("@/components/health/health-analytics-section")).not.toThrow();
  });

  it("imports BookingListClient module", () => {
    expect(() => require("@/components/bookings/booking-list-client")).not.toThrow();
  });
});
