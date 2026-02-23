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
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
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
  Popover: ({ children }: any) => <div data-testid="popover">{children}</div>,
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

// ─── Icons ──────────────────────────────────────────────────────────────────

jest.mock("@tabler/icons-react", () => new Proxy({}, {
  get: (_, name) => {
    if (typeof name !== "string") return undefined;
    return ({ className }: any = {}) => <svg data-testid={`icon-${name}`} className={className} />;
  },
}));

// ─── Shared ─────────────────────────────────────────────────────────────────

jest.mock("@/components/shared", () => ({
  PageHeader: ({ children, title }: any) => <div data-testid="page-header"><h1>{title}</h1>{children}</div>,
  EmptyState: ({ title }: any) => <div data-testid="empty-state"><p>{title}</p></div>,
  Pagination: ({ page, onPageChange }: any) => (
    <div data-testid="pagination"><button onClick={() => onPageChange(page + 1)}>Next</button></div>
  ),
  SettingsCard: ({ children, title }: any) => <div data-testid="settings-card"><h3>{title}</h3>{children}</div>,
}));

// ─── Libs ───────────────────────────────────────────────────────────────────

jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));
jest.mock("@/lib/format", () => ({
  formatRelativeDate: () => "2 days ago",
  getWarmupAge: (d: string | null) => d ? { label: "10d", isWarming: true } : null,
}));

// ─── Actions ────────────────────────────────────────────────────────────────

const mockGetDiagnosis = jest.fn<any>();
const mockGetAnalytics = jest.fn<any>().mockResolvedValue({ success: true, data: null });
const mockGetMailboxOptions = jest.fn<any>().mockResolvedValue({ success: true, data: [] });
const mockUpdateHealthSettings = jest.fn<any>().mockResolvedValue({ success: true });

jest.mock("@/actions/health.actions", () => ({
  getDiagnosisAction: (...args: unknown[]) => mockGetDiagnosis(...args),
  getHealthAnalyticsAction: (...args: unknown[]) => mockGetAnalytics(...args),
  getMailboxOptionsAction: (...args: unknown[]) => mockGetMailboxOptions(...args),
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

// ─── Hooks ──────────────────────────────────────────────────────────────────

const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({ execute: mockExecute, isPending: false }),
}));
jest.mock("sonner", () => ({ toast: { error: jest.fn<any>(), success: jest.fn<any>() } }));

// ─── Child component mocks (for container components) ───────────────────────

jest.mock("@/components/health/health-analytics-chart", () => ({
  HealthAnalyticsChart: () => <div data-testid="analytics-chart" />,
}));
jest.mock("@/components/health/health-analytics-metrics", () => ({
  HealthAnalyticsMetrics: () => <div data-testid="analytics-metrics" />,
}));
jest.mock("@/components/health/sparkline-chart", () => ({
  SparklineChart: () => <span data-testid="sparkline" />,
}));
jest.mock("@/components/health/health-score-badge", () => ({
  HealthScoreBadge: ({ score }: any) => <span data-testid="hsb">{score}</span>,
}));

// For AllMailboxesPageClient container
jest.mock("@/components/health/all-mailboxes-table", () => ({
  AllMailboxesTable: ({ mailboxes }: any) => <div data-testid="ambt">{mailboxes.length} rows</div>,
}));
jest.mock("@/components/health/all-mailboxes-filter-bar", () => ({
  AllMailboxesFilterBar: (props: any) => (
    <div data-testid="amfb">
      <input data-testid="amfb-search" value={props.search} onChange={(e: any) => props.onSearchChange(e.target.value)} />
      <button data-testid="amfb-status" onClick={() => props.onStatusChange("degraded")}>SetStatus</button>
      <button data-testid="amfb-domain" onClick={() => props.onDomainChange("d1")}>SetDomain</button>
      <button data-testid="amfb-provider" onClick={() => props.onProviderChange("INSTANTLY")}>SetProvider</button>
      <button data-testid="amfb-warmup" onClick={() => props.onWarmupChange("0-7")}>SetWarmup</button>
      <button data-testid="amfb-clear" onClick={props.onClear}>Clear</button>
    </div>
  ),
}));

// For HealthAnalyticsSection container
jest.mock("@/components/health/domain-filter-combobox", () => ({
  DomainFilterCombobox: ({ onChange }: any) => (
    <div data-testid="dfc">
      <button data-testid="dfc-all" onClick={() => onChange("all")}>All</button>
      <button data-testid="dfc-d1" onClick={() => onChange("d1")}>D1</button>
    </div>
  ),
}));
jest.mock("@/components/health/mailbox-filter-combobox", () => ({
  MailboxFilterCombobox: ({ onChange }: any) => (
    <div data-testid="mfc">
      <button data-testid="mfc-all" onClick={() => onChange("all")}>All</button>
      <button data-testid="mfc-mb1" onClick={() => onChange("mb1")}>MB1</button>
    </div>
  ),
}));

// ─── requireActual for leaf component tests ─────────────────────────────────

const { HealthScoreBadge: RealHealthScoreBadge } =
  jest.requireActual<any>("@/components/health/health-score-badge");
const { DomainFilterCombobox: RealDomainFilterCombobox } =
  jest.requireActual<any>("@/components/health/domain-filter-combobox");
const { MailboxFilterCombobox: RealMailboxFilterCombobox } =
  jest.requireActual<any>("@/components/health/mailbox-filter-combobox");
const { AllMailboxesFilterBar: RealAllMailboxesFilterBar } =
  jest.requireActual<any>("@/components/health/all-mailboxes-filter-bar");
const { AllMailboxesTable: RealAllMailboxesTable } =
  jest.requireActual<any>("@/components/health/all-mailboxes-table");

// ─── Direct imports (coverage tracked) ──────────────────────────────────────

import { HealthCheckButton } from "./health-check-button";
import { HealthDiagnosisCard } from "./health-diagnosis-card";
import { HealthSettingsCard } from "./health-settings-card";
import { HealthMailboxTable } from "./health-mailbox-table";
import { AllMailboxesPageClient } from "./all-mailboxes-page-client";
import { HealthAnalyticsSection } from "./health-analytics-section";

// ─── Helpers ────────────────────────────────────────────────────────────────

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
});

afterEach(() => {
  global.fetch = originalFetch;
  global.requestAnimationFrame = originalRaf;
  global.cancelAnimationFrame = originalCaf;
});

function buildAnalyticsData(): any {
  return {
    points: [{ date: "2026-02-01", sent: 100, landedInbox: 85, landedSpam: 5, replied: 15, inboxRate: 0.85, spamRate: 0.05, healthScore: 0.88, mailboxCount: 10, warmupScore: null, dailyLimit: null }],
    trends: null,
    granularity: "day",
    from: "2026-01-01",
    to: "2026-02-01",
  };
}

function buildMailboxItem(overrides: Record<string, unknown> = {}): any {
  return {
    id: "mb1", emailAddress: "test@example.com", healthScore: 0.72, isDegraded: true,
    lastHealthCheck: "2026-02-18T00:00:00Z", degradedAt: "2026-02-15T00:00:00Z",
    warmupStartedAt: "2026-02-01T00:00:00Z", accountStatus: "active",
    domain: { id: "d1", name: "example.com" },
    virtualProfile: { id: "vp1", firstName: "John", lastName: "Doe" },
    ...overrides,
  };
}

function buildAllMailboxItem(overrides: Record<string, unknown> = {}): any {
  return {
    id: "mb1", emailAddress: "test@example.com", healthScore: 0.85, isDegraded: false,
    lastHealthCheck: "2026-02-18", domainName: "example.com", provider: "INSTANTLY",
    warmupStartedAt: "2026-02-01", accountStatus: "active",
    sparkline: [{ date: "2026-02-12", inboxRate: 0.84 }],
    ...overrides,
  };
}

// ===========================================================================
// 1. HealthScoreBadge — size="sm" branch
// ===========================================================================

describe("HealthScoreBadge — size=sm", () => {
  it("renders emerald badge with sm size class for score >= 0.9", () => {
    render(<RealHealthScoreBadge score={0.95} size="sm" />);
    expect(screen.getByText("95%")).toBeDefined();
    const badge = screen.getByTestId("badge");
    expect(badge.className).toContain("emerald");
    expect(badge.className).toContain("text-xs");
  });

  it("renders amber badge with sm size class for score >= 0.85", () => {
    render(<RealHealthScoreBadge score={0.87} size="sm" />);
    expect(screen.getByText("87%")).toBeDefined();
    const badge = screen.getByTestId("badge");
    expect(badge.className).toContain("amber");
    expect(badge.className).toContain("text-xs");
  });

  it("renders red badge with sm size class for score < 0.85", () => {
    render(<RealHealthScoreBadge score={0.6} size="sm" />);
    expect(screen.getByText("60%")).toBeDefined();
    const badge = screen.getByTestId("badge");
    expect(badge.className).toContain("red");
    expect(badge.className).toContain("text-xs");
  });
});

// ===========================================================================
// 2. HealthCheckButton — SSE flow
// ===========================================================================

describe("HealthCheckButton — SSE flow", () => {
  function mockSSE(events: object[]) {
    const encoder = new TextEncoder();
    global.fetch = jest.fn<any>().mockResolvedValue({
      ok: true,
      body: new ReadableStream({
        start(controller) {
          for (const event of events) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
          }
          controller.close();
        },
      }),
    });
  }

  it("renders result summary after successful SSE stream", async () => {
    mockSSE([{
      phase: "done", current: 10, total: 10, message: "Complete",
      result: { checked: 10, degraded: 2, recovered: 1, errors: [], warnings: [] },
    }]);

    render(<HealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });

    await waitFor(() => {
      expect(screen.getByText("Health Check Complete")).toBeDefined();
    });
    expect(screen.getByText("Check completed successfully")).toBeDefined();
    expect(screen.getByText("Close")).toBeDefined();
  });

  it("renders error state when fetch rejects", async () => {
    global.fetch = jest.fn<any>().mockRejectedValue(new Error("Network"));

    render(<HealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });

    await waitFor(() => {
      expect(screen.getByText("Health Check Failed")).toBeDefined();
    });
    expect(screen.getByText("Connection lost.")).toBeDefined();
  });

  it("renders error when response is not ok", async () => {
    global.fetch = jest.fn<any>().mockResolvedValue({ ok: false, body: null });

    render(<HealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });

    await waitFor(() => {
      expect(screen.getByText("Health Check Failed")).toBeDefined();
    });
    expect(screen.getByText("Failed to start health check.")).toBeDefined();
  });

  it("calls router.refresh() when closing after done", async () => {
    mockSSE([{
      phase: "done", current: 5, total: 5, message: "Done",
      result: { checked: 5, degraded: 0, recovered: 0, errors: [], warnings: [] },
    }]);

    render(<HealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });

    await waitFor(() => {
      expect(screen.getByText("Close")).toBeDefined();
    });

    fireEvent.click(screen.getByText("Close"));
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("renders warnings in result summary", async () => {
    mockSSE([{
      phase: "done", current: 10, total: 10, message: "Complete",
      result: { checked: 10, degraded: 1, recovered: 2, errors: ["err1"], warnings: ["warn1", "warn2"] },
    }]);

    render(<HealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });

    await waitFor(() => {
      expect(screen.getByText("warn1")).toBeDefined();
    });
    expect(screen.getByText("warn2")).toBeDefined();
    expect(screen.getByText("err1")).toBeDefined();
  });
});

// ===========================================================================
// 3. HealthDiagnosisCard — diagnosis results
// ===========================================================================

describe("HealthDiagnosisCard — diagnosis results", () => {
  it("shows healthy message when diagnosis returns empty", async () => {
    mockGetDiagnosis.mockResolvedValue({ success: true, data: [] });

    render(<HealthDiagnosisCard />);
    await act(async () => { fireEvent.click(screen.getByText("Run Diagnosis")); });

    await waitFor(() => {
      expect(screen.getByText(/all mailboxes are healthy/i)).toBeDefined();
    });
  });

  it("renders diagnosis items with critical severity indicator", async () => {
    mockGetDiagnosis.mockResolvedValue({
      success: true,
      data: [{
        mailboxId: "mb1",
        emailAddress: "test@example.com",
        domainName: "example.com",
        diagnoses: [{ ruleId: "r1", title: "Low inbox rate", description: "desc", recommendation: "fix it", severity: "critical" }],
      }],
    });

    render(<HealthDiagnosisCard />);
    await act(async () => { fireEvent.click(screen.getByText("Run Diagnosis")); });

    await waitFor(() => {
      expect(screen.getByText("test@example.com")).toBeDefined();
    });
    expect(screen.getByText("Low inbox rate")).toBeDefined();
    expect(screen.getByText("critical")).toBeDefined();
  });
});

// ===========================================================================
// 4. HealthSettingsCard — slider interactions
// ===========================================================================

describe("HealthSettingsCard — slider interactions", () => {
  const settings = { autoSuspend: false, inboxRateThreshold: 0.85, domainDegradationRatio: 0.5 };

  it("enables save when inbox threshold slider changes", () => {
    render(<HealthSettingsCard settings={settings} />);
    const sliders = screen.getAllByTestId("slider");
    // First slider is inbox threshold
    fireEvent.change(sliders[0]!, { target: { value: "90" } });
    const saveBtn = screen.getByText("Save Settings").closest("button");
    expect(saveBtn?.disabled).toBe(false);
  });

  it("enables save when domain ratio slider changes", () => {
    render(<HealthSettingsCard settings={settings} />);
    const sliders = screen.getAllByTestId("slider");
    // Second slider is domain ratio
    fireEvent.change(sliders[1]!, { target: { value: "60" } });
    const saveBtn = screen.getByText("Save Settings").closest("button");
    expect(saveBtn?.disabled).toBe(false);
  });
});

// ===========================================================================
// 5. HealthMailboxTable — account status variations
// ===========================================================================

describe("HealthMailboxTable — account status", () => {
  it("shows dash when accountStatus is null", () => {
    render(<HealthMailboxTable mailboxes={[buildMailboxItem({ accountStatus: null })]} />);
    const dashes = screen.getAllByText("—");
    expect(dashes.length).toBeGreaterThanOrEqual(1);
  });
});

// ===========================================================================
// 6. AllMailboxesPageClient — filter handlers
// ===========================================================================

describe("AllMailboxesPageClient — filter handlers", () => {
  const baseProps = {
    initialData: { items: [buildAllMailboxItem()], total: 1, page: 1, pageSize: 25, hasMore: false },
    domainOptions: [{ id: "d1", name: "example.com" }],
    initialStatus: "all" as const,
  };

  it("calls paginated action with warmup range when warmup changes", async () => {
    render(<AllMailboxesPageClient {...baseProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("amfb-warmup")); });
    await waitFor(() => {
      expect(mockGetPaginated).toHaveBeenCalledWith(
        expect.objectContaining({ warmupDaysMin: 0, warmupDaysMax: 7 }),
      );
    });
  });

  it("calls paginated action with status filter", async () => {
    render(<AllMailboxesPageClient {...baseProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("amfb-status")); });
    await waitFor(() => {
      expect(mockGetPaginated).toHaveBeenCalledWith(
        expect.objectContaining({ status: "degraded" }),
      );
    });
  });

  it("calls paginated action with domain filter", async () => {
    render(<AllMailboxesPageClient {...baseProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("amfb-domain")); });
    await waitFor(() => {
      expect(mockGetPaginated).toHaveBeenCalledWith(
        expect.objectContaining({ domainId: "d1" }),
      );
    });
  });

  it("calls paginated action with provider filter", async () => {
    render(<AllMailboxesPageClient {...baseProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("amfb-provider")); });
    await waitFor(() => {
      expect(mockGetPaginated).toHaveBeenCalledWith(
        expect.objectContaining({ provider: "INSTANTLY" }),
      );
    });
  });

  it("clears all filters on clear", async () => {
    render(<AllMailboxesPageClient {...baseProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("amfb-clear")); });
    await waitFor(() => {
      expect(mockGetPaginated).toHaveBeenCalledWith(
        expect.objectContaining({ status: "all" }),
      );
    });
  });

  it("debounces search input", async () => {
    jest.useFakeTimers();
    render(<AllMailboxesPageClient {...baseProps} />);
    fireEvent.change(screen.getByTestId("amfb-search"), { target: { value: "test" } });
    // Fire another change to exercise the clearTimeout branch
    fireEvent.change(screen.getByTestId("amfb-search"), { target: { value: "test2" } });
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
    await act(async () => { fireEvent.click(screen.getByTestId("amfb-status")); });
    await waitFor(() => {
      expect(screen.getByText("2 rows")).toBeDefined();
    });
  });
});

// ===========================================================================
// 7. HealthAnalyticsSection — filter handlers
// ===========================================================================

describe("HealthAnalyticsSection — filter handlers", () => {
  const baseProps = {
    initialData: buildAnalyticsData(),
    domainOptions: [{ id: "d1", name: "example.com" }, { id: "d2", name: "test.com" }],
    initialMailboxOptions: [{ id: "mb1", emailAddress: "test@example.com", domainId: "d1" }],
  };

  it("calls analytics action when domain changes to specific domain", async () => {
    render(<HealthAnalyticsSection {...baseProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("dfc-d1")); });
    await waitFor(() => {
      expect(mockGetAnalytics).toHaveBeenCalledWith(
        expect.objectContaining({ domainId: "d1" }),
      );
    });
  });

  it("calls analytics action with undefined domainId when 'all' selected", async () => {
    render(<HealthAnalyticsSection {...baseProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("dfc-d1")); });
    await act(async () => { fireEvent.click(screen.getByTestId("dfc-all")); });
    await waitFor(() => {
      expect(mockGetAnalytics).toHaveBeenLastCalledWith(
        expect.objectContaining({ domainId: undefined }),
      );
    });
  });

  it("calls analytics action when mailbox changes", async () => {
    render(<HealthAnalyticsSection {...baseProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("mfc-mb1")); });
    await waitFor(() => {
      expect(mockGetAnalytics).toHaveBeenCalledWith(
        expect.objectContaining({ mailboxId: "mb1" }),
      );
    });
  });

  it("clears mailboxId when 'all' is selected", async () => {
    render(<HealthAnalyticsSection {...baseProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("mfc-mb1")); });
    await act(async () => { fireEvent.click(screen.getByTestId("mfc-all")); });
    await waitFor(() => {
      expect(mockGetAnalytics).toHaveBeenLastCalledWith(
        expect.objectContaining({ mailboxId: undefined }),
      );
    });
  });

  it("calls analytics action when granularity changes", async () => {
    render(<HealthAnalyticsSection {...baseProps} />);
    const weekTab = screen.getAllByTestId("tab-trigger").find(
      (el: HTMLElement) => el.getAttribute("data-value") === "week",
    );
    await act(async () => { fireEvent.click(weekTab!); });
    await waitFor(() => {
      expect(mockGetAnalytics).toHaveBeenCalledWith(
        expect.objectContaining({ granularity: "week" }),
      );
    });
  });

  it("calls analytics action when range changes", async () => {
    render(<HealthAnalyticsSection {...baseProps} />);
    const toggle7d = screen.getAllByTestId("toggle-item").find(
      (el: HTMLElement) => el.getAttribute("data-value") === "7",
    );
    await act(async () => { fireEvent.click(toggle7d!); });
    await waitFor(() => {
      expect(mockGetAnalytics).toHaveBeenCalled();
    });
  });
});

// ===========================================================================
// 8. DomainFilterCombobox — onSelect callbacks
// ===========================================================================

describe("DomainFilterCombobox — onSelect callbacks", () => {
  const options = [
    { id: "d1", name: "example.com" },
    { id: "d2", name: "test.com" },
  ];

  it("calls onChange with 'all' when All Domains item is selected", () => {
    const onChange = jest.fn<any>();
    render(<RealDomainFilterCombobox options={options} value="d1" onChange={onChange} />);
    const items = screen.getAllByTestId("command-item");
    const allItem = items.find((el: HTMLElement) => el.getAttribute("data-value") === "all");
    fireEvent.click(allItem!);
    expect(onChange).toHaveBeenCalledWith("all");
  });

  it("calls onChange with domain id when specific domain selected", () => {
    const onChange = jest.fn<any>();
    render(<RealDomainFilterCombobox options={options} value={undefined} onChange={onChange} />);
    const items = screen.getAllByTestId("command-item");
    const d2Item = items.find((el: HTMLElement) => el.getAttribute("data-value") === "test.com");
    fireEvent.click(d2Item!);
    expect(onChange).toHaveBeenCalledWith("d2");
  });
});

// ===========================================================================
// 9. MailboxFilterCombobox — onSelect callbacks
// ===========================================================================

describe("MailboxFilterCombobox — onSelect callbacks", () => {
  const options = [
    { id: "mb1", emailAddress: "alice@example.com", domainId: "d1" },
    { id: "mb2", emailAddress: "bob@example.com", domainId: "d1" },
  ];

  it("calls onChange with 'all' when All Mailboxes item is selected", () => {
    const onChange = jest.fn<any>();
    render(<RealMailboxFilterCombobox options={options} value="mb1" onChange={onChange} />);
    const items = screen.getAllByTestId("command-item");
    const allItem = items.find((el: HTMLElement) => el.getAttribute("data-value") === "all");
    fireEvent.click(allItem!);
    expect(onChange).toHaveBeenCalledWith("all");
  });

  it("calls onChange with mailbox id when specific mailbox selected", () => {
    const onChange = jest.fn<any>();
    render(<RealMailboxFilterCombobox options={options} value={undefined} onChange={onChange} />);
    const items = screen.getAllByTestId("command-item");
    const mbItem = items.find((el: HTMLElement) => el.getAttribute("data-value") === "bob@example.com");
    fireEvent.click(mbItem!);
    expect(onChange).toHaveBeenCalledWith("mb2");
  });
});

// ===========================================================================
// 10. AllMailboxesFilterBar — toggle onValueChange
// ===========================================================================

describe("AllMailboxesFilterBar — toggle onValueChange", () => {
  const baseProps = {
    search: "",
    domainId: undefined,
    provider: undefined,
    status: "all" as const,
    warmupRange: "any",
    domainOptions: [{ id: "d1", name: "example.com" }, { id: "d2", name: "test.com" }],
    onSearchChange: jest.fn<any>(),
    onDomainChange: jest.fn<any>(),
    onProviderChange: jest.fn<any>(),
    onStatusChange: jest.fn<any>(),
    onWarmupChange: jest.fn<any>(),
    onClear: jest.fn<any>(),
    hasActiveFilters: false,
  };

  it("calls onStatusChange when toggle item is clicked", () => {
    render(<RealAllMailboxesFilterBar {...baseProps} />);
    const degradedToggle = screen.getAllByTestId("toggle-item").find(
      (el: HTMLElement) => el.getAttribute("data-value") === "degraded",
    );
    fireEvent.click(degradedToggle!);
    expect(baseProps.onStatusChange).toHaveBeenCalledWith("degraded");
  });
});

// ===========================================================================
// 11. AllMailboxesTable — isDegraded false
// ===========================================================================

describe("AllMailboxesTable — isDegraded=false branch", () => {
  it("does not show Degraded badge for non-degraded mailbox", () => {
    render(<RealAllMailboxesTable mailboxes={[buildAllMailboxItem({ isDegraded: false })]} />);
    expect(screen.queryByText("Degraded")).toBeNull();
  });

  it("shows Degraded badge for degraded mailbox", () => {
    render(<RealAllMailboxesTable mailboxes={[buildAllMailboxItem({ isDegraded: true })]} />);
    expect(screen.getByText("Degraded")).toBeDefined();
  });
});
