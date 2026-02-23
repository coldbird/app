import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";

// ─── Navigation Mocks ───────────────────────────────────────────────────────

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn<any>(), refresh: jest.fn<any>(), replace: jest.fn<any>() }),
  useSearchParams: () => new URLSearchParams(),
}));

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));

// ─── shadcn/ui Mocks ────────────────────────────────────────────────────────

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
  Dialog: ({ children, open }: any) => open ? <div data-testid="dialog">{children}</div> : null,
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
  Tabs: ({ children, value }: any) => <div data-testid="tabs" data-value={value}>{children}</div>,
  TabsList: ({ children }: any) => <div data-testid="tabs-list">{children}</div>,
  TabsTrigger: ({ children, value }: any) => <button data-testid="tab-trigger" data-value={value}>{children}</button>,
  TabsContent: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/toggle-group", () => ({
  ToggleGroup: ({ children, value }: any) => (
    <div data-testid="toggle-group" data-value={value}>{children}</div>
  ),
  ToggleGroupItem: ({ children, value }: any) => <button data-testid="toggle-item" data-value={value}>{children}</button>,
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

// ─── Icon Mocks ─────────────────────────────────────────────────────────────

jest.mock("@tabler/icons-react", () => ({
  IconMailCheck: () => <svg />,
  IconMailOff: () => <svg />,
  IconMail: () => <svg />,
  IconArrowRight: () => <svg />,
  IconArrowLeft: () => <svg />,
  IconHeartRateMonitor: () => <svg />,
  IconRefresh: () => <svg />,
  IconCircleCheck: () => <svg />,
  IconAlertTriangle: () => <svg />,
  IconAlertCircle: () => <svg />,
  IconInfoCircle: () => <svg />,
  IconStethoscope: () => <svg />,
  IconLoader2: () => <svg data-testid="icon-loader" />,
  IconChevronDown: () => <svg />,
  IconSearch: () => <svg />,
  IconX: () => <svg />,
  IconCheck: () => <svg />,
  IconSelector: () => <svg />,
  IconLayoutGrid: () => <svg />,
  IconScale: () => <svg />,
  IconWorld: () => <svg />,
  IconMailbox: () => <svg />,
  IconSettings: () => <svg />,
  IconPlayerPause: () => <svg />,
  IconFlame: () => <svg />,
  IconCircleFilled: () => <svg />,
  IconChartAreaLine: () => <svg data-testid="icon-chart" />,
  IconInbox: () => <svg />,
  IconPercentage: () => <svg />,
  IconMessageReply: () => <svg />,
  IconTrendingUp: () => <svg data-testid="icon-trending-up" />,
  IconTrendingDown: () => <svg data-testid="icon-trending-down" />,
  IconMinus: () => <svg data-testid="icon-minus" />,
  IconPlugConnected: () => <svg />,
}));

// ─── Shared Components Mock ─────────────────────────────────────────────────

jest.mock("@/components/shared", () => ({
  PageHeader: ({ children, title, description }: any) => (
    <div data-testid="page-header"><h1>{title}</h1><p>{description}</p>{children}</div>
  ),
  EmptyState: ({ title, description, icon }: any) => (
    <div data-testid="empty-state"><p>{title}</p>{description && <p>{description}</p>}{icon}</div>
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

// ─── Util Mocks ─────────────────────────────────────────────────────────────

jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

jest.mock("@/lib/format", () => ({
  formatRelativeDate: () => "2 days ago",
  getWarmupAge: (d: string | null) => d ? { label: "10d", isWarming: true } : null,
}));

jest.mock("@/lib/ui-constants", () => ({
  formatSequencerType: (t: string) => t.charAt(0) + t.slice(1).toLowerCase(),
}));

// ─── Action Mocks ───────────────────────────────────────────────────────────

const mockGetDiagnosisAction = jest.fn<any>();
jest.mock("@/actions/health.actions", () => ({
  getDiagnosisAction: (...args: unknown[]) => mockGetDiagnosisAction(...args),
  getHealthAnalyticsAction: jest.fn<any>().mockResolvedValue({ success: true, data: null }),
  getMailboxOptionsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
  customerSuspendMailboxAction: jest.fn<any>().mockResolvedValue({ success: true }),
  updateHealthSettingsAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));

const mockGetMailboxesHealthPaginatedAction = jest.fn<any>().mockResolvedValue({
  success: true,
  data: { items: [], total: 0, page: 1, pageSize: 25, hasMore: false },
});
jest.mock("@/actions/health-views.actions", () => ({
  getMailboxesHealthPaginatedAction: (...args: unknown[]) => mockGetMailboxesHealthPaginatedAction(...args),
}));

// ─── Server Action Hook Mock ────────────────────────────────────────────────

const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({
    execute: mockExecute,
    isPending: false,
  }),
}));

// ─── Mock child components where needed ─────────────────────────────────────

jest.mock("@/components/health/health-score-badge", () => ({
  HealthScoreBadge: ({ score }: any) => <span data-testid="health-score-badge">{score !== null && score !== undefined ? `${Math.round(score * 100)}%` : "—"}</span>,
}));

jest.mock("@/components/health/sparkline-chart", () => ({
  SparklineChart: ({ points }: any) => <span data-testid="sparkline">{points?.length ?? 0} pts</span>,
}));

jest.mock("@/components/health/all-mailboxes-table", () => ({
  AllMailboxesTable: ({ mailboxes }: any) => (
    <div data-testid="all-mailboxes-table">{mailboxes.length} rows</div>
  ),
}));

jest.mock("@/components/health/all-mailboxes-filter-bar", () => ({
  AllMailboxesFilterBar: (props: any) => (
    <div data-testid="all-mailboxes-filter-bar">
      <input data-testid="filter-search" value={props.search} onChange={(e: any) => props.onSearchChange(e.target.value)} />
      <button data-testid="filter-clear" onClick={props.onClear}>Clear</button>
    </div>
  ),
}));

jest.mock("@/components/health/health-analytics-chart", () => ({
  HealthAnalyticsChart: ({ points }: any) => <div data-testid="analytics-chart">{points.length} points</div>,
}));

jest.mock("@/components/health/health-analytics-metrics", () => ({
  HealthAnalyticsMetrics: () => <div data-testid="analytics-metrics" />,
}));

jest.mock("@/components/health/domain-filter-combobox", () => ({
  DomainFilterCombobox: ({ options }: any) => (
    <div data-testid="domain-filter-combobox">{options?.length ?? 0} domains</div>
  ),
}));

jest.mock("@/components/health/mailbox-filter-combobox", () => ({
  MailboxFilterCombobox: ({ options }: any) => (
    <div data-testid="mailbox-filter-combobox">{options?.length ?? 0} mailboxes</div>
  ),
}));

jest.mock("sonner", () => ({
  toast: { error: jest.fn<any>(), success: jest.fn<any>() },
}));

// ─── Test Data ──────────────────────────────────────────────────────────────

import type {
  HealthAnalyticsPoint,
  ProviderMetrics,
  HealthMailboxItem,
  HealthDomainItem,
  AllMailboxHealthItem,
  HeatmapCell,
  HealthSettingsData,
  HealthAnalyticsData,
} from "@/types/health.types";

function buildAnalyticsPoint(overrides: Partial<HealthAnalyticsPoint> = {}): HealthAnalyticsPoint {
  return {
    date: "2026-02-01",
    sent: 100,
    landedInbox: 85,
    landedSpam: 5,
    replied: 15,
    inboxRate: 0.85,
    spamRate: 0.05,
    healthScore: 0.88,
    mailboxCount: 10,
    warmupScore: null,
    dailyLimit: null,
    ...overrides,
  };
}

function buildProviderMetrics(overrides: Partial<ProviderMetrics> = {}): ProviderMetrics {
  return {
    provider: "INSTANTLY",
    mailboxCount: 5,
    avgInboxRate: 0.92,
    avgSpamRate: 0.04,
    avgHealthScore: 0.90,
    totalSent: 500,
    totalReplied: 75,
    replyRate: 0.15,
    avgWarmupScore: null,
    degradedCount: 1,
    ...overrides,
  };
}

function buildMailboxItem(overrides: Partial<HealthMailboxItem> = {}): HealthMailboxItem {
  return {
    id: "mb1",
    emailAddress: "test@example.com",
    healthScore: 0.72,
    isDegraded: true,
    lastHealthCheck: "2026-02-18T00:00:00Z",
    degradedAt: "2026-02-15T00:00:00Z",
    warmupStartedAt: "2026-02-01T00:00:00Z",
    accountStatus: "active",
    domain: { id: "d1", name: "example.com" },
    virtualProfile: { id: "vp1", firstName: "John", lastName: "Doe" },
    ...overrides,
  };
}

function buildAllMailboxItem(overrides: Partial<AllMailboxHealthItem> = {}): AllMailboxHealthItem {
  return {
    id: "mb1",
    emailAddress: "test@example.com",
    healthScore: 0.85,
    isDegraded: false,
    lastHealthCheck: "2026-02-18T00:00:00Z",
    domainName: "example.com",
    provider: "INSTANTLY",
    warmupStartedAt: "2026-02-01T00:00:00Z",
    accountStatus: "active",
    sparkline: [
      { date: "2026-02-12", inboxRate: 0.84 },
      { date: "2026-02-13", inboxRate: 0.86 },
    ],
    ...overrides,
  };
}

function buildDomainItem(overrides: Partial<HealthDomainItem> = {}): HealthDomainItem {
  return {
    id: "d1",
    name: "example.com",
    isDegraded: false,
    degradedMailboxCount: 1,
    totalActiveMailboxCount: 5,
    ...overrides,
  };
}

function buildHeatmapCell(overrides: Partial<HeatmapCell> = {}): HeatmapCell {
  return {
    mailboxId: "mb1",
    emailAddress: "test@example.com",
    date: "2026-02-15",
    inboxRate: 0.92,
    ...overrides,
  };
}

// ─── beforeEach ─────────────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
});

// ===========================================================================
// 1. AllMailboxesPageClient
// ===========================================================================

describe("AllMailboxesPageClient", () => {
  const loadComponent = () =>
    require("./all-mailboxes-page-client").AllMailboxesPageClient as React.FC<any>;

  const baseProps = {
    initialData: {
      items: [buildAllMailboxItem()],
      total: 1,
      page: 1,
      pageSize: 25,
      hasMore: false,
    },
    domainOptions: [{ id: "d1", name: "example.com" }],
    initialStatus: "all" as const,
  };

  it("renders PageHeader with title", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.getByText("All Mailbox Analytics")).toBeDefined();
  });

  it("renders Back to Dashboard button", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.getByText(/Back to Dashboard/)).toBeDefined();
  });

  it("renders AllMailboxesFilterBar", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.getByTestId("all-mailboxes-filter-bar")).toBeDefined();
  });

  it("renders AllMailboxesTable with data", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.getByTestId("all-mailboxes-table")).toBeDefined();
    expect(screen.getByText("1 rows")).toBeDefined();
  });

  it("renders Pagination", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.getByTestId("pagination")).toBeDefined();
  });
});

// ===========================================================================
// 2. HealthDiagnosisCard
// ===========================================================================

describe("HealthDiagnosisCard", () => {
  const loadComponent = () =>
    require("./health-diagnosis-card").HealthDiagnosisCard as React.FC;

  it("renders card title 'Mailbox Diagnosis'", () => {
    const Comp = loadComponent();
    render(<Comp />);
    expect(screen.getByText("Mailbox Diagnosis")).toBeDefined();
  });

  it("renders Run Diagnosis button initially", () => {
    const Comp = loadComponent();
    render(<Comp />);
    expect(screen.getByText("Run Diagnosis")).toBeDefined();
  });

  it("renders description text before diagnosis is run", () => {
    const Comp = loadComponent();
    render(<Comp />);
    expect(screen.getByText(/Analyzes degraded mailboxes/)).toBeDefined();
  });
});

// ===========================================================================
// 3. AllMailboxesFilterBar (real, not mocked here)
// ===========================================================================

describe("AllMailboxesFilterBar", () => {
  const { AllMailboxesFilterBar: RealFilterBar } =
    jest.requireActual<any>("@/components/health/all-mailboxes-filter-bar");

  const baseProps = {
    search: "",
    domainId: undefined,
    provider: undefined,
    status: "all" as const,
    warmupRange: "any",
    domainOptions: [{ id: "d1", name: "example.com" }],
    onSearchChange: jest.fn<any>(),
    onDomainChange: jest.fn<any>(),
    onProviderChange: jest.fn<any>(),
    onStatusChange: jest.fn<any>(),
    onWarmupChange: jest.fn<any>(),
    onClear: jest.fn<any>(),
    hasActiveFilters: false,
  };

  it("renders search input", () => {
    render(<RealFilterBar {...baseProps} />);
    expect(screen.getByPlaceholderText("Search email or domain...")).toBeDefined();
  });

  it("renders status toggle group with All, Degraded, Healthy", () => {
    render(<RealFilterBar {...baseProps} />);
    expect(screen.getByText("All")).toBeDefined();
    expect(screen.getByText("Degraded")).toBeDefined();
    expect(screen.getByText("Healthy")).toBeDefined();
  });

  it("does not show Clear button when no active filters", () => {
    render(<RealFilterBar {...baseProps} hasActiveFilters={false} />);
    expect(screen.queryByText("Clear")).toBeNull();
  });

  it("shows Clear button when hasActiveFilters", () => {
    render(<RealFilterBar {...baseProps} hasActiveFilters={true} />);
    expect(screen.getByText("Clear")).toBeDefined();
  });

  it("calls onSearchChange when typing in search", () => {
    const onSearchChange = jest.fn<any>();
    render(<RealFilterBar {...baseProps} onSearchChange={onSearchChange} />);
    fireEvent.change(screen.getByPlaceholderText("Search email or domain..."), { target: { value: "abc" } });
    expect(onSearchChange).toHaveBeenCalledWith("abc");
  });

  it("calls onClear when Clear button is clicked", () => {
    const onClear = jest.fn<any>();
    render(<RealFilterBar {...baseProps} hasActiveFilters={true} onClear={onClear} />);
    fireEvent.click(screen.getByText("Clear"));
    expect(onClear).toHaveBeenCalledTimes(1);
  });
});

// ===========================================================================
// 4. HealthSettingsCard
// ===========================================================================

describe("HealthSettingsCard", () => {
  const loadComponent = () =>
    require("./health-settings-card").HealthSettingsCard as React.FC<any>;

  const defaultSettings: HealthSettingsData = {
    autoSuspend: false,
    inboxRateThreshold: 0.85,
    domainDegradationRatio: 0.5,
  };

  it("renders settings title", () => {
    const Comp = loadComponent();
    render(<Comp settings={defaultSettings} />);
    expect(screen.getByText("Health Settings")).toBeDefined();
  });

  it("renders auto-suspend toggle", () => {
    const Comp = loadComponent();
    render(<Comp settings={defaultSettings} />);
    expect(screen.getByText("Auto-suspend unhealthy mailboxes")).toBeDefined();
  });

  it("renders inbox rate threshold slider", () => {
    const Comp = loadComponent();
    render(<Comp settings={defaultSettings} />);
    expect(screen.getByText("Inbox rate threshold")).toBeDefined();
    expect(screen.getByText("85%")).toBeDefined();
  });

  it("renders domain degradation ratio slider", () => {
    const Comp = loadComponent();
    render(<Comp settings={defaultSettings} />);
    expect(screen.getByText("Domain degradation ratio")).toBeDefined();
    expect(screen.getByText("50%")).toBeDefined();
  });

  it("renders Save Settings button", () => {
    const Comp = loadComponent();
    render(<Comp settings={defaultSettings} />);
    expect(screen.getByText("Save Settings")).toBeDefined();
  });

  it("Save is disabled when no changes", () => {
    const Comp = loadComponent();
    render(<Comp settings={defaultSettings} />);
    const saveBtn = screen.getByText("Save Settings").closest("button");
    expect(saveBtn?.disabled).toBe(true);
  });
});

// ===========================================================================
// 5. HealthAnalyticsSection
// ===========================================================================

describe("HealthAnalyticsSection", () => {
  const loadComponent = () =>
    require("./health-analytics-section").HealthAnalyticsSection as React.FC<any>;

  const analyticsData: HealthAnalyticsData = {
    points: [buildAnalyticsPoint()],
    trends: null,
    granularity: "day",
    from: "2026-01-01",
    to: "2026-02-01",
  };

  const baseProps = {
    initialData: analyticsData,
    domainOptions: [{ id: "d1", name: "example.com" }],
    initialMailboxOptions: [{ id: "mb1", emailAddress: "test@example.com", domainId: "d1" }],
  };

  it("renders card title 'Email Health Analytics'", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.getByText("Email Health Analytics")).toBeDefined();
  });

  it("renders granularity tabs (Day, Week, Month)", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.getByText("Day")).toBeDefined();
    expect(screen.getByText("Week")).toBeDefined();
    expect(screen.getByText("Month")).toBeDefined();
  });

  it("renders range toggle group (7D, 30D, 90D)", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.getByText("7D")).toBeDefined();
    expect(screen.getByText("30D")).toBeDefined();
    expect(screen.getByText("90D")).toBeDefined();
  });

  it("renders HealthAnalyticsChart", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.getByTestId("analytics-chart")).toBeDefined();
  });

  it("renders HealthAnalyticsMetrics", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.getByTestId("analytics-metrics")).toBeDefined();
  });

  it("renders DomainFilterCombobox", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.getByTestId("domain-filter-combobox")).toBeDefined();
  });
});

// ===========================================================================
// 6. HealthHeatmapCard
// ===========================================================================

describe("HealthHeatmapCard", () => {
  const loadComponent = () =>
    require("./health-heatmap-card").HealthHeatmapCard as React.FC<any>;

  it("returns null when cells is empty", () => {
    const Comp = loadComponent();
    const { container } = render(<Comp cells={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("renders card title 'Inbox Placement Heatmap'", () => {
    const cells = [
      buildHeatmapCell({ mailboxId: "mb1", date: "2026-02-14" }),
      buildHeatmapCell({ mailboxId: "mb1", date: "2026-02-15" }),
    ];
    const Comp = loadComponent();
    render(<Comp cells={cells} />);
    expect(screen.getByText("Inbox Placement Heatmap")).toBeDefined();
  });

  it("renders mailbox email address rows", () => {
    const cells = [
      buildHeatmapCell({ mailboxId: "mb1", emailAddress: "alice@example.com", date: "02-14" }),
      buildHeatmapCell({ mailboxId: "mb2", emailAddress: "bob@example.com", date: "02-14" }),
    ];
    const Comp = loadComponent();
    render(<Comp cells={cells} />);
    expect(screen.getByText("alice@example.com")).toBeDefined();
    expect(screen.getByText("bob@example.com")).toBeDefined();
  });

  it("renders legend section", () => {
    const cells = [buildHeatmapCell()];
    const Comp = loadComponent();
    render(<Comp cells={cells} />);
    expect(screen.getByText("Legend:")).toBeDefined();
    expect(screen.getByText("95%+")).toBeDefined();
  });
});

// ===========================================================================
// 7. HealthAnalyticsChart
// ===========================================================================

describe("HealthAnalyticsChart", () => {
  const { HealthAnalyticsChart: RealChart } =
    jest.requireActual<any>("@/components/health/health-analytics-chart");

  it("shows empty state message when points is empty", () => {
    render(<RealChart points={[]} />);
    expect(screen.getByText("No analytics data yet")).toBeDefined();
  });

  it("shows suggestion to run health check when empty", () => {
    render(<RealChart points={[]} />);
    expect(screen.getByText(/Run a health check/)).toBeDefined();
  });

  it("renders chart container when data exists", () => {
    render(<RealChart points={[buildAnalyticsPoint()]} />);
    expect(screen.getByTestId("chart-container")).toBeDefined();
  });

  it("renders area chart areas for all keys", () => {
    render(<RealChart points={[buildAnalyticsPoint()]} />);
    const areas = screen.getAllByTestId("area");
    expect(areas.length).toBe(4); // sent, landedInbox, landedSpam, replied
  });
});

// ===========================================================================
// 8. HealthRatesChart
// ===========================================================================

describe("HealthRatesChart", () => {
  const { HealthRatesChart: RealRatesChart } =
    jest.requireActual<any>("@/components/health/health-rates-chart");

  it("shows empty message when points is empty", () => {
    render(<RealRatesChart points={[]} />);
    expect(screen.getByText("No rate data available yet.")).toBeDefined();
  });

  it("renders chart with data", () => {
    render(<RealRatesChart points={[buildAnalyticsPoint()]} />);
    expect(screen.getByTestId("chart-container")).toBeDefined();
  });

  it("renders three Area elements for rates", () => {
    render(<RealRatesChart points={[buildAnalyticsPoint()]} />);
    const areas = screen.getAllByTestId("area");
    expect(areas.length).toBe(3); // inboxRate, spamRate, replyRate
  });
});

// ===========================================================================
// 9. HealthMailboxTable
// ===========================================================================

describe("HealthMailboxTable", () => {
  const loadComponent = () =>
    require("./health-mailbox-table").HealthMailboxTable as React.FC<any>;

  it("returns null when mailboxes is empty", () => {
    const Comp = loadComponent();
    const { container } = render(<Comp mailboxes={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("renders 'Degraded Mailboxes' title", () => {
    const Comp = loadComponent();
    render(<Comp mailboxes={[buildMailboxItem()]} />);
    expect(screen.getByText("Degraded Mailboxes")).toBeDefined();
  });

  it("renders table headers", () => {
    const Comp = loadComponent();
    render(<Comp mailboxes={[buildMailboxItem()]} />);
    expect(screen.getByText("Email")).toBeDefined();
    expect(screen.getByText("Domain")).toBeDefined();
    expect(screen.getByText("Health Score")).toBeDefined();
  });

  it("renders mailbox email addresses", () => {
    const Comp = loadComponent();
    render(<Comp mailboxes={[buildMailboxItem({ emailAddress: "alice@test.com" })]} />);
    expect(screen.getByText("alice@test.com")).toBeDefined();
  });

  it("renders Suspend button", () => {
    const Comp = loadComponent();
    render(<Comp mailboxes={[buildMailboxItem()]} />);
    expect(screen.getByText("Suspend")).toBeDefined();
  });

  it("renders sparkline per mailbox", () => {
    const Comp = loadComponent();
    render(<Comp mailboxes={[buildMailboxItem()]} sparklines={{ mb1: [{ date: "2026-02-01", inboxRate: 0.9 }] }} />);
    expect(screen.getByTestId("sparkline")).toBeDefined();
  });
});

// ===========================================================================
// 10. HealthAnalyticsMetrics
// ===========================================================================

describe("HealthAnalyticsMetrics", () => {
  const { HealthAnalyticsMetrics: RealMetrics } =
    jest.requireActual<any>("@/components/health/health-analytics-metrics");

  it("returns null when points is empty", () => {
    const { container } = render(<RealMetrics points={[]} trends={null} />);
    expect(container.innerHTML).toBe("");
  });

  it("renders metric labels", () => {
    render(<RealMetrics points={[buildAnalyticsPoint()]} trends={null} />);
    expect(screen.getByText("Warmup Emails")).toBeDefined();
    expect(screen.getByText("To Inbox")).toBeDefined();
    expect(screen.getByText("To Spam")).toBeDefined();
    expect(screen.getByText("Inbox Rate")).toBeDefined();
    expect(screen.getByText("Reply Rate")).toBeDefined();
  });

  it("renders metric values", () => {
    render(<RealMetrics points={[buildAnalyticsPoint({ sent: 200, landedInbox: 170, landedSpam: 10 })]} trends={null} />);
    expect(screen.getByText("200")).toBeDefined();
    expect(screen.getByText("170")).toBeDefined();
    expect(screen.getByText("10")).toBeDefined();
  });

  it("renders trend indicator when provided", () => {
    const trends = {
      inboxRate: { current: 90, previous: 85, delta: 5, direction: "up" as const },
      spamRate: null,
      replyRate: null,
      sentVolume: null,
      warmupScore: null,
    };
    render(<RealMetrics points={[buildAnalyticsPoint()]} trends={trends} />);
    const matches = screen.getAllByText("5%");
    expect(matches.length).toBeGreaterThanOrEqual(1);
  });
});

// ===========================================================================
// 11. AllMailboxesTable (real, not mocked)
// ===========================================================================

describe("AllMailboxesTable (real)", () => {
  const { AllMailboxesTable: RealTable } =
    jest.requireActual<any>("@/components/health/all-mailboxes-table");

  it("shows empty state when mailboxes is empty", () => {
    render(<RealTable mailboxes={[]} />);
    expect(screen.getByTestId("empty-state")).toBeDefined();
    expect(screen.getByText("No mailboxes found")).toBeDefined();
  });

  it("renders table headers when data exists", () => {
    render(<RealTable mailboxes={[buildAllMailboxItem()]} />);
    expect(screen.getByText("Email")).toBeDefined();
    expect(screen.getByText("Domain")).toBeDefined();
    expect(screen.getByText("Provider")).toBeDefined();
  });

  it("renders mailbox email address", () => {
    render(<RealTable mailboxes={[buildAllMailboxItem({ emailAddress: "hello@world.com" })]} />);
    expect(screen.getByText("hello@world.com")).toBeDefined();
  });

  it("shows Degraded badge for degraded mailbox", () => {
    render(<RealTable mailboxes={[buildAllMailboxItem({ isDegraded: true })]} />);
    expect(screen.getByText("Degraded")).toBeDefined();
  });
});

// ===========================================================================
// 12. ProviderComparisonCard
// ===========================================================================

describe("ProviderComparisonCard", () => {
  const loadComponent = () =>
    require("./provider-comparison-card").ProviderComparisonCard as React.FC<any>;

  it("returns null when data is empty", () => {
    const Comp = loadComponent();
    const { container } = render(<Comp data={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("renders 'Provider Comparison' title", () => {
    const Comp = loadComponent();
    render(<Comp data={[buildProviderMetrics()]} />);
    expect(screen.getByText("Provider Comparison")).toBeDefined();
  });

  it("renders table headers", () => {
    const Comp = loadComponent();
    render(<Comp data={[buildProviderMetrics()]} />);
    expect(screen.getByText("Provider")).toBeDefined();
    expect(screen.getByText("Mailboxes")).toBeDefined();
    expect(screen.getByText("Inbox Rate")).toBeDefined();
    expect(screen.getByText("Spam Rate")).toBeDefined();
  });

  it("renders provider name", () => {
    const Comp = loadComponent();
    render(<Comp data={[buildProviderMetrics({ provider: "INSTANTLY" })]} />);
    expect(screen.getByText("Instantly")).toBeDefined();
  });

  it("renders inbox rate percentage", () => {
    const Comp = loadComponent();
    render(<Comp data={[buildProviderMetrics({ avgInboxRate: 0.92 })]} />);
    expect(screen.getByText("92.0%")).toBeDefined();
  });

  it("renders degraded count badge", () => {
    const Comp = loadComponent();
    render(<Comp data={[buildProviderMetrics({ degradedCount: 3 })]} />);
    expect(screen.getByText("3")).toBeDefined();
  });
});

// ===========================================================================
// 13. HealthDomainSummary
// ===========================================================================

describe("HealthDomainSummary", () => {
  const loadComponent = () =>
    require("./health-domain-summary").HealthDomainSummary as React.FC<any>;

  it("returns null when domains is empty", () => {
    const Comp = loadComponent();
    const { container } = render(<Comp domains={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("renders 'Domain Health' title", () => {
    const Comp = loadComponent();
    render(<Comp domains={[buildDomainItem()]} />);
    expect(screen.getByText("Domain Health")).toBeDefined();
  });

  it("renders domain name", () => {
    const Comp = loadComponent();
    render(<Comp domains={[buildDomainItem({ name: "mysite.com" })]} />);
    expect(screen.getByText("mysite.com")).toBeDefined();
  });

  it("shows degraded count text", () => {
    const Comp = loadComponent();
    render(<Comp domains={[buildDomainItem({ degradedMailboxCount: 2, totalActiveMailboxCount: 8 })]} />);
    expect(screen.getByText("2 of 8 degraded")).toBeDefined();
  });
});

// ===========================================================================
// 14. SparklineChart (real, not mocked)
// ===========================================================================

describe("SparklineChart (real)", () => {
  const { SparklineChart: RealSparkline } =
    jest.requireActual<any>("@/components/health/sparkline-chart");

  it("renders dash when fewer than 2 points", () => {
    render(<RealSparkline points={[]} />);
    expect(screen.getByText("—")).toBeDefined();
  });

  it("renders dash for single point", () => {
    render(<RealSparkline points={[{ date: "2026-02-01", inboxRate: 0.9 }]} />);
    expect(screen.getByText("—")).toBeDefined();
  });

  it("renders line chart when 2+ points", () => {
    render(
      <RealSparkline
        points={[
          { date: "2026-02-01", inboxRate: 0.8 },
          { date: "2026-02-02", inboxRate: 0.9 },
        ]}
      />,
    );
    expect(screen.getByTestId("responsive-container")).toBeDefined();
    expect(screen.getByTestId("line-chart")).toBeDefined();
  });
});

// ===========================================================================
// 15. AllMailboxesCard
// ===========================================================================

describe("AllMailboxesCard", () => {
  const loadComponent = () =>
    require("./all-mailboxes-card").AllMailboxesCard as React.FC<any>;

  it("returns null when mailboxes is empty", () => {
    const Comp = loadComponent();
    const { container } = render(<Comp mailboxes={[]} />);
    expect(container.innerHTML).toBe("");
  });

  it("renders 'All Mailboxes' title", () => {
    const Comp = loadComponent();
    render(<Comp mailboxes={[buildAllMailboxItem()]} />);
    expect(screen.getByText("All Mailboxes")).toBeDefined();
  });

  it("renders count badge", () => {
    const Comp = loadComponent();
    render(<Comp mailboxes={[buildAllMailboxItem()]} />);
    expect(screen.getByText("1")).toBeDefined();
  });

  it("renders 'See the complete list' link", () => {
    const Comp = loadComponent();
    render(<Comp mailboxes={[buildAllMailboxItem()]} />);
    expect(screen.getByText("See the complete list")).toBeDefined();
  });

  it("uses AllMailboxesTable child", () => {
    const Comp = loadComponent();
    render(<Comp mailboxes={[buildAllMailboxItem()]} />);
    expect(screen.getByTestId("all-mailboxes-table")).toBeDefined();
  });
});

// ===========================================================================
// 16. MailboxFilterCombobox
// ===========================================================================

describe("MailboxFilterCombobox (real)", () => {
  const { MailboxFilterCombobox: RealCombobox } =
    jest.requireActual<any>("@/components/health/mailbox-filter-combobox");

  const options = [
    { id: "mb1", emailAddress: "alice@example.com", domainId: "d1" },
    { id: "mb2", emailAddress: "bob@example.com", domainId: "d1" },
  ];

  it("renders 'All Mailboxes' as default label", () => {
    render(<RealCombobox options={options} value={undefined} onChange={jest.fn<any>()} />);
    const matches = screen.getAllByText("All Mailboxes");
    expect(matches.length).toBeGreaterThanOrEqual(1);
  });

  it("renders selected mailbox label", () => {
    render(<RealCombobox options={options} value="mb1" onChange={jest.fn<any>()} />);
    const matches = screen.getAllByText("alice@example.com");
    expect(matches.length).toBeGreaterThanOrEqual(1);
  });

  it("disables button when disabled prop is true", () => {
    render(<RealCombobox options={options} value={undefined} onChange={jest.fn<any>()} disabled={true} />);
    const matches = screen.getAllByText("All Mailboxes");
    const btn = matches[0].closest("button");
    expect(btn?.disabled).toBe(true);
  });

  it("renders command search input", () => {
    render(<RealCombobox options={options} value={undefined} onChange={jest.fn<any>()} />);
    expect(screen.getByTestId("command-input")).toBeDefined();
  });
});

// ===========================================================================
// 17. DomainFilterCombobox
// ===========================================================================

describe("DomainFilterCombobox (real)", () => {
  const { DomainFilterCombobox: RealDomainFilter } =
    jest.requireActual<any>("@/components/health/domain-filter-combobox");

  it("returns null when options has 0 or 1 items", () => {
    const { container } = render(<RealDomainFilter options={[]} value={undefined} onChange={jest.fn<any>()} />);
    expect(container.innerHTML).toBe("");
  });

  it("renders when options has 2+ items", () => {
    const options = [
      { id: "d1", name: "example.com" },
      { id: "d2", name: "test.com" },
    ];
    render(<RealDomainFilter options={options} value={undefined} onChange={jest.fn<any>()} />);
    const matches = screen.getAllByText("All Domains");
    expect(matches.length).toBeGreaterThanOrEqual(1);
  });

  it("shows selected domain name", () => {
    const options = [
      { id: "d1", name: "example.com" },
      { id: "d2", name: "test.com" },
    ];
    render(<RealDomainFilter options={options} value="d2" onChange={jest.fn<any>()} />);
    const matches = screen.getAllByText("test.com");
    expect(matches.length).toBeGreaterThanOrEqual(1);
  });

  it("renders domain options in command list", () => {
    const options = [
      { id: "d1", name: "example.com" },
      { id: "d2", name: "test.com" },
    ];
    render(<RealDomainFilter options={options} value={undefined} onChange={jest.fn<any>()} />);
    const items = screen.getAllByTestId("command-item");
    // "All Domains" + 2 domain items
    expect(items.length).toBe(3);
  });
});
