/**
 * Targeted coverage-gap tests for health components.
 * Each describe block documents which source line / branch it covers.
 */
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
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn<any>(), refresh: mockRefresh }),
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
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table data-testid="table">{children}</table>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableRow: ({ children, ...props }: any) => <tr {...props}>{children}</tr>,
  TableHead: ({ children }: any) => <th>{children}</th>,
  TableCell: ({ children, ...props }: any) => <td {...props}>{children}</td>,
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

const mockGetWarmupAge = jest.fn<any>();
jest.mock("@/lib/format", () => ({
  formatRelativeDate: () => "2 days ago",
  getWarmupAge: (...args: unknown[]) => mockGetWarmupAge(...args),
}));

// ─── Actions ────────────────────────────────────────────────────────────────

const mockGetDiagnosis = jest.fn<any>();
const mockGetAnalytics = jest.fn<any>().mockResolvedValue({ success: true, data: null });
const mockGetMailboxOptions = jest.fn<any>().mockResolvedValue({ success: true, data: [] });

jest.mock("@/actions/health.actions", () => ({
  getDiagnosisAction: (...args: unknown[]) => mockGetDiagnosis(...args),
  getHealthAnalyticsAction: (...args: unknown[]) => mockGetAnalytics(...args),
  getMailboxOptionsAction: (...args: unknown[]) => mockGetMailboxOptions(...args),
  customerSuspendMailboxAction: jest.fn<any>().mockResolvedValue({ success: true }),
  updateHealthSettingsAction: jest.fn<any>().mockResolvedValue({ success: true }),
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

// ─── Child component mocks (for container component tests) ─────────────────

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

// ─── requireActual (for leaf component tests) ───────────────────────────────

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

// ─── Direct imports (not mocked) ────────────────────────────────────────────

import { HealthCheckButton } from "./health-check-button";
import { HealthDiagnosisCard } from "./health-diagnosis-card";
import { HealthMailboxTable } from "./health-mailbox-table";
import { AllMailboxesPageClient } from "./all-mailboxes-page-client";

// ─── Test setup ─────────────────────────────────────────────────────────────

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

// ─── Test data factories ────────────────────────────────────────────────────

function buildAllMailboxItem(overrides: Record<string, unknown> = {}): any {
  return {
    id: "mb1", emailAddress: "test@example.com", healthScore: 0.85, isDegraded: false,
    lastHealthCheck: "2026-02-18", domainName: "example.com", provider: "INSTANTLY",
    warmupStartedAt: "2026-02-01", accountStatus: "active",
    sparkline: [{ date: "2026-02-12", inboxRate: 0.84 }],
    ...overrides,
  };
}

function buildMailboxItem(overrides: Record<string, unknown> = {}): any {
  return {
    id: "mb1", emailAddress: "test@example.com", healthScore: 0.72, isDegraded: true,
    lastHealthCheck: "2026-02-18", degradedAt: "2026-02-15",
    warmupStartedAt: "2026-02-01", accountStatus: "active",
    domain: { id: "d1", name: "example.com" },
    virtualProfile: { id: "vp1", firstName: "John", lastName: "Doe" },
    ...overrides,
  };
}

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

// ===========================================================================
// 1. HealthScoreBadge — default size (covers L29, L42, L54 false branches)
// ===========================================================================

describe("HealthScoreBadge — default size covers size===sm false branches", () => {
  it("score >= 90 with default size omits sm class (L29)", () => {
    render(<RealHealthScoreBadge score={0.95} />);
    const badge = screen.getByTestId("badge");
    expect(badge.className).toContain("emerald");
    expect(badge.className).not.toContain("text-xs");
  });

  it("score >= 85 with default size omits sm class (L42)", () => {
    render(<RealHealthScoreBadge score={0.87} />);
    const badge = screen.getByTestId("badge");
    expect(badge.className).toContain("amber");
    expect(badge.className).not.toContain("text-xs");
  });

  it("score < 85 with default size omits sm class (L54)", () => {
    render(<RealHealthScoreBadge score={0.6} />);
    const badge = screen.getByTestId("badge");
    expect(badge.className).toContain("red");
    expect(badge.className).not.toContain("text-xs");
  });

  it("showPercentage=false uses label text", () => {
    render(<RealHealthScoreBadge score={0.95} showPercentage={false} />);
    expect(screen.getByText("Healthy")).toBeDefined();
  });

  it("showPercentage=false warning range", () => {
    render(<RealHealthScoreBadge score={0.87} showPercentage={false} />);
    expect(screen.getByText("Warning")).toBeDefined();
  });

  it("showPercentage=false degraded range", () => {
    render(<RealHealthScoreBadge score={0.6} showPercentage={false} />);
    expect(screen.getByText("Degraded")).toBeDefined();
  });
});

// ===========================================================================
// 2. DomainFilterCombobox — returns null when ≤1 option (covers L29)
// ===========================================================================

describe("DomainFilterCombobox — null guard", () => {
  it("returns null when options is empty", () => {
    const { container } = render(
      <RealDomainFilterCombobox options={[]} value={undefined} onChange={jest.fn<any>()} />,
    );
    expect(container.innerHTML).toBe("");
  });

  it("returns null when options has exactly 1 item", () => {
    const { container } = render(
      <RealDomainFilterCombobox options={[{ id: "d1", name: "only.com" }]} value={undefined} onChange={jest.fn<any>()} />,
    );
    expect(container.innerHTML).toBe("");
  });
});

// ===========================================================================
// 3. MailboxFilterCombobox — value not matching any option (covers L28)
// ===========================================================================

describe("MailboxFilterCombobox — unmatched value", () => {
  const options = [
    { id: "mb1", emailAddress: "alice@example.com", domainId: "d1" },
  ];

  it("shows 'All Mailboxes' when value does not match any option", () => {
    render(
      <RealMailboxFilterCombobox options={options} value="nonexistent" onChange={jest.fn<any>()} />,
    );
    // selectedLabel = undefined because find returns undefined → ?.emailAddress → undefined
    const labels = screen.getAllByText("All Mailboxes");
    expect(labels.length).toBeGreaterThanOrEqual(1);
  });
});

// ===========================================================================
// 4. HealthDiagnosisCard — singular issue text (L81) + non-critical (L108)
// ===========================================================================

describe("HealthDiagnosisCard — singular issue and non-critical", () => {
  it("renders singular 'issue' and 'mailbox' when counts are 1 (L81)", async () => {
    mockGetDiagnosis.mockResolvedValue({
      success: true,
      data: [{
        mailboxId: "mb1",
        emailAddress: "test@example.com",
        domainName: "example.com",
        diagnoses: [{
          ruleId: "r1",
          title: "Slow warmup",
          description: "desc",
          recommendation: "fix",
          severity: "warning",
        }],
      }],
    });

    render(<HealthDiagnosisCard />);
    await act(async () => { fireEvent.click(screen.getByText("Run Diagnosis")); });

    await waitFor(() => {
      expect(screen.getByText(/Found 1 issue across 1 mailbox\./)).toBeDefined();
    });
    // severity = "warning" → hasCritical = false
    expect(screen.getByText("warning")).toBeDefined();
    expect(screen.getByText("Slow warmup")).toBeDefined();
  });

  it("renders info severity and multiple issues per mailbox", async () => {
    mockGetDiagnosis.mockResolvedValue({
      success: true,
      data: [{
        mailboxId: "mb1",
        emailAddress: "info@example.com",
        domainName: "example.com",
        diagnoses: [
          { ruleId: "r1", title: "Note 1", description: "d1", recommendation: "r1", severity: "info" },
          { ruleId: "r2", title: "Note 2", description: "d2", recommendation: "r2", severity: "info" },
        ],
      }],
    });

    render(<HealthDiagnosisCard />);
    await act(async () => { fireEvent.click(screen.getByText("Run Diagnosis")); });

    await waitFor(() => {
      expect(screen.getByText(/Found 2 issues across 1 mailbox\./)).toBeDefined();
    });
    expect(screen.getByText("Note 1")).toBeDefined();
    expect(screen.getByText("Note 2")).toBeDefined();
  });
});

// ===========================================================================
// 5. HealthCheckButton — close in error state (L105) + SSE fetching (L242)
// ===========================================================================

describe("HealthCheckButton — error close and SSE phases", () => {
  it("does NOT call router.refresh when closing in error state (L105)", async () => {
    global.fetch = jest.fn<any>().mockRejectedValue(new Error("fail"));

    render(<HealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });

    await waitFor(() => {
      expect(screen.getByText("Health Check Failed")).toBeDefined();
    });

    mockRefresh.mockClear();
    fireEvent.click(screen.getByText("Close"));
    expect(mockRefresh).not.toHaveBeenCalled();
  });

  it("processes SSE fetching phase with total=0 (L242 false branch)", async () => {
    mockSSE([
      { phase: "fetching", current: 0, total: 0, message: "Scanning sequencers…" },
      { phase: "done", current: 5, total: 5, message: "Done",
        result: { checked: 5, degraded: 0, recovered: 0, errors: [], warnings: [] } },
    ]);

    render(<HealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });

    await waitFor(() => {
      expect(screen.getByText("Health Check Complete")).toBeDefined();
    });
  });

  it("processes SSE fetching phase with total > 0 (L242 true branch)", async () => {
    mockSSE([
      { phase: "fetching", current: 3, total: 10, message: "Fetching 3/10…" },
      { phase: "processing", current: 5, total: 10, message: "Processing 5/10…" },
      { phase: "done", current: 10, total: 10, message: "Complete",
        result: { checked: 10, degraded: 1, recovered: 0, errors: [], warnings: ["warn1"] } },
    ]);

    render(<HealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });

    await waitFor(() => {
      expect(screen.getByText("Health Check Complete")).toBeDefined();
    });
    expect(screen.getByText("warn1")).toBeDefined();
  });

  it("processes SSE processing phase with total=0", async () => {
    mockSSE([
      { phase: "processing", current: 0, total: 0, message: "Processing…" },
      { phase: "done", current: 5, total: 5, message: "Done",
        result: { checked: 5, degraded: 0, recovered: 0, errors: [], warnings: [] } },
    ]);

    render(<HealthCheckButton />);
    await act(async () => { fireEvent.click(screen.getByText("Check Now")); });

    await waitFor(() => {
      expect(screen.getByText("Health Check Complete")).toBeDefined();
    });
  });
});

// ===========================================================================
// 6. AllMailboxesFilterBar — provider truthy branch (L84) + toggle (L100)
// ===========================================================================

describe("AllMailboxesFilterBar — provider and toggle gaps", () => {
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

  it("renders Select with specific provider value (L84 truthy branch)", () => {
    render(<RealAllMailboxesFilterBar {...baseProps} provider="INSTANTLY" />);
    const select = screen.getAllByTestId("select")[0]!;
    expect(select.getAttribute("data-value")).toBe("INSTANTLY");
  });

  it("calls onStatusChange via toggle interaction (L100)", () => {
    const onStatusChange = jest.fn<any>();
    render(<RealAllMailboxesFilterBar {...baseProps} onStatusChange={onStatusChange} />);
    const degraded = screen.getAllByTestId("toggle-item").find(
      (el: HTMLElement) => el.getAttribute("data-value") === "degraded",
    );
    fireEvent.click(degraded!);
    expect(onStatusChange).toHaveBeenCalledWith("degraded");
  });
});

// ===========================================================================
// 7. HealthMailboxTable — isWarming=false branch (L77)
// ===========================================================================

describe("HealthMailboxTable — isWarming false", () => {
  it("renders outline badge variant when isWarming is false (L77)", () => {
    mockGetWarmupAge.mockReturnValue({ label: "30d", isWarming: false });
    render(<HealthMailboxTable mailboxes={[buildMailboxItem()]} />);
    expect(screen.getByText("30d")).toBeDefined();
    // With isWarming=false the badge variant="outline" instead of "secondary"
    const warmupBadge = screen.getByText("30d").closest("[data-testid='badge']");
    expect(warmupBadge?.getAttribute("variant")).toBe("outline");
  });
});

// ===========================================================================
// 8. AllMailboxesTable — null warmup + null provider (L70)
// ===========================================================================

describe("AllMailboxesTable — null warmup and null provider", () => {
  it("shows dash when warmupStartedAt is null (L70)", () => {
    render(<RealAllMailboxesTable mailboxes={[buildAllMailboxItem({ warmupStartedAt: null })]} />);
    const dashes = screen.getAllByText("—");
    expect(dashes.length).toBeGreaterThanOrEqual(1);
  });

  it("shows dash when provider is null", () => {
    render(<RealAllMailboxesTable mailboxes={[buildAllMailboxItem({ provider: null })]} />);
    const dashes = screen.getAllByText("—");
    expect(dashes.length).toBeGreaterThanOrEqual(1);
  });
});

// ===========================================================================
// 9. AllMailboxesPageClient — action failure (L67) + first search (L79)
// ===========================================================================

describe("AllMailboxesPageClient — failure and search gaps", () => {
  const baseProps = {
    initialData: { items: [buildAllMailboxItem()], total: 1, page: 1, pageSize: 25, hasMore: false },
    domainOptions: [{ id: "d1", name: "example.com" }],
    initialStatus: "all" as const,
  };

  it("keeps initial data when action returns failure (L67 false branch)", async () => {
    mockGetPaginated.mockResolvedValueOnce({ success: false, error: "fail" });
    render(<AllMailboxesPageClient {...baseProps} />);
    await act(async () => { fireEvent.click(screen.getByTestId("amfb-status")); });
    // Data stays at 1 row (initial)
    await waitFor(() => {
      expect(screen.getByText("1 rows")).toBeDefined();
    });
  });

  it("handles first search without prior timeout (L79 false branch)", () => {
    jest.useFakeTimers();
    render(<AllMailboxesPageClient {...baseProps} />);
    // First search — searchTimeout is null so `if (searchTimeout)` is false
    fireEvent.change(screen.getByTestId("amfb-search"), { target: { value: "a" } });
    act(() => { jest.advanceTimersByTime(400); });
    expect(mockGetPaginated).toHaveBeenCalled();
    jest.useRealTimers();
  });
});
