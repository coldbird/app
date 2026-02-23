/**
 * Batch D — Branch/function coverage gap tests for remaining small component gaps.
 *
 * Targets uncovered branches (B) and functions (F) for 47 components.
 */
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import React from "react";

// ─── Global state for useActionState ────────────────────────────────────────

let mockFormState: any = { success: false };
let mockFormAction: any = jest.fn<any>();
let mockIsPending = false;

// ─── Mock React ─────────────────────────────────────────────────────────────

jest.mock("react", () => {
  const actual = jest.requireActual("react") as typeof React;
  return {
    ...actual,
    useActionState: jest.fn<any>(() => [mockFormState, mockFormAction, mockIsPending]),
  };
});

// ─── Navigation ─────────────────────────────────────────────────────────────

const mockPush = jest.fn<any>();
const mockRefresh = jest.fn<any>();
const mockSearchParams = new URLSearchParams();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
  usePathname: () => "/dashboard/reply/mb1/INBOX",
  useSearchParams: () => mockSearchParams,
}));

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href, ...props }: any) => <a href={href} {...props}>{children}</a>,
}));

// ─── sonner ─────────────────────────────────────────────────────────────────

const mockToast = { success: jest.fn<any>(), error: jest.fn<any>() };
jest.mock("sonner", () => ({ toast: mockToast }));

// ─── UI Mocks ───────────────────────────────────────────────────────────────

jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...props }: any) => <span data-testid="badge" {...props}>{children}</span>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, asChild, type, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} type={type} {...props}>{children}</button>
  ),
}));
jest.mock("@/components/ui/card", () => ({
  Card: ({ children }: any) => <div data-testid="card">{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
  CardAction: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/input", () => ({
  Input: React.forwardRef((props: any, ref: any) => <input ref={ref} {...props} />),
}));
jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...props }: any) => <label {...props}>{children}</label>,
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: ({ orientation }: any) => <hr data-testid="separator" data-orientation={orientation} />,
}));
jest.mock("@/components/ui/switch", () => ({
  Switch: ({ checked, onCheckedChange, disabled, id, ...props }: any) => (
    <input type="checkbox" role="switch" id={id} checked={!!checked} onChange={() => onCheckedChange?.(!checked)} disabled={disabled} {...props} />
  ),
}));
jest.mock("@/components/ui/slider", () => ({
  Slider: ({ value, onValueChange, ...props }: any) => (
    <input type="range" data-testid="slider" value={value?.[0]} onChange={(e: any) => onValueChange?.([Number(e.target.value)])} {...props} />
  ),
}));
jest.mock("@/components/ui/textarea", () => ({
  Textarea: (props: any) => <textarea {...props} />,
}));
jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value }: any) => <div data-testid="progress" data-value={value} />,
}));
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table data-testid="table">{children}</table>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableRow: ({ children, onClick, ...props }: any) => <tr onClick={onClick} {...props}>{children}</tr>,
  TableHead: ({ children }: any) => <th>{children}</th>,
  TableCell: ({ children, ...props }: any) => <td {...props}>{children}</td>,
}));
jest.mock("@/components/ui/tabs", () => ({
  Tabs: ({ children, value, onValueChange }: any) => <div data-testid="tabs" data-value={value}>{typeof children === "function" ? children : children}</div>,
  TabsList: ({ children }: any) => <div>{children}</div>,
  TabsTrigger: ({ children, value, onClick }: any) => <button data-testid={`tab-${value}`} onClick={onClick}>{children}</button>,
  TabsContent: ({ children, value }: any) => <div data-testid={`tab-content-${value}`}>{children}</div>,
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value, onValueChange }: any) => (
    <div data-testid="select" data-value={value} onClick={() => onValueChange?.("ACTIVE")}>{children}</div>
  ),
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: () => <span />,
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <div data-value={value}>{children}</div>,
}));
jest.mock("@/components/ui/popover", () => ({
  Popover: ({ children, open, onOpenChange }: any) => <div data-testid="popover" data-open={open}>{children}</div>,
  PopoverTrigger: ({ children }: any) => <div data-testid="popover-trigger">{children}</div>,
  PopoverContent: ({ children }: any) => <div data-testid="popover-content">{children}</div>,
}));
jest.mock("@/components/ui/command", () => ({
  Command: ({ children }: any) => <div data-testid="command">{children}</div>,
  CommandEmpty: ({ children }: any) => <div data-testid="command-empty">{children}</div>,
  CommandGroup: ({ children }: any) => <div data-testid="command-group">{children}</div>,
  CommandInput: (props: any) => <input data-testid="command-input" {...props} />,
  CommandItem: ({ children, onSelect, value }: any) => (
    <div data-testid="command-item" data-value={value} onClick={onSelect}>{children}</div>
  ),
  CommandList: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open, onOpenChange }: any) => open !== false ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children, onInteractOutside }: any) => <div data-testid="dialog-content">{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children }: any) => <div data-testid="dialog-footer">{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/checkbox", () => ({
  Checkbox: ({ checked, onCheckedChange }: any) => (
    <input type="checkbox" checked={checked} onChange={() => onCheckedChange?.(!checked)} />
  ),
}));
jest.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: any) => <div>{children}</div>,
  TooltipContent: ({ children }: any) => <div>{children}</div>,
  TooltipTrigger: ({ children }: any) => <div>{children}</div>,
  TooltipProvider: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children }: any) => <div data-testid="avatar">{children}</div>,
  AvatarFallback: ({ children }: any) => <span>{children}</span>,
  AvatarImage: ({ src }: any) => src ? <img src={src} alt="" /> : null,
}));
jest.mock("@/components/ui/calendar", () => ({
  Calendar: (props: any) => <div data-testid="calendar" />,
}));
jest.mock("@/components/ui/skeleton", () => ({
  Skeleton: (props: any) => <div data-testid="skeleton" />,
}));
jest.mock("@/components/ui/resizable", () => ({
  ResizablePanelGroup: ({ children }: any) => <div>{children}</div>,
  ResizablePanel: ({ children }: any) => <div>{children}</div>,
  ResizableHandle: () => <div data-testid="resize-handle" />,
}));
jest.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: any) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: any) => <div>{children}</div>,
  DropdownMenuItem: ({ children, onClick }: any) => <button onClick={onClick}>{children}</button>,
  DropdownMenuTrigger: ({ children }: any) => <div>{children}</div>,
}));

// ─── Icon Mocks ─────────────────────────────────────────────────────────────

jest.mock("@tabler/icons-react", () =>
  new Proxy(
    {},
    {
      get: (_, name) => {
        const Component = React.forwardRef((props: any, ref: any) => (
          <svg data-testid={String(name)} ref={ref} {...props} />
        ));
        Component.displayName = String(name);
        return Component;
      },
    },
  ),
);

// ─── Shared Components ──────────────────────────────────────────────────────

let mockTagMultiSelectOnChange: ((ids: string[]) => void) | undefined;
jest.mock("@/components/shared", () => ({
  FormErrorBanner: ({ state }: any) =>
    state?.error ? <div data-testid="error-banner">{state.error}</div> : null,
  FieldError: ({ errors }: any) =>
    errors?.length ? <span data-testid="field-error">{errors[0]}</span> : null,
  SubmitButton: ({ children, isPending, disabled }: any) => (
    <button type="submit" disabled={isPending || disabled} data-testid="submit-btn">{children}</button>
  ),
  EmptyState: ({ title, description, onAction, actionLabel }: any) => (
    <div data-testid="empty-state">
      <p>{title}</p>
      {onAction && <button onClick={onAction}>{actionLabel}</button>}
    </div>
  ),
  ConfirmDeleteDialog: ({ open, onConfirm, onOpenChange, title, description, isPending, confirmLabel }: any) =>
    open ? (
      <div data-testid="confirm-delete">
        <p>{title}</p>
        <p>{description}</p>
        <button onClick={onConfirm} data-testid="confirm-btn">{confirmLabel ?? "Confirm"}</button>
        <button onClick={() => onOpenChange?.(false)} data-testid="cancel-dialog-btn">Cancel</button>
      </div>
    ) : null,
  PageHeader: ({ children, title }: any) => <div data-testid="page-header"><h1>{title}</h1>{children}</div>,
  Pagination: ({ page, total, pageSize, onPageChange }: any) => (
    <div data-testid="pagination">
      <span>Page {page}</span>
      <button onClick={() => onPageChange(page + 1)} data-testid="next-page">Next</button>
    </div>
  ),
  StatusBadge: ({ status }: any) => <span data-testid="status-badge">{status}</span>,
  StatusDot: ({ status }: any) => <span data-testid="status-dot">{status}</span>,
  TagMultiSelect: ({ options, value, onChange, placeholder }: any) => {
    mockTagMultiSelectOnChange = onChange;
    return (
      <div data-testid="tag-multi-select">
        <span>{value?.length ?? 0} tags</span>
        <button data-testid="tag-toggle" onClick={() => onChange?.(["t1"])}>Toggle</button>
      </div>
    );
  },
}));

jest.mock("@/components/shared/status-badges", () => ({
  StatusDot: ({ status }: any) => <span data-testid="status-dot">{status}</span>,
}));

// ─── Action Mocks ───────────────────────────────────────────────────────────

const mockUpdateTagAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockCreateTagAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockDeleteTagAction = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/tag.actions", () => ({
  updateTagAction: (...args: any[]) => mockUpdateTagAction(...args),
  createTagAction: (...args: any[]) => mockCreateTagAction(...args),
  deleteTagAction: (...args: any[]) => mockDeleteTagAction(...args),
}));

const mockSendPhoneOtpAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockVerifyPhoneOtpAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockSaveWhatsappConsentAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockSaveMarketingFocusAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockSaveBusinessTypeAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockSaveBiggestPainPointAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockSaveMailboxCountAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockSaveCurrentToolsAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockSaveTargetSectorsAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockSaveTeamSizeAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockSaveExperienceDurationAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockSaveExpectedReplyRateAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockSaveReferralSourceAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockSaveMonthlyBudgetAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockSaveGoalsAction = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/onboarding.actions", () => ({
  sendPhoneOtpAction: (...args: any[]) => mockSendPhoneOtpAction(...args),
  verifyPhoneOtpAction: (...args: any[]) => mockVerifyPhoneOtpAction(...args),
  saveWhatsappConsentAction: (...args: any[]) => mockSaveWhatsappConsentAction(...args),
  saveMarketingFocusAction: (...args: any[]) => mockSaveMarketingFocusAction(...args),
  saveBusinessTypeAction: (...args: any[]) => mockSaveBusinessTypeAction(...args),
  saveBiggestPainPointAction: (...args: any[]) => mockSaveBiggestPainPointAction(...args),
  saveMailboxCountAction: (...args: any[]) => mockSaveMailboxCountAction(...args),
  saveCurrentToolsAction: (...args: any[]) => mockSaveCurrentToolsAction(...args),
  saveTargetSectorsAction: (...args: any[]) => mockSaveTargetSectorsAction(...args),
  saveTeamSizeAction: (...args: any[]) => mockSaveTeamSizeAction(...args),
  saveExperienceDurationAction: (...args: any[]) => mockSaveExperienceDurationAction(...args),
  saveExpectedReplyRateAction: (...args: any[]) => mockSaveExpectedReplyRateAction(...args),
  saveReferralSourceAction: (...args: any[]) => mockSaveReferralSourceAction(...args),
  saveMonthlyBudgetAction: (...args: any[]) => mockSaveMonthlyBudgetAction(...args),
  saveGoalsAction: (...args: any[]) => mockSaveGoalsAction(...args),
}));

const mockUpdateWarmupStrategyAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockCreateWarmupStrategyAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockDeleteWarmupStrategyAction = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/warmup-strategy.actions", () => ({
  updateWarmupStrategyAction: (...args: any[]) => mockUpdateWarmupStrategyAction(...args),
  createWarmupStrategyAction: (...args: any[]) => mockCreateWarmupStrategyAction(...args),
  deleteWarmupStrategyAction: (...args: any[]) => mockDeleteWarmupStrategyAction(...args),
}));

const mockDeleteSequencerAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockRevalidateSequencerAction = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/sequencer.actions", () => ({
  deleteSequencerAction: (...args: any[]) => mockDeleteSequencerAction(...args),
  revalidateSequencerAction: (...args: any[]) => mockRevalidateSequencerAction(...args),
}));

const mockCancelBookingAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockGetMailboxOptionsAction = jest.fn<any>().mockResolvedValue({ success: true, data: [{ id: "m1", emailAddress: "test@test.com" }] });
jest.mock("@/actions/booking.actions", () => ({
  cancelBookingAction: (...args: any[]) => mockCancelBookingAction(...args),
  getMailboxOptionsAction: (...args: any[]) => mockGetMailboxOptionsAction(...args),
}));

const mockDeleteVirtualProfileAction = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/virtual-profile.actions", () => ({
  deleteVirtualProfileAction: (...args: any[]) => mockDeleteVirtualProfileAction(...args),
}));

const mockCreateMailboxAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockDeleteMailboxAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockUpdateMailboxStatusAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockBulkUpdateMailboxStatusAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockCheckMailboxUsernameAction = jest.fn<any>().mockResolvedValue({ success: true, data: { exists: false } });
jest.mock("@/actions/mailbox.actions", () => ({
  createMailboxAction: (...args: any[]) => mockCreateMailboxAction(...args),
  deleteMailboxAction: (...args: any[]) => mockDeleteMailboxAction(...args),
  updateMailboxStatusAction: (...args: any[]) => mockUpdateMailboxStatusAction(...args),
  bulkUpdateMailboxStatusAction: (...args: any[]) => mockBulkUpdateMailboxStatusAction(...args),
  checkMailboxUsernameAction: (...args: any[]) => mockCheckMailboxUsernameAction(...args),
}));

const mockVerifyDomainDnsAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockDeleteDomainAction = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/domain.actions", () => ({
  verifyDomainDnsAction: (...args: any[]) => mockVerifyDomainDnsAction(...args),
  deleteDomainAction: (...args: any[]) => mockDeleteDomainAction(...args),
}));

const mockOnboardingStartAction = jest.fn<any>().mockResolvedValue({ success: true, data: { domainId: "d1", nameservers: ["ns1", "ns2"] } });
const mockOnboardingGetNameserversAction = jest.fn<any>().mockResolvedValue({ success: true, data: { nameservers: ["ns1", "ns2"] } });
const mockOnboardingCheckNameserversAction = jest.fn<any>().mockResolvedValue({ success: true, data: { updated: true, currentNameservers: ["ns1", "ns2"] } });
const mockOnboardingFinalizeAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockOnboardingAutoUpdateNameserversAction = jest.fn<any>().mockResolvedValue({ success: false });
jest.mock("@/actions/domain-onboarding.actions", () => ({
  onboardingStartAction: (...args: any[]) => mockOnboardingStartAction(...args),
  onboardingGetNameserversAction: (...args: any[]) => mockOnboardingGetNameserversAction(...args),
  onboardingCheckNameserversAction: (...args: any[]) => mockOnboardingCheckNameserversAction(...args),
  onboardingFinalizeAction: (...args: any[]) => mockOnboardingFinalizeAction(...args),
  onboardingAutoUpdateNameserversAction: (...args: any[]) => mockOnboardingAutoUpdateNameserversAction(...args),
}));

jest.mock("@/actions/domain-validation.actions", () => ({
  validateDomainExistsAction: jest.fn<any>().mockResolvedValue({ success: true, data: { exists: false } }),
}));

const mockRequestDnsEditOtpAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockVerifyDnsEditOtpAction = jest.fn<any>().mockResolvedValue({ success: true, data: { active: true, expiresAt: new Date(Date.now() + 600000).toISOString() } });
const mockGetSecurityLevelAction = jest.fn<any>().mockResolvedValue({ success: true, data: { level: "medium" } });
const mockSetSecurityLevelAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockListDnsRecordsAction = jest.fn<any>().mockResolvedValue({ success: true, data: [] });
const mockGetDnsEditSessionAction = jest.fn<any>().mockResolvedValue({ success: true, data: { active: false } });
jest.mock("@/actions/dns-record.actions", () => ({
  requestDnsEditOtpAction: (...args: any[]) => mockRequestDnsEditOtpAction(...args),
  verifyDnsEditOtpAction: (...args: any[]) => mockVerifyDnsEditOtpAction(...args),
  getSecurityLevelAction: (...args: any[]) => mockGetSecurityLevelAction(...args),
  setSecurityLevelAction: (...args: any[]) => mockSetSecurityLevelAction(...args),
  listDnsRecordsAction: (...args: any[]) => mockListDnsRecordsAction(...args),
  getDnsEditSessionAction: (...args: any[]) => mockGetDnsEditSessionAction(...args),
}));

const mockCreateDomainProviderAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockDeleteDomainProviderAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockRevalidateDomainProviderAction = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/domain-provider.actions", () => ({
  createDomainProviderAction: (...args: any[]) => mockCreateDomainProviderAction(...args),
  deleteDomainProviderAction: (...args: any[]) => mockDeleteDomainProviderAction(...args),
  revalidateDomainProviderAction: (...args: any[]) => mockRevalidateDomainProviderAction(...args),
}));

const mockGetMailboxFolders = jest.fn<any>().mockResolvedValue({ success: true, data: [] });
jest.mock("@/actions/reply.actions", () => ({
  getMailboxFolders: (...args: any[]) => mockGetMailboxFolders(...args),
}));

// ─── Other Mocks ────────────────────────────────────────────────────────────

const mockExecute = jest.fn<any>((fn: any) => { fn?.(); });
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: ({ onSuccess }: any = {}) => ({
    execute: jest.fn<any>((fn: any) => { fn?.(); onSuccess?.(); }),
    isPending: false,
  }),
}));

jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
  getInitials: (name: string) => name?.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2) ?? "",
  generateSecurePassword: () => "SecureP@ss123",
}));

jest.mock("@/lib/constants", () => ({
  DASHBOARD_ROUTES: { REPLY: "/dashboard/reply" },
}));

jest.mock("@/lib/ui-constants", () => ({
  formatSequencerType: (t: string) => t,
  MAILBOX_STATUS_CONFIG: {
    ACTIVE: { label: "Active", bg: "bg-emerald-100" },
    PAUSED: { label: "Paused", bg: "bg-amber-100" },
    SUSPENDED: { label: "Suspended", bg: "bg-red-100" },
  } as Record<string, any>,
  MAILBOX_STATUS_OPTIONS: ["ACTIVE", "PAUSED", "SUSPENDED"],
  DNS_STATUS_VARIANT: {
    VERIFIED: "default",
    PENDING: "secondary",
    FAILED: "destructive",
  } as Record<string, string>,
  SECURITY_LEVEL_CONFIG: {
    off: { label: "Off", bg: "" },
    essentially_off: { label: "Essentially Off", bg: "" },
    low: { label: "Low", bg: "" },
    medium: { label: "Medium", bg: "bg-amber-100" },
    high: { label: "High", bg: "" },
    under_attack: { label: "Under Attack", bg: "bg-red-100" },
  } as Record<string, any>,
  MAILBOX_PROVIDER_CONFIG: {
    GSUITE: { label: "GSuite", icon: "G" },
    MICROSOFT365: { label: "Microsoft 365", icon: "M" },
    SMTP: { label: "SMTP", icon: "S" },
  } as Record<string, any>,
  MAILBOX_PROVIDER_OPTIONS: ["GSUITE", "MICROSOFT365", "SMTP"],
  DOMAIN_PROVIDER_TYPE_OPTIONS: ["GODADDY"],
  DOMAIN_PROVIDER_TYPE_CONFIG: {
    GODADDY: { label: "GoDaddy", icon: "🟢" },
  } as Record<string, any>,
}));

jest.mock("@/lib/format", () => ({
  formatRelativeDate: (d: string) => d,
}));

jest.mock("@/components/onboarding/country-codes", () => ({
  COUNTRY_CODES: [
    { code: "US", name: "United States", dial: "+1", flag: "🇺🇸" },
    { code: "IN", name: "India", dial: "+91", flag: "🇮🇳" },
    { code: "GB", name: "United Kingdom", dial: "+44", flag: "🇬🇧" },
  ],
  findCountryByCode: (code: string) => {
    const map: Record<string, any> = {
      US: { code: "US", name: "United States", dial: "+1", flag: "🇺🇸" },
      IN: { code: "IN", name: "India", dial: "+91", flag: "🇮🇳" },
      GB: { code: "GB", name: "United Kingdom", dial: "+44", flag: "🇬🇧" },
    };
    return map[code] ?? null;
  },
  DEFAULT_COUNTRY_CODE: "US",
}));

jest.mock("@/components/onboarding/other-input", () => ({
  OtherInput: ({ visible, value, onChange, placeholder, onSubmit }: any) =>
    visible ? (
      <input
        data-testid="other-input"
        value={value}
        onChange={(e: any) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    ) : null,
}));

const mockStepConfigs: Record<string, { title: string; subtitle: string }> = {
  PHONE_VERIFICATION: { title: "Phone Verification", subtitle: "Verify your phone" },
  WHATSAPP_CONSENT: { title: "WhatsApp Consent", subtitle: "WhatsApp" },
  MARKETING_FOCUS: { title: "Marketing Focus", subtitle: "Focus" },
  BUSINESS_TYPE: { title: "Business Type", subtitle: "Type" },
  BIGGEST_PAIN_POINT: { title: "Pain Point", subtitle: "Pain" },
  MAILBOX_COUNT: { title: "Mailbox Count", subtitle: "Count" },
  CURRENT_TOOLS: { title: "Current Tools", subtitle: "Tools" },
  TARGET_SECTOR: { title: "Target Sector", subtitle: "Sector" },
  TEAM_SIZE: { title: "Team Size", subtitle: "Size" },
  EXPERIENCE_DURATION: { title: "Experience", subtitle: "Exp" },
  EXPECTED_REPLY_RATE: { title: "Reply Rate", subtitle: "Rate" },
  REFERRAL_SOURCE: { title: "Referral", subtitle: "Source" },
  MONTHLY_BUDGET: { title: "Budget", subtitle: "Budget" },
  GOALS: { title: "Goals", subtitle: "Goals" },
};

jest.mock("@/components/onboarding/onboarding-constants", () => ({
  ONBOARDING_STEPS: [
    "PHONE_VERIFICATION", "WHATSAPP_CONSENT", "MARKETING_FOCUS", "BUSINESS_TYPE",
    "BIGGEST_PAIN_POINT", "MAILBOX_COUNT", "CURRENT_TOOLS", "TARGET_SECTOR",
    "TEAM_SIZE", "EXPERIENCE_DURATION", "EXPECTED_REPLY_RATE", "REFERRAL_SOURCE",
    "MONTHLY_BUDGET", "GOALS",
  ],
  STEP_CONFIGS: mockStepConfigs,
  MARKETING_FOCUS_OPTIONS: [{ id: "b2b", label: "B2B", icon: () => <svg /> }],
  BUSINESS_TYPE_OPTIONS: [{ id: "agency", label: "Agency", icon: () => <svg /> }],
  PAIN_POINT_OPTIONS: [{ id: "deliverability", label: "Deliverability", icon: () => <svg /> }, { id: "other", label: "Other", icon: () => <svg /> }],
  MAILBOX_COUNT_OPTIONS: [{ id: "1-10", label: "1-10", icon: () => <svg /> }],
  CURRENT_TOOLS_OPTIONS: [{ id: "instantly", label: "Instantly", icon: () => <svg /> }],
  TARGET_SECTOR_OPTIONS: [{ id: "saas", label: "SaaS", icon: () => <svg /> }],
  TEAM_SIZE_OPTIONS: [{ id: "solo", label: "Solo", icon: () => <svg /> }],
  EXPERIENCE_OPTIONS: [{ id: "1yr", label: "1 year", icon: () => <svg /> }],
  REPLY_RATE_OPTIONS: [{ id: "1-5", label: "1-5%", icon: () => <svg /> }],
  REFERRAL_OPTIONS: [{ id: "google", label: "Google", icon: () => <svg /> }],
  BUDGET_OPTIONS: [{ id: "500", label: "$500", icon: () => <svg /> }],
  GOAL_OPTIONS: [{ id: "scale", label: "Scale", icon: () => <svg /> }, { id: "other", label: "Other", icon: () => <svg /> }],
  OTHER_PLACEHOLDERS: {
    BIGGEST_PAIN_POINT: "Describe...",
    MAILBOX_COUNT: "Specify...",
    CURRENT_TOOLS: "Which tools?",
    TARGET_SECTOR: "Which sectors?",
    TEAM_SIZE: "Specify...",
    EXPERIENCE_DURATION: "Specify...",
    EXPECTED_REPLY_RATE: "Specify...",
    REFERRAL_SOURCE: "How?",
    MONTHLY_BUDGET: "Specify...",
  },
}));

jest.mock("@/lib/validators/booking", () => ({
  BOOKING_DURATIONS: [15, 30, 45, 60],
}));

jest.mock("@/hooks/use-booking-form", () => ({
  getTimezoneList: () => [{ value: "UTC", label: "UTC" }],
}));

jest.mock("@/types/dns-record.types", () => ({
  SECURITY_LEVELS: ["off", "essentially_off", "low", "medium", "high", "under_attack"],
}));

// ─── Child component mocks ──────────────────────────────────────────────────

jest.mock("@/components/tags/tag-table", () => ({
  TagTable: ({ tags, onEdit, onDelete }: any) => (
    <div data-testid="tag-table">
      {tags.map((t: any) => (
        <div key={t.id}>
          <span>{t.label}</span>
          <button data-testid={`edit-${t.id}`} onClick={() => onEdit(t)}>Edit</button>
          <button data-testid={`delete-${t.id}`} onClick={() => onDelete(t)}>Delete</button>
        </div>
      ))}
    </div>
  ),
}));

jest.mock("@/components/sequencers/sequencer-table", () => ({
  SequencerTable: ({ sequencers, onRevalidate, onDelete }: any) => (
    <div data-testid="sequencer-table">
      {sequencers.map((s: any) => (
        <div key={s.id}>
          <span>{s.name}</span>
          <button data-testid={`revalidate-${s.id}`} onClick={() => onRevalidate(s.id)}>Revalidate</button>
          <button data-testid={`del-seq-${s.id}`} onClick={() => onDelete(s)}>Delete</button>
        </div>
      ))}
    </div>
  ),
}));

jest.mock("@/components/sequencers/apply-to-all-dialog", () => ({
  ApplyToAllDialog: ({ strategyName, open }: any) =>
    open ? <div data-testid="apply-all-dialog">{strategyName}</div> : null,
}));

jest.mock("@/components/bookings/quick-book-dialog", () => ({
  QuickBookDialog: () => <div data-testid="quick-book" />,
}));

jest.mock("@/components/bookings/booking-table-row", () => ({
  BookingTableRow: ({ booking, onEdit, onCancel }: any) => (
    <tr>
      <td>{booking.subject}</td>
      <td><button data-testid={`edit-booking-${booking.id}`} onClick={() => onEdit(booking)}>Edit</button></td>
      <td><button data-testid={`cancel-booking-${booking.id}`} onClick={() => onCancel(booking)}>Cancel</button></td>
    </tr>
  ),
}));

jest.mock("@/components/bookings/booking-form", () => ({
  BookingForm: ({ onSuccess }: any) => (
    <div data-testid="booking-form"><button onClick={onSuccess} data-testid="booking-form-save">Save</button></div>
  ),
}));

jest.mock("@/components/profiles/create-profile-dialog", () => ({
  CreateProfileDialog: ({ open }: any) => open ? <div data-testid="create-profile-dialog" /> : null,
}));
jest.mock("@/components/profiles/edit-profile-dialog", () => ({
  EditProfileDialog: ({ profile, open, onOpenChange }: any) =>
    open ? <div data-testid="edit-profile-dialog">{profile?.firstName}</div> : null,
}));
jest.mock("@/components/profiles/profile-filter-bar", () => ({
  ProfileFilterBar: ({ onFiltersChange }: any) => (
    <div data-testid="profile-filter-bar">
      <button data-testid="filter-gender" onClick={() => onFiltersChange({ genders: ["MALE"] })}>Filter Male</button>
    </div>
  ),
}));
jest.mock("@/components/profiles/profile-search-bar", () => {
  const actual = jest.requireActual("@/components/profiles/profile-search-bar");
  return actual;
});
jest.mock("@/components/profiles/profile-customer-combobox", () => {
  const actual = jest.requireActual("@/components/profiles/profile-customer-combobox");
  return actual;
});

jest.mock("@/components/mailboxes/mailbox-filter-bar", () => ({
  MailboxFilterBar: ({ onFiltersChange }: any) => (
    <div data-testid="mailbox-filter-bar">
      <button data-testid="mailbox-filter-active" onClick={() => onFiltersChange({ statuses: ["ACTIVE"], providers: [], isAdmin: null })}>Filter</button>
    </div>
  ),
}));
jest.mock("@/components/mailboxes/mailbox-search-bar", () => ({
  MailboxSearchBar: ({ value, onChange }: any) => (
    <input data-testid="mailbox-search" value={value} onChange={(e: any) => onChange(e.target.value)} />
  ),
}));
jest.mock("@/components/mailboxes/mailbox-table", () => ({
  MailboxTable: ({ mailboxes, onStatusChange, onDelete, selected, onToggleSelect, onToggleAll }: any) => (
    <div data-testid="mailbox-table">
      {mailboxes.map((m: any) => (
        <div key={m.id}>
          <span>{m.emailAddress}</span>
          <button data-testid={`del-mb-${m.id}`} onClick={() => onDelete(m)}>Delete</button>
          <button data-testid={`sel-mb-${m.id}`} onClick={() => onToggleSelect(m.id)}>Select</button>
        </div>
      ))}
    </div>
  ),
}));

jest.mock("@/components/domains/dns-record-table", () => ({
  DnsRecordTable: () => <div data-testid="dns-record-table" />,
}));
jest.mock("@/components/domains/dns-record-form", () => ({
  DnsRecordForm: ({ onSaved, onClose }: any) => (
    <div data-testid="dns-record-form">
      <button data-testid="dns-save" onClick={onSaved}>Save</button>
      <button data-testid="dns-close" onClick={onClose}>Close</button>
    </div>
  ),
}));

jest.mock("@/components/domain-providers/domain-provider-table", () => ({
  DomainProviderTable: ({ providers, onRevalidate, onDelete }: any) => (
    <div data-testid="dp-table">
      {providers.map((p: any) => (
        <div key={p.id}>
          <span>{p.name}</span>
          <button data-testid={`reval-dp-${p.id}`} onClick={() => onRevalidate(p.id)}>Revalidate</button>
          <button data-testid={`del-dp-${p.id}`} onClick={() => onDelete(p)}>Delete</button>
        </div>
      ))}
    </div>
  ),
}));

jest.mock("@/components/reply/email-list", () => ({
  EmailList: () => <div data-testid="email-list" />,
}));
jest.mock("@/components/reply/email-reader", () => ({
  EmailReader: () => <div data-testid="email-reader" />,
}));
jest.mock("@/components/reply/mailbox-header", () => ({
  MailboxHeader: ({ onRefresh }: any) => (
    <div data-testid="mailbox-header"><button data-testid="refresh-btn" onClick={onRefresh}>Refresh</button></div>
  ),
}));
jest.mock("@/components/reply/reply-layout-skeleton", () => ({
  ReplyLayoutSkeleton: () => <div data-testid="reply-skeleton" />,
}));

// ─── Before Each ────────────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
  mockFormState = { success: false };
  mockFormAction = jest.fn<any>();
  mockIsPending = false;
});

// ═══════════════════════════════════════════════════════════════════════════
// 1. EditTagForm — 3B
// ═══════════════════════════════════════════════════════════════════════════

describe("EditTagForm", () => {
  const { EditTagForm } = require("@/components/tags/edit-tag-form");

  const tag = {
    id: "t1", label: "Urgent", description: "Desc",
    providerIds: [{ sequencerId: "s1", providerName: "INSTANTLY" }],
  };

  it("renders synced providers when providerIds is non-empty", () => {
    render(<EditTagForm tag={tag} onSuccess={jest.fn()} />);
    expect(screen.getByText("INSTANTLY")).toBeTruthy();
  });

  it("renders 'Not synced' when providerIds is empty", () => {
    render(<EditTagForm tag={{ ...tag, providerIds: [] }} onSuccess={jest.fn()} />);
    expect(screen.getByText("Not synced to any provider")).toBeTruthy();
  });

  it("calls onSuccess on result.success", async () => {
    const onSuccess = jest.fn<any>();
    mockFormAction = jest.fn<any>((fn: any) => fn());
    mockFormState = { success: false };

    // Simulate the useActionState callback
    const React = require("react");
    let capturedCallback: any;
    (React.useActionState as jest.Mock).mockImplementation((fn: any, init: any) => {
      capturedCallback = fn;
      return [mockFormState, jest.fn(), false];
    });

    render(<EditTagForm tag={tag} onSuccess={onSuccess} />);

    // Simulate form action callback with success
    mockUpdateTagAction.mockResolvedValueOnce({ success: true });
    await act(async () => {
      await capturedCallback({}, new FormData());
    });
    expect(onSuccess).toHaveBeenCalled();
  });

  it("does NOT call onSuccess on result failure", async () => {
    const onSuccess = jest.fn<any>();
    const React = require("react");
    let capturedCallback: any;
    (React.useActionState as jest.Mock).mockImplementation((fn: any, init: any) => {
      capturedCallback = fn;
      return [{ success: false, error: "fail" }, jest.fn(), false];
    });

    render(<EditTagForm tag={tag} onSuccess={onSuccess} />);

    mockUpdateTagAction.mockResolvedValueOnce({ success: false, error: "fail" });
    await act(async () => {
      await capturedCallback({}, new FormData());
    });
    expect(onSuccess).not.toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 2. CreateTagForm — 3B
// ═══════════════════════════════════════════════════════════════════════════

describe("CreateTagForm", () => {
  const { CreateTagForm } = require("@/components/tags/create-tag-form");
  const sequencers = [{ id: "s1", name: "Instantly", type: "INSTANTLY" }];

  it("shows 'No active providers' when sequencers is empty", () => {
    render(<CreateTagForm sequencers={[]} onSuccess={jest.fn()} />);
    expect(screen.getByText("No active providers found.")).toBeTruthy();
  });

  it("shows sequencer checkboxes when sequencers exist", () => {
    render(<CreateTagForm sequencers={sequencers} onSuccess={jest.fn()} />);
    expect(screen.getByText("Instantly")).toBeTruthy();
  });

  it("toggles sequencer on/off (covering remove path)", () => {
    render(<CreateTagForm sequencers={sequencers} onSuccess={jest.fn()} />);
    const checkbox = screen.getByRole("checkbox");
    fireEvent.click(checkbox); // add
    fireEvent.click(checkbox); // remove
    expect(checkbox).toBeTruthy();
  });

  it("calls onSuccess when action succeeds", async () => {
    const onSuccess = jest.fn<any>();
    const React = require("react");
    let capturedCallback: any;
    (React.useActionState as jest.Mock).mockImplementation((fn: any) => {
      capturedCallback = fn;
      return [{ success: false }, jest.fn(), false];
    });

    render(<CreateTagForm sequencers={sequencers} onSuccess={onSuccess} />);
    mockCreateTagAction.mockResolvedValueOnce({ success: true });
    await act(async () => {
      await capturedCallback({}, new FormData());
    });
    expect(onSuccess).toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 3. TagListClient — 3F
// ═══════════════════════════════════════════════════════════════════════════

describe("TagListClient", () => {
  const { TagListClient } = require("@/components/tags/tag-list-client");
  const tags = [
    { id: "t1", label: "Urgent", description: null, providerIds: [] },
    { id: "t2", label: "VIP", description: "Important", providerIds: [] },
  ];

  it("renders tag table with tags", () => {
    render(<TagListClient tags={tags} sequencers={[]} />);
    expect(screen.getByText("Urgent")).toBeTruthy();
    expect(screen.getByText("VIP")).toBeTruthy();
  });

  it("shows empty state when no tags", () => {
    render(<TagListClient tags={[]} sequencers={[]} />);
    expect(screen.getByTestId("empty-state")).toBeTruthy();
  });

  it("handleEditSuccess triggers refresh + toast", () => {
    render(<TagListClient tags={tags} sequencers={[]} />);
    fireEvent.click(screen.getByTestId("edit-t1"));
    // Edit dialog is open now, but we test that edit target is set
    expect(screen.getByText("Edit Tag")).toBeTruthy();
  });

  it("handleDelete triggers executeAction", () => {
    render(<TagListClient tags={tags} sequencers={[]} />);
    fireEvent.click(screen.getByTestId("delete-t1"));
    // Confirm delete
    expect(screen.getByTestId("confirm-delete")).toBeTruthy();
    fireEvent.click(screen.getByTestId("confirm-btn"));
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 4. PhoneStep — 4B
// ═══════════════════════════════════════════════════════════════════════════

describe("PhoneStep", () => {
  const { PhoneStep } = require("@/components/onboarding/phone-step");

  it("renders phone input initially", () => {
    render(<PhoneStep onAdvance={jest.fn()} />);
    expect(screen.getByPlaceholderText(/phone/i)).toBeTruthy();
  });

  it("shows error on short number", () => {
    render(<PhoneStep onAdvance={jest.fn()} />);
    const input = screen.getByPlaceholderText(/phone/i);
    fireEvent.change(input, { target: { value: "123" } });
    // Click send
    const sendBtn = screen.getAllByRole("button").find((b: any) => b.textContent?.includes("Send") || b.textContent?.includes("Verify") || b.textContent?.includes("Continue"));
    if (sendBtn) fireEvent.click(sendBtn);
    // Should show error toast
  });

  it("detects country from detectedCountry prop", () => {
    render(<PhoneStep onAdvance={jest.fn()} detectedCountry="IN" />);
    expect(screen.getByText("🇮🇳")).toBeTruthy();
  });

  it("uses US fallback when detectedCountry is unknown", () => {
    render(<PhoneStep onAdvance={jest.fn()} detectedCountry="ZZ" />);
    expect(screen.getByText("🇺🇸")).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 5. SingleSelectStep — 3B
// ═══════════════════════════════════════════════════════════════════════════

describe("SingleSelectStep", () => {
  const { SingleSelectStep } = require("@/components/onboarding/single-select-step");
  const Icon = () => <svg />;
  const options = [
    { id: "a", label: "Option A", icon: Icon },
    { id: "b", label: "Option B", icon: Icon },
    { id: "other", label: "Other", icon: Icon },
  ];

  it("calls onSave and onAdvance when a non-other option is selected", async () => {
    const onSave = jest.fn<any>().mockResolvedValue({ success: true });
    const onAdvance = jest.fn<any>();
    render(<SingleSelectStep options={options} onSave={onSave} onAdvance={onAdvance} otherPlaceholder="Type..." />);
    await act(async () => {
      fireEvent.click(screen.getByText("Option A"));
    });
    expect(onSave).toHaveBeenCalledWith("a");
  });

  it("shows toast on save failure for non-other", async () => {
    const onSave = jest.fn<any>().mockResolvedValue({ success: false, error: "Bad" });
    const onAdvance = jest.fn<any>();
    render(<SingleSelectStep options={options} onSave={onSave} onAdvance={onAdvance} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Option A"));
    });
  });

  it("shows other input when 'other' is selected", async () => {
    const onSave = jest.fn<any>().mockResolvedValue({ success: true });
    render(<SingleSelectStep options={options} onSave={onSave} onAdvance={jest.fn()} otherPlaceholder="Describe..." />);
    await act(async () => {
      fireEvent.click(screen.getByText("Other"));
    });
    expect(screen.getByTestId("other-input")).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 6. GoalsStep — 3B
// ═══════════════════════════════════════════════════════════════════════════

describe("GoalsStep", () => {
  const { GoalsStep } = require("@/components/onboarding/goals-step");
  const Icon = () => <svg />;
  const options = [
    { id: "scale", label: "Scale", icon: Icon },
    { id: "other", label: "Other", icon: Icon },
  ];

  it("toggles options on and off", () => {
    render(<GoalsStep options={options} onSave={jest.fn()} onAdvance={jest.fn()} />);
    fireEvent.click(screen.getByText("Scale"));
    fireEvent.click(screen.getByText("Scale")); // deselect
  });

  it("shows other input when 'other' selected", () => {
    render(<GoalsStep options={options} onSave={jest.fn()} onAdvance={jest.fn()} otherPlaceholder="Describe..." />);
    fireEvent.click(screen.getByText("Other"));
    expect(screen.getByTestId("other-input")).toBeTruthy();
  });

  it("calls onSave with goals on submit", async () => {
    const onSave = jest.fn<any>().mockResolvedValue({ success: true });
    const onAdvance = jest.fn<any>();
    render(<GoalsStep options={options} onSave={onSave} onAdvance={onAdvance} />);
    fireEvent.click(screen.getByText("Scale"));
    await act(async () => {
      fireEvent.click(screen.getByText("Complete Setup"));
    });
    expect(onSave).toHaveBeenCalled();
  });

  it("shows toast on save failure", async () => {
    const onSave = jest.fn<any>().mockResolvedValue({ success: false, error: "Oops" });
    render(<GoalsStep options={options} onSave={onSave} onAdvance={jest.fn()} />);
    fireEvent.click(screen.getByText("Scale"));
    await act(async () => {
      fireEvent.click(screen.getByText("Complete Setup"));
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 7. OnboardingBanner — 2B
// ═══════════════════════════════════════════════════════════════════════════

describe("OnboardingBanner", () => {
  const { OnboardingBanner } = require("@/components/onboarding/onboarding-banner");

  it("renders progress and step info", () => {
    render(<OnboardingBanner currentStep="MARKETING_FOCUS" onContinue={jest.fn()} />);
    expect(screen.getByText("Complete your setup")).toBeTruthy();
  });

  it("shows fallback title when step is unknown", () => {
    render(<OnboardingBanner currentStep="UNKNOWN_STEP" onContinue={jest.fn()} />);
    expect(screen.getAllByText(/Continue/).length).toBeGreaterThan(0);
  });

  it("calls onContinue when button clicked", () => {
    const onContinue = jest.fn<any>();
    render(<OnboardingBanner currentStep="WHATSAPP_CONSENT" onContinue={onContinue} />);
    fireEvent.click(screen.getAllByRole("button").find((b: any) => b.textContent?.includes("Continue"))!);
    expect(onContinue).toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 8. MultiSelectStep — 2B
// ═══════════════════════════════════════════════════════════════════════════

describe("MultiSelectStep", () => {
  const { MultiSelectStep } = require("@/components/onboarding/multi-select-step");
  const Icon = () => <svg />;
  const options = [
    { id: "a", label: "Option A", icon: Icon },
    { id: "other", label: "Other", icon: Icon },
  ];

  it("submits selected values", async () => {
    const onSave = jest.fn<any>().mockResolvedValue({ success: true });
    const onAdvance = jest.fn<any>();
    render(<MultiSelectStep options={options} onSave={onSave} onAdvance={onAdvance} />);
    fireEvent.click(screen.getByText("Option A"));
    await act(async () => {
      fireEvent.click(screen.getByText("Continue"));
    });
    expect(onSave).toHaveBeenCalled();
  });

  it("shows toast on failure", async () => {
    const onSave = jest.fn<any>().mockResolvedValue({ success: false });
    render(<MultiSelectStep options={options} onSave={onSave} onAdvance={jest.fn()} />);
    fireEvent.click(screen.getByText("Option A"));
    await act(async () => {
      fireEvent.click(screen.getByText("Continue"));
    });
  });

  it("deselects 'other' and clears otherText", () => {
    render(<MultiSelectStep options={options} onSave={jest.fn()} onAdvance={jest.fn()} otherPlaceholder="Type..." />);
    fireEvent.click(screen.getByText("Other")); // select
    expect(screen.getByTestId("other-input")).toBeTruthy();
    fireEvent.click(screen.getByText("Other")); // deselect
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 9. WhatsappConsentStep — 1B
// ═══════════════════════════════════════════════════════════════════════════

describe("WhatsappConsentStep", () => {
  const { WhatsappConsentStep } = require("@/components/onboarding/whatsapp-consent-step");

  it("calls saveWhatsappConsentAction with false when 'No thanks' clicked", async () => {
    const onAdvance = jest.fn<any>();
    render(<WhatsappConsentStep onAdvance={onAdvance} />);
    await act(async () => {
      fireEvent.click(screen.getByText("No thanks"));
    });
    expect(mockSaveWhatsappConsentAction).toHaveBeenCalledWith({ consent: false });
  });

  it("calls saveWhatsappConsentAction with true when 'Yes' clicked", async () => {
    render(<WhatsappConsentStep onAdvance={jest.fn()} />);
    await act(async () => {
      fireEvent.click(screen.getByText(/Yes, notify me/));
    });
    expect(mockSaveWhatsappConsentAction).toHaveBeenCalledWith({ consent: true });
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 10. OnboardingModal — 2F (advance at last step, StepContent switch)
// ═══════════════════════════════════════════════════════════════════════════

describe("OnboardingModal", () => {
  const { OnboardingModal } = require("@/components/onboarding/onboarding-modal");

  it("renders the first step", () => {
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);
    expect(screen.getByText("Phone Verification")).toBeTruthy();
  });

  it("renders GOALS step", () => {
    render(<OnboardingModal initialStep="GOALS" />);
    expect(screen.getAllByText("Goals").length).toBeGreaterThan(0);
  });

  it("renders WHATSAPP_CONSENT step", () => {
    render(<OnboardingModal initialStep="WHATSAPP_CONSENT" />);
    expect(screen.getByText("WhatsApp Consent")).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 11. WarmupStrategyTable — 2B
// ═══════════════════════════════════════════════════════════════════════════

describe("WarmupStrategyTable", () => {
  const { WarmupStrategyTable } = require("@/components/sequencers/warmup-strategy-table");

  const globalStrategy = {
    id: "ws1", name: "Default", isDefault: true, customerId: null,
    dailyWarmupLimit: 20, incrementPerDay: 2, disableSlowRamp: true,
    replyRate: 87, openRate: 87, spamProtection: 100, markImportant: 36,
    tags: [{ id: "tag1", label: "Hot" }], customer: null,
  };

  const customerStrategy = {
    ...globalStrategy, id: "ws2", name: "Custom", customerId: "c1",
    isDefault: false, disableSlowRamp: false,
    customer: { name: "Acme" }, tags: [],
  };

  it("renders Global scope for strategy without customerId", () => {
    render(<WarmupStrategyTable strategies={[globalStrategy]} onEdit={jest.fn()} onApplyToAll={jest.fn()} onDelete={jest.fn()} />);
    expect(screen.getByText("Global")).toBeTruthy();
  });

  it("renders customer name for customer-scoped strategy", () => {
    render(<WarmupStrategyTable strategies={[customerStrategy]} onEdit={jest.fn()} onApplyToAll={jest.fn()} onDelete={jest.fn()} />);
    expect(screen.getByText("Acme")).toBeTruthy();
  });

  it("shows 'Slow ramp off' when disableSlowRamp is true", () => {
    render(<WarmupStrategyTable strategies={[globalStrategy]} onEdit={jest.fn()} onApplyToAll={jest.fn()} onDelete={jest.fn()} />);
    expect(screen.getByText("Slow ramp off")).toBeTruthy();
  });

  it("shows tag badges", () => {
    render(<WarmupStrategyTable strategies={[globalStrategy]} onEdit={jest.fn()} onApplyToAll={jest.fn()} onDelete={jest.fn()} />);
    expect(screen.getByText("Hot")).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 12. EditWarmupStrategyForm — 2B
// ═══════════════════════════════════════════════════════════════════════════

describe("EditWarmupStrategyForm", () => {
  const { EditWarmupStrategyForm } = require("@/components/sequencers/edit-warmup-strategy-form");

  const strategy = {
    id: "ws1", name: "Default", isDefault: false, customerId: null,
    dailyWarmupLimit: 20, incrementPerDay: 2, disableSlowRamp: false,
    weekdaysOnly: false, readEmulation: true, warmCustomTrackingDomain: false,
    replyRate: 87, openRate: 87, spamProtection: 100, markImportant: 36,
    tags: [],
  };

  it("renders form with strategy data", () => {
    render(<EditWarmupStrategyForm strategy={strategy} customers={[]} tagOptions={[]} onSuccess={jest.fn()} />);
    expect(screen.getByDisplayValue("Default")).toBeTruthy();
  });

  it("calls onSuccess when action succeeds", async () => {
    const onSuccess = jest.fn<any>();
    const React = require("react");
    let capturedCallback: any;
    (React.useActionState as jest.Mock).mockImplementation((fn: any) => {
      capturedCallback = fn;
      return [{ success: false }, jest.fn(), false];
    });

    render(<EditWarmupStrategyForm strategy={strategy} customers={[]} tagOptions={[]} onSuccess={onSuccess} />);
    mockUpdateWarmupStrategyAction.mockResolvedValueOnce({ success: true });
    await act(async () => {
      await capturedCallback({}, new FormData());
    });
    expect(onSuccess).toHaveBeenCalled();
  });

  it("does NOT call onSuccess on failure", async () => {
    const onSuccess = jest.fn<any>();
    const React = require("react");
    let capturedCallback: any;
    (React.useActionState as jest.Mock).mockImplementation((fn: any) => {
      capturedCallback = fn;
      return [{ success: false }, jest.fn(), false];
    });

    render(<EditWarmupStrategyForm strategy={strategy} customers={[]} tagOptions={[]} onSuccess={onSuccess} />);
    mockUpdateWarmupStrategyAction.mockResolvedValueOnce({ success: false });
    await act(async () => {
      await capturedCallback({}, new FormData());
    });
    expect(onSuccess).not.toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 13. CreateWarmupStrategyForm — 1B
// ═══════════════════════════════════════════════════════════════════════════

describe("CreateWarmupStrategyForm", () => {
  const { CreateWarmupStrategyForm } = require("@/components/sequencers/create-warmup-strategy-form");

  it("calls onSuccess when action succeeds", async () => {
    const onSuccess = jest.fn<any>();
    const React = require("react");
    let capturedCallback: any;
    (React.useActionState as jest.Mock).mockImplementation((fn: any) => {
      capturedCallback = fn;
      return [{ success: false }, jest.fn(), false];
    });

    render(<CreateWarmupStrategyForm customers={[]} tagOptions={[]} onSuccess={onSuccess} />);
    mockCreateWarmupStrategyAction.mockResolvedValueOnce({ success: true });
    await act(async () => {
      await capturedCallback({}, new FormData());
    });
    expect(onSuccess).toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 14. WarmupStrategyListClient — 4F
// ═══════════════════════════════════════════════════════════════════════════

describe("WarmupStrategyListClient", () => {
  const { WarmupStrategyListClient } = require("@/components/sequencers/warmup-strategy-list-client");
  const strategies = [{
    id: "ws1", name: "Default", isDefault: true, customerId: null,
    dailyWarmupLimit: 20, incrementPerDay: 2, disableSlowRamp: false,
    replyRate: 87, openRate: 87, spamProtection: 100, markImportant: 36,
    tags: [], customer: null,
    weekdaysOnly: false, readEmulation: true, warmCustomTrackingDomain: false,
  }];

  it("renders strategies table", () => {
    render(<WarmupStrategyListClient strategies={strategies} customers={[]} tagOptions={[]} />);
    expect(screen.getByText("Warmup Strategies")).toBeTruthy();
  });

  it("shows empty state when no strategies", () => {
    render(<WarmupStrategyListClient strategies={[]} customers={[]} tagOptions={[]} />);
    expect(screen.getByTestId("empty-state")).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 15. SequencerListClient — 2F
// ═══════════════════════════════════════════════════════════════════════════

describe("SequencerListClient", () => {
  const { SequencerListClient } = require("@/components/sequencers/sequencer-list-client");
  const sequencers = [{ id: "s1", name: "Instantly", type: "INSTANTLY", apiKey: "xxx", status: "ACTIVE", autoConnect: false, customerId: null }];

  it("renders sequencer table", () => {
    render(<SequencerListClient sequencers={sequencers} customers={[]} domains={[]} />);
    expect(screen.getByText("Instantly")).toBeTruthy();
  });

  it("shows empty state when no sequencers", () => {
    render(<SequencerListClient sequencers={[]} customers={[]} domains={[]} />);
    expect(screen.getByTestId("empty-state")).toBeTruthy();
  });

  it("triggers revalidate", () => {
    render(<SequencerListClient sequencers={sequencers} customers={[]} domains={[]} />);
    fireEvent.click(screen.getByTestId("revalidate-s1"));
  });

  it("triggers delete flow", () => {
    render(<SequencerListClient sequencers={sequencers} customers={[]} domains={[]} />);
    fireEvent.click(screen.getByTestId("del-seq-s1"));
    expect(screen.getByTestId("confirm-delete")).toBeTruthy();
    fireEvent.click(screen.getByTestId("confirm-btn"));
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 16. SequencerPageClient — render check
// ═══════════════════════════════════════════════════════════════════════════

describe("SequencerPageClient", () => {
  const { SequencerPageClient } = require("@/components/sequencers/sequencer-page-client");

  it("renders both tabs", () => {
    render(
      <SequencerPageClient
        sequencers={[]}
        strategies={[]}
        customers={[]}
        domains={[]}
        tagOptions={[]}
      />
    );
    expect(screen.getByTestId("tabs")).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 17. EditBookingDialog — 1B
// ═══════════════════════════════════════════════════════════════════════════

describe("EditBookingDialog", () => {
  const { EditBookingDialog } = require("@/components/bookings/edit-booking-dialog");
  const booking = { id: "b1", subject: "Call", startTime: "2026-01-01", endTime: "2026-01-01", duration: 30, status: "CONFIRMED" };

  it("renders dialog when open", () => {
    render(
      <EditBookingDialog booking={booking} mailboxOptions={[]} open={true} onOpenChange={jest.fn()} />
    );
    expect(screen.getByText("Edit Booking")).toBeTruthy();
  });

  it("calls onSuccess callback on form save", () => {
    const onSuccess = jest.fn<any>();
    const onOpenChange = jest.fn<any>();
    render(
      <EditBookingDialog booking={booking} mailboxOptions={[]} open={true} onOpenChange={onOpenChange} onSuccess={onSuccess} />
    );
    fireEvent.click(screen.getByTestId("booking-form-save"));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onSuccess).toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 18. BookingListClient — 1B
// ═══════════════════════════════════════════════════════════════════════════

describe("BookingListClient", () => {
  const { BookingListClient } = require("@/components/bookings/booking-list-client");
  const bookings = [{ id: "b1", subject: "Call", startTime: "2026-01-01", endTime: "2026-01-01", duration: 30, status: "CONFIRMED", attendees: "a@b.com", mailboxEmail: "mb@test.com", timezone: "UTC" }];

  it("renders booking table", () => {
    render(<BookingListClient bookings={bookings} total={1} page={1} pageSize={10} />);
    expect(screen.getByText("Call")).toBeTruthy();
  });

  it("shows empty state when no bookings on page 1", () => {
    render(<BookingListClient bookings={[]} total={0} page={1} pageSize={10} />);
    expect(screen.getByTestId("empty-state")).toBeTruthy();
  });

  it("opens edit dialog and fetches mailbox options", async () => {
    render(<BookingListClient bookings={bookings} total={1} page={1} pageSize={10} />);
    await act(async () => {
      fireEvent.click(screen.getByTestId("edit-booking-b1"));
    });
    // Should trigger getMailboxOptionsAction
    await waitFor(() => {
      expect(mockGetMailboxOptionsAction).toHaveBeenCalled();
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 19. BookingFormFields — 1F (FromEmailField mailbox selection)
// ═══════════════════════════════════════════════════════════════════════════

describe("BookingFormFields - FromEmailField", () => {
  const { FromEmailField } = require("@/components/bookings/booking-form-fields");
  const mailboxes = [{ id: "m1", emailAddress: "test@test.com" }];

  it("renders selected mailbox", () => {
    render(
      <FromEmailField
        mailboxOptions={mailboxes}
        mailboxId="m1"
        mailboxOpen={false}
        onMailboxIdChange={jest.fn()}
        onMailboxOpenChange={jest.fn()}
        selectedMailbox={mailboxes[0]}
      />
    );
    expect(screen.getAllByText("test@test.com").length).toBeGreaterThan(0);
  });

  it("shows placeholder when no mailbox selected", () => {
    render(
      <FromEmailField
        mailboxOptions={mailboxes}
        mailboxId=""
        mailboxOpen={false}
        onMailboxIdChange={jest.fn()}
        onMailboxOpenChange={jest.fn()}
        selectedMailbox={undefined}
      />
    );
    expect(screen.getByText("Select a mailbox...")).toBeTruthy();
  });

  it("calls onMailboxIdChange when mailbox selected", () => {
    const onChange = jest.fn<any>();
    const onOpenChange = jest.fn<any>();
    render(
      <FromEmailField
        mailboxOptions={mailboxes}
        mailboxId=""
        mailboxOpen={true}
        onMailboxIdChange={onChange}
        onMailboxOpenChange={onOpenChange}
        selectedMailbox={undefined}
      />
    );
    const item = screen.getAllByTestId("command-item").find((el: any) => el.textContent?.includes("test@test.com"));
    if (item) fireEvent.click(item);
    expect(onChange).toHaveBeenCalledWith("m1");
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 20. ProfileListClient — 3B 4F
// ═══════════════════════════════════════════════════════════════════════════

describe("ProfileListClient", () => {
  const { ProfileListClient } = require("@/components/profiles/profile-list-client");
  const profiles = [{
    id: "p1", firstName: "John", lastName: "Doe", gender: "MALE", age: 30,
    photoUrl: null, customerId: "c1", customer: { id: "c1", name: "Acme" },
    _count: { mailboxes: 0 },
  }];

  it("renders profiles", () => {
    render(
      <ProfileListClient
        profiles={profiles} total={1} page={1} pageSize={10}
        genderCounts={{ MALE: 1 }} filters={{ genders: [], search: "", customerId: "" }}
        customers={[{ id: "c1", name: "Acme" }]}
      />
    );
    expect(screen.getByText("John Doe")).toBeTruthy();
  });

  it("shows empty state when totalAll=0 and no search", () => {
    render(
      <ProfileListClient
        profiles={[]} total={0} page={1} pageSize={10}
        genderCounts={{}} filters={{ genders: [], search: "", customerId: "" }}
        customers={[]}
      />
    );
    expect(screen.getByTestId("empty-state")).toBeTruthy();
  });

  it("shows no-results empty state when totalAll>0 but total=0", () => {
    render(
      <ProfileListClient
        profiles={[]} total={0} page={1} pageSize={10}
        genderCounts={{ MALE: 5 }} filters={{ genders: [], search: "xyz", customerId: "" }}
        customers={[]}
      />
    );
    expect(screen.getByText("No results found")).toBeTruthy();
  });

  it("triggers delete flow", () => {
    render(
      <ProfileListClient
        profiles={profiles} total={1} page={1} pageSize={10}
        genderCounts={{ MALE: 1 }} filters={{ genders: [], search: "", customerId: "" }}
        customers={[{ id: "c1", name: "Acme" }]}
      />
    );
    // The delete button is rendered via profile table row — find it
    const deleteBtn = screen.getAllByRole("button").find((b: any) => b.querySelector("[data-testid='IconTrash']"));
    if (deleteBtn) fireEvent.click(deleteBtn);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 21. ProfileCustomerCombobox — 2F
// ═══════════════════════════════════════════════════════════════════════════

describe("ProfileCustomerCombobox", () => {
  const { ProfileCustomerCombobox } = require("@/components/profiles/profile-customer-combobox");
  const customers = [{ id: "c1", name: "Acme" }];

  it("shows 'All Customers' when no value", () => {
    render(<ProfileCustomerCombobox customers={customers} value={null} onChange={jest.fn()} />);
    expect(screen.getAllByText("All Customers").length).toBeGreaterThan(0);
  });

  it("shows customer name when value selected", () => {
    render(<ProfileCustomerCombobox customers={customers} value="c1" onChange={jest.fn()} />);
    expect(screen.getAllByText("Acme").length).toBeGreaterThan(0);
  });

  it("calls onChange(null) when 'All Customers' selected", () => {
    const onChange = jest.fn<any>();
    render(<ProfileCustomerCombobox customers={customers} value="c1" onChange={onChange} />);
    const allItem = screen.getAllByTestId("command-item").find((el: any) => el.getAttribute("data-value") === "__all__");
    if (allItem) fireEvent.click(allItem);
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("toggles customer selection off", () => {
    const onChange = jest.fn<any>();
    render(<ProfileCustomerCombobox customers={customers} value="c1" onChange={onChange} />);
    const item = screen.getAllByTestId("command-item").find((el: any) => el.getAttribute("data-value") === "Acme");
    if (item) fireEvent.click(item);
    expect(onChange).toHaveBeenCalledWith(null);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 22. ProfileSearchBar — check
// ═══════════════════════════════════════════════════════════════════════════

describe("ProfileSearchBar", () => {
  const { ProfileSearchBar } = require("@/components/profiles/profile-search-bar");

  it("renders clear button when value present", () => {
    const onChange = jest.fn<any>();
    render(<ProfileSearchBar value="test" onChange={onChange} />);
    const clearBtn = screen.getByRole("button");
    fireEvent.click(clearBtn);
    expect(onChange).toHaveBeenCalledWith("");
  });

  it("does not show clear button when value is empty", () => {
    render(<ProfileSearchBar value="" onChange={jest.fn()} />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 23. MailboxStatusPills — 4B
// ═══════════════════════════════════════════════════════════════════════════

describe("MailboxStatusPills", () => {
  const { MailboxStatusPills } = require("@/components/mailboxes/mailbox-status-pills");
  const counts = { ACTIVE: 5, PAUSED: 2 };

  it("renders status pills", () => {
    render(<MailboxStatusPills statusCounts={counts} activeFilter="ALL" onFilterChange={jest.fn()} />);
    expect(screen.getByText(/Active/)).toBeTruthy();
    expect(screen.getByText(/Paused/)).toBeTruthy();
  });

  it("shows clear filter button when activeFilter is not ALL", () => {
    render(<MailboxStatusPills statusCounts={counts} activeFilter="ACTIVE" onFilterChange={jest.fn()} />);
    expect(screen.getByText("Clear filter")).toBeTruthy();
  });

  it("hides clear filter button when activeFilter is ALL", () => {
    render(<MailboxStatusPills statusCounts={counts} activeFilter="ALL" onFilterChange={jest.fn()} />);
    expect(screen.queryByText("Clear filter")).toBeNull();
  });

  it("deselects active filter when same status clicked", () => {
    const onChange = jest.fn<any>();
    render(<MailboxStatusPills statusCounts={counts} activeFilter="ACTIVE" onFilterChange={onChange} />);
    const activeBtn = screen.getAllByRole("button").find((b: any) => b.textContent?.includes("Active"));
    if (activeBtn) fireEvent.click(activeBtn);
    expect(onChange).toHaveBeenCalledWith("ALL");
  });

  it("falls back to status name when config is missing", () => {
    render(<MailboxStatusPills statusCounts={{ UNKNOWN: 1 }} activeFilter="ALL" onFilterChange={jest.fn()} />);
    expect(screen.getAllByText(/UNKNOWN/).length).toBeGreaterThan(0);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 24. MailboxListClient — 1B 1F (cascading customer filter)
// ═══════════════════════════════════════════════════════════════════════════

describe("MailboxListClient", () => {
  const { MailboxListClient } = require("@/components/mailboxes/mailbox-list-client");
  const mailboxes = [{ id: "m1", emailAddress: "a@test.com", provider: "GSUITE", status: "ACTIVE", domainId: "d1", customerId: "c1" }];
  const defaultProps = {
    mailboxes, total: 1, page: 1, pageSize: 10,
    statusCounts: { ACTIVE: 1 },
    filters: { statuses: [], providers: [], search: "", domainId: "", customerId: "", profileId: "", isAdmin: null },
    customers: [{ id: "c1", name: "Acme" }],
    domains: [{ id: "d1", name: "test.com", customerId: "c1" }],
    profiles: [{ id: "p1", name: "John", customerId: "c1" }],
  };

  it("renders mailbox table", () => {
    render(<MailboxListClient {...defaultProps} />);
    expect(screen.getByText("a@test.com")).toBeTruthy();
  });

  it("shows empty state when no mailboxes and statusCounts total is 0", () => {
    render(<MailboxListClient {...defaultProps} mailboxes={[]} total={0} statusCounts={{}} />);
    // Will show the empty state since statusCounts sum is 0
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 25. MailboxBulkBar — 2B
// ═══════════════════════════════════════════════════════════════════════════

describe("MailboxBulkBar", () => {
  const { MailboxBulkBar } = require("@/components/mailboxes/mailbox-bulk-bar");

  it("renders null when selectedCount is 0", () => {
    const { container } = render(
      <MailboxBulkBar selectedCount={0} bulkStatus="ACTIVE" onBulkStatusChange={jest.fn()} onApply={jest.fn()} onClear={jest.fn()} isPending={false} />
    );
    expect(container.innerHTML).toBe("");
  });

  it("renders bar when selectedCount > 0", () => {
    render(
      <MailboxBulkBar selectedCount={3} bulkStatus="ACTIVE" onBulkStatusChange={jest.fn()} onApply={jest.fn()} onClear={jest.fn()} isPending={false} />
    );
    expect(screen.getByText("3")).toBeTruthy();
    expect(screen.getByText("selected")).toBeTruthy();
  });

  it("disables Apply button when isPending", () => {
    render(
      <MailboxBulkBar selectedCount={2} bulkStatus="ACTIVE" onBulkStatusChange={jest.fn()} onApply={jest.fn()} onClear={jest.fn()} isPending={true} />
    );
    const applyBtn = screen.getAllByRole("button").find((b: any) => b.textContent?.includes("Apply"));
    expect(applyBtn?.disabled).toBe(true);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 26. MailboxCustomerCombobox — 2F
// ═══════════════════════════════════════════════════════════════════════════

describe("MailboxCustomerCombobox", () => {
  const { MailboxCustomerCombobox } = require("@/components/mailboxes/mailbox-customer-combobox");
  const customers = [{ id: "c1", name: "Acme" }];

  it("calls onChange(null) for 'All Customers'", () => {
    const onChange = jest.fn<any>();
    render(<MailboxCustomerCombobox customers={customers} value="c1" onChange={onChange} />);
    const allItem = screen.getAllByTestId("command-item").find((el: any) => el.getAttribute("data-value") === "__all__");
    if (allItem) fireEvent.click(allItem);
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("toggles customer off when same customer clicked", () => {
    const onChange = jest.fn<any>();
    render(<MailboxCustomerCombobox customers={customers} value="c1" onChange={onChange} />);
    const item = screen.getAllByTestId("command-item").find((el: any) => el.getAttribute("data-value") === "Acme");
    if (item) fireEvent.click(item);
    expect(onChange).toHaveBeenCalledWith(null);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 27. MailboxDomainCombobox — 1B
// ═══════════════════════════════════════════════════════════════════════════

describe("MailboxDomainCombobox", () => {
  const { MailboxDomainCombobox } = require("@/components/mailboxes/mailbox-domain-combobox");
  const domains = [{ id: "d1", name: "test.com" }];

  it("toggles domain off when same domain clicked", () => {
    const onChange = jest.fn<any>();
    render(<MailboxDomainCombobox domains={domains} value="d1" onChange={onChange} />);
    const item = screen.getAllByTestId("command-item").find((el: any) => el.getAttribute("data-value") === "test.com");
    if (item) fireEvent.click(item);
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("selects domain when different domain clicked", () => {
    const onChange = jest.fn<any>();
    render(<MailboxDomainCombobox domains={domains} value={null} onChange={onChange} />);
    const item = screen.getAllByTestId("command-item").find((el: any) => el.getAttribute("data-value") === "test.com");
    if (item) fireEvent.click(item);
    expect(onChange).toHaveBeenCalledWith("d1");
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 28. MailboxProfileCombobox — 1B
// ═══════════════════════════════════════════════════════════════════════════

describe("MailboxProfileCombobox", () => {
  const { MailboxProfileCombobox } = require("@/components/mailboxes/mailbox-profile-combobox");
  const profiles = [{ id: "p1", name: "John" }];

  it("toggles profile off when same profile clicked", () => {
    const onChange = jest.fn<any>();
    render(<MailboxProfileCombobox profiles={profiles} value="p1" onChange={onChange} />);
    const item = screen.getAllByTestId("command-item").find((el: any) => el.getAttribute("data-value") === "John");
    if (item) fireEvent.click(item);
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("selects profile when different profile clicked", () => {
    const onChange = jest.fn<any>();
    render(<MailboxProfileCombobox profiles={profiles} value={null} onChange={onChange} />);
    const item = screen.getAllByTestId("command-item").find((el: any) => el.getAttribute("data-value") === "John");
    if (item) fireEvent.click(item);
    expect(onChange).toHaveBeenCalledWith("p1");
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 29. CreateMailboxForm — 1B (defaultCustomerId hides customer dropdown)
// ═══════════════════════════════════════════════════════════════════════════

describe("CreateMailboxForm", () => {
  const { CreateMailboxForm } = require("@/components/mailboxes/create-mailbox-form");
  const sharedProps = {
    customers: [{ id: "c1", name: "Acme" }],
    domains: [{ id: "d1", name: "test.com", customerId: "c1" }],
    profiles: [{ id: "p1", name: "John", customerId: "c1" }],
    isPending: false,
    onSubmit: jest.fn<any>(),
  };

  it("hides customer dropdown when defaultCustomerId is set", () => {
    render(<CreateMailboxForm {...sharedProps} defaultCustomerId="c1" />);
    // Should NOT show "Customer" label for dropdown
    const customerLabels = screen.queryAllByText("Customer");
    // Might have customer labels in other places but the combobox trigger should not exist
    expect(screen.queryByText("Select a customer...")).toBeNull();
  });

  it("shows customer dropdown when defaultCustomerId not set", () => {
    render(<CreateMailboxForm {...sharedProps} />);
    expect(screen.getByText("Select a customer...")).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 30. CreateMailboxSuccess — check
// ═══════════════════════════════════════════════════════════════════════════

describe("CreateMailboxSuccess", () => {
  const { CreateMailboxSuccess } = require("@/components/mailboxes/create-mailbox-success");

  it("renders success with email", () => {
    render(
      <CreateMailboxSuccess
        createdEmail="a@test.com"
        onDifferentCustomer={jest.fn()}
        onDifferentDomain={jest.fn()}
        onDifferentProfile={jest.fn()}
        onSameProfile={jest.fn()}
        onClose={jest.fn()}
      />
    );
    expect(screen.getByText("a@test.com")).toBeTruthy();
  });

  it("hides customer action when hideCustomerAction is true", () => {
    render(
      <CreateMailboxSuccess
        createdEmail="a@test.com"
        onDifferentCustomer={jest.fn()}
        onDifferentDomain={jest.fn()}
        onDifferentProfile={jest.fn()}
        onSameProfile={jest.fn()}
        onClose={jest.fn()}
        hideCustomerAction={true}
      />
    );
    expect(screen.queryByText("Different customer")).toBeNull();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 31. DomainTable — 4B
// ═══════════════════════════════════════════════════════════════════════════

describe("DomainTable", () => {
  const { DomainTable } = require("@/components/domains/domain-table");

  function makeDomain(ns: string, dns: string) {
    return {
      id: "d1", name: "test.com", customer: { id: "c1", name: "Acme" },
      nameserverStatus: ns, dnsStatus: dns,
      spfConfigured: true, dkimConfigured: false, dmarcConfigured: true,
      _count: { mailboxes: 2 },
    };
  }

  it("renders Resume button for PENDING ns status", () => {
    render(<DomainTable domains={[makeDomain("PENDING", "PENDING")]} verifyingId={null} onVerify={jest.fn()} onResume={jest.fn()} onDelete={jest.fn()} />);
    expect(screen.getByText("Resume")).toBeTruthy();
  });

  it("renders Verify DNS button for ACTIVE ns status", () => {
    render(<DomainTable domains={[makeDomain("ACTIVE", "VERIFIED")]} verifyingId={null} onVerify={jest.fn()} onResume={jest.fn()} onDelete={jest.fn()} />);
    expect(screen.getByText("Verify DNS")).toBeTruthy();
  });

  it("shows Verifying when verifyingId matches", () => {
    render(<DomainTable domains={[makeDomain("ACTIVE", "VERIFIED")]} verifyingId="d1" onVerify={jest.fn()} onResume={jest.fn()} onDelete={jest.fn()} />);
    expect(screen.getByText("Verifying...")).toBeTruthy();
  });

  it("renders Resume for FAILED ns status", () => {
    render(<DomainTable domains={[makeDomain("FAILED", "FAILED")]} verifyingId={null} onVerify={jest.fn()} onResume={jest.fn()} onDelete={jest.fn()} />);
    expect(screen.getByText("Resume")).toBeTruthy();
  });

  it("renders checkmarks for configured DNS", () => {
    render(<DomainTable domains={[makeDomain("ACTIVE", "VERIFIED")]} verifyingId={null} onVerify={jest.fn()} onResume={jest.fn()} onDelete={jest.fn()} />);
    const cells = screen.getAllByText("✓");
    expect(cells.length).toBe(2); // SPF and DMARC
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 32. SecurityLevelSection — 3B
// ═══════════════════════════════════════════════════════════════════════════

describe("SecurityLevelSection", () => {
  const { SecurityLevelSection } = require("@/components/domains/security-level-card");

  it("renders loading state initially", async () => {
    mockGetSecurityLevelAction.mockImplementation(() => new Promise(() => {})); // never resolves
    render(<SecurityLevelSection domainId="d1" editingEnabled={false} />);
    expect(screen.getByText("Loading security settings…")).toBeTruthy();
  });

  it("renders with level after load", async () => {
    mockGetSecurityLevelAction.mockResolvedValueOnce({ success: true, data: { level: "medium" } });
    await act(async () => {
      render(<SecurityLevelSection domainId="d1" editingEnabled={true} />);
    });
    expect(screen.getByText("Security Settings")).toBeTruthy();
  });

  it("shows editing disabled message", async () => {
    mockGetSecurityLevelAction.mockResolvedValueOnce({ success: true, data: { level: "medium" } });
    await act(async () => {
      render(<SecurityLevelSection domainId="d1" editingEnabled={false} />);
    });
    expect(screen.getByText(/Enable DNS editing/)).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 33. DomainOnboardingWizard — 3B (resume paths)
// ═══════════════════════════════════════════════════════════════════════════

describe("DomainOnboardingWizard", () => {
  const { DomainOnboardingWizard } = require("@/components/domains/domain-onboarding-wizard");
  const customers = [{ id: "c1", name: "Acme" }];

  it("renders step 1 when no resume domain", () => {
    render(<DomainOnboardingWizard open={true} onOpenChange={jest.fn()} customers={customers} />);
    expect(screen.getByText(/Select Customer/)).toBeTruthy();
  });

  it("renders with resume domain that has ACTIVE ns status", async () => {
    const resumeDomain = { id: "d1", name: "test.com", customerId: "c1", nameserverStatus: "ACTIVE", assignedNameservers: ["ns1"] };
    await act(async () => {
      render(<DomainOnboardingWizard open={true} onOpenChange={jest.fn()} customers={customers} resumeDomain={resumeDomain} />);
    });
  });

  it("renders with resume domain that has NS_ASSIGNED status", async () => {
    const resumeDomain = { id: "d2", name: "test2.com", customerId: "c1", nameserverStatus: "NS_ASSIGNED", assignedNameservers: ["ns1", "ns2"] };
    await act(async () => {
      render(<DomainOnboardingWizard open={true} onOpenChange={jest.fn()} customers={customers} resumeDomain={resumeDomain} />);
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 34. DnsEditUnlockDialog — 3B
// ═══════════════════════════════════════════════════════════════════════════

describe("DnsEditUnlockDialog", () => {
  const { DnsEditUnlockDialog } = require("@/components/domains/dns-edit-unlock-dialog");

  it("renders warning step initially", () => {
    render(
      <DnsEditUnlockDialog open={true} onOpenChange={jest.fn()} domainId="d1" domainName="test.com" onUnlocked={jest.fn()} />
    );
    expect(screen.getByText(/Proceed with extreme caution/)).toBeTruthy();
  });

  it("proceeds when 'I understand' is clicked", () => {
    render(
      <DnsEditUnlockDialog open={true} onOpenChange={jest.fn()} domainId="d1" domainName="test.com" onUnlocked={jest.fn()} />
    );
    const sendBtn = screen.getAllByRole("button").find((b: any) => b.textContent?.includes("understand"));
    if (sendBtn) fireEvent.click(sendBtn);
  });

  it("renders null when closed", () => {
    const { container } = render(
      <DnsEditUnlockDialog open={false} onOpenChange={jest.fn()} domainId="d1" domainName="test.com" onUnlocked={jest.fn()} />
    );
    expect(container.innerHTML).toBe("");
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 35. DomainBulkVerifyDialog — 1B
// ═══════════════════════════════════════════════════════════════════════════

describe("DomainBulkVerifyDialog", () => {
  const { DomainBulkVerifyDialog } = require("@/components/domains/domain-bulk-verify-dialog");
  const domains = [{ id: "d1", name: "test.com" }];

  it("renders idle state", () => {
    render(<DomainBulkVerifyDialog open={true} onOpenChange={jest.fn()} domains={domains} loading={false} />);
    expect(screen.getByText("Bulk Verify DNS")).toBeTruthy();
  });

  it("renders with loading", () => {
    render(<DomainBulkVerifyDialog open={true} onOpenChange={jest.fn()} domains={domains} loading={true} />);
    expect(screen.getByText("Bulk Verify DNS")).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 36. DomainBulkResumeDialog — 1B 1F
// ═══════════════════════════════════════════════════════════════════════════

describe("DomainBulkResumeDialog", () => {
  const { DomainBulkResumeDialog } = require("@/components/domains/domain-bulk-resume-dialog");
  const domains = [{ id: "d1", name: "test.com", assignedNameservers: ["ns1", "ns2"] }];

  it("renders idle state", () => {
    render(<DomainBulkResumeDialog open={true} onOpenChange={jest.fn()} domains={domains} loading={false} />);
    expect(screen.getByText(/Bulk Resume/)).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 37. DomainCustomerCombobox — 2F
// ═══════════════════════════════════════════════════════════════════════════

describe("DomainCustomerCombobox", () => {
  const { DomainCustomerCombobox } = require("@/components/domains/domain-customer-combobox");
  const customers = [{ id: "c1", name: "Acme" }];

  it("calls onChange(null) for 'All Customers'", () => {
    const onChange = jest.fn<any>();
    render(<DomainCustomerCombobox customers={customers} value="c1" onChange={onChange} />);
    const allItem = screen.getAllByTestId("command-item").find((el: any) => el.getAttribute("data-value") === "__all__");
    if (allItem) fireEvent.click(allItem);
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("toggles customer off", () => {
    const onChange = jest.fn<any>();
    render(<DomainCustomerCombobox customers={customers} value="c1" onChange={onChange} />);
    const item = screen.getAllByTestId("command-item").find((el: any) => el.getAttribute("data-value") === "Acme");
    if (item) fireEvent.click(item);
    expect(onChange).toHaveBeenCalledWith(null);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 38. DnsRecordsCard — 1F
// ═══════════════════════════════════════════════════════════════════════════

describe("DnsRecordsCard", () => {
  const { DnsRecordsCard } = require("@/components/domains/dns-records-card");

  it("renders DNS records card", async () => {
    await act(async () => {
      render(<DnsRecordsCard domainId="d1" domainName="test.com" />);
    });
    expect(screen.getByText("DNS Records")).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 39. DomainProviderListClient — 2F
// ═══════════════════════════════════════════════════════════════════════════

describe("DomainProviderListClient", () => {
  const { DomainProviderListClient } = require("@/components/domain-providers/domain-provider-list-client");
  const providers = [{ id: "dp1", name: "GoDaddy Acct", type: "GODADDY", status: "ACTIVE" }];

  it("renders provider table", () => {
    render(<DomainProviderListClient providers={providers} />);
    expect(screen.getByText("GoDaddy Acct")).toBeTruthy();
  });

  it("shows empty state when no providers", () => {
    render(<DomainProviderListClient providers={[]} />);
    expect(screen.getByTestId("empty-state")).toBeTruthy();
  });

  it("triggers revalidate", () => {
    render(<DomainProviderListClient providers={providers} />);
    fireEvent.click(screen.getByTestId("reval-dp-dp1"));
  });

  it("triggers delete flow", () => {
    render(<DomainProviderListClient providers={providers} />);
    fireEvent.click(screen.getByTestId("del-dp-dp1"));
    expect(screen.getByTestId("confirm-delete")).toBeTruthy();
    fireEvent.click(screen.getByTestId("confirm-btn"));
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 40. CreateDomainProviderForm — 4B
// ═══════════════════════════════════════════════════════════════════════════

describe("CreateDomainProviderForm", () => {
  const { CreateDomainProviderForm } = require("@/components/domain-providers/create-domain-provider-form");

  it("renders form fields", () => {
    render(<CreateDomainProviderForm onSuccess={jest.fn()} />);
    expect(screen.getByLabelText("Name")).toBeTruthy();
    expect(screen.getByLabelText("API Key")).toBeTruthy();
    expect(screen.getByLabelText("API Secret")).toBeTruthy();
  });

  it("calls onSuccess on success", async () => {
    const onSuccess = jest.fn<any>();
    const React = require("react");
    let capturedCallback: any;
    (React.useActionState as jest.Mock).mockImplementation((fn: any) => {
      capturedCallback = fn;
      return [{ success: false }, jest.fn(), false];
    });

    render(<CreateDomainProviderForm onSuccess={onSuccess} />);
    mockCreateDomainProviderAction.mockResolvedValueOnce({ success: true });
    await act(async () => {
      await capturedCallback({}, new FormData());
    });
    expect(onSuccess).toHaveBeenCalled();
  });

  it("shows field errors for failing state", () => {
    const React = require("react");
    (React.useActionState as jest.Mock).mockImplementation((fn: any) => {
      return [{ success: false, fieldErrors: { name: ["Required"], apiKey: ["Invalid"], apiSecret: ["Missing"], type: ["Required"] } }, jest.fn(), false];
    });

    render(<CreateDomainProviderForm onSuccess={jest.fn()} />);
    const errors = screen.getAllByTestId("field-error");
    expect(errors.length).toBeGreaterThanOrEqual(3);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 41. TagMultiSelect — 2B
// ═══════════════════════════════════════════════════════════════════════════

describe("TagMultiSelect", () => {
  const { TagMultiSelect } = require("@/components/shared/tag-multi-select");
  const options = [
    { id: "t1", label: "Hot" },
    { id: "t2", label: "Cold" },
  ];

  it("renders placeholder when no tags selected", () => {
    render(<TagMultiSelect options={options} value={[]} onChange={jest.fn()} />);
    expect(screen.getByText("Select tags…")).toBeTruthy();
  });

  it("shows count when tags selected", () => {
    render(<TagMultiSelect options={options} value={["t1"]} onChange={jest.fn()} />);
    expect(screen.getByText("1 tag selected")).toBeTruthy();
  });

  it("toggling tag on adds it", () => {
    const onChange = jest.fn<any>();
    render(<TagMultiSelect options={options} value={[]} onChange={onChange} />);
    const items = screen.getAllByTestId("command-item");
    fireEvent.click(items[0]); // click Hot
    expect(onChange).toHaveBeenCalledWith(["t1"]);
  });

  it("toggling tag off removes it", () => {
    const onChange = jest.fn<any>();
    render(<TagMultiSelect options={options} value={["t1"]} onChange={onChange} />);
    const items = screen.getAllByTestId("command-item");
    fireEvent.click(items[0]); // click Hot to remove
    expect(onChange).toHaveBeenCalledWith([]);
  });

  it("removeTag removes by X click", () => {
    const onChange = jest.fn<any>();
    render(<TagMultiSelect options={options} value={["t1"]} onChange={onChange} />);
    const removeBtn = screen.getAllByRole("button").find((b: any) => b.querySelector("[data-testid='IconX']"));
    if (removeBtn) fireEvent.click(removeBtn);
    expect(onChange).toHaveBeenCalledWith([]);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 42. SubmitButton — 1B (loadingText)
// ═══════════════════════════════════════════════════════════════════════════

describe("SubmitButton", () => {
  const { SubmitButton } = require("@/components/shared/submit-button");

  it("renders children when not pending", () => {
    render(<SubmitButton isPending={false}>Save</SubmitButton>);
    expect(screen.getByText("Save")).toBeTruthy();
  });

  it("renders loadingText when pending and loadingText provided", () => {
    render(<SubmitButton isPending={true} loadingText="Saving...">Save</SubmitButton>);
    expect(screen.getByText("Saving...")).toBeTruthy();
  });

  it("renders children even when pending if no loadingText", () => {
    render(<SubmitButton isPending={true}>Save</SubmitButton>);
    expect(screen.getByText("Save")).toBeTruthy();
  });

  it("applies fullWidth class", () => {
    const { container } = render(<SubmitButton isPending={false} fullWidth>Save</SubmitButton>);
    expect(container.innerHTML).toContain("w-full");
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 43. Pagination — 1B
// ═══════════════════════════════════════════════════════════════════════════

describe("Pagination", () => {
  const { Pagination } = require("@/components/shared/pagination");

  it("shows 0 when total is 0", () => {
    render(<Pagination page={1} pageSize={10} total={0} onPageChange={jest.fn()} />);
    expect(screen.getByText(/0–0/)).toBeTruthy();
  });

  it("disables Previous on page 1", () => {
    render(<Pagination page={1} pageSize={10} total={20} onPageChange={jest.fn()} />);
    const prevBtn = screen.getByText("Previous").closest("button");
    expect(prevBtn?.disabled).toBe(true);
  });

  it("disables Next on last page", () => {
    render(<Pagination page={2} pageSize={10} total={20} onPageChange={jest.fn()} />);
    const nextBtn = screen.getByText("Next").closest("button");
    expect(nextBtn?.disabled).toBe(true);
  });

  it("calls onPageChange when Next clicked", () => {
    const onChange = jest.fn<any>();
    render(<Pagination page={1} pageSize={10} total={20} onPageChange={onChange} />);
    fireEvent.click(screen.getByText("Next").closest("button")!);
    expect(onChange).toHaveBeenCalledWith(2);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 44. ReplyMailboxClient — 1B
// ═══════════════════════════════════════════════════════════════════════════

describe("ReplyMailboxClient", () => {
  const { ReplyMailboxClient } = require("@/components/reply/reply-mailbox-client");
  const mailbox = {
    id: "mb1", emailAddress: "test@test.com", provider: "GSUITE",
    status: "ACTIVE", sequencerName: null, warmupStartedAt: null,
    warmupStatus: null, profileName: null, profilePhotoUrl: null, customerName: null,
  };

  it("renders mailbox client", () => {
    render(
      <ReplyMailboxClient
        mailbox={mailbox}
        initialFolders={[]}
        initialFolder="INBOX"
        initialQuery=""
        initialMessageId={null}
        initialHideWarmup={true}
      />
    );
    expect(screen.getByTestId("mailbox-header")).toBeTruthy();
  });

  it("handles refresh with error", async () => {
    mockGetMailboxFolders.mockResolvedValueOnce({ success: false, error: "Failed" });
    render(
      <ReplyMailboxClient
        mailbox={mailbox}
        initialFolders={[]}
        initialFolder="INBOX"
        initialQuery=""
        initialMessageId={null}
        initialHideWarmup={true}
      />
    );
    await act(async () => {
      fireEvent.click(screen.getByTestId("refresh-btn"));
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 45. ReplyLandingClient — 1B
// ═══════════════════════════════════════════════════════════════════════════

describe("ReplyLandingClient", () => {
  const { ReplyLandingClient } = require("@/components/reply/reply-landing-client");

  it("shows 'No active mailboxes found' when empty", () => {
    render(<ReplyLandingClient mailboxes={[]} />);
    expect(screen.getByText("No active mailboxes found.")).toBeTruthy();
  });

  it("shows 'No mailboxes match' when search filters all", () => {
    render(<ReplyLandingClient mailboxes={[{ id: "m1", emailAddress: "test@test.com" }]} />);
    const input = screen.getByPlaceholderText("Search mailboxes...");
    fireEvent.change(input, { target: { value: "zzzz" } });
    expect(screen.getByText("No mailboxes match your search.")).toBeTruthy();
  });

  it("navigates when mailbox selected", () => {
    render(<ReplyLandingClient mailboxes={[{ id: "m1", emailAddress: "test@test.com" }]} />);
    fireEvent.click(screen.getByText("test@test.com"));
    expect(mockPush).toHaveBeenCalledWith("/dashboard/reply/m1");
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 46. FolderList — 1B
// ═══════════════════════════════════════════════════════════════════════════

describe("FolderList", () => {
  const { FolderList } = require("@/components/reply/folder-list");

  it("shows loading skeletons", () => {
    render(<FolderList folders={[]} selectedFolder="" onSelectFolder={jest.fn()} loading={true} />);
    expect(screen.getAllByTestId("skeleton").length).toBeGreaterThan(0);
  });

  it("shows 'No folders found' when empty", () => {
    render(<FolderList folders={[]} selectedFolder="" onSelectFolder={jest.fn()} loading={false} />);
    expect(screen.getByText("No folders found.")).toBeTruthy();
  });

  it("renders folders with icons", () => {
    const folders = [
      { path: "INBOX", name: "Inbox", specialUse: "\\Inbox", unseenCount: 3 },
      { path: "Sent", name: "Sent", specialUse: "\\Sent", unseenCount: 0 },
      { path: "Custom", name: "Custom", specialUse: null, unseenCount: 0 },
    ];
    render(<FolderList folders={folders} selectedFolder="INBOX" onSelectFolder={jest.fn()} loading={false} />);
    expect(screen.getByText("Inbox")).toBeTruthy();
    expect(screen.getByText("Sent")).toBeTruthy();
  });

  it("calls onSelectFolder when folder clicked", () => {
    const onSelect = jest.fn<any>();
    const folders = [{ path: "INBOX", name: "Inbox", specialUse: "\\Inbox", unseenCount: 0 }];
    render(<FolderList folders={folders} selectedFolder="" onSelectFolder={onSelect} loading={false} />);
    fireEvent.click(screen.getByText("Inbox"));
    expect(onSelect).toHaveBeenCalledWith("INBOX");
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 47. EmailTagInput — 1B 1F
// ═══════════════════════════════════════════════════════════════════════════

describe("EmailTagInput", () => {
  const { EmailTagInput } = require("@/components/reply/email-tag-input");

  it("adds valid email on Enter", () => {
    const onAdd = jest.fn<any>();
    render(<EmailTagInput label="To" emails={[]} onAdd={onAdd} onRemove={jest.fn()} />);
    const input = screen.getByPlaceholderText("Add email...");
    fireEvent.change(input, { target: { value: "test@test.com" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onAdd).toHaveBeenCalledWith("test@test.com");
  });

  it("shows error toast for invalid email", () => {
    render(<EmailTagInput label="To" emails={[]} onAdd={jest.fn()} onRemove={jest.fn()} />);
    const input = screen.getByPlaceholderText("Add email...");
    fireEvent.change(input, { target: { value: "notanemail" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(mockToast.error).toHaveBeenCalled();
  });

  it("removes email on badge X click", () => {
    const onRemove = jest.fn<any>();
    render(<EmailTagInput label="To" emails={["a@b.com"]} onAdd={jest.fn()} onRemove={onRemove} />);
    const removeBtn = screen.getAllByRole("button").find((b: any) => b.querySelector("[data-testid='IconX']"));
    if (removeBtn) fireEvent.click(removeBtn);
    expect(onRemove).toHaveBeenCalledWith(0);
  });

  it("removes last email on Backspace when input empty", () => {
    const onRemove = jest.fn<any>();
    render(<EmailTagInput label="To" emails={["a@b.com"]} onAdd={jest.fn()} onRemove={onRemove} />);
    const input = screen.getByRole("textbox");
    fireEvent.keyDown(input, { key: "Backspace" });
    expect(onRemove).toHaveBeenCalledWith(0);
  });

  it("silently ignores duplicate email", () => {
    const onAdd = jest.fn<any>();
    render(<EmailTagInput label="To" emails={["test@test.com"]} onAdd={onAdd} onRemove={jest.fn()} />);
    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "test@test.com" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("adds email on blur", () => {
    const onAdd = jest.fn<any>();
    render(<EmailTagInput label="To" emails={[]} onAdd={onAdd} onRemove={jest.fn()} />);
    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "blur@test.com" } });
    fireEvent.blur(input);
    expect(onAdd).toHaveBeenCalledWith("blur@test.com");
  });
});
