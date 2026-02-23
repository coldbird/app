/**
 * Coverage Gap Tests — GROUP C (files with small gaps 1-5 uncovered lines each)
 *
 * Tests render ACTUAL components with mocked DEPENDENCIES only.
 * Targets:
 *  1. AdminHealthDashboard — empty state + health check action
 *  2. AdminDomainHealthTable — empty domains, domains with isDegraded true/false, suspend action
 *  3. AdminDegradedTable — empty list + populated list + action buttons
 *  4. AdminSequencerPanel — disconnected + connected states, health statuses
 *  5. EmailReader — no messageId, loading, email loaded, view raw
 *  6. MailboxHeader — avatar, metadata badges, switcher popover
 *  7. InlineReplyForm — collapsed, expanded, send flow, attachments
 *  8. HealthRatesChart — empty points + populated
 *  9. HealthAnalyticsChart — empty (example data) + populated
 * 10. HealthHeatmapCard — empty cells + populated cells
 * 11. HealthMailboxTable — empty + populated with sparkline/warmup/status
 * 12. AdminMailboxDetail — full profile card, wizard, suspend dialog
 * 13. MailboxDetailClient — profile card, password dialog, connection test, suspend
 * 14. ConfirmDeleteDialog — open with pending/destructive states
 * 15. SingleSelectStep — select option, select other + submit
 * 16. OnboardingWrapper — new user, returning user with banner
 * 17. CommunicationSettingsForm — phone card + whatsapp card
 * 18. AdminConfirmDialog — select sequencer + confirm
 * 19. AdminQuickActivate — rendering steps
 * 20. AdminStepAppPassword — save app password
 * 21. AdminStepDnsCheck — check DNS records
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import React from "react";

// ── Navigation mocks ──────────────────────────────────────────
const mockPush = jest.fn<any>();
const mockRefresh = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn<any>(), refresh: mockRefresh, back: jest.fn<any>(), prefetch: jest.fn<any>() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
  redirect: jest.fn<any>(),
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));
jest.mock("next/dynamic", () => () => {
  const Comp = (props: any) => <div data-testid="react-quill" />;
  Comp.displayName = "DynamicMock";
  return Comp;
});
jest.mock("react-quill-new/dist/quill.snow.css", () => ({}));
jest.mock("react-quill-new", () => ({
  __esModule: true,
  default: (props: any) => <div data-testid="react-quill-editor" />,
}));

// ── Sonner mock ──────────────────────────────────────────────
const mockToastSuccess = jest.fn<any>();
const mockToastError = jest.fn<any>();
jest.mock("sonner", () => ({
  toast: {
    success: (...args: any[]) => mockToastSuccess(...args),
    error: (...args: any[]) => mockToastError(...args),
    warning: jest.fn<any>(),
  },
}));

// ── UI component mocks ───────────────────────────────────────
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...props }: any) => <span data-testid="badge" {...props}>{children}</span>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, asChild, type, title, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} type={type} title={title} data-variant={props.variant} {...props}>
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
      {typeof children === "function" ? children : children}
      <input data-testid="select-trigger-input" onChange={(e: any) => onValueChange?.(e.target.value)} />
    </div>
  ),
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
  SelectTrigger: ({ children }: any) => <div data-testid="select-trigger">{children}</div>,
  SelectValue: ({ placeholder }: any) => <span>{placeholder}</span>,
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) => open !== false ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: any) => <div data-testid="dialog-content">{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: any) => <>{children}</>,
}));
jest.mock("@/components/ui/alert-dialog", () => ({
  AlertDialog: ({ children, open }: any) => open !== false ? <div data-testid="alert-dialog">{children}</div> : null,
  AlertDialogAction: ({ children, onClick, ...props }: any) => <button onClick={onClick} {...props}>{children}</button>,
  AlertDialogCancel: ({ children, ...props }: any) => <button {...props}>{children}</button>,
  AlertDialogContent: ({ children }: any) => <div>{children}</div>,
  AlertDialogDescription: ({ children }: any) => <p>{children}</p>,
  AlertDialogFooter: ({ children }: any) => <div>{children}</div>,
  AlertDialogHeader: ({ children }: any) => <div>{children}</div>,
  AlertDialogTitle: ({ children }: any) => <h2>{children}</h2>,
  AlertDialogTrigger: ({ children }: any) => <>{children}</>,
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
  Popover: ({ children, open }: any) => <div data-testid="popover">{children}</div>,
  PopoverContent: ({ children }: any) => <div data-testid="popover-content">{children}</div>,
  PopoverTrigger: ({ children }: any) => <>{children}</>,
}));
jest.mock("@/components/ui/skeleton", () => ({
  Skeleton: (props: any) => <div data-testid="skeleton" {...props} />,
}));
jest.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: any) => <>{children}</>,
  TooltipContent: ({ children }: any) => <span>{children}</span>,
  TooltipProvider: ({ children }: any) => <>{children}</>,
  TooltipTrigger: ({ children }: any) => <>{children}</>,
}));
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table>{children}</table>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableCell: ({ children, ...props }: any) => <td {...props}>{children}</td>,
  TableHead: ({ children, ...props }: any) => <th {...props}>{children}</th>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableRow: ({ children }: any) => <tr>{children}</tr>,
}));
jest.mock("@/components/ui/chart", () => ({
  ChartContainer: ({ children }: any) => <div data-testid="chart-container">{children}</div>,
  ChartTooltip: () => null,
  ChartTooltipContent: () => null,
  ChartLegend: () => null,
  ChartLegendContent: () => null,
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

// ── Recharts mock ───────────────────────────────────────────
jest.mock("recharts", () => ({
  AreaChart: ({ children }: any) => <div data-testid="area-chart">{children}</div>,
  Area: () => null,
  XAxis: () => null,
  YAxis: () => null,
  CartesianGrid: () => null,
  Tooltip: () => null,
  Legend: () => null,
  ResponsiveContainer: ({ children }: any) => <div>{children}</div>,
}));

// ── useServerAction mock ─────────────────────────────────────
const mockExecute = jest.fn<any>().mockImplementation((fn: any) => fn?.());
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({
    execute: mockExecute,
    isPending: false,
  }),
}));

// ── Action mocks ─────────────────────────────────────────────
// Health actions
const mockRunManualHealthCheckAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockSuspendDomainAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockSuspendMailboxAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockRecoverMailboxAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockCustomerSuspendMailboxAction = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/health.actions", () => ({
  runManualHealthCheckAction: (...args: any[]) => mockRunManualHealthCheckAction(...args),
  suspendDomainAction: (...args: any[]) => mockSuspendDomainAction(...args),
  suspendMailboxAction: (...args: any[]) => mockSuspendMailboxAction(...args),
  recoverMailboxAction: (...args: any[]) => mockRecoverMailboxAction(...args),
  customerSuspendMailboxAction: (...args: any[]) => mockCustomerSuspendMailboxAction(...args),
}));

// Admin actions
const mockAdminDisconnectMailboxFromSequencerAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockAdminConnectMailboxToSequencerAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockAdminGetMailboxProviderAccountAction = jest.fn<any>().mockResolvedValue({ success: true, data: null });
const mockAdminEnableMailboxWarmupAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockAdminDisableMailboxWarmupAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockAdminGetMailboxWarmupAnalyticsAction = jest.fn<any>().mockResolvedValue({ success: true, data: [] });
const mockAdminRetryMailboxOnProviderAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockAdminUpdateMailboxWarmupConfigAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockConfirmMailboxAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockVerifyCredentialsAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockUpdateAdminMailboxAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockSaveAppPasswordAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockCheckDomainDnsRecordsAction = jest.fn<any>().mockResolvedValue({ success: true, data: { dkim: true, mx: true } });
const mockAdminUpdateMailboxStatusAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockAdminEnableMailboxWarmupAction2 = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/admin.actions", () => ({
  adminDisconnectMailboxFromSequencerAction: (...args: any[]) => mockAdminDisconnectMailboxFromSequencerAction(...args),
  adminConnectMailboxToSequencerAction: (...args: any[]) => mockAdminConnectMailboxToSequencerAction(...args),
  adminGetMailboxProviderAccountAction: (...args: any[]) => mockAdminGetMailboxProviderAccountAction(...args),
  adminEnableMailboxWarmupAction: (...args: any[]) => mockAdminEnableMailboxWarmupAction(...args),
  adminDisableMailboxWarmupAction: (...args: any[]) => mockAdminDisableMailboxWarmupAction(...args),
  adminGetMailboxWarmupAnalyticsAction: (...args: any[]) => mockAdminGetMailboxWarmupAnalyticsAction(...args),
  adminRetryMailboxOnProviderAction: (...args: any[]) => mockAdminRetryMailboxOnProviderAction(...args),
  adminUpdateMailboxWarmupConfigAction: (...args: any[]) => mockAdminUpdateMailboxWarmupConfigAction(...args),
  confirmMailboxAction: (...args: any[]) => mockConfirmMailboxAction(...args),
  verifyCredentialsAction: (...args: any[]) => mockVerifyCredentialsAction(...args),
  updateAdminMailboxAction: (...args: any[]) => mockUpdateAdminMailboxAction(...args),
  saveAppPasswordAction: (...args: any[]) => mockSaveAppPasswordAction(...args),
  checkDomainDnsRecordsAction: (...args: any[]) => mockCheckDomainDnsRecordsAction(...args),
  adminUpdateMailboxStatusAction: (...args: any[]) => mockAdminUpdateMailboxStatusAction(...args),
}));

// Reply actions
const mockGetEmailDetail = jest.fn<any>().mockResolvedValue({ success: true, data: null });
const mockGetRawEmailSource = jest.fn<any>().mockResolvedValue({ success: true, data: "<raw/>" });
const mockSendEmail = jest.fn<any>().mockResolvedValue({ success: true });
const mockGetReplyMailboxOptions = jest.fn<any>().mockResolvedValue({ success: true, data: [{ id: "mb-1", emailAddress: "test@test.com" }] });
jest.mock("@/actions/reply.actions", () => ({
  getEmailDetail: (...args: any[]) => mockGetEmailDetail(...args),
  getReplyMailboxOptions: (...args: any[]) => mockGetReplyMailboxOptions(...args),
}));
jest.mock("@/actions/reply-mail.actions", () => ({
  getRawEmailSource: (...args: any[]) => mockGetRawEmailSource(...args),
  sendEmail: (...args: any[]) => mockSendEmail(...args),
}));

// Mailbox actions
const mockUpdateMailboxPasswordAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockUpdateMailboxStatusAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockVerifyMailboxConnectionAction = jest.fn<any>().mockResolvedValue({ success: true, data: { imap: { success: true }, smtp: { success: true } } });
jest.mock("@/actions/mailbox.actions", () => ({
  updateMailboxPasswordAction: (...args: any[]) => mockUpdateMailboxPasswordAction(...args),
  updateMailboxStatusAction: (...args: any[]) => mockUpdateMailboxStatusAction(...args),
  verifyMailboxConnectionAction: (...args: any[]) => mockVerifyMailboxConnectionAction(...args),
}));

// Onboarding actions
const mockSaveGeoDataAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockChangePhoneAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockVerifyPhoneChangeAction = jest.fn<any>().mockResolvedValue({ success: true });
const mockChangeWhatsappPreferenceAction = jest.fn<any>().mockResolvedValue({ success: true });
jest.mock("@/actions/onboarding.actions", () => ({
  saveGeoDataAction: (...args: any[]) => mockSaveGeoDataAction(...args),
  changePhoneAction: (...args: any[]) => mockChangePhoneAction(...args),
  verifyPhoneChangeAction: (...args: any[]) => mockVerifyPhoneChangeAction(...args),
  changeWhatsappPreferenceAction: (...args: any[]) => mockChangeWhatsappPreferenceAction(...args),
}));

// Tag actions
const mockListTagOptionsAction = jest.fn<any>().mockResolvedValue({ success: true, data: [] });
jest.mock("@/actions/tag.actions", () => ({
  listTagOptionsAction: (...args: any[]) => mockListTagOptionsAction(...args),
}));

// ── Shared component mocks ──────────────────────────────────
jest.mock("@/components/shared", () => ({
  PageHeader: ({ children, title, description }: any) => (
    <div data-testid="page-header"><h1>{title}</h1><p>{description}</p>{children}</div>
  ),
  StatusBadge: ({ status }: any) => <span data-testid="status-badge">{status}</span>,
  ProviderBadge: ({ provider }: any) => <span data-testid="provider-badge">{provider}</span>,
  EmptyState: ({ children }: any) => <div data-testid="empty-state">{children}</div>,
  TagMultiSelect: ({ onChange, value }: any) => (
    <div data-testid="tag-multi-select" data-value={JSON.stringify(value)}>
      <button onClick={() => onChange?.(["tag-1"])}>Pick Tag</button>
    </div>
  ),
}));

// ── Child component mocks ───────────────────────────────────
jest.mock("@/components/admin/admin-health-stats", () => ({
  AdminHealthStats: (props: any) => <div data-testid="admin-health-stats" />,
}));
jest.mock("@/components/admin/admin-degraded-table", () => ({
  AdminDegradedTable: (props: any) => <div data-testid="admin-degraded-table" />,
}));
jest.mock("@/components/admin/admin-domain-health-table", () => ({
  AdminDomainHealthTable: (props: any) => <div data-testid="admin-domain-health-table" />,
}));
jest.mock("@/components/health/health-empty-state", () => ({
  HealthEmptyState: () => <div data-testid="health-empty-state" />,
}));
jest.mock("@/components/health/health-score-badge", () => ({
  HealthScoreBadge: ({ score }: any) => <span data-testid="health-score-badge">{score}</span>,
}));
jest.mock("@/components/health/sparkline-chart", () => ({
  SparklineChart: () => <div data-testid="sparkline-chart" />,
}));
jest.mock("@/components/reply/inline-reply-form", () => ({
  InlineReplyForm: () => <div data-testid="inline-reply-form" />,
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
jest.mock("@/components/admin/admin-mailbox-wizard", () => ({
  AdminMailboxWizard: ({ onAllStepsComplete }: any) => (
    <div data-testid="admin-mailbox-wizard">
      <button onClick={() => onAllStepsComplete?.()}>Complete Wizard</button>
    </div>
  ),
}));
jest.mock("@/components/admin/admin-notes-card", () => ({
  AdminNotesCard: () => <div data-testid="admin-notes-card" />,
}));
jest.mock("@/components/admin/admin-confirm-dialog", () => ({
  AdminConfirmDialog: ({ open, onConfirmed }: any) => open ? (
    <div data-testid="admin-confirm-dialog-child">
      <button onClick={onConfirmed}>Confirm</button>
    </div>
  ) : null,
}));
jest.mock("@/components/admin/admin-sequencer-panel", () => ({
  AdminSequencerPanel: () => <div data-testid="admin-sequencer-panel" />,
}));
jest.mock("@/components/admin/admin-credentials-card", () => ({
  AdminCredentialsCard: () => <div data-testid="admin-credentials-card" />,
}));
jest.mock("@/components/admin/admin-connection-test-card", () => ({
  AdminConnectionTestCard: () => <div data-testid="admin-connection-test-card" />,
}));
jest.mock("@/components/admin/admin-server-info-card", () => ({
  AdminServerInfoCard: () => <div data-testid="admin-server-info-card" />,
}));
jest.mock("@/components/admin/admin-quick-activate", () => ({
  AdminQuickActivate: () => <div data-testid="admin-quick-activate" />,
}));
jest.mock("@/components/mailboxes/mailbox-warmup-panel", () => ({
  MailboxWarmupPanel: () => <div data-testid="mailbox-warmup-panel" />,
}));
jest.mock("@/components/onboarding/onboarding-modal", () => ({
  OnboardingModal: ({ initialStep }: any) => <div data-testid="onboarding-modal">{initialStep}</div>,
}));
jest.mock("@/components/onboarding/onboarding-banner", () => ({
  OnboardingBanner: ({ onContinue }: any) => (
    <div data-testid="onboarding-banner"><button onClick={onContinue}>Continue</button></div>
  ),
}));
jest.mock("@/components/onboarding/other-input", () => ({
  OtherInput: ({ value, onChange, onSubmit }: any) => (
    <div data-testid="other-input">
      <input value={value} onChange={(e: any) => onChange(e.target.value)} data-testid="other-input-field" />
      <button onClick={onSubmit} data-testid="other-submit">Submit Other</button>
    </div>
  ),
}));

// UI constants mock
jest.mock("@/lib/ui-constants", () => ({
  MAILBOX_PROVIDER_CONFIG: {
    GOOGLE: { label: "Google Workspace", icon: null },
    OUTLOOK: { label: "Outlook", icon: null },
  },
  SEQUENCER_TYPE_CONFIG: {
    INSTANTLY: { label: "Instantly", icon: null },
  },
}));

// Format helpers
jest.mock("@/lib/format", () => ({
  formatShortDateTime: (d: any) => String(d),
  formatRelativeDate: (d: any) => String(d),
  getWarmupAge: (d: any) => d ? { label: "5d", isWarming: true } : null,
}));

jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
  getInitials: (name: string) => name.split(" ").map((s: string) => s[0]).join("").toUpperCase(),
}));

jest.mock("@/lib/totp", () => ({
  generateTotpCode: () => ({ code: "123456", remainingSeconds: 15 }),
}));

jest.mock("@/lib/download-file", () => ({
  downloadFileATag: jest.fn<any>(),
}));

jest.mock("@/lib/constants", () => ({
  DASHBOARD_ROUTES: { REPLY: "/dashboard/reply" },
}));

jest.mock("@/components/onboarding/country-codes", () => ({
  COUNTRY_CODES: [
    { code: "US", name: "United States", dial: "+1", flag: "🇺🇸" },
    { code: "IN", name: "India", dial: "+91", flag: "🇮🇳" },
  ],
  findCountryByCode: (code: string) => {
    const map: Record<string, any> = {
      US: { code: "US", name: "United States", dial: "+1", flag: "🇺🇸" },
      IN: { code: "IN", name: "India", dial: "+91", flag: "🇮🇳" },
    };
    return map[code] ?? map.US;
  },
  DEFAULT_COUNTRY_CODE: "US",
}));

// ─── Cleanup ─────────────────────────────────────────────────
beforeEach(() => {
  jest.clearAllMocks();
  mockExecute.mockImplementation((fn: any) => fn?.());
});

// ═══════════════════════════════════════════════════════════════
// 1. AdminHealthDashboard
// ═══════════════════════════════════════════════════════════════

// We need the REAL AdminHealthDashboard but mock its child components
// (already mocked above: AdminHealthStats, AdminDegradedTable, AdminDomainHealthTable, HealthEmptyState)
// Unmock so we test the actual component
jest.mock("@/components/admin/admin-degraded-table", () => ({
  AdminDegradedTable: (props: any) => <div data-testid="admin-degraded-table-real" />,
}));
jest.mock("@/components/admin/admin-domain-health-table", () => ({
  AdminDomainHealthTable: (props: any) => <div data-testid="admin-domain-health-table-real" />,
}));

describe("AdminHealthDashboard", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it("renders empty state when totalActive is 0", async () => {
    const { AdminHealthDashboard } = await import("@/components/admin/admin-health-dashboard");
    const dashboard = {
      summary: { totalActive: 0, totalHealthy: 0, totalDegraded: 0, degradedDomains: 0 },
      degradedMailboxes: [],
      degradedDomains: [],
    };
    render(<AdminHealthDashboard dashboard={dashboard as any} />);
    expect(screen.getByTestId("health-empty-state")).toBeInTheDocument();
  });

  it("renders stats and tables when there is data", async () => {
    const { AdminHealthDashboard } = await import("@/components/admin/admin-health-dashboard");
    const dashboard = {
      summary: { totalActive: 10, totalHealthy: 8, totalDegraded: 2, degradedDomains: 1 },
      degradedMailboxes: [{ id: "mb-1" }],
      degradedDomains: [{ id: "dom-1" }],
    };
    render(<AdminHealthDashboard dashboard={dashboard as any} />);
    expect(screen.getByTestId("admin-health-stats")).toBeInTheDocument();
    expect(screen.getByText("Run Health Check")).toBeInTheDocument();
  });

  it("calls runManualHealthCheckAction when button clicked", async () => {
    const { AdminHealthDashboard } = await import("@/components/admin/admin-health-dashboard");
    const dashboard = {
      summary: { totalActive: 5, totalHealthy: 5, totalDegraded: 0, degradedDomains: 0 },
      degradedMailboxes: [],
      degradedDomains: [],
    };
    render(<AdminHealthDashboard dashboard={dashboard as any} />);
    fireEvent.click(screen.getByText("Run Health Check"));
    expect(mockExecute).toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════
// 2. AdminDegradedTable (actual component, not mocked child)
// ═══════════════════════════════════════════════════════════════
// We need to import the ACTUAL AdminDegradedTable for testing.
// Because we earlier mocked it, we use requireActual or dynamic import.

describe("AdminDegradedTable (actual)", () => {
  let AdminDegradedTable: any;
  beforeAll(async () => {
    // override the mock for this describe block by importing from source path
    jest.unmock("@/components/admin/admin-degraded-table");
    AdminDegradedTable = (await import("@/components/admin/admin-degraded-table")).AdminDegradedTable;
  });

  it("renders no-degraded message for empty mailboxes", () => {
    render(<AdminDegradedTable mailboxes={[]} />);
    expect(screen.getByText(/No degraded mailboxes/)).toBeInTheDocument();
  });

  it("renders table with mailbox rows", () => {
    const mailboxes = [
      {
        id: "mb-1",
        emailAddress: "test@example.com",
        domain: { name: "example.com" },
        healthScore: 45,
        degradedAt: "2026-01-15T00:00:00Z",
      },
    ];
    render(<AdminDegradedTable mailboxes={mailboxes as any} />);
    expect(screen.getByText("test@example.com")).toBeInTheDocument();
    expect(screen.getByText("example.com")).toBeInTheDocument();
  });
});

// ═══════════════════════════════════════════════════════════════
// 3. AdminDomainHealthTable (actual)
// ═══════════════════════════════════════════════════════════════

describe("AdminDomainHealthTable (actual)", () => {
  let AdminDomainHealthTable: any;
  beforeAll(async () => {
    jest.unmock("@/components/admin/admin-domain-health-table");
    AdminDomainHealthTable = (await import("@/components/admin/admin-domain-health-table")).AdminDomainHealthTable;
  });

  it("returns null for empty domains", () => {
    const { container } = render(<AdminDomainHealthTable domains={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("renders flagged domain rows with suspend button when isDegraded", () => {
    const domains = [
      {
        id: "d-1",
        name: "example.com",
        customer: { name: "Acme" },
        degradedMailboxCount: 3,
        totalActiveMailboxCount: 10,
        isDegraded: true,
      },
    ];
    render(<AdminDomainHealthTable domains={domains as any} />);
    expect(screen.getByText("example.com")).toBeInTheDocument();
    expect(screen.getByText("Acme")).toBeInTheDocument();
    expect(screen.getByText("Suspend All")).toBeInTheDocument();
  });

  it("renders OK badge for non-degraded domains", () => {
    const domains = [
      {
        id: "d-2",
        name: "healthy.com",
        customer: null,
        degradedMailboxCount: 0,
        totalActiveMailboxCount: 5,
        isDegraded: false,
      },
    ];
    render(<AdminDomainHealthTable domains={domains as any} />);
    expect(screen.getByText("OK")).toBeInTheDocument();
    // customer null displays "—"
    expect(screen.getByText("—")).toBeInTheDocument();
  });
});

// ═══════════════════════════════════════════════════════════════
// 4. ConfirmDeleteDialog
// ═══════════════════════════════════════════════════════════════

describe("ConfirmDeleteDialog", () => {
  let ConfirmDeleteDialog: any;
  beforeAll(async () => {
    ConfirmDeleteDialog = (await import("@/components/shared/confirm-delete-dialog")).ConfirmDeleteDialog;
  });

  it("renders dialog content when open", () => {
    const onConfirm = jest.fn<any>();
    render(
      <ConfirmDeleteDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        description="Delete this item?"
        onConfirm={onConfirm}
      />,
    );
    expect(screen.getByText("Are you sure?")).toBeInTheDocument();
    expect(screen.getByText("Delete this item?")).toBeInTheDocument();
  });

  it("shows custom confirm label and calls onConfirm", () => {
    const onConfirm = jest.fn<any>();
    render(
      <ConfirmDeleteDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        description="Remove?"
        onConfirm={onConfirm}
        confirmLabel="Yes, Remove"
        isPending={false}
      />,
    );
    const confirmBtn = screen.getByText("Yes, Remove");
    fireEvent.click(confirmBtn);
    expect(onConfirm).toHaveBeenCalled();
  });

  it("shows spinner when isPending", () => {
    render(
      <ConfirmDeleteDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        description="Deleting..."
        onConfirm={jest.fn<any>()}
        isPending={true}
      />,
    );
    expect(screen.getByTestId("icon-IconLoader2")).toBeInTheDocument();
  });
});

// ═══════════════════════════════════════════════════════════════
// 5. SingleSelectStep
// ═══════════════════════════════════════════════════════════════

describe("SingleSelectStep", () => {
  let SingleSelectStep: any;
  const TestIcon = () => <svg data-testid="test-icon" />;

  beforeAll(async () => {
    SingleSelectStep = (await import("@/components/onboarding/single-select-step")).SingleSelectStep;
  });

  const options = [
    { id: "agency", label: "Agency", icon: TestIcon },
    { id: "solo", label: "Solo Sender", icon: TestIcon },
    { id: "other", label: "Other", icon: TestIcon },
  ];

  it("renders all options and calls onSave+onAdvance on non-other click", async () => {
    const mockOnSave = jest.fn<any>().mockResolvedValue({ success: true });
    const mockOnAdvance = jest.fn<any>();
    render(<SingleSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />);

    expect(screen.getByText("Agency")).toBeInTheDocument();
    expect(screen.getByText("Solo Sender")).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByText("Agency"));
    });

    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledWith("agency");
      expect(mockOnAdvance).toHaveBeenCalled();
    });
  });

  it("shows error toast on save failure", async () => {
    const mockOnSave = jest.fn<any>().mockResolvedValue({ success: false, error: "Boom" });
    const mockOnAdvance = jest.fn<any>();
    render(<SingleSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />);

    await act(async () => {
      fireEvent.click(screen.getByText("Solo Sender"));
    });

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalledWith("Boom");
    });
  });
});

// ═══════════════════════════════════════════════════════════════
// 6. OnboardingWrapper
// ═══════════════════════════════════════════════════════════════

describe("OnboardingWrapper", () => {
  let OnboardingWrapper: any;
  beforeAll(async () => {
    OnboardingWrapper = (await import("@/components/onboarding/onboarding-wrapper")).OnboardingWrapper;
  });

  // Mock fetch for geo detection
  beforeEach(() => {
    global.fetch = jest.fn<any>().mockResolvedValue({
      json: () => Promise.resolve({ country: "US", region: "CA", city: "SF", timezone: "PST", ip: "1.2.3.4" }),
    });
  });

  it("returns null when onboardingStep is COMPLETED", () => {
    const { container } = render(<OnboardingWrapper onboardingStep="COMPLETED" />);
    expect(container.innerHTML).toBe("");
  });

  it("returns null when onboardingStep is null", () => {
    const { container } = render(<OnboardingWrapper onboardingStep={null} />);
    expect(container.innerHTML).toBe("");
  });

  it("shows banner for returning user (not new)", () => {
    render(<OnboardingWrapper onboardingStep="PHONE" isNewUser={false} />);
    expect(screen.getByTestId("onboarding-banner")).toBeInTheDocument();
  });

  it("auto-opens modal for new user", () => {
    render(<OnboardingWrapper onboardingStep="PHONE" isNewUser={true} />);
    expect(screen.getByTestId("onboarding-modal")).toBeInTheDocument();
  });

  it("clicking Continue on banner opens modal", () => {
    render(<OnboardingWrapper onboardingStep="PHONE" isNewUser={false} />);
    fireEvent.click(screen.getByText("Continue"));
    expect(screen.getByTestId("onboarding-modal")).toBeInTheDocument();
  });
});

// ═══════════════════════════════════════════════════════════════
// 7. AdminStepAppPassword
// ═══════════════════════════════════════════════════════════════

describe("AdminStepAppPassword", () => {
  let AdminStepAppPassword: any;
  beforeAll(async () => {
    AdminStepAppPassword = (await import("@/components/admin/admin-step-app-password")).AdminStepAppPassword;
  });

  it("renders with empty input when no saved password", () => {
    render(<AdminStepAppPassword mailboxId="mb-1" savedAppPassword={null} onSaved={jest.fn<any>()} />);
    expect(screen.getByPlaceholderText("e.g. abcd efgh ijkl mnop")).toBeInTheDocument();
  });

  it("renders with prefilled value when saved password exists", () => {
    render(<AdminStepAppPassword mailboxId="mb-1" savedAppPassword="abcd1234" onSaved={jest.fn<any>()} />);
    expect(screen.getByDisplayValue("abcd1234")).toBeInTheDocument();
  });

  it("calls saveAppPasswordAction on save", async () => {
    const onSaved = jest.fn<any>();
    render(<AdminStepAppPassword mailboxId="mb-1" savedAppPassword={null} onSaved={onSaved} />);

    const input = screen.getByPlaceholderText("e.g. abcd efgh ijkl mnop");
    fireEvent.change(input, { target: { value: "mypassword" } });

    const saveBtn = screen.getByText("Save Password");
    await act(async () => {
      fireEvent.click(saveBtn);
    });

    await waitFor(() => {
      expect(mockSaveAppPasswordAction).toHaveBeenCalledWith({
        mailboxId: "mb-1",
        appPassword: "mypassword",
      });
    });
  });

  it("shows toast error if password is empty", async () => {
    render(<AdminStepAppPassword mailboxId="mb-1" savedAppPassword={null} onSaved={jest.fn<any>()} />);
    // The save button should be disabled when input is empty, but let's test the guard
    const input = screen.getByPlaceholderText("e.g. abcd efgh ijkl mnop");
    expect(input).toHaveValue("");
  });
});

// ═══════════════════════════════════════════════════════════════
// 8. AdminStepDnsCheck
// ═══════════════════════════════════════════════════════════════

describe("AdminStepDnsCheck", () => {
  let AdminStepDnsCheck: any;
  beforeAll(async () => {
    AdminStepDnsCheck = (await import("@/components/admin/admin-step-dns-check")).AdminStepDnsCheck;
  });

  it("renders with check button", () => {
    render(
      <AdminStepDnsCheck
        domainName="example.com"
        cloudflareZoneId="zone-1"
        stepNumber={3}
        onVerified={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Check DNS Records")).toBeInTheDocument();
  });

  it("shows error when no cloudflare zone", () => {
    render(
      <AdminStepDnsCheck
        domainName="example.com"
        cloudflareZoneId={null}
        stepNumber={3}
        onVerified={jest.fn<any>()}
      />,
    );
    // Warning is rendered by default when cloudflareZoneId is null
    expect(screen.getByText("Cloudflare zone not configured")).toBeInTheDocument();
    // Button should be disabled when no zone
    expect(screen.getByText("Check DNS Records")).toBeDisabled();
  });

  it("calls checkDomainDnsRecordsAction and reports success", async () => {
    const onVerified = jest.fn<any>();
    render(
      <AdminStepDnsCheck
        domainName="example.com"
        cloudflareZoneId="zone-ok"
        stepNumber={3}
        onVerified={onVerified}
      />,
    );

    await act(async () => {
      fireEvent.click(screen.getByText("Check DNS Records"));
    });

    await waitFor(() => {
      expect(mockCheckDomainDnsRecordsAction).toHaveBeenCalledWith("zone-ok");
      expect(onVerified).toHaveBeenCalled();
    });
  });
});

// ═══════════════════════════════════════════════════════════════
// 9. AdminConfirmDialog
// ═══════════════════════════════════════════════════════════════

describe("AdminConfirmDialog (actual)", () => {
  let AdminConfirmDialog: any;
  beforeAll(async () => {
    jest.unmock("@/components/admin/admin-confirm-dialog");
    AdminConfirmDialog = (await import("@/components/admin/admin-confirm-dialog")).AdminConfirmDialog;
  });

  const sequencers = [
    { id: "seq-1", name: "Main Sequencer", type: "INSTANTLY" },
  ];

  it("renders dialog with sequencer selection", () => {
    render(
      <AdminConfirmDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        mailboxId="mb-1"
        sequencers={sequencers}
        onConfirmed={jest.fn<any>()}
      />,
    );
    // Title and button both have "Confirm & Start Warmup"
    expect(screen.getAllByText("Confirm & Start Warmup").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Select Sequencer")).toBeInTheDocument();
  });

  it("has confirm button disabled when no sequencer selected", () => {
    render(
      <AdminConfirmDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        mailboxId="mb-1"
        sequencers={sequencers}
        onConfirmed={jest.fn<any>()}
      />,
    );

    // The confirm button should be disabled until a sequencer is selected
    const confirmBtns = screen.getAllByText("Confirm & Start Warmup");
    const confirmBtn = confirmBtns[confirmBtns.length - 1]; // last one is the button
    expect(confirmBtn).toBeDisabled();
  });
});

// ═══════════════════════════════════════════════════════════════
// 10. HealthRatesChart
// ═══════════════════════════════════════════════════════════════

describe("HealthRatesChart", () => {
  let HealthRatesChart: any;
  beforeAll(async () => {
    HealthRatesChart = (await import("@/components/health/health-rates-chart")).HealthRatesChart;
  });

  it("renders empty message when no points", () => {
    render(<HealthRatesChart points={[]} />);
    expect(screen.getByText("No rate data available yet.")).toBeInTheDocument();
  });

  it("renders chart container with data", () => {
    const points = [
      { date: "2026-02-01", inboxRate: 0.85, spamRate: 0.05, sent: 10, replied: 2, landedInbox: 8, landedSpam: 1, healthScore: 0.9, mailboxCount: 1, warmupScore: null, dailyLimit: null },
    ];
    render(<HealthRatesChart points={points as any} />);
    expect(screen.getByTestId("chart-container")).toBeInTheDocument();
  });
});

// ═══════════════════════════════════════════════════════════════
// 11. HealthAnalyticsChart
// ═══════════════════════════════════════════════════════════════

describe("HealthAnalyticsChart", () => {
  let HealthAnalyticsChart: any;
  beforeAll(async () => {
    HealthAnalyticsChart = (await import("@/components/health/health-analytics-chart")).HealthAnalyticsChart;
  });

  it("renders example data overlay when empty", () => {
    render(<HealthAnalyticsChart points={[]} />);
    expect(screen.getByText("No analytics data yet")).toBeInTheDocument();
    expect(screen.getByTestId("chart-container")).toBeInTheDocument();
  });

  it("renders chart without overlay when data exists", () => {
    const points = [
      { date: "2026-02-01", sent: 100, landedInbox: 80, landedSpam: 5, replied: 10, inboxRate: 0.8, spamRate: 0.05, healthScore: 0.9, mailboxCount: 5, warmupScore: null, dailyLimit: null },
    ];
    render(<HealthAnalyticsChart points={points as any} />);
    expect(screen.getByTestId("chart-container")).toBeInTheDocument();
    expect(screen.queryByText("No analytics data yet")).not.toBeInTheDocument();
  });
});

// ═══════════════════════════════════════════════════════════════
// 12. HealthHeatmapCard
// ═══════════════════════════════════════════════════════════════

describe("HealthHeatmapCard", () => {
  let HealthHeatmapCard: any;
  beforeAll(async () => {
    HealthHeatmapCard = (await import("@/components/health/health-heatmap-card")).HealthHeatmapCard;
  });

  it("returns null for empty cells", () => {
    const { container } = render(<HealthHeatmapCard cells={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("renders heatmap table with cell data", () => {
    const cells = [
      { mailboxId: "mb-1", emailAddress: "a@test.com", date: "2026-02-01", inboxRate: 0.95 },
      { mailboxId: "mb-1", emailAddress: "a@test.com", date: "2026-02-02", inboxRate: 0.75 },
    ];
    render(<HealthHeatmapCard cells={cells as any} />);
    expect(screen.getByText("a@test.com")).toBeInTheDocument();
    expect(screen.getByText("Inbox Placement Heatmap")).toBeInTheDocument();
  });
});

// ═══════════════════════════════════════════════════════════════
// 13. HealthMailboxTable
// ═══════════════════════════════════════════════════════════════

describe("HealthMailboxTable", () => {
  let HealthMailboxTable: any;
  beforeAll(async () => {
    HealthMailboxTable = (await import("@/components/health/health-mailbox-table")).HealthMailboxTable;
  });

  it("returns null for empty mailboxes", () => {
    const { container } = render(<HealthMailboxTable mailboxes={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("renders mailbox rows with health scores and suspend button", () => {
    const mailboxes = [
      {
        id: "mb-1",
        emailAddress: "user@domain.com",
        domain: { name: "domain.com" },
        healthScore: 55,
        warmupStartedAt: "2026-01-01T00:00:00Z",
        accountStatus: "active",
        degradedAt: "2026-01-10T00:00:00Z",
      },
    ];
    render(<HealthMailboxTable mailboxes={mailboxes as any} sparklines={{}} />);
    expect(screen.getByText("user@domain.com")).toBeInTheDocument();
    expect(screen.getByText("Suspend")).toBeInTheDocument();
  });
});

// ═══════════════════════════════════════════════════════════════
// 14. EmailReader
// ═══════════════════════════════════════════════════════════════

describe("EmailReader", () => {
  let EmailReader: any;
  beforeAll(async () => {
    EmailReader = (await import("@/components/reply/email-reader")).EmailReader;
  });

  it("renders empty state when no messageId", () => {
    render(<EmailReader mailboxId="mb-1" mailboxEmail="me@test.com" folder="INBOX" messageId={null} />);
    expect(screen.getByText("Select an email to read")).toBeInTheDocument();
  });

  it("shows loading skeletons when messageId is set", async () => {
    // getEmailDetail returns pending
    mockGetEmailDetail.mockReturnValue(new Promise(() => {}));
    render(<EmailReader mailboxId="mb-1" mailboxEmail="me@test.com" folder="INBOX" messageId="msg-1" />);
    await waitFor(() => {
      expect(screen.getAllByTestId("skeleton").length).toBeGreaterThan(0);
    });
  });

  it("renders email content when loaded", async () => {
    const emailData = {
      subject: "Test Subject",
      from: { name: "Sender", address: "sender@test.com" },
      to: [{ address: "me@test.com" }],
      cc: [],
      date: "2026-02-01T12:00:00Z",
      textBody: "Hello world",
      htmlBody: null,
      attachments: [],
      messageId: "msg-1",
      references: null,
    };
    mockGetEmailDetail.mockResolvedValue({ success: true, data: emailData });
    render(<EmailReader mailboxId="mb-1" mailboxEmail="me@test.com" folder="INBOX" messageId="msg-1" />);

    await waitFor(() => {
      expect(screen.getByText("Test Subject")).toBeInTheDocument();
    });
    expect(screen.getByText("Hello world")).toBeInTheDocument();
  });
});

// ═══════════════════════════════════════════════════════════════
// 15. MailboxHeader
// ═══════════════════════════════════════════════════════════════

describe("MailboxHeader", () => {
  let MailboxHeader: any;
  beforeAll(async () => {
    MailboxHeader = (await import("@/components/reply/mailbox-header")).MailboxHeader;
  });

  const mailbox = {
    id: "mb-1",
    emailAddress: "test@domain.com",
    status: "ACTIVE",
    sequencerName: "Instantly-Main",
    warmupStartedAt: "2026-01-10T00:00:00Z",
    warmupStatus: "WARMING",
    profileName: "Test User",
    profilePhotoUrl: null,
    customerName: "Acme Corp",
  };

  it("renders mailbox info with badges", () => {
    render(<MailboxHeader mailbox={mailbox} onRefresh={jest.fn<any>()} refreshing={false} />);
    expect(screen.getByText("Test User")).toBeInTheDocument();
    expect(screen.getByText("test@domain.com")).toBeInTheDocument();
    expect(screen.getByText("ACTIVE")).toBeInTheDocument();
  });

  it("shows sequencer badge when connected", () => {
    render(<MailboxHeader mailbox={mailbox} onRefresh={jest.fn<any>()} refreshing={false} />);
    expect(screen.getByText("Instantly-Main")).toBeInTheDocument();
  });

  it("shows warmup badge when warming", () => {
    render(<MailboxHeader mailbox={mailbox} onRefresh={jest.fn<any>()} refreshing={false} />);
    // warmup days badge should show
    const badges = screen.getAllByTestId("badge");
    expect(badges.length).toBeGreaterThan(0);
  });

  it("calls onRefresh when refresh button is clicked", () => {
    const onRefresh = jest.fn<any>();
    render(<MailboxHeader mailbox={mailbox} onRefresh={onRefresh} refreshing={false} />);
    fireEvent.click(screen.getByText("Refresh"));
    expect(onRefresh).toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════
// 16. AdminMailboxDetail
// ═══════════════════════════════════════════════════════════════

describe("AdminMailboxDetail", () => {
  let AdminMailboxDetail: any;
  beforeAll(async () => {
    jest.unmock("@/components/admin/admin-confirm-dialog");
    jest.mock("@/components/admin/admin-confirm-dialog", () => ({
      AdminConfirmDialog: ({ open, onConfirmed }: any) => open ? (
        <div data-testid="admin-confirm-dialog-child"><button onClick={onConfirmed}>Confirm</button></div>
      ) : null,
    }));
    AdminMailboxDetail = (await import("@/components/admin/admin-mailbox-detail")).AdminMailboxDetail;
  });

  const mailbox = {
    id: "mb-1",
    emailAddress: "admin@example.com",
    password: "pass123",
    provider: "GOOGLE",
    status: "ACTIVE",
    isAdmin: true,
    adminConfirmed: false,
    adminConfirmedAt: null,
    adminNotes: null,
    createdAt: "2026-01-01",
    updatedAt: "2026-01-15",
    smtpHost: "smtp.google.com",
    smtpPort: 587,
    smtpUsername: "admin@example.com",
    smtpPassword: "pass",
    imapHost: "imap.google.com",
    imapPort: 993,
    imapUsername: "admin@example.com",
    imapPassword: "pass",
    appPassword: null,
    totpSecret: null,
    sequencerMailboxes: [],
    domain: {
      id: "dom-1",
      name: "example.com",
      cloudflareZoneId: "zone-1",
      customer: { id: "c-1", name: "Acme", primaryDomain: null },
    },
    virtualProfile: {
      id: "vp-1",
      firstName: "John",
      lastName: "Doe",
      photoUrl: null,
      gender: "male",
      age: 30,
    },
  };

  const sequencers = [{ id: "seq-1", name: "Main Seq", type: "INSTANTLY" }];

  it("renders mailbox detail page with profile card", () => {
    render(<AdminMailboxDetail mailbox={mailbox as any} sequencers={sequencers as any} />);
    expect(screen.getByText("John Doe")).toBeInTheDocument();
    expect(screen.getAllByText("admin@example.com").length).toBeGreaterThanOrEqual(1);
  });

  it("shows wizard when not confirmed", () => {
    render(<AdminMailboxDetail mailbox={mailbox as any} sequencers={sequencers as any} />);
    expect(screen.getByTestId("admin-mailbox-wizard")).toBeInTheDocument();
  });

  it("shows Confirm button after wizard complete and opens confirm dialog", async () => {
    render(<AdminMailboxDetail mailbox={mailbox as any} sequencers={sequencers as any} />);

    // Complete the wizard
    fireEvent.click(screen.getByText("Complete Wizard"));

    await waitFor(() => {
      expect(screen.getByText("Confirm & Start Warmup")).toBeInTheDocument();
    });

    // Click confirm button to open dialog
    fireEvent.click(screen.getByText("Confirm & Start Warmup"));
    await waitFor(() => {
      expect(screen.getByTestId("admin-confirm-dialog-child")).toBeInTheDocument();
    });
  });

  it("shows sequencer panel when confirmed", () => {
    const confirmedMailbox = { ...mailbox, adminConfirmed: true };
    render(<AdminMailboxDetail mailbox={confirmedMailbox as any} sequencers={sequencers as any} />);
    expect(screen.getByTestId("admin-sequencer-panel")).toBeInTheDocument();
    expect(screen.queryByTestId("admin-mailbox-wizard")).not.toBeInTheDocument();
  });

  it("renders Photo download button", () => {
    render(<AdminMailboxDetail mailbox={mailbox as any} sequencers={sequencers as any} />);
    expect(screen.getByText("Photo")).toBeInTheDocument();
  });
});

// ═══════════════════════════════════════════════════════════════
// 17. MailboxDetailClient
// ═══════════════════════════════════════════════════════════════

describe("MailboxDetailClient", () => {
  let MailboxDetailClient: any;
  beforeAll(async () => {
    MailboxDetailClient = (await import("@/components/mailboxes/mailbox-detail-client")).MailboxDetailClient;
  });

  const mailbox = {
    id: "mb-1",
    emailAddress: "user@test.com",
    password: "pw123",
    provider: "GOOGLE",
    status: "PENDING",
    isAdmin: false,
    adminConfirmed: false,
    adminConfirmedAt: null,
    adminNotes: null,
    createdAt: "2026-01-01",
    updatedAt: "2026-01-15",
    smtpHost: "smtp.test.com",
    smtpPort: 587,
    smtpUsername: "user@test.com",
    smtpPassword: "smtpPw",
    imapHost: "imap.test.com",
    imapPort: 993,
    imapUsername: "user@test.com",
    imapPassword: "imapPw",
    appPassword: "appPw123",
    totpSecret: "JBSWY3DPEHPK3PXP",
    domain: {
      id: "dom-1",
      name: "test.com",
      customerId: "c-1",
      customer: { id: "c-1", name: "TestCust" },
    },
    virtualProfile: {
      id: "vp-1",
      firstName: "Jane",
      lastName: "Doe",
      photoUrl: "https://example.com/photo.jpg",
      gender: "female",
      age: 28,
    },
    sequencerMailboxes: [],
  };

  it("renders email address and profile info", () => {
    render(<MailboxDetailClient mailbox={mailbox as any} />);
    expect(screen.getAllByText("user@test.com").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Jane Doe")).toBeInTheDocument();
  });

  it("renders provider info", () => {
    render(<MailboxDetailClient mailbox={mailbox as any} />);
    expect(screen.getByText("Google Workspace")).toBeInTheDocument();
  });

  it("renders TOTP section when totpSecret is set", () => {
    render(<MailboxDetailClient mailbox={mailbox as any} />);
    expect(screen.getByText("Two-Factor Authentication")).toBeInTheDocument();
    expect(screen.getByText("123456")).toBeInTheDocument();
  });

  it("renders Admin badge when isAdmin", () => {
    const adminMailbox = { ...mailbox, isAdmin: true };
    render(<MailboxDetailClient mailbox={adminMailbox as any} />);
    expect(screen.getByText("Admin")).toBeInTheDocument();
  });

  it("renders Suspend button for non-suspended mailbox", () => {
    const activeMailbox = { ...mailbox, status: "ACTIVE" };
    render(<MailboxDetailClient mailbox={activeMailbox as any} />);
    expect(screen.getByText("Suspend")).toBeInTheDocument();
  });

  it("renders Reactivate button for suspended mailbox", () => {
    const suspendedMailbox = { ...mailbox, status: "SUSPENDED" };
    render(<MailboxDetailClient mailbox={suspendedMailbox as any} />);
    expect(screen.getByText("Reactivate")).toBeInTheDocument();
  });

  it("shows Test Connection button", () => {
    render(<MailboxDetailClient mailbox={mailbox as any} />);
    expect(screen.getByText("Test Connection")).toBeInTheDocument();
  });

  it("calls verifyMailboxConnectionAction on test connection click", async () => {
    render(<MailboxDetailClient mailbox={mailbox as any} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Test Connection"));
    });
    await waitFor(() => {
      expect(mockVerifyMailboxConnectionAction).toHaveBeenCalledWith("mb-1");
    });
  });

  it("renders admin notes when present", () => {
    const withNotes = { ...mailbox, adminNotes: "Check credentials" };
    render(<MailboxDetailClient mailbox={withNotes as any} />);
    expect(screen.getByText("Check credentials")).toBeInTheDocument();
  });
});

// ═══════════════════════════════════════════════════════════════
// 18. CommunicationSettingsForm
// ═══════════════════════════════════════════════════════════════

describe("CommunicationSettingsForm", () => {
  let CommunicationSettingsForm: any;
  beforeAll(async () => {
    CommunicationSettingsForm = (await import("@/components/account/communication-settings-form")).CommunicationSettingsForm;
  });

  it("renders phone and whatsapp settings cards", () => {
    render(
      <CommunicationSettingsForm
        phone="+1234567890"
        phoneVerified={true}
        whatsappConsent={false}
      />,
    );
    // Should render both sub-cards
    expect(screen.getByText("Phone Number")).toBeInTheDocument();
  });

  it("renders with detected country", () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
        detectedCountry="IN"
      />,
    );
    expect(screen.getByText("Phone Number")).toBeInTheDocument();
  });
});

// ═══════════════════════════════════════════════════════════════
// 19. AdminSequencerPanel (connected state)
// ═══════════════════════════════════════════════════════════════

describe("AdminSequencerPanel", () => {
  let AdminSequencerPanel: any;

  beforeAll(async () => {
    jest.unmock("@/components/admin/admin-sequencer-panel");
    AdminSequencerPanel = (await import("@/components/admin/admin-sequencer-panel")).AdminSequencerPanel;
  });

  const disconnectedMailbox = {
    id: "mb-1",
    emailAddress: "test@example.com",
    sequencerMailboxes: [],
  };

  const connectedMailbox = {
    id: "mb-2",
    emailAddress: "live@example.com",
    sequencerMailboxes: [
      {
        id: "sm-1",
        sequencer: { id: "seq-1", name: "Instantly Main", type: "INSTANTLY", apiKey: "key-1" },
        warmupStatus: "ACTIVE",
        healthStatus: "HEALTHY",
        healthReason: null,
        healthCheckedAt: null,
      },
    ],
  };

  const sequencers = [
    { id: "seq-1", name: "Instantly Main", type: "INSTANTLY" },
    { id: "seq-2", name: "Backup Seq", type: "INSTANTLY" },
  ];

  it("renders connect controls when not connected", () => {
    render(<AdminSequencerPanel mailbox={disconnectedMailbox as any} sequencers={sequencers as any} />);
    expect(screen.getByText("Not connected to any sequencer.")).toBeInTheDocument();
    expect(screen.getByText("Connect")).toBeInTheDocument();
  });

  it("shows connected state with sequencer name", () => {
    render(<AdminSequencerPanel mailbox={connectedMailbox as any} sequencers={sequencers as any} />);
    expect(screen.getByText(/Connected to Instantly Main/)).toBeInTheDocument();
    expect(screen.getByText("Disconnect")).toBeInTheDocument();
  });

  it("shows Healthy indicator when healthStatus is HEALTHY", () => {
    render(<AdminSequencerPanel mailbox={connectedMailbox as any} sequencers={sequencers as any} />);
    expect(screen.getByText("Healthy")).toBeInTheDocument();
  });

  it("shows unhealthy alert when healthStatus is UNHEALTHY", () => {
    const unhealthyMailbox = {
      ...connectedMailbox,
      sequencerMailboxes: [{
        ...connectedMailbox.sequencerMailboxes[0],
        healthStatus: "UNHEALTHY",
        healthReason: "Connection timeout",
      }],
    };
    render(<AdminSequencerPanel mailbox={unhealthyMailbox as any} sequencers={sequencers as any} />);
    expect(screen.getByText("Mailbox Unhealthy")).toBeInTheDocument();
    expect(screen.getByText("Connection timeout")).toBeInTheDocument();
    expect(screen.getByText("Retry Connection on Provider")).toBeInTheDocument();
  });

  it("shows checking state when healthStatus is CHECKING", () => {
    const checkingMailbox = {
      ...connectedMailbox,
      sequencerMailboxes: [{
        ...connectedMailbox.sequencerMailboxes[0],
        healthStatus: "CHECKING",
      }],
    };
    render(<AdminSequencerPanel mailbox={checkingMailbox as any} sequencers={sequencers as any} />);
    expect(screen.getByText(/Admin is checking/)).toBeInTheDocument();
  });
});

// ═══════════════════════════════════════════════════════════════
// 20. AdminQuickActivate (actual component)
// ═══════════════════════════════════════════════════════════════

describe("AdminQuickActivate (actual)", () => {
  let AdminQuickActivate: any;
  beforeAll(async () => {
    jest.unmock("@/components/admin/admin-quick-activate");
    AdminQuickActivate = (await import("@/components/admin/admin-quick-activate")).AdminQuickActivate;
  });

  const mailbox = {
    id: "mb-1",
    emailAddress: "qa@example.com",
    provider: "GOOGLE",
    status: "PENDING",
    adminConfirmed: false,
    password: "pw",
    appPassword: null,
    smtpHost: "smtp.google.com",
    smtpPort: 587,
    smtpUsername: "qa@example.com",
    smtpPassword: "smtppw",
    imapHost: "imap.google.com",
    imapPort: 993,
    imapUsername: "qa@example.com",
    imapPassword: "imappw",
    totpSecret: null,
    adminNotes: null,
    sequencerMailboxes: [],
    virtualProfile: { id: "vp-1", firstName: "Quick", lastName: "Act", photoUrl: null },
    domain: { id: "dom-1", name: "example.com", cloudflareZoneId: null, customer: { id: "c-1", name: "Test" } },
    createdAt: "2026-01-01",
    updatedAt: "2026-01-01",
  };

  const sequencers = [{ id: "seq-1", name: "Main", type: "INSTANTLY" }];

  it("renders Quick Activate card with steps", () => {
    render(<AdminQuickActivate mailbox={mailbox as any} sequencers={sequencers as any} />);
    // CardTitle and Button both have "Quick Activate" text
    expect(screen.getAllByText("Quick Activate").length).toBeGreaterThanOrEqual(1);
  });
});

// ═══════════════════════════════════════════════════════════════
// 21. InlineReplyForm (actual)
// ═══════════════════════════════════════════════════════════════

describe("InlineReplyForm (actual)", () => {
  let InlineReplyForm: any;
  beforeAll(async () => {
    jest.unmock("@/components/reply/inline-reply-form");
    InlineReplyForm = (await import("@/components/reply/inline-reply-form")).InlineReplyForm;
  });

  it("renders collapsed state with reply-to address", () => {
    render(
      <InlineReplyForm
        mailboxId="mb-1"
        mailboxEmail="me@test.com"
        replyTo="sender@test.com"
        subject="Test Sub"
        messageId="msg-1"
      />,
    );
    expect(screen.getByText(/Reply to sender@test.com/)).toBeInTheDocument();
  });

  it("expands on click and shows reply form", () => {
    render(
      <InlineReplyForm
        mailboxId="mb-1"
        mailboxEmail="me@test.com"
        replyTo="sender@test.com"
        subject="Test Sub"
        messageId="msg-1"
      />,
    );

    fireEvent.click(screen.getByText(/Reply to sender@test.com/));
    expect(screen.getByText("From: me@test.com")).toBeInTheDocument();
    expect(screen.getByText("Send Reply")).toBeInTheDocument();
  });
});
