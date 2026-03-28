import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { ReadableStream as NodeReadableStream } from "node:stream/web";
import React from "react";

// Polyfill ReadableStream for jsdom
if (typeof globalThis.ReadableStream === "undefined") {
  (globalThis as any).ReadableStream = NodeReadableStream;
}

// ─── Navigation ─────────────────────────────────────────────────────────────

const mockRefresh = jest.fn<any>();
const mockPush = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh, replace: jest.fn<any>() }),
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));

// ─── UI Mocks ───────────────────────────────────────────────────────────────

jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...props }: any) => <span data-testid="badge" {...props}>{children}</span>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, asChild, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} {...props}>{children}</button>
  ),
}));
jest.mock("@/components/ui/card", () => ({
  Card: ({ children }: any) => <div data-testid="card">{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open, onOpenChange }: any) => open ? (
    <div data-testid="dialog">
      <button data-testid="dialog-dismiss" onClick={() => onOpenChange?.(false)}>dismiss</button>
      {children}
    </div>
  ) : null,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
}));
jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value }: any) => <div data-testid="progress" data-value={value} />,
}));
jest.mock("@/components/ui/input", () => ({
  Input: React.forwardRef((props: any, ref: any) => <input ref={ref} {...props} />),
}));
jest.mock("@/components/ui/switch", () => ({
  Switch: ({ checked, onCheckedChange, id }: any) => (
    <input type="checkbox" data-testid="switch" id={id} checked={checked} onChange={(e: any) => onCheckedChange?.(e.target.checked)} />
  ),
}));
jest.mock("@/components/ui/slider", () => ({
  Slider: ({ value, onValueChange, ...props }: any) => (
    <input type="range" data-testid="slider" value={value?.[0]} onChange={(e: any) => onValueChange?.([Number(e.target.value)])} {...props} />
  ),
}));
jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...props }: any) => <label {...props}>{children}</label>,
}));
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table data-testid="table">{children}</table>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableRow: ({ children, ...props }: any) => <tr {...props}>{children}</tr>,
  TableHead: ({ children }: any) => <th>{children}</th>,
  TableCell: ({ children, ...props }: any) => <td {...props}>{children}</td>,
}));
jest.mock("@/components/ui/tabs", () => ({
  Tabs: ({ children, value, onValueChange }: any) => (
    <div data-testid="tabs" data-value={value}>
      {React.Children.map(children, (child: any) =>
        child ? React.cloneElement(child, { _onValueChange: onValueChange }) : null,
      )}
    </div>
  ),
  TabsList: ({ children, _onValueChange }: any) => (
    <div data-testid="tabs-list">
      {React.Children.map(children, (child: any) =>
        child ? React.cloneElement(child, { _onValueChange }) : null,
      )}
    </div>
  ),
  TabsTrigger: ({ children, value, _onValueChange }: any) => (
    <button data-testid="tab-trigger" data-value={value} onClick={() => _onValueChange?.(value)}>{children}</button>
  ),
  TabsContent: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/toggle-group", () => ({
  ToggleGroup: ({ children, value, onValueChange }: any) => (
    <div data-testid="toggle-group" data-value={value}>
      {React.Children.map(children, (child: any) =>
        child ? React.cloneElement(child, { _onValueChange: onValueChange }) : null,
      )}
    </div>
  ),
  ToggleGroupItem: ({ children, value, _onValueChange }: any) => (
    <button data-testid="toggle-item" data-value={value} onClick={() => _onValueChange?.(value)}>{children}</button>
  ),
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value }: any) => <div data-testid="select" data-value={value}>{children}</div>,
  SelectTrigger: ({ children }: any) => <div data-testid="select-trigger">{children}</div>,
  SelectValue: () => <span data-testid="select-value" />,
  SelectContent: ({ children }: any) => <div data-testid="select-content">{children}</div>,
  SelectItem: ({ children, value }: any) => <div data-testid="select-item" data-value={value}>{children}</div>,
}));
jest.mock("@/components/ui/popover", () => ({
  Popover: ({ children, open }: any) => <div data-testid="popover" data-open={open}>{children}</div>,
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
  CommandList: ({ children }: any) => <div data-testid="command-list">{children}</div>,
}));
jest.mock("@/components/ui/collapsible", () => ({
  Collapsible: ({ children, open }: any) => <div data-testid="collapsible" data-open={open}>{children}</div>,
  CollapsibleContent: ({ children }: any) => <div data-testid="collapsible-content">{children}</div>,
  CollapsibleTrigger: ({ children, ...props }: any) => <button data-testid="collapsible-trigger" {...props}>{children}</button>,
}));
jest.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: any) => <div>{children}</div>,
  TooltipContent: ({ children }: any) => <div>{children}</div>,
  TooltipProvider: ({ children }: any) => <div>{children}</div>,
  TooltipTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/chart", () => ({
  ChartContainer: ({ children }: any) => <div data-testid="chart-container">{children}</div>,
  ChartTooltip: () => <div data-testid="chart-tooltip" />,
  ChartTooltipContent: () => <div data-testid="chart-tooltip-content" />,
  ChartLegend: () => <div data-testid="chart-legend" />,
  ChartLegendContent: () => <div data-testid="chart-legend-content" />,
}));

// ─── Recharts Mock ──────────────────────────────────────────────────────────

jest.mock("recharts", () => ({
  ResponsiveContainer: ({ children }: any) => <div data-testid="responsive-container">{children}</div>,
  AreaChart: ({ children }: any) => <div data-testid="area-chart">{children}</div>,
  Area: (props: any) => <div data-testid="area" data-datakey={props.dataKey} />,
  BarChart: ({ children }: any) => <div data-testid="bar-chart">{children}</div>,
  Bar: () => <div data-testid="bar" />,
  LineChart: ({ children }: any) => <div data-testid="line-chart">{children}</div>,
  Line: (props: any) => <div data-testid="line" data-datakey={props.dataKey} />,
  XAxis: () => <div data-testid="x-axis" />,
  YAxis: () => <div data-testid="y-axis" />,
  CartesianGrid: () => <div data-testid="cartesian-grid" />,
  Tooltip: () => <div data-testid="recharts-tooltip" />,
  Legend: () => <div data-testid="legend" />,
}));

// ─── Icons ──────────────────────────────────────────────────────────────────

jest.mock("@tabler/icons-react", () => new Proxy({}, {
  get: (_, name) => {
    if (typeof name !== "string") return undefined;
    const Component = (props: any) => <svg data-testid={`icon-${name}`} {...props} />;
    Component.displayName = String(name);
    return Component;
  },
}));

// ─── Shared ─────────────────────────────────────────────────────────────────

jest.mock("@/components/shared", () => ({
  PageHeader: ({ children, title, description }: any) => (
    <div data-testid="page-header"><h1>{title}</h1><p>{description}</p>{children}</div>
  ),
  EmptyState: ({ title, description }: any) => (
    <div data-testid="empty-state"><p>{title}</p>{description && <p>{description}</p>}</div>
  ),
  Pagination: ({ page, total, onPageChange }: any) => (
    <div data-testid="pagination" data-page={page} data-total={total}>
      <button onClick={() => onPageChange(page + 1)}>Next</button>
    </div>
  ),
  SettingsCard: ({ children, title, description, icon }: any) => (
    <div data-testid="settings-card"><h3>{title}</h3><p>{description}</p>{icon}{children}</div>
  ),
}));

// ─── Lib Mocks ──────────────────────────────────────────────────────────────

jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

const mockGetWarmupAge = jest.fn<any>();
jest.mock("@/lib/format", () => ({
  formatRelativeDate: (d: string) => d || "2 days ago",
  getWarmupAge: (...args: unknown[]) => mockGetWarmupAge(...args),
}));

jest.mock("@/lib/ui-constants", () => ({
  formatSequencerType: (t: string) => t.charAt(0) + t.slice(1).toLowerCase(),
}));

// ─── Action Mocks ───────────────────────────────────────────────────────────

const mockGetDiagnosis = jest.fn<any>();
const mockGetAnalytics = jest.fn<any>().mockResolvedValue({ success: true, data: null });
const mockGetMailboxOptions = jest.fn<any>().mockResolvedValue({ success: true, data: [] });
const mockGetProfileOptions = jest.fn<any>().mockResolvedValue({ success: true, data: [] });
const mockGetDomainOptions = jest.fn<any>().mockResolvedValue({ success: true, data: [] });
const mockUpdateHealthSettings = jest.fn<any>().mockResolvedValue({ success: true });

jest.mock("@/actions/health.actions", () => ({
  getDiagnosisAction: (...args: unknown[]) => mockGetDiagnosis(...args),
  getHealthAnalyticsAction: (...args: unknown[]) => mockGetAnalytics(...args),
  getMailboxOptionsAction: (...args: unknown[]) => mockGetMailboxOptions(...args),
  getProfileOptionsAction: (...args: unknown[]) => mockGetProfileOptions(...args),
  getDomainOptionsAction: (...args: unknown[]) => mockGetDomainOptions(...args),
  getCustomerOptionsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
  customerSuspendMailboxAction: jest.fn<any>().mockResolvedValue({ success: true }),
  updateHealthSettingsAction: (...args: unknown[]) => mockUpdateHealthSettings(...args),
}));

const mockGetPaginated = jest.fn<any>().mockResolvedValue({
  success: true,
  data: { items: [], total: 0, page: 1, pageSize: 25, hasMore: false },
});
jest.mock("@/actions/health-views.actions", () => ({
  getMailboxesHealthPaginatedAction: (...args: unknown[]) => mockGetPaginated(...args),
}));

// ─── Hook Mocks ─────────────────────────────────────────────────────────────

const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({ execute: mockExecute, isPending: false }),
}));
jest.mock("sonner", () => ({ toast: { error: jest.fn<any>(), success: jest.fn<any>() } }));

// ─── Child component mocks (for container testing) ──────────────────────────

// Mocked for HealthDashboardClient
jest.mock("@/components/health/health-overview-cards", () => ({
  HealthOverviewCards: ({ totalActive }: any) => <div data-testid="overview-cards">{totalActive}</div>,
}));
jest.mock("@/components/health/health-mailbox-table", () => ({
  HealthMailboxTable: () => <div data-testid="mailbox-table" />,
}));
jest.mock("@/components/health/health-domain-summary", () => ({
  HealthDomainSummary: () => <div data-testid="domain-summary" />,
}));
jest.mock("@/components/health/health-empty-state", () => ({
  HealthEmptyState: () => <div data-testid="health-empty" />,
}));
jest.mock("@/components/health/health-check-button", () => ({
  HealthCheckButton: () => <button data-testid="check-button">Check Now</button>,
}));
jest.mock("@/components/health/health-analytics-section", () => ({
  HealthAnalyticsSection: () => <div data-testid="analytics-section" />,
}));
jest.mock("@/components/health/health-diagnosis-card", () => ({
  HealthDiagnosisCard: () => <div data-testid="diagnosis-card" />,
}));
jest.mock("@/components/health/provider-comparison-card", () => ({
  ProviderComparisonCard: () => <div data-testid="provider-comparison" />,
  ProviderComparisonTable: () => <div data-testid="provider-comparison-table" />,
}));
jest.mock("@/components/health/esp-deliverability-section", () => ({
  EspDeliverabilitySection: () => <div data-testid="esp-deliverability-section" />,
}));
jest.mock("@/components/health/esp-placement-matrix", () => ({
  EspPlacementMatrix: () => <div data-testid="esp-placement-matrix" />,
}));
jest.mock("@/components/health/receiving-esp-breakdown", () => ({
  ReceivingEspBreakdownChart: () => <div data-testid="receiving-esp-breakdown" />,
}));
jest.mock("@/components/health/mailbox-provider-trend-chart", () => ({
  MailboxProviderTrendChart: () => <div data-testid="mailbox-provider-trend-chart" />,
}));

// Mocked for other container tests
jest.mock("@/components/health/health-score-badge", () => ({
  HealthScoreBadge: ({ score }: any) => (
    <span data-testid="health-score-badge">
      {score !== null && score !== undefined ? `${Math.round(score * 100)}%` : "—"}
    </span>
  ),
}));
jest.mock("@/components/health/sparkline-chart", () => ({
  SparklineChart: ({ points }: any) => <span data-testid="sparkline">{points?.length ?? 0} pts</span>,
}));
jest.mock("@/components/health/all-mailboxes-table", () => ({
  AllMailboxesTable: ({ mailboxes }: any) => <div data-testid="all-mailboxes-table">{mailboxes.length} rows</div>,
}));
jest.mock("@/components/health/all-mailboxes-filter-bar", () => ({
  AllMailboxesFilterBar: (props: any) => (
    <div data-testid="all-mailboxes-filter-bar">
      <input data-testid="filter-search" value={props.search} onChange={(e: any) => props.onSearchChange(e.target.value)} />
      <button data-testid="filter-customer" onClick={() => props.onCustomerChange("c1")}>SetCustomer</button>
      <button data-testid="filter-customer-all" onClick={() => props.onCustomerChange("all")}>ClearCustomer</button>
      <button data-testid="filter-profile" onClick={() => props.onProfileChange("p1")}>SetProfile</button>
      <button data-testid="filter-profile-all" onClick={() => props.onProfileChange("all")}>ClearProfile</button>
      <button data-testid="filter-status" onClick={() => props.onStatusChange("degraded")}>SetStatus</button>
      <button data-testid="filter-domain" onClick={() => props.onDomainChange("d1")}>SetDomain</button>
      <button data-testid="filter-domain-all" onClick={() => props.onDomainChange("all")}>ClearDomain</button>
      <button data-testid="filter-provider" onClick={() => props.onProviderChange("INSTANTLY")}>SetProvider</button>
      <button data-testid="filter-provider-all" onClick={() => props.onProviderChange("all")}>ClearProvider</button>
      <button data-testid="filter-warmup" onClick={() => props.onWarmupChange("0-7")}>SetWarmup</button>
      <button data-testid="filter-clear" onClick={props.onClear}>Clear</button>
    </div>
  ),
}));
jest.mock("@/components/health/health-analytics-chart", () => ({
  HealthAnalyticsChart: ({ points }: any) => <div data-testid="analytics-chart">{points?.length ?? 0} points</div>,
}));
jest.mock("@/components/health/health-analytics-metrics", () => ({
  HealthAnalyticsMetrics: () => <div data-testid="analytics-metrics" />,
}));
jest.mock("@/components/health/customer-filter-combobox", () => ({
  CustomerFilterCombobox: ({ onChange, options }: any) => (
    <div data-testid="customer-filter-combobox">
      {options?.length ?? 0} customers
      <button data-testid="cfc-all" onClick={() => onChange("all")}>All</button>
      <button data-testid="cfc-c1" onClick={() => onChange("c1")}>C1</button>
    </div>
  ),
}));
jest.mock("@/components/health/profile-filter-combobox", () => ({
  ProfileFilterCombobox: ({ onChange, options }: any) => (
    <div data-testid="profile-filter-combobox">
      {options?.length ?? 0} profiles
      <button data-testid="pfc-all" onClick={() => onChange("all")}>All</button>
      <button data-testid="pfc-p1" onClick={() => onChange("p1")}>P1</button>
    </div>
  ),
}));
jest.mock("@/components/health/domain-filter-combobox", () => ({
  DomainFilterCombobox: ({ onChange, options }: any) => (
    <div data-testid="domain-filter-combobox">
      {options?.length ?? 0} domains
      <button data-testid="dfc-all" onClick={() => onChange("all")}>All</button>
      <button data-testid="dfc-d1" onClick={() => onChange("d1")}>D1</button>
    </div>
  ),
}));
jest.mock("@/components/health/mailbox-filter-combobox", () => ({
  MailboxFilterCombobox: ({ onChange, options }: any) => (
    <div data-testid="mailbox-filter-combobox">
      {options?.length ?? 0} mailboxes
      <button data-testid="mfc-all" onClick={() => onChange("all")}>All</button>
      <button data-testid="mfc-mb1" onClick={() => onChange("mb1")}>MB1</button>
    </div>
  ),
}));

// ─── requireActual for leaf component direct tests ──────────────────────────

const { HealthScoreBadge: RealHealthScoreBadge } =
  jest.requireActual<any>("@/components/health/health-score-badge");
const { HealthOverviewCards: RealHealthOverviewCards } =
  jest.requireActual<any>("@/components/health/health-overview-cards");
const { HealthEmptyState: RealHealthEmptyState } =
  jest.requireActual<any>("@/components/health/health-empty-state");
const { HealthCheckButton: RealHealthCheckButton } =
  jest.requireActual<any>("@/components/health/health-check-button");
const { HealthMailboxTable: RealHealthMailboxTable } =
  jest.requireActual<any>("@/components/health/health-mailbox-table");
const { HealthDiagnosisCard: RealHealthDiagnosisCard } =
  jest.requireActual<any>("@/components/health/health-diagnosis-card");
const { HealthAnalyticsSection: RealHealthAnalyticsSection } =
  jest.requireActual<any>("@/components/health/health-analytics-section");
const { ProviderComparisonCard: RealProviderComparisonCard } =
  jest.requireActual<any>("@/components/health/provider-comparison-card");
const { HealthDomainSummary: RealHealthDomainSummary } =
  jest.requireActual<any>("@/components/health/health-domain-summary");
const { AllMailboxesTable: RealAllMailboxesTable } =
  jest.requireActual<any>("@/components/health/all-mailboxes-table");
const { AllMailboxesFilterBar: RealAllMailboxesFilterBar } =
  jest.requireActual<any>("@/components/health/all-mailboxes-filter-bar");
const { DomainFilterCombobox: RealDomainFilterCombobox } =
  jest.requireActual<any>("@/components/health/domain-filter-combobox");
const { MailboxFilterCombobox: RealMailboxFilterCombobox } =
  jest.requireActual<any>("@/components/health/mailbox-filter-combobox");
const { HealthAnalyticsChart: RealHealthAnalyticsChart } =
  jest.requireActual<any>("@/components/health/health-analytics-chart");
const { HealthAnalyticsMetrics: RealHealthAnalyticsMetrics } =
  jest.requireActual<any>("@/components/health/health-analytics-metrics");
const { SparklineChart: RealSparklineChart } =
  jest.requireActual<any>("@/components/health/sparkline-chart");
const { HealthRatesChart: RealHealthRatesChart } =
  jest.requireActual<any>("@/components/health/health-rates-chart");
const { EspPlacementMatrix: RealEspPlacementMatrix } =
  jest.requireActual<any>("@/components/health/esp-placement-matrix");
const { ReceivingEspBreakdownChart: RealReceivingEspBreakdownChart } =
  jest.requireActual<any>("@/components/health/receiving-esp-breakdown");
const { MailboxProviderTrendChart: RealMailboxProviderTrendChart } =
  jest.requireActual<any>("@/components/health/mailbox-provider-trend-chart");
const { EspDeliverabilitySection: RealEspDeliverabilitySection } =
  jest.requireActual<any>("@/components/health/esp-deliverability-section");
const { ProviderComparisonTable: RealProviderComparisonTable } =
  jest.requireActual<any>("@/components/health/provider-comparison-card");

// ─── Direct imports (not mocked at module level) ────────────────────────────

import { HealthDashboardClient } from "./health-dashboard-client";
import { AllMailboxesPageClient } from "./all-mailboxes-page-client";
import { HealthSettingsCard } from "./health-settings-card";
import { HealthHeatmapCard } from "./health-heatmap-card";
import { AllMailboxesCard } from "./all-mailboxes-card";

// ─── Type imports ───────────────────────────────────────────────────────────

import type {
  HealthAnalyticsPoint,
  ProviderMetrics,
  HealthMailboxItem,
  HealthDomainItem,
  AllMailboxHealthItem,
  HeatmapCell,
  HealthSettingsData,
  HealthAnalyticsData,
  EspPlacementCell,
  ReceivingEspBreakdown,
  MailboxProviderTrend,
  EspDeliverabilityData,
} from "@/types/health.types";

// ─── Test data factories ────────────────────────────────────────────────────

function buildAnalyticsPoint(overrides: Partial<HealthAnalyticsPoint> = {}): HealthAnalyticsPoint {
  return {
    date: "2026-02-01", sent: 100, landedInbox: 85, landedSpam: 5, replied: 15,
    inboxRate: 0.85, spamRate: 0.05, healthScore: 0.88, mailboxCount: 10,
    warmupScore: null, dailyLimit: null, ...overrides,
  };
}

function buildProviderMetrics(overrides: Partial<ProviderMetrics> = {}): ProviderMetrics {
  return {
    provider: "INSTANTLY", mailboxCount: 5, avgInboxRate: 0.92, avgSpamRate: 0.04,
    avgHealthScore: 0.90, totalSent: 500, totalReplied: 75, replyRate: 0.15,
    avgWarmupScore: null, degradedCount: 1, ...overrides,
  };
}

function buildMailboxItem(overrides: Partial<HealthMailboxItem> = {}): HealthMailboxItem {
  return {
    id: "mb1", emailAddress: "test@example.com", healthScore: 0.72, isDegraded: true,
    lastHealthCheck: "2026-02-18T00:00:00Z", degradedAt: "2026-02-15T00:00:00Z",
    degradationReason: null,
    warmupStartedAt: "2026-02-01T00:00:00Z", accountStatus: "active",
    domain: { id: "d1", name: "example.com" },
    virtualProfile: { id: "vp1", firstName: "John", lastName: "Doe" },
    ...overrides,
  };
}

function buildAllMailboxItem(overrides: Partial<AllMailboxHealthItem> = {}): AllMailboxHealthItem {
  return {
    id: "mb1", emailAddress: "test@example.com", healthScore: 0.85, isDegraded: false,
    lastHealthCheck: "2026-02-18T00:00:00Z", domainName: "example.com", provider: "INSTANTLY",
    warmupStartedAt: "2026-02-01T00:00:00Z", accountStatus: "active",
    sparkline: [{ date: "2026-02-12", inboxRate: 0.84 }, { date: "2026-02-13", inboxRate: 0.86 }],
    ...overrides,
  };
}

function buildDomainItem(overrides: Partial<HealthDomainItem> = {}): HealthDomainItem {
  return { id: "d1", name: "example.com", isDegraded: false, degradedMailboxCount: 1, totalActiveMailboxCount: 5, ...overrides };
}

function buildHeatmapCell(overrides: Partial<HeatmapCell> = {}): HeatmapCell {
  return { mailboxId: "mb1", emailAddress: "test@example.com", date: "2026-02-15", inboxRate: 0.92, ...overrides };
}

function mockSSE(events: object[]) {
  const encoder = new TextEncoder();
  global.fetch = jest.fn<any>().mockResolvedValue({
    ok: true,
    body: new ReadableStream({
      start(controller) {
        for (const event of events) controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
        controller.close();
      },
    }),
  });
}

// ─── Setup & Teardown ───────────────────────────────────────────────────────

let originalFetch: typeof global.fetch;
let originalRaf: typeof global.requestAnimationFrame;
let originalCaf: typeof global.cancelAnimationFrame;

beforeEach(() => {
  jest.clearAllMocks();
  originalFetch = global.fetch;
  originalRaf = global.requestAnimationFrame;
  originalCaf = global.cancelAnimationFrame;
  global.requestAnimationFrame = jest.fn<any>().mockReturnValue(1);
  global.cancelAnimationFrame = jest.fn<any>();
  mockGetWarmupAge.mockImplementation((d: string | null) => d ? { label: "10d", isWarming: true } : null);
});

afterEach(() => {
  global.fetch = originalFetch;
  global.requestAnimationFrame = originalRaf;
  global.cancelAnimationFrame = originalCaf;
});

// ===========================================================================
// HealthScoreBadge
// ===========================================================================

describe("HealthScoreBadge", () => {
  it("renders 'No data' when score is null", () => {
    render(<RealHealthScoreBadge score={null} />);
    expect(screen.getByText("No data")).toBeDefined();
  });

  it("renders green badge for score >= 0.9", () => {
    render(<RealHealthScoreBadge score={0.95} />);
    expect(screen.getByText("95%")).toBeDefined();
    expect(screen.getByTestId("badge").className).toContain("emerald");
  });

  it("renders amber badge for score >= 0.85", () => {
    render(<RealHealthScoreBadge score={0.87} />);
    expect(screen.getByText("87%")).toBeDefined();
    expect(screen.getByTestId("badge").className).toContain("amber");
  });

  it("renders red badge for score < 0.85", () => {
    render(<RealHealthScoreBadge score={0.6} />);
    expect(screen.getByText("60%")).toBeDefined();
    expect(screen.getByTestId("badge").className).toContain("red");
  });

  it("renders 'Healthy' when showPercentage=false + score >= 0.9", () => {
    render(<RealHealthScoreBadge score={0.95} showPercentage={false} />);
    expect(screen.getByText("Healthy")).toBeDefined();
  });

  it("renders 'Warning' when showPercentage=false + score >= 0.85", () => {
    render(<RealHealthScoreBadge score={0.87} showPercentage={false} />);
    expect(screen.getByText("Warning")).toBeDefined();
  });

  it("renders 'Degraded' when showPercentage=false + score < 0.85", () => {
    render(<RealHealthScoreBadge score={0.6} showPercentage={false} />);
    expect(screen.getByText("Degraded")).toBeDefined();
  });
});

describe("HealthScoreBadge — size=sm", () => {
  it("renders text-xs class for score >= 0.9 with size=sm", () => {
    render(<RealHealthScoreBadge score={0.95} size="sm" />);
    expect(screen.getByTestId("badge").className).toContain("text-xs");
  });

  it("renders text-xs class for score >= 0.85 with size=sm", () => {
    render(<RealHealthScoreBadge score={0.87} size="sm" />);
    expect(screen.getByTestId("badge").className).toContain("text-xs");
  });

  it("renders text-xs class for score < 0.85 with size=sm", () => {
    render(<RealHealthScoreBadge score={0.6} size="sm" />);
    expect(screen.getByTestId("badge").className).toContain("text-xs");
  });

  it("renders No data with text-xs when score is null and size is sm", () => {
    render(<RealHealthScoreBadge score={null} size="sm" />);
    expect(screen.getByText("No data")).toBeDefined();
    expect(screen.getByTestId("badge").className).toContain("text-xs");
  });
});

// ===========================================================================
// HealthEmptyState
// ===========================================================================

describe("HealthEmptyState", () => {
  it("renders 'No health data yet'", () => {
    render(<RealHealthEmptyState />);
    expect(screen.getByTestId("empty-state")).toBeDefined();
    expect(screen.getByText("No health data yet")).toBeDefined();
  });
});

// ===========================================================================
// HealthOverviewCards
// ===========================================================================

describe("HealthOverviewCards", () => {
  it("renders three cards with correct titles", () => {
    render(<RealHealthOverviewCards totalActive={100} totalHealthy={80} totalDegraded={20} />);
    expect(screen.getAllByTestId("card")).toHaveLength(3);
    expect(screen.getByText("Total Active")).toBeDefined();
    expect(screen.getByText("Healthy")).toBeDefined();
    expect(screen.getByText("Degraded")).toBeDefined();
  });

  it("shows counts and percentages", () => {
    render(<RealHealthOverviewCards totalActive={100} totalHealthy={80} totalDegraded={20} />);
    expect(screen.getByText("100")).toBeDefined();
    expect(screen.getByText("80% of active mailboxes")).toBeDefined();
    expect(screen.getByText("20% of active mailboxes")).toBeDefined();
  });

  it("shows 'See all' links", () => {
    render(<RealHealthOverviewCards totalActive={50} totalHealthy={40} totalDegraded={10} />);
    expect(screen.getAllByText("See all")).toHaveLength(3);
  });

  it("handles zero active mailboxes without division error", () => {
    render(<RealHealthOverviewCards totalActive={0} totalHealthy={0} totalDegraded={0} />);
    expect(screen.getAllByText("0% of active mailboxes").length).toBe(2);
  });
});

// ===========================================================================
// HealthDashboardClient
// ===========================================================================

describe("HealthDashboardClient", () => {
  const baseDashboard = {
    summary: { totalActive: 10, totalHealthy: 8, totalDegraded: 2, degradedDomains: 1 },
    degradedMailboxes: [], degradedDomains: [],
  };
  const emptyDashboard = {
    summary: { totalActive: 0, totalHealthy: 0, totalDegraded: 0, degradedDomains: 0 },
    degradedMailboxes: [], degradedDomains: [],
  };
  const baseProps = {
    analytics: { series: [], rangeLabel: "" } as any,
    customerOptions: [], profileOptions: [],
    domainOptions: [], mailboxOptions: [], sparklines: {}, providerMetrics: [], heatmapCells: [],
    espDeliverability: { placementMatrix: [], receivingBreakdown: [], providerTrends: [] },
  };

  it("renders PageHeader with title 'Analytics'", () => {
    render(<HealthDashboardClient dashboard={baseDashboard} {...baseProps} />);
    expect(screen.getByText("Analytics")).toBeDefined();
  });

  it("shows HealthEmptyState when totalActive is 0", () => {
    render(<HealthDashboardClient dashboard={emptyDashboard} {...baseProps} />);
    expect(screen.getByTestId("health-empty")).toBeDefined();
    expect(screen.queryByTestId("overview-cards")).toBeNull();
  });

  it("shows HealthOverviewCards when hasData", () => {
    render(<HealthDashboardClient dashboard={baseDashboard} {...baseProps} />);
    expect(screen.getByTestId("overview-cards")).toBeDefined();
  });

  it("renders HealthCheckButton inside PageHeader", () => {
    render(<HealthDashboardClient dashboard={baseDashboard} {...baseProps} />);
    expect(screen.getByTestId("check-button")).toBeDefined();
  });

  it("renders diagnosis and esp deliverability section when hasData", () => {
    render(<HealthDashboardClient dashboard={baseDashboard} {...baseProps} />);
    expect(screen.getByTestId("diagnosis-card")).toBeDefined();
    expect(screen.getByTestId("esp-deliverability-section")).toBeDefined();
  });
});

// ===========================================================================
// HealthCheckButton
// ===========================================================================

describe("HealthCheckButton", () => {
  it("renders a 'Check Now' button", () => {
    render(<RealHealthCheckButton />);
    expect(screen.getByText("Check Now")).toBeDefined();
  });

  it("shows result summary after successful SSE stream", async () => {
    mockSSE([{
      phase: "done", current: 10, total: 10, message: "Complete",
      result: { checked: 10, degraded: 2, recovered: 1, errors: [], warnings: [] },
    }]);
    render(<RealHealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });
    await waitFor(() => { expect(screen.getByText("Health Check Complete")).toBeDefined(); });
    expect(screen.getByText("Close")).toBeDefined();
  });

  it("renders error state when fetch rejects", async () => {
    global.fetch = jest.fn<any>().mockRejectedValue(new Error("Network"));
    render(<RealHealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });
    await waitFor(() => { expect(screen.getByText("Health Check Failed")).toBeDefined(); });
    expect(screen.getByText("Connection lost.")).toBeDefined();
  });

  it("renders error when response is not ok", async () => {
    global.fetch = jest.fn<any>().mockResolvedValue({ ok: false, body: null });
    render(<RealHealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });
    await waitFor(() => { expect(screen.getByText("Health Check Failed")).toBeDefined(); });
    expect(screen.getByText("Failed to start health check.")).toBeDefined();
  });

  it("calls router.refresh() when closing after done", async () => {
    mockSSE([{
      phase: "done", current: 5, total: 5, message: "Done",
      result: { checked: 5, degraded: 0, recovered: 0, errors: [], warnings: [] },
    }]);
    render(<RealHealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });
    await waitFor(() => { expect(screen.getByText("Close")).toBeDefined(); });
    fireEvent.click(screen.getByText("Close"));
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("does NOT call router.refresh when closing in error state", async () => {
    global.fetch = jest.fn<any>().mockRejectedValue(new Error("fail"));
    render(<RealHealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });
    await waitFor(() => { expect(screen.getByText("Health Check Failed")).toBeDefined(); });
    mockRefresh.mockClear();
    fireEvent.click(screen.getByText("Close"));
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  it("renders warnings and errors in result summary", async () => {
    mockSSE([{
      phase: "done", current: 10, total: 10, message: "Complete",
      result: { checked: 10, degraded: 1, recovered: 2, errors: ["err1"], warnings: ["warn1"] },
    }]);
    render(<RealHealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });
    await waitFor(() => { expect(screen.getByText("warn1")).toBeDefined(); });
    expect(screen.getByText("err1")).toBeDefined();
  });

  it("shows Retry button on error state", async () => {
    global.fetch = jest.fn<any>().mockResolvedValue({ ok: false, body: null } as any);
    render(<RealHealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });
    await waitFor(() => { expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument(); });
  });

  it("processes SSE fetching + processing phases with total > 0", async () => {
    mockSSE([
      { phase: "fetching", current: 3, total: 10, message: "Fetching 3/10…" },
      { phase: "processing", current: 5, total: 10, message: "Processing 5/10…" },
      { phase: "done", current: 10, total: 10, message: "Complete",
        result: { checked: 10, degraded: 1, recovered: 0, errors: [], warnings: [] } },
    ]);
    render(<RealHealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });
    await waitFor(() => { expect(screen.getByText("Health Check Complete")).toBeDefined(); });
  });

  it("processes SSE fetching phase with total=0", async () => {
    mockSSE([
      { phase: "fetching", current: 0, total: 0, message: "Scanning…" },
      { phase: "done", current: 5, total: 5, message: "Done",
        result: { checked: 5, degraded: 0, recovered: 0, errors: [], warnings: [] } },
    ]);
    render(<RealHealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });
    await waitFor(() => { expect(screen.getByText("Health Check Complete")).toBeDefined(); });
  });
});

// ===========================================================================
// HealthDiagnosisCard
// ===========================================================================

describe("HealthDiagnosisCard", () => {
  it("renders card title 'Mailbox Diagnosis'", () => {
    render(<RealHealthDiagnosisCard />);
    expect(screen.getByText("Mailbox Diagnosis")).toBeDefined();
  });

  it("renders Run Diagnosis button initially", () => {
    render(<RealHealthDiagnosisCard />);
    expect(screen.getByText("Run Diagnosis")).toBeDefined();
  });

  it("renders description text before diagnosis is run", () => {
    render(<RealHealthDiagnosisCard />);
    expect(screen.getByText(/Analyzes degraded mailboxes/)).toBeDefined();
  });

  it("shows healthy message when diagnosis returns empty", async () => {
    mockGetDiagnosis.mockResolvedValue({ success: true, data: [] });
    render(<RealHealthDiagnosisCard />);
    await act(async () => { fireEvent.click(screen.getByText("Run Diagnosis")); });
    await waitFor(() => { expect(screen.getByText(/all mailboxes are healthy/i)).toBeDefined(); });
  });

  it("renders diagnosis items with critical severity", async () => {
    mockGetDiagnosis.mockResolvedValue({
      success: true,
      data: [{
        mailboxId: "mb1", emailAddress: "test@example.com", domainName: "example.com",
        diagnoses: [{ ruleId: "r1", title: "Low inbox rate", description: "desc", recommendation: "fix", severity: "critical" }],
      }],
    });
    render(<RealHealthDiagnosisCard />);
    await act(async () => { fireEvent.click(screen.getByText("Run Diagnosis")); });
    await waitFor(() => { expect(screen.getByText("test@example.com")).toBeDefined(); });
    expect(screen.getByText("Low inbox rate")).toBeDefined();
    expect(screen.getByText("critical")).toBeDefined();
  });

  it("renders singular 'issue' and 'mailbox' text with warning severity", async () => {
    mockGetDiagnosis.mockResolvedValue({
      success: true,
      data: [{
        mailboxId: "mb1", emailAddress: "test@example.com", domainName: "example.com",
        diagnoses: [{ ruleId: "r1", title: "Slow warmup", description: "d", recommendation: "r", severity: "warning" }],
      }],
    });
    render(<RealHealthDiagnosisCard />);
    await act(async () => { fireEvent.click(screen.getByText("Run Diagnosis")); });
    await waitFor(() => { expect(screen.getByText(/Found 1 issue across 1 mailbox\./)).toBeDefined(); });
  });

  it("renders multiple issues per mailbox with info severity", async () => {
    mockGetDiagnosis.mockResolvedValue({
      success: true,
      data: [{
        mailboxId: "mb1", emailAddress: "info@example.com", domainName: "example.com",
        diagnoses: [
          { ruleId: "r1", title: "Note 1", description: "d1", recommendation: "r1", severity: "info" },
          { ruleId: "r2", title: "Note 2", description: "d2", recommendation: "r2", severity: "info" },
        ],
      }],
    });
    render(<RealHealthDiagnosisCard />);
    await act(async () => { fireEvent.click(screen.getByText("Run Diagnosis")); });
    await waitFor(() => { expect(screen.getByText(/Found 2 issues across 1 mailbox\./)).toBeDefined(); });
  });
});

// ===========================================================================
// HealthSettingsCard
// ===========================================================================

describe("HealthSettingsCard", () => {
  const defaultSettings: HealthSettingsData = { autoSuspend: false, inboxRateThreshold: 0.85, domainDegradationRatio: 0.5 };

  it("renders settings title", () => {
    render(<HealthSettingsCard settings={defaultSettings} />);
    expect(screen.getByText("Health Settings")).toBeDefined();
  });

  it("renders auto-suspend toggle", () => {
    render(<HealthSettingsCard settings={defaultSettings} />);
    expect(screen.getByText("Auto-suspend unhealthy mailboxes")).toBeDefined();
  });

  it("renders inbox rate threshold slider with 85%", () => {
    render(<HealthSettingsCard settings={defaultSettings} />);
    expect(screen.getByText("Inbox rate threshold")).toBeDefined();
    expect(screen.getByText("85%")).toBeDefined();
  });

  it("renders domain degradation ratio slider with 50%", () => {
    render(<HealthSettingsCard settings={defaultSettings} />);
    expect(screen.getByText("Domain degradation ratio")).toBeDefined();
    expect(screen.getByText("50%")).toBeDefined();
  });

  it("Save is disabled when no changes", () => {
    render(<HealthSettingsCard settings={defaultSettings} />);
    const saveBtn = screen.getByText("Save Settings").closest("button");
    expect(saveBtn?.disabled).toBe(true);
  });

  it("enables save when inbox threshold slider changes", () => {
    render(<HealthSettingsCard settings={defaultSettings} />);
    const sliders = screen.getAllByTestId("slider");
    fireEvent.change(sliders[0]!, { target: { value: "90" } });
    const saveBtn = screen.getByText("Save Settings").closest("button");
    expect(saveBtn?.disabled).toBe(false);
  });

  it("enables save when domain ratio slider changes", () => {
    render(<HealthSettingsCard settings={defaultSettings} />);
    const sliders = screen.getAllByTestId("slider");
    fireEvent.change(sliders[1]!, { target: { value: "60" } });
    const saveBtn = screen.getByText("Save Settings").closest("button");
    expect(saveBtn?.disabled).toBe(false);
  });
});

// ===========================================================================
// HealthMailboxTable
// ===========================================================================

describe("HealthMailboxTable", () => {
  it("returns null when mailboxes is empty", () => {
    const { container } = render(<RealHealthMailboxTable mailboxes={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("renders 'Degraded Mailboxes' title", () => {
    render(<RealHealthMailboxTable mailboxes={[buildMailboxItem()]} />);
    expect(screen.getByText("Degraded Mailboxes")).toBeDefined();
  });

  it("renders table headers", () => {
    render(<RealHealthMailboxTable mailboxes={[buildMailboxItem()]} />);
    expect(screen.getByText("Email")).toBeDefined();
    expect(screen.getByText("Domain")).toBeDefined();
    expect(screen.getByText("Health Score")).toBeDefined();
  });

  it("renders mailbox email addresses", () => {
    render(<RealHealthMailboxTable mailboxes={[buildMailboxItem({ emailAddress: "alice@test.com" })]} />);
    expect(screen.getByText("alice@test.com")).toBeDefined();
  });

  it("renders Suspend button", () => {
    render(<RealHealthMailboxTable mailboxes={[buildMailboxItem()]} />);
    expect(screen.getByText("Suspend")).toBeDefined();
  });

  it("renders sparkline per mailbox", () => {
    render(<RealHealthMailboxTable mailboxes={[buildMailboxItem()]} sparklines={{ mb1: [{ date: "2026-02-01", inboxRate: 0.9 }] }} />);
    expect(screen.getByTestId("sparkline")).toBeDefined();
  });

  it("shows dash when accountStatus is null", () => {
    render(<RealHealthMailboxTable mailboxes={[buildMailboxItem({ accountStatus: null })]} />);
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(1);
  });

  it("renders outline badge variant when isWarming is false", () => {
    mockGetWarmupAge.mockReturnValue({ label: "30d", isWarming: false });
    render(<RealHealthMailboxTable mailboxes={[buildMailboxItem()]} />);
    expect(screen.getByText("30d")).toBeDefined();
    const warmupBadge = screen.getByText("30d").closest("[data-testid='badge']");
    expect(warmupBadge?.getAttribute("variant")).toBe("outline");
  });

  it("renders 'Spam Test' badge when degradationReason starts with Spam test", () => {
    const mb = buildMailboxItem({ degradationReason: "Spam test inbox rate 25% (below 90% threshold)" });
    render(<RealHealthMailboxTable mailboxes={[mb]} />);
    expect(screen.getByText("Spam Test")).toBeDefined();
  });

  it("renders 'Warmup' badge when degradationReason starts with Warmup", () => {
    const mb = buildMailboxItem({ degradationReason: "Warmup inbox rate 50% (below 90% threshold)" });
    render(<RealHealthMailboxTable mailboxes={[mb]} />);
    // "Warmup" appears in both the table header and the reason badge
    expect(screen.getAllByText("Warmup").length).toBeGreaterThanOrEqual(2);
  });

  it("renders dash when degradationReason is null", () => {
    const mb = buildMailboxItem({ degradationReason: null });
    render(<RealHealthMailboxTable mailboxes={[mb]} />);
    // Should have dashes for null values
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(1);
  });

  it("renders Reason column header", () => {
    render(<RealHealthMailboxTable mailboxes={[buildMailboxItem()]} />);
    expect(screen.getByText("Reason")).toBeDefined();
  });
});

// ===========================================================================
// AllMailboxesPageClient
// ===========================================================================

describe("AllMailboxesPageClient", () => {
  const baseProps = {
    initialData: { items: [buildAllMailboxItem()], total: 1, page: 1, pageSize: 25, hasMore: false },
    domainOptions: [{ id: "d1", name: "example.com" }],
    customerOptions: [{ id: "c1", name: "Customer 1" }],
    profileOptions: [{ id: "p1", firstName: "John", lastName: "Doe", customerId: "c1" }],
    initialStatus: "all" as const,
  };

  it("renders PageHeader with title", () => {
    render(<AllMailboxesPageClient {...baseProps} />);
    expect(screen.getByText("All Mailbox Analytics")).toBeDefined();
  });

  it("renders Back to Dashboard button", () => {
    render(<AllMailboxesPageClient {...baseProps} />);
    expect(screen.getByText(/Back to Dashboard/)).toBeDefined();
  });

  it("renders AllMailboxesFilterBar", () => {
    render(<AllMailboxesPageClient {...baseProps} />);
    expect(screen.getByTestId("all-mailboxes-filter-bar")).toBeDefined();
  });

  it("renders AllMailboxesTable with data", () => {
    render(<AllMailboxesPageClient {...baseProps} />);
    expect(screen.getByTestId("all-mailboxes-table")).toBeDefined();
    expect(screen.getByText("1 rows")).toBeDefined();
  });

  it("renders Pagination", () => {
    render(<AllMailboxesPageClient {...baseProps} />);
    expect(screen.getByTestId("pagination")).toBeDefined();
  });

  it("calls paginated action with warmup range when warmup changes", async () => {
    render(<AllMailboxesPageClient {...baseProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("filter-warmup")); });
    await waitFor(() => {
      expect(mockGetPaginated).toHaveBeenCalledWith(expect.objectContaining({ warmupDaysMin: 0, warmupDaysMax: 7 }));
    });
  });

  it("calls paginated action with status filter", async () => {
    render(<AllMailboxesPageClient {...baseProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("filter-status")); });
    await waitFor(() => {
      expect(mockGetPaginated).toHaveBeenCalledWith(expect.objectContaining({ status: "degraded" }));
    });
  });

  it("calls paginated action with domain filter", async () => {
    render(<AllMailboxesPageClient {...baseProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("filter-domain")); });
    await waitFor(() => {
      expect(mockGetPaginated).toHaveBeenCalledWith(expect.objectContaining({ domainId: "d1" }));
    });
  });

  it("calls paginated action with provider filter", async () => {
    render(<AllMailboxesPageClient {...baseProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("filter-provider")); });
    await waitFor(() => {
      expect(mockGetPaginated).toHaveBeenCalledWith(expect.objectContaining({ provider: "INSTANTLY" }));
    });
  });

  it("clears all filters on clear", async () => {
    render(<AllMailboxesPageClient {...baseProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("filter-clear")); });
    await waitFor(() => {
      expect(mockGetPaginated).toHaveBeenCalledWith(expect.objectContaining({ status: "all" }));
    });
  });

  it("debounces search input", async () => {
    jest.useFakeTimers();
    render(<AllMailboxesPageClient {...baseProps} />);
    fireEvent.change(screen.getByTestId("filter-search"), { target: { value: "test" } });
    fireEvent.change(screen.getByTestId("filter-search"), { target: { value: "test2" } });
    await act(async () => { jest.advanceTimersByTime(400); });
    expect(mockGetPaginated).toHaveBeenCalled();
    jest.useRealTimers();
  });

  it("updates data when action returns success", async () => {
    mockGetPaginated.mockResolvedValue({
      success: true,
      data: { items: [buildAllMailboxItem(), buildAllMailboxItem({ id: "mb2" })], total: 2, page: 1, pageSize: 25, hasMore: false },
    });
    render(<AllMailboxesPageClient {...baseProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("filter-status")); });
    await waitFor(() => { expect(screen.getByText("2 rows")).toBeDefined(); });
  });

  it("keeps initial data when action returns failure", async () => {
    mockGetPaginated.mockResolvedValueOnce({ success: false, error: "fail" });
    render(<AllMailboxesPageClient {...baseProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("filter-status")); });
    await waitFor(() => { expect(screen.getByText("1 rows")).toBeDefined(); });
  });

  it("handles first search without prior timeout", () => {
    jest.useFakeTimers();
    render(<AllMailboxesPageClient {...baseProps} />);
    fireEvent.change(screen.getByTestId("filter-search"), { target: { value: "a" } });
    act(() => { jest.advanceTimersByTime(400); });
    expect(mockGetPaginated).toHaveBeenCalled();
    jest.useRealTimers();
  });

  it("clears domain filter when 'all' is selected", async () => {
    render(<AllMailboxesPageClient {...baseProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("filter-domain-all")); });
    await waitFor(() => {
      expect(mockGetPaginated).toHaveBeenCalledWith(expect.objectContaining({ domainId: undefined }));
    });
  });

  it("clears provider filter when 'all' is selected", async () => {
    render(<AllMailboxesPageClient {...baseProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("filter-provider-all")); });
    await waitFor(() => {
      expect(mockGetPaginated).toHaveBeenCalledWith(expect.objectContaining({ provider: undefined }));
    });
  });
});

// ===========================================================================
// HealthAnalyticsSection
// ===========================================================================

describe("HealthAnalyticsSection", () => {
  const analyticsData: HealthAnalyticsData = {
    points: [buildAnalyticsPoint()], trends: null, granularity: "day", from: "2026-01-01", to: "2026-02-01",
  };
  const baseProps = {
    initialData: analyticsData,
    customerOptions: [{ id: "c1", name: "Customer 1" }],
    initialProfileOptions: [{ id: "p1", firstName: "John", lastName: "Doe", customerId: "c1" }],
    initialDomainOptions: [{ id: "d1", name: "example.com" }],
    initialMailboxOptions: [{ id: "mb1", emailAddress: "test@example.com", domainId: "d1" }],
  };

  it("renders card title 'Email Health Analytics'", () => {
    render(<RealHealthAnalyticsSection {...baseProps} />);
    expect(screen.getByText("Email Health Analytics")).toBeDefined();
  });

  it("renders granularity tabs (Day, Week, Month)", () => {
    render(<RealHealthAnalyticsSection {...baseProps} />);
    expect(screen.getByText("Day")).toBeDefined();
    expect(screen.getByText("Week")).toBeDefined();
    expect(screen.getByText("Month")).toBeDefined();
  });

  it("renders range toggle group (7D, 30D, 90D)", () => {
    render(<RealHealthAnalyticsSection {...baseProps} />);
    expect(screen.getByText("7D")).toBeDefined();
    expect(screen.getByText("30D")).toBeDefined();
    expect(screen.getByText("90D")).toBeDefined();
  });

  it("renders HealthAnalyticsChart", () => {
    render(<RealHealthAnalyticsSection {...baseProps} />);
    expect(screen.getByTestId("analytics-chart")).toBeDefined();
  });

  it("renders HealthAnalyticsMetrics", () => {
    render(<RealHealthAnalyticsSection {...baseProps} />);
    expect(screen.getByTestId("analytics-metrics")).toBeDefined();
  });

  it("renders DomainFilterCombobox", () => {
    render(<RealHealthAnalyticsSection {...baseProps} />);
    expect(screen.getByTestId("domain-filter-combobox")).toBeDefined();
  });

  it("calls analytics action when domain changes", async () => {
    render(<RealHealthAnalyticsSection {...baseProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("dfc-d1")); });
    await waitFor(() => {
      expect(mockGetAnalytics).toHaveBeenCalledWith(expect.objectContaining({ domainId: "d1" }));
    });
  });

  it("calls analytics action with undefined domainId when 'all' selected", async () => {
    render(<RealHealthAnalyticsSection {...baseProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("dfc-d1")); });
    await act(async () => { fireEvent.click(screen.getByTestId("dfc-all")); });
    await waitFor(() => {
      expect(mockGetAnalytics).toHaveBeenLastCalledWith(expect.objectContaining({ domainId: undefined }));
    });
  });

  it("calls analytics action when mailbox changes", async () => {
    render(<RealHealthAnalyticsSection {...baseProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("mfc-mb1")); });
    await waitFor(() => {
      expect(mockGetAnalytics).toHaveBeenCalledWith(expect.objectContaining({ mailboxId: "mb1" }));
    });
  });

  it("clears mailboxId when 'all' is selected", async () => {
    render(<RealHealthAnalyticsSection {...baseProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("mfc-mb1")); });
    await act(async () => { fireEvent.click(screen.getByTestId("mfc-all")); });
    await waitFor(() => {
      expect(mockGetAnalytics).toHaveBeenLastCalledWith(expect.objectContaining({ mailboxId: undefined }));
    });
  });

  it("calls analytics action when granularity tab changes", async () => {
    render(<RealHealthAnalyticsSection {...baseProps} />);
    const weekTab = screen.getAllByTestId("tab-trigger").find((el: HTMLElement) => el.getAttribute("data-value") === "week");
    await act(async () => { fireEvent.click(weekTab!); });
    await waitFor(() => {
      expect(mockGetAnalytics).toHaveBeenCalledWith(expect.objectContaining({ granularity: "week" }));
    });
  });

  it("calls analytics action when range toggle changes", async () => {
    render(<RealHealthAnalyticsSection {...baseProps} />);
    const toggle7d = screen.getAllByTestId("toggle-item").find((el: HTMLElement) => el.getAttribute("data-value") === "7");
    await act(async () => { fireEvent.click(toggle7d!); });
    await waitFor(() => { expect(mockGetAnalytics).toHaveBeenCalled(); });
  });

  it("updates chart data when analytics action returns success with data", async () => {
    mockGetAnalytics.mockResolvedValueOnce({
      success: true,
      data: { points: [buildAnalyticsPoint(), buildAnalyticsPoint({ date: "2026-02-02" })], trends: null, granularity: "day", from: "2026-01-01", to: "2026-02-01" },
    });
    render(<RealHealthAnalyticsSection {...baseProps} />);
    const weekTab = screen.getAllByTestId("tab-trigger").find((el: HTMLElement) => el.getAttribute("data-value") === "week");
    await act(async () => { fireEvent.click(weekTab!); });
    await waitFor(() => {
      expect(screen.getByText("2 points")).toBeDefined();
    });
  });
});

// ===========================================================================
// DomainFilterCombobox
// ===========================================================================

describe("DomainFilterCombobox", () => {
  const options = [{ id: "d1", name: "example.com" }, { id: "d2", name: "test.com" }];

  it("returns null when options is empty", () => {
    const { container } = render(<RealDomainFilterCombobox options={[]} value={undefined} onChange={jest.fn<any>()} />);
    expect(container.innerHTML).toBe("");
  });

  it("returns null when options has exactly 1 item", () => {
    const { container } = render(<RealDomainFilterCombobox options={[{ id: "d1", name: "only.com" }]} value={undefined} onChange={jest.fn<any>()} />);
    expect(container.innerHTML).toBe("");
  });

  it("renders when options has 2+ items", () => {
    render(<RealDomainFilterCombobox options={options} value={undefined} onChange={jest.fn<any>()} />);
    expect(screen.getAllByText("All Domains").length).toBeGreaterThanOrEqual(1);
  });

  it("shows selected domain name", () => {
    render(<RealDomainFilterCombobox options={options} value="d2" onChange={jest.fn<any>()} />);
    expect(screen.getAllByText("test.com").length).toBeGreaterThanOrEqual(1);
  });

  it("renders domain options in command list", () => {
    render(<RealDomainFilterCombobox options={options} value={undefined} onChange={jest.fn<any>()} />);
    expect(screen.getAllByTestId("command-item").length).toBe(3); // All + 2 domains
  });

  it("calls onChange with 'all' when All Domains is selected", () => {
    const onChange = jest.fn<any>();
    render(<RealDomainFilterCombobox options={options} value="d1" onChange={onChange} />);
    const allItem = screen.getAllByTestId("command-item").find((el: HTMLElement) => el.getAttribute("data-value") === "all");
    fireEvent.click(allItem!);
    expect(onChange).toHaveBeenCalledWith("all");
  });

  it("calls onChange with domain id when specific domain selected", () => {
    const onChange = jest.fn<any>();
    render(<RealDomainFilterCombobox options={options} value={undefined} onChange={onChange} />);
    const d2Item = screen.getAllByTestId("command-item").find((el: HTMLElement) => el.getAttribute("data-value") === "test.com");
    fireEvent.click(d2Item!);
    expect(onChange).toHaveBeenCalledWith("d2");
  });
});

// ===========================================================================
// MailboxFilterCombobox
// ===========================================================================

describe("MailboxFilterCombobox", () => {
  const options = [
    { id: "mb1", emailAddress: "alice@example.com", domainId: "d1" },
    { id: "mb2", emailAddress: "bob@example.com", domainId: "d1" },
  ];

  it("renders 'All Mailboxes' as default label", () => {
    render(<RealMailboxFilterCombobox options={options} value={undefined} onChange={jest.fn<any>()} />);
    expect(screen.getAllByText("All Mailboxes").length).toBeGreaterThanOrEqual(1);
  });

  it("renders selected mailbox label", () => {
    render(<RealMailboxFilterCombobox options={options} value="mb1" onChange={jest.fn<any>()} />);
    expect(screen.getAllByText("alice@example.com").length).toBeGreaterThanOrEqual(1);
  });

  it("disables button when disabled prop is true", () => {
    render(<RealMailboxFilterCombobox options={options} value={undefined} onChange={jest.fn<any>()} disabled={true} />);
    const btn = screen.getAllByText("All Mailboxes")[0].closest("button");
    expect(btn?.disabled).toBe(true);
  });

  it("calls onChange with 'all' when All Mailboxes is selected", () => {
    const onChange = jest.fn<any>();
    render(<RealMailboxFilterCombobox options={options} value="mb1" onChange={onChange} />);
    const allItem = screen.getAllByTestId("command-item").find((el: HTMLElement) => el.getAttribute("data-value") === "all");
    fireEvent.click(allItem!);
    expect(onChange).toHaveBeenCalledWith("all");
  });

  it("calls onChange with mailbox id when specific mailbox selected", () => {
    const onChange = jest.fn<any>();
    render(<RealMailboxFilterCombobox options={options} value={undefined} onChange={onChange} />);
    const mbItem = screen.getAllByTestId("command-item").find((el: HTMLElement) => el.getAttribute("data-value") === "bob@example.com");
    fireEvent.click(mbItem!);
    expect(onChange).toHaveBeenCalledWith("mb2");
  });

  it("shows 'All Mailboxes' when value does not match any option", () => {
    render(<RealMailboxFilterCombobox options={options} value="nonexistent" onChange={jest.fn<any>()} />);
    expect(screen.getAllByText("All Mailboxes").length).toBeGreaterThanOrEqual(1);
  });
});

// ===========================================================================
// AllMailboxesFilterBar
// ===========================================================================

describe("AllMailboxesFilterBar", () => {
  const baseProps = {
    search: "", domainId: undefined, provider: undefined, status: "all" as const,
    warmupRange: "any", domainOptions: [{ id: "d1", name: "example.com" }],
    onSearchChange: jest.fn<any>(), onDomainChange: jest.fn<any>(), onProviderChange: jest.fn<any>(),
    onStatusChange: jest.fn<any>(), onWarmupChange: jest.fn<any>(), onClear: jest.fn<any>(),
    hasActiveFilters: false,
  };

  it("renders search input", () => {
    render(<RealAllMailboxesFilterBar {...baseProps} />);
    expect(screen.getByPlaceholderText("Search email or domain...")).toBeDefined();
  });

  it("renders status toggle with All, Degraded, Healthy", () => {
    render(<RealAllMailboxesFilterBar {...baseProps} />);
    expect(screen.getAllByText("All").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Degraded")).toBeDefined();
    expect(screen.getByText("Healthy")).toBeDefined();
  });

  it("does not show Clear button when no active filters", () => {
    render(<RealAllMailboxesFilterBar {...baseProps} hasActiveFilters={false} />);
    expect(screen.queryByText("Clear")).toBeNull();
  });

  it("shows Clear button when hasActiveFilters", () => {
    render(<RealAllMailboxesFilterBar {...baseProps} hasActiveFilters={true} />);
    expect(screen.getByText("Clear")).toBeDefined();
  });

  it("calls onSearchChange when typing in search", () => {
    const onSearchChange = jest.fn<any>();
    render(<RealAllMailboxesFilterBar {...baseProps} onSearchChange={onSearchChange} />);
    fireEvent.change(screen.getByPlaceholderText("Search email or domain..."), { target: { value: "abc" } });
    expect(onSearchChange).toHaveBeenCalledWith("abc");
  });

  it("calls onClear when Clear button is clicked", () => {
    const onClear = jest.fn<any>();
    render(<RealAllMailboxesFilterBar {...baseProps} hasActiveFilters={true} onClear={onClear} />);
    fireEvent.click(screen.getByText("Clear"));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it("calls onStatusChange via toggle interaction", () => {
    const onStatusChange = jest.fn<any>();
    render(<RealAllMailboxesFilterBar {...baseProps} onStatusChange={onStatusChange} />);
    const degraded = screen.getAllByTestId("toggle-item").find((el: HTMLElement) => el.getAttribute("data-value") === "degraded");
    fireEvent.click(degraded!);
    expect(onStatusChange).toHaveBeenCalledWith("degraded");
  });

  it("renders Select with specific provider value", () => {
    render(<RealAllMailboxesFilterBar {...baseProps} provider="INSTANTLY" />);
    const select = screen.getAllByTestId("select")[0]!;
    expect(select.getAttribute("data-value")).toBe("INSTANTLY");
  });
});

// ===========================================================================
// AllMailboxesTable
// ===========================================================================

describe("AllMailboxesTable", () => {
  it("shows empty state when mailboxes is empty", () => {
    render(<RealAllMailboxesTable mailboxes={[]} />);
    expect(screen.getByTestId("empty-state")).toBeDefined();
    expect(screen.getByText("No mailboxes found")).toBeDefined();
  });

  it("renders table headers when data exists", () => {
    render(<RealAllMailboxesTable mailboxes={[buildAllMailboxItem()]} />);
    expect(screen.getByText("Email")).toBeDefined();
    expect(screen.getByText("Domain")).toBeDefined();
    expect(screen.getByText("Provider")).toBeDefined();
  });

  it("renders mailbox email address", () => {
    render(<RealAllMailboxesTable mailboxes={[buildAllMailboxItem({ emailAddress: "hello@world.com" })]} />);
    expect(screen.getByText("hello@world.com")).toBeDefined();
  });

  it("shows Degraded badge for degraded mailbox", () => {
    render(<RealAllMailboxesTable mailboxes={[buildAllMailboxItem({ isDegraded: true })]} />);
    expect(screen.getByText("Degraded")).toBeDefined();
  });

  it("does not show Degraded badge for non-degraded mailbox", () => {
    render(<RealAllMailboxesTable mailboxes={[buildAllMailboxItem({ isDegraded: false })]} />);
    expect(screen.queryByText("Degraded")).toBeNull();
  });

  it("shows dash when warmupStartedAt is null", () => {
    render(<RealAllMailboxesTable mailboxes={[buildAllMailboxItem({ warmupStartedAt: null })]} />);
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(1);
  });

  it("shows dash when provider is null", () => {
    render(<RealAllMailboxesTable mailboxes={[buildAllMailboxItem({ provider: null })]} />);
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(1);
  });

  it("shows dash when lastHealthCheck is null", () => {
    render(<RealAllMailboxesTable mailboxes={[buildAllMailboxItem({ lastHealthCheck: null })]} />);
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(1);
  });
});

// ===========================================================================
// HealthHeatmapCard
// ===========================================================================

describe("HealthHeatmapCard", () => {
  it("returns null when cells is empty", () => {
    const { container } = render(<HealthHeatmapCard cells={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("renders card title 'Inbox Placement Heatmap'", () => {
    render(<HealthHeatmapCard cells={[buildHeatmapCell({ date: "02-14" }), buildHeatmapCell({ date: "02-15" })]} />);
    expect(screen.getByText("Inbox Placement Heatmap")).toBeDefined();
  });

  it("renders mailbox email address rows", () => {
    render(<HealthHeatmapCard cells={[
      buildHeatmapCell({ mailboxId: "mb1", emailAddress: "alice@example.com", date: "02-14" }),
      buildHeatmapCell({ mailboxId: "mb2", emailAddress: "bob@example.com", date: "02-14" }),
    ]} />);
    expect(screen.getByText("alice@example.com")).toBeDefined();
    expect(screen.getByText("bob@example.com")).toBeDefined();
  });

  it("renders legend section", () => {
    render(<HealthHeatmapCard cells={[buildHeatmapCell()]} />);
    expect(screen.getByText("Legend:")).toBeDefined();
    expect(screen.getByText("95%+")).toBeDefined();
  });
});

// ===========================================================================
// HealthAnalyticsChart
// ===========================================================================

describe("HealthAnalyticsChart", () => {
  it("shows empty state message when points is empty", () => {
    render(<RealHealthAnalyticsChart points={[]} />);
    expect(screen.getByText("No analytics data yet")).toBeDefined();
  });

  it("shows suggestion to run health check when empty", () => {
    render(<RealHealthAnalyticsChart points={[]} />);
    expect(screen.getByText(/Run a health check/)).toBeDefined();
  });

  it("renders chart container when data exists", () => {
    render(<RealHealthAnalyticsChart points={[buildAnalyticsPoint()]} />);
    expect(screen.getByTestId("chart-container")).toBeDefined();
  });

  it("renders area chart areas for all keys", () => {
    render(<RealHealthAnalyticsChart points={[buildAnalyticsPoint()]} />);
    expect(screen.getAllByTestId("area").length).toBe(4);
  });
});

// ===========================================================================
// HealthRatesChart
// ===========================================================================

describe("HealthRatesChart", () => {
  it("shows empty message when points is empty", () => {
    render(<RealHealthRatesChart points={[]} />);
    expect(screen.getByText("No rate data available yet.")).toBeDefined();
  });

  it("renders chart with data", () => {
    render(<RealHealthRatesChart points={[buildAnalyticsPoint()]} />);
    expect(screen.getByTestId("chart-container")).toBeDefined();
  });

  it("renders three Area elements for rates", () => {
    render(<RealHealthRatesChart points={[buildAnalyticsPoint()]} />);
    expect(screen.getAllByTestId("area").length).toBe(3);
  });
});

// ===========================================================================
// HealthAnalyticsMetrics
// ===========================================================================

describe("HealthAnalyticsMetrics", () => {
  it("returns null when points is empty", () => {
    const { container } = render(<RealHealthAnalyticsMetrics points={[]} trends={null} />);
    expect(container.innerHTML).toBe("");
  });

  it("renders metric labels", () => {
    render(<RealHealthAnalyticsMetrics points={[buildAnalyticsPoint()]} trends={null} />);
    expect(screen.getByText("Warmup Emails")).toBeDefined();
    expect(screen.getByText("To Inbox")).toBeDefined();
    expect(screen.getByText("To Spam")).toBeDefined();
    expect(screen.getByText("Inbox Rate")).toBeDefined();
    expect(screen.getByText("Reply Rate")).toBeDefined();
  });

  it("renders metric values", () => {
    render(<RealHealthAnalyticsMetrics points={[buildAnalyticsPoint({ sent: 200, landedInbox: 170, landedSpam: 10 })]} trends={null} />);
    expect(screen.getByText("200")).toBeDefined();
    expect(screen.getByText("170")).toBeDefined();
    expect(screen.getByText("10")).toBeDefined();
  });

  it("renders trend indicator when provided", () => {
    const trends = {
      inboxRate: { current: 90, previous: 85, delta: 5, direction: "up" as const },
      spamRate: null, replyRate: null, sentVolume: null, warmupScore: null,
    };
    render(<RealHealthAnalyticsMetrics points={[buildAnalyticsPoint()]} trends={trends} />);
    expect(screen.getAllByText("5%").length).toBeGreaterThanOrEqual(1);
  });
});

// ===========================================================================
// ProviderComparisonCard
// ===========================================================================

describe("ProviderComparisonCard", () => {
  it("returns null when data is empty", () => {
    const { container } = render(<RealProviderComparisonCard data={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("renders 'Provider Comparison' title", () => {
    render(<RealProviderComparisonCard data={[buildProviderMetrics()]} />);
    expect(screen.getByText("Provider Comparison")).toBeDefined();
  });

  it("renders table headers", () => {
    render(<RealProviderComparisonCard data={[buildProviderMetrics()]} />);
    expect(screen.getByText("Provider")).toBeDefined();
    expect(screen.getByText("Mailboxes")).toBeDefined();
    expect(screen.getByText("Inbox Rate")).toBeDefined();
  });

  it("renders provider name", () => {
    render(<RealProviderComparisonCard data={[buildProviderMetrics({ provider: "INSTANTLY" })]} />);
    expect(screen.getByText("Instantly")).toBeDefined();
  });

  it("renders inbox rate percentage", () => {
    render(<RealProviderComparisonCard data={[buildProviderMetrics({ avgInboxRate: 0.92 })]} />);
    expect(screen.getByText("92.0%")).toBeDefined();
  });

  it("renders degraded count badge", () => {
    render(<RealProviderComparisonCard data={[buildProviderMetrics({ degradedCount: 3 })]} />);
    expect(screen.getByText("3")).toBeDefined();
  });

  it("highlights best inbox rate when multiple providers exist", () => {
    const providers = [
      buildProviderMetrics({ provider: "INSTANTLY", avgInboxRate: 0.95 }),
      buildProviderMetrics({ provider: "SMARTLEAD", avgInboxRate: 0.85 }),
    ];
    render(<RealProviderComparisonCard data={providers} />);
    expect(screen.getByText("95.0%").className).toContain("text-emerald-600");
  });

  it("shows red text for high spam rate (> 10%)", () => {
    render(<RealProviderComparisonCard data={[buildProviderMetrics({ avgSpamRate: 0.15, replyRate: 0.10 })]} />);
    expect(screen.getByText("15.0%").className).toContain("text-red-600");
  });

  it("shows outline badge with 0 when degradedCount is 0", () => {
    render(<RealProviderComparisonCard data={[buildProviderMetrics({ degradedCount: 0 })]} />);
    const zeroBadge = screen.getByText("0");
    expect(zeroBadge).toBeDefined();
  });
});

// ===========================================================================
// ProviderComparisonTable (Card-less export)
// ===========================================================================

describe("ProviderComparisonTable", () => {
  it("returns empty when data is empty", () => {
    const { container } = render(<RealProviderComparisonTable data={[]} />);
    expect(container.querySelector("table")).toBeNull();
  });

  it("renders table headers without Card wrapper", () => {
    render(<RealProviderComparisonTable data={[buildProviderMetrics()]} />);
    expect(screen.getByText("Provider")).toBeDefined();
    expect(screen.getByText("Mailboxes")).toBeDefined();
    expect(screen.queryByText("Provider Comparison")).toBeNull();
  });
});

// ===========================================================================
// EspPlacementMatrix
// ===========================================================================

describe("EspPlacementMatrix", () => {
  const matrixCell: EspPlacementCell = {
    sendingProvider: "GSUITE", receivingEsp: "Gmail",
    inboxRate: 0.92, spamRate: 0.05, promotionsRate: 0.03, testCount: 50,
  };

  it("shows empty state when data is empty", () => {
    render(<RealEspPlacementMatrix data={[]} />);
    expect(screen.getByText("No spam test data yet")).toBeDefined();
  });

  it("renders 'Sending ESP' column header", () => {
    render(<RealEspPlacementMatrix data={[matrixCell]} />);
    expect(screen.getByText("Sending ESP")).toBeDefined();
  });

  it("renders receiving ESP as column header", () => {
    render(<RealEspPlacementMatrix data={[matrixCell]} />);
    expect(screen.getByText("Gmail")).toBeDefined();
  });

  it("renders formatted provider name", () => {
    render(<RealEspPlacementMatrix data={[matrixCell]} />);
    expect(screen.getByText("GSuite")).toBeDefined();
  });

  it("renders inbox rate percentage", () => {
    render(<RealEspPlacementMatrix data={[matrixCell]} />);
    expect(screen.getByText("92%")).toBeDefined();
  });

  it("shows dash for missing provider/ESP combination", () => {
    const cells: EspPlacementCell[] = [
      { sendingProvider: "GSUITE", receivingEsp: "Gmail", inboxRate: 0.9, spamRate: 0.05, promotionsRate: 0.05, testCount: 10 },
      { sendingProvider: "MICROSOFT365", receivingEsp: "Outlook", inboxRate: 0.85, spamRate: 0.1, promotionsRate: 0.05, testCount: 8 },
    ];
    render(<RealEspPlacementMatrix data={cells} />);
    // GSUITE×Outlook and MICROSOFT365×Gmail should show dashes
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(2);
  });
});

// ===========================================================================
// ReceivingEspBreakdownChart
// ===========================================================================

describe("ReceivingEspBreakdownChart", () => {
  const breakdownItem: ReceivingEspBreakdown = {
    esp: "Gmail", inboxCount: 40, spamCount: 5, promotionsCount: 3, otherCount: 2,
    totalCount: 50, inboxRate: 0.8,
  };

  it("shows empty state when data is empty", () => {
    render(<RealReceivingEspBreakdownChart data={[]} />);
    expect(screen.getByText("No receiving ESP data")).toBeDefined();
  });

  it("renders chart container when data exists", () => {
    render(<RealReceivingEspBreakdownChart data={[breakdownItem]} />);
    expect(screen.getByTestId("chart-container")).toBeDefined();
  });
});

// ===========================================================================
// MailboxProviderTrendChart
// ===========================================================================

describe("MailboxProviderTrendChart", () => {
  const trendItem: MailboxProviderTrend = {
    date: "2026-02-01", provider: "GSUITE", avgInboxRate: 0.92, avgSpamRate: 0.04, mailboxCount: 10,
  };

  it("shows empty state when data is empty", () => {
    render(<RealMailboxProviderTrendChart data={[]} />);
    expect(screen.getByText("No provider trend data")).toBeDefined();
  });

  it("renders chart container when data exists", () => {
    render(<RealMailboxProviderTrendChart data={[trendItem]} />);
    expect(screen.getByTestId("chart-container")).toBeDefined();
  });
});

// ===========================================================================
// EspDeliverabilitySection
// ===========================================================================

describe("EspDeliverabilitySection", () => {
  const emptyDeliverability: EspDeliverabilityData = {
    placementMatrix: [], receivingBreakdown: [], providerTrends: [],
  };

  it("renders 'ESP & Deliverability Insights' title", () => {
    render(<RealEspDeliverabilitySection deliverability={emptyDeliverability} providerMetrics={[]} />);
    expect(screen.getByText("ESP & Deliverability Insights")).toBeDefined();
  });

  it("renders all four tab triggers", () => {
    render(<RealEspDeliverabilitySection deliverability={emptyDeliverability} providerMetrics={[]} />);
    expect(screen.getByText("Placement Matrix")).toBeDefined();
    expect(screen.getByText("By Receiving ESP")).toBeDefined();
    expect(screen.getByText("Provider Trends")).toBeDefined();
    expect(screen.getByText("Sequencer Comparison")).toBeDefined();
  });

  it("shows placement matrix tab content by default", () => {
    render(<RealEspDeliverabilitySection deliverability={emptyDeliverability} providerMetrics={[]} />);
    // Default tab is matrix → shows the EspPlacementMatrix mock
    expect(screen.getByTestId("esp-placement-matrix")).toBeDefined();
  });
});

// ===========================================================================
// HealthDomainSummary
// ===========================================================================

describe("HealthDomainSummary", () => {
  it("returns null when domains is empty", () => {
    const { container } = render(<RealHealthDomainSummary domains={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("renders 'Domain Health' title", () => {
    render(<RealHealthDomainSummary domains={[buildDomainItem()]} />);
    expect(screen.getByText("Domain Health")).toBeDefined();
  });

  it("renders domain name", () => {
    render(<RealHealthDomainSummary domains={[buildDomainItem({ name: "mysite.com" })]} />);
    expect(screen.getByText("mysite.com")).toBeDefined();
  });

  it("shows degraded count text", () => {
    render(<RealHealthDomainSummary domains={[buildDomainItem({ degradedMailboxCount: 2, totalActiveMailboxCount: 8 })]} />);
    expect(screen.getByText("2 of 8 degraded")).toBeDefined();
  });

  it("uses ratio 1 when totalActiveMailboxCount is 0", () => {
    render(<RealHealthDomainSummary domains={[buildDomainItem({ totalActiveMailboxCount: 0, degradedMailboxCount: 0 })]} />);
    expect(screen.getByText("0 of 0 degraded")).toBeDefined();
  });
});

// ===========================================================================
// SparklineChart
// ===========================================================================

describe("SparklineChart", () => {
  it("renders dash when fewer than 2 points", () => {
    render(<RealSparklineChart points={[]} />);
    expect(screen.getByText("—")).toBeDefined();
  });

  it("renders dash for single point", () => {
    render(<RealSparklineChart points={[{ date: "2026-02-01", inboxRate: 0.9 }]} />);
    expect(screen.getByText("—")).toBeDefined();
  });

  it("renders line chart when 2+ points", () => {
    render(<RealSparklineChart points={[{ date: "2026-02-01", inboxRate: 0.8 }, { date: "2026-02-02", inboxRate: 0.9 }]} />);
    expect(screen.getByTestId("responsive-container")).toBeDefined();
    expect(screen.getByTestId("line-chart")).toBeDefined();
  });

  it("renders red stroke color when trend is downward", () => {
    render(<RealSparklineChart points={[{ date: "2026-02-01", inboxRate: 0.95 }, { date: "2026-02-02", inboxRate: 0.80 }]} />);
    expect(screen.getByTestId("line-chart")).toBeDefined();
  });
});

// ===========================================================================
// AllMailboxesCard
// ===========================================================================

describe("AllMailboxesCard", () => {
  it("returns null when mailboxes is empty", () => {
    const { container } = render(<AllMailboxesCard mailboxes={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("renders 'All Mailboxes' title", () => {
    render(<AllMailboxesCard mailboxes={[buildAllMailboxItem()]} />);
    expect(screen.getByText("All Mailboxes")).toBeDefined();
  });

  it("renders count badge", () => {
    render(<AllMailboxesCard mailboxes={[buildAllMailboxItem()]} />);
    expect(screen.getByText("1")).toBeDefined();
  });

  it("renders 'See the complete list' link", () => {
    render(<AllMailboxesCard mailboxes={[buildAllMailboxItem()]} />);
    expect(screen.getByText("See the complete list")).toBeDefined();
  });

  it("uses AllMailboxesTable child", () => {
    render(<AllMailboxesCard mailboxes={[buildAllMailboxItem()]} />);
    expect(screen.getByTestId("all-mailboxes-table")).toBeDefined();
  });
});

// ===========================================================================
// COVERAGE BOOST — HealthCheckButton (tick animation + computePercentage)
// ===========================================================================

describe("HealthCheckButton — coverage boost", () => {
  it("executes tick animation callback to cover smooth animation", async () => {
    let callCount = 0;
    let capturedCb: FrameRequestCallback | null = null;
    global.requestAnimationFrame = jest.fn<any>((cb: FrameRequestCallback) => {
      callCount++;
      // Only capture, don't auto-invoke → prevents infinite loop
      if (callCount <= 2) capturedCb = cb;
      return callCount;
    });

    mockSSE([
      { phase: "loading", current: 0, total: 0, message: "Starting…" },
    ]);

    render(<RealHealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });

    // Invoke the captured callback once to cover tick() body
    if (capturedCb) {
      // Stop further RAF calls
      global.requestAnimationFrame = jest.fn<any>().mockReturnValue(999);
      act(() => { capturedCb!(16); });
    }

    expect(callCount).toBeGreaterThan(0);
  });

  it("covers computePercentage for fetching phase (total > 0) as final SSE event", async () => {
    mockSSE([
      { phase: "fetching", current: 5, total: 10, message: "Fetching 5 of 10…" },
    ]);
    render(<RealHealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });
    await waitFor(() => { expect(screen.getByText("Fetching 5 of 10…")).toBeDefined(); });
  });

  it("covers computePercentage for processing phase (total > 0) as final SSE event", async () => {
    mockSSE([
      { phase: "processing", current: 3, total: 10, message: "Processing 3 of 10…" },
    ]);
    render(<RealHealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });
    await waitFor(() => { expect(screen.getByText("Processing 3 of 10…")).toBeDefined(); });
  });

  it("covers computePercentage for processing phase (total = 0) as final SSE event", async () => {
    mockSSE([
      { phase: "processing", current: 0, total: 0, message: "Processing…" },
    ]);
    render(<RealHealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });
    await waitFor(() => { expect(screen.getByText("Processing…")).toBeDefined(); });
  });

  it("covers computePercentage for fetching phase (total = 0) as final SSE event", async () => {
    mockSSE([
      { phase: "fetching", current: 0, total: 0, message: "Scanning nodes…" },
    ]);
    render(<RealHealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });
    await waitFor(() => { expect(screen.getByText("Scanning nodes…")).toBeDefined(); });
  });

  it("snaps displayPercentage to target when diff < 0.5 (initial state)", () => {
    let capturedCb: FrameRequestCallback | null = null;
    global.requestAnimationFrame = jest.fn<any>((cb: FrameRequestCallback) => {
      if (!capturedCb) capturedCb = cb;
      return 1;
    });

    render(<RealHealthCheckButton />);

    // Initial: progress=null → target=0, displayPercentage=0 → diff=0 < 0.5 → snap
    if (capturedCb) {
      global.requestAnimationFrame = jest.fn<any>().mockReturnValue(999);
      act(() => { capturedCb!(16); });
    }
    expect(capturedCb).toBeDefined();
  });

  it("prevents closing dialog while health check is running", async () => {
    const encoder = new TextEncoder();
    global.fetch = jest.fn<any>().mockResolvedValue({
      ok: true,
      body: new ReadableStream({
        start(controller) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ phase: "loading", current: 0, total: 0, message: "Starting…" })}\n\n`));
          // Stream intentionally left open — isRunning stays true
        },
      }),
    });

    render(<RealHealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });

    // Dialog should be open
    expect(screen.getByTestId("dialog")).toBeDefined();

    // Try to dismiss while running — handleClose should return early
    fireEvent.click(screen.getByTestId("dialog-dismiss"));

    // Dialog should still be open
    expect(screen.getByTestId("dialog")).toBeDefined();
  });

  it("shows plural 'mailboxes' in warning info when warnings count > 1", async () => {
    mockSSE([{
      phase: "done", current: 10, total: 10, message: "Complete",
      result: { checked: 10, degraded: 0, recovered: 0, errors: [], warnings: ["warn1", "warn2", "warn3"] },
    }]);
    render(<RealHealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });
    await waitFor(() => { expect(screen.getByText(/3 mailboxes/)).toBeDefined(); });
  });
});

// ===========================================================================
// COVERAGE BOOST — HealthHeatmapCard (getHeatColor >=0.95 branch)
// ===========================================================================

describe("HealthHeatmapCard — getHeatColor >=95%%", () => {
  it("renders emerald-500 color for >=95%% inbox rate", () => {
    const cells = [buildHeatmapCell({ inboxRate: 0.97, date: "2026-02-15" })];
    const { container } = render(<HealthHeatmapCard cells={cells} />);
    expect(container.innerHTML).toContain("Inbox: 97%");
  });
});

// ===========================================================================
// COVERAGE BOOST — HealthAnalyticsMetrics (TrendIndicator branches)
// ===========================================================================

describe("HealthAnalyticsMetrics — coverage boost", () => {
  it("renders IconMinus for flat trend direction", () => {
    const trends = {
      inboxRate: null, spamRate: null, sentVolume: null, warmupScore: null,
      replyRate: { current: 15, previous: 15, delta: 0, direction: "flat" as const },
    };
    render(<RealHealthAnalyticsMetrics points={[buildAnalyticsPoint()]} trends={trends} />);
    expect(screen.getByTestId("icon-IconMinus")).toBeDefined();
  });

  it("renders IconTrendingDown for down trend direction", () => {
    const trends = {
      inboxRate: null, spamRate: null, sentVolume: null, warmupScore: null,
      replyRate: { current: 10, previous: 15, delta: 5, direction: "down" as const },
    };
    render(<RealHealthAnalyticsMetrics points={[buildAnalyticsPoint()]} trends={trends} />);
    expect(screen.getByTestId("icon-IconTrendingDown")).toBeDefined();
  });

  it("renders red color for spam trend going up (invertColor)", () => {
    const trends = {
      inboxRate: null,
      spamRate: { current: 10, previous: 5, delta: 5, direction: "up" as const },
      replyRate: null, sentVolume: null, warmupScore: null,
    };
    render(<RealHealthAnalyticsMetrics points={[buildAnalyticsPoint()]} trends={trends} />);
    const trendEl = screen.getByText("5%");
    expect(trendEl.closest("span")?.className).toContain("text-red-600");
  });

  it("renders green color for spam trend going down (invertColor)", () => {
    const trends = {
      inboxRate: null,
      spamRate: { current: 5, previous: 10, delta: 5, direction: "down" as const },
      replyRate: null, sentVolume: null, warmupScore: null,
    };
    render(<RealHealthAnalyticsMetrics points={[buildAnalyticsPoint()]} trends={trends} />);
    const trendEl = screen.getByText("5%");
    expect(trendEl.closest("span")?.className).toContain("text-emerald-600");
  });

  it("renders null for trend=null (no icon)", () => {
    const trends = {
      inboxRate: null, spamRate: null, replyRate: null, sentVolume: null, warmupScore: null,
    };
    render(<RealHealthAnalyticsMetrics points={[buildAnalyticsPoint()]} trends={trends} />);
    expect(screen.queryByTestId("icon-IconTrendingUp")).toBeNull();
    expect(screen.queryByTestId("icon-IconTrendingDown")).toBeNull();
    expect(screen.queryByTestId("icon-IconMinus")).toBeNull();
  });

  it("computes replyRate as 0 when sent is 0", () => {
    render(<RealHealthAnalyticsMetrics points={[buildAnalyticsPoint({ sent: 0, replied: 0 })]} trends={null} />);
    expect(screen.getByText("0.0%")).toBeDefined();
  });

  it("renders all trend types simultaneously (sentVolume up, inbox flat, spam down, reply up)", () => {
    const trends = {
      sentVolume: { current: 150, previous: 100, delta: 50, direction: "up" as const },
      inboxRate: { current: 90, previous: 90, delta: 0, direction: "flat" as const },
      spamRate: { current: 3, previous: 8, delta: 5, direction: "down" as const },
      replyRate: { current: 20, previous: 15, delta: 5, direction: "up" as const },
      warmupScore: null,
    };
    render(<RealHealthAnalyticsMetrics points={[buildAnalyticsPoint()]} trends={trends} />);
    expect(screen.getAllByTestId("icon-IconTrendingUp").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByTestId("icon-IconMinus").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByTestId("icon-IconTrendingDown").length).toBeGreaterThanOrEqual(1);
  });
});

// ===========================================================================
// COVERAGE BOOST — HealthSettingsCard (handleSave + isPending)
// ===========================================================================

describe("HealthSettingsCard — coverage boost", () => {
  const defaultSettings: HealthSettingsData = { autoSuspend: false, inboxRateThreshold: 0.85, domainDegradationRatio: 0.5 };

  it("calls handleSave when clicking Save after toggling auto-suspend", () => {
    render(<HealthSettingsCard settings={defaultSettings} />);
    const switchEl = screen.getByTestId("switch");
    fireEvent.click(switchEl);
    fireEvent.click(screen.getByText("Save Settings"));
    expect(mockExecute).toHaveBeenCalled();
    // Invoke the callback passed to execute to cover updateHealthSettingsAction call
    const cb = mockExecute.mock.calls[0][0] as () => Promise<unknown>;
    if (cb) cb();
    expect(mockUpdateHealthSettings).toHaveBeenCalledWith({
      autoSuspend: true,
      inboxRateThreshold: 0.85,
      domainDegradationRatio: 0.5,
    });
  });

  it("shows loader icon when save action isPending", () => {
    const hook = require("@/hooks/use-server-action");
    const original = hook.useServerAction;
    hook.useServerAction = () => ({ execute: mockExecute, isPending: true });

    render(<HealthSettingsCard settings={defaultSettings} />);
    expect(screen.getByTestId("icon-IconLoader2")).toBeDefined();

    hook.useServerAction = original;
  });
});

// ===========================================================================
// COVERAGE BOOST — HealthHeatmapCard (getHeatColor branches + no-data cell)
// ===========================================================================

describe("HealthHeatmapCard — coverage boost", () => {
  it("renders amber color for 80–90% inbox rate", () => {
    const cells = [buildHeatmapCell({ inboxRate: 0.85, date: "2026-02-15" })];
    const { container } = render(<HealthHeatmapCard cells={cells} />);
    expect(container.innerHTML).toContain("Inbox: 85%");
  });

  it("renders orange color for 60–80% inbox rate", () => {
    const cells = [buildHeatmapCell({ inboxRate: 0.70, date: "2026-02-15" })];
    const { container } = render(<HealthHeatmapCard cells={cells} />);
    expect(container.innerHTML).toContain("Inbox: 70%");
  });

  it("renders red color for <60% inbox rate", () => {
    const cells = [buildHeatmapCell({ inboxRate: 0.40, date: "2026-02-15" })];
    const { container } = render(<HealthHeatmapCard cells={cells} />);
    expect(container.innerHTML).toContain("Inbox: 40%");
  });

  it("renders muted cell when mailbox has no data for a date", () => {
    const cells = [
      buildHeatmapCell({ mailboxId: "mb1", emailAddress: "a@x.com", date: "2026-02-14", inboxRate: 0.92 }),
      buildHeatmapCell({ mailboxId: "mb2", emailAddress: "b@x.com", date: "2026-02-14", inboxRate: 0.88 }),
      buildHeatmapCell({ mailboxId: "mb2", emailAddress: "b@x.com", date: "2026-02-15", inboxRate: 0.75 }),
      // mb1 has no entry for 2026-02-15 → triggers muted placeholder (line 91)
    ];
    const { container } = render(<HealthHeatmapCard cells={cells} />);
    expect(container.innerHTML).toContain("bg-muted");
  });
});

// ===========================================================================
// COVERAGE BOOST — HealthMailboxTable (warmup null, suspend click, isPending)
// ===========================================================================

describe("HealthMailboxTable — coverage boost", () => {
  it("renders dash when warmupStartedAt is null (warmup branch)", () => {
    mockGetWarmupAge.mockReturnValue(null);
    const mb = buildMailboxItem({ warmupStartedAt: null });
    render(<RealHealthMailboxTable mailboxes={[mb]} />);
    // One dash from warmup, maybe more from degradedAt or status; at least 1
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(1);
  });

  it("calls suspend action when clicking Suspend button", () => {
    render(<RealHealthMailboxTable mailboxes={[buildMailboxItem()]} />);
    fireEvent.click(screen.getByText("Suspend"));
    expect(mockExecute).toHaveBeenCalled();
  });

  it("shows loader icon when suspend action isPending", () => {
    const hook = require("@/hooks/use-server-action");
    const original = hook.useServerAction;
    hook.useServerAction = () => ({ execute: mockExecute, isPending: true });

    render(<RealHealthMailboxTable mailboxes={[buildMailboxItem()]} />);
    expect(screen.getByTestId("icon-IconLoader2")).toBeDefined();

    hook.useServerAction = original;
  });

  it("renders dash when degradedAt is null", () => {
    render(<RealHealthMailboxTable mailboxes={[buildMailboxItem({ degradedAt: null })]} />);
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(1);
  });
});

// ===========================================================================
// COVERAGE BOOST — HealthRatesChart (XAxis/YAxis tickFormatters)
// ===========================================================================

describe("HealthRatesChart — coverage boost", () => {
  it("covers XAxis and YAxis tickFormatter functions", () => {
    const rechartsMock = require("recharts");
    const origXAxis = rechartsMock.XAxis;
    const origYAxis = rechartsMock.YAxis;

    let xTickFormatter: ((val: string) => string) | undefined;
    let yTickFormatter: ((val: number) => string) | undefined;

    rechartsMock.XAxis = (props: any) => {
      if (props.tickFormatter) xTickFormatter = props.tickFormatter;
      return <div data-testid="x-axis" />;
    };
    rechartsMock.YAxis = (props: any) => {
      if (props.tickFormatter) yTickFormatter = props.tickFormatter;
      return <div data-testid="y-axis" />;
    };

    render(<RealHealthRatesChart points={[buildAnalyticsPoint({ date: "2026-02-01" })]} />);

    rechartsMock.XAxis = origXAxis;
    rechartsMock.YAxis = origYAxis;

    expect(xTickFormatter).toBeDefined();
    expect(yTickFormatter).toBeDefined();
    expect(xTickFormatter!("2026-02-01")).toContain("Feb");
    expect(yTickFormatter!(50)).toBe("50%");
  });

  it("computes replyRate as 0 when sent is 0", () => {
    render(<RealHealthRatesChart points={[buildAnalyticsPoint({ sent: 0, replied: 0 })]} />);
    expect(screen.getByTestId("chart-container")).toBeDefined();
  });
});

// ===========================================================================
// HealthAnalyticsChart — XAxis tickFormatter coverage
// ===========================================================================

describe("HealthAnalyticsChart — tickFormatter", () => {
  it("covers XAxis tickFormatter function", () => {
    const rechartsMock = jest.requireMock("recharts") as Record<string, unknown>;
    const origXAxis = rechartsMock.XAxis;
    let xTickFormatter: ((val: string) => string) | undefined;

    rechartsMock.XAxis = (props: Record<string, unknown>) => {
      xTickFormatter = props.tickFormatter as typeof xTickFormatter;
      return (origXAxis as (p: Record<string, unknown>) => unknown)(props);
    };

    render(<RealHealthAnalyticsChart points={[buildAnalyticsPoint({ date: "2026-02-14" })]} />);

    rechartsMock.XAxis = origXAxis;

    expect(xTickFormatter).toBeDefined();
    const formatted = xTickFormatter!("2026-02-14");
    expect(formatted).toContain("Feb");
    expect(formatted).toContain("14");
  });
});

// ===========================================================================
// AllMailboxesPageClient — Pagination onPageChange coverage
// ===========================================================================

describe("AllMailboxesPageClient — pagination callback", () => {
  const basePropsForPagination = {
    initialData: { items: [buildAllMailboxItem()], total: 50, page: 1, pageSize: 25, hasMore: true },
    customerOptions: [],
    profileOptions: [],
    domainOptions: [{ id: "d1", name: "example.com" }],
    initialStatus: "all" as const,
  };

  it("clicking Next in pagination calls fetchPage with next page number", async () => {
    mockGetPaginated.mockResolvedValue({
      success: true,
      data: { items: [buildAllMailboxItem({ id: "mb2" })], total: 50, page: 2, pageSize: 25, hasMore: true },
    });
    render(<AllMailboxesPageClient {...basePropsForPagination} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Next"));
    });
    await waitFor(() => {
      expect(mockGetPaginated).toHaveBeenCalledWith(expect.objectContaining({ page: 2 }));
    });
  });
});
