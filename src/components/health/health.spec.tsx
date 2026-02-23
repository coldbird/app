import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import React from "react";

// Next navigation
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: jest.fn<any>(), push: jest.fn<any>() }),
}));

// Next link
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) =>
    <a href={href}>{children}</a>,
}));

// UI mocks
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...props }: any) =>
    <span data-testid="badge" {...props}>{children}</span>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, ...props }: any) =>
    <button onClick={onClick} disabled={disabled} {...props}>{children}</button>,
}));
jest.mock("@/components/ui/card", () => ({
  Card: ({ children }: any) => <div data-testid="card">{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) =>
    open ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
}));
jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value }: any) => <div data-testid="progress" data-value={value} />,
}));

// Icons
jest.mock("@tabler/icons-react", () => ({
  IconMailCheck: () => <svg />,
  IconMailOff: () => <svg />,
  IconMail: () => <svg />,
  IconArrowRight: () => <svg />,
  IconHeartRateMonitor: () => <svg />,
  IconRefresh: () => <svg />,
  IconCircleCheck: () => <svg />,
  IconAlertTriangle: () => <svg />,
  IconAlertCircle: () => <svg />,
  IconInfoCircle: () => <svg />,
  IconStethoscope: () => <svg />,
  IconLoader2: () => <svg />,
  IconChevronDown: () => <svg />,
}));

// Mock shared
jest.mock("@/components/shared", () => ({
  PageHeader: ({ children, title, description }: any) =>
    <div data-testid="page-header"><h1>{title}</h1><p>{description}</p>{children}</div>,
  EmptyState: ({ title }: any) =>
    <div data-testid="empty-state"><p>{title}</p></div>,
}));

// Mock utils
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

// Mock child components for HealthDashboardClient
jest.mock("@/components/health/health-overview-cards", () => ({
  HealthOverviewCards: ({ totalActive }: any) =>
    <div data-testid="overview-cards">{totalActive}</div>,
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
}));

// Mock actions
jest.mock("@/actions/health.actions", () => ({
  getDiagnosisAction: jest.fn<any>(),
}));

// Direct imports (HealthScoreBadge is NOT mocked at module level)
import { HealthScoreBadge } from "@/components/health/health-score-badge";
// HealthDashboardClient uses all mocked children
import { HealthDashboardClient } from "@/components/health/health-dashboard-client";

// requireActual for components that ARE mocked (for HealthDashboardClient) but we want real versions in isolated tests
const { HealthOverviewCards: RealHealthOverviewCards } =
  jest.requireActual("@/components/health/health-overview-cards") as any;
const { HealthEmptyState: RealHealthEmptyState } =
  jest.requireActual("@/components/health/health-empty-state") as any;
const { HealthCheckButton: RealHealthCheckButton } =
  jest.requireActual("@/components/health/health-check-button") as any;

beforeEach(() => {
  jest.clearAllMocks();
});

// ---------------------------------------------------------------------------
// HealthScoreBadge
// ---------------------------------------------------------------------------
describe("HealthScoreBadge", () => {
  it("renders 'No data' when score is null", () => {
    render(<HealthScoreBadge score={null} />);
    expect(screen.getByText("No data")).toBeDefined();
  });

  it("renders green badge with percentage for score >= 0.9", () => {
    render(<HealthScoreBadge score={0.95} />);
    expect(screen.getByText("95%")).toBeDefined();
    const badge = screen.getByTestId("badge");
    expect(badge.className).toContain("emerald");
  });

  it("renders amber badge with percentage for score >= 0.85", () => {
    render(<HealthScoreBadge score={0.87} />);
    expect(screen.getByText("87%")).toBeDefined();
    const badge = screen.getByTestId("badge");
    expect(badge.className).toContain("amber");
  });

  it("renders red badge with percentage for score < 0.85", () => {
    render(<HealthScoreBadge score={0.6} />);
    expect(screen.getByText("60%")).toBeDefined();
    const badge = screen.getByTestId("badge");
    expect(badge.className).toContain("red");
  });

  it("renders label text when showPercentage is false (Healthy)", () => {
    render(<HealthScoreBadge score={0.95} showPercentage={false} />);
    expect(screen.getByText("Healthy")).toBeDefined();
  });

  it("renders label text when showPercentage is false (Warning)", () => {
    render(<HealthScoreBadge score={0.87} showPercentage={false} />);
    expect(screen.getByText("Warning")).toBeDefined();
  });

  it("renders label text when showPercentage is false (Degraded)", () => {
    render(<HealthScoreBadge score={0.6} showPercentage={false} />);
    expect(screen.getByText("Degraded")).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// HealthEmptyState
// ---------------------------------------------------------------------------
describe("HealthEmptyState", () => {
  it("renders EmptyState with 'No health data yet'", () => {
    render(<RealHealthEmptyState />);
    expect(screen.getByTestId("empty-state")).toBeDefined();
    expect(screen.getByText("No health data yet")).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// HealthOverviewCards
// ---------------------------------------------------------------------------
describe("HealthOverviewCards", () => {
  it("renders three cards with correct titles", () => {
    render(
      <RealHealthOverviewCards totalActive={100} totalHealthy={80} totalDegraded={20} />,
    );
    const cards = screen.getAllByTestId("card");
    expect(cards).toHaveLength(3);
    expect(screen.getByText("Total Active")).toBeDefined();
    expect(screen.getByText("Healthy")).toBeDefined();
    expect(screen.getByText("Degraded")).toBeDefined();
  });

  it("shows counts and percentages", () => {
    render(
      <RealHealthOverviewCards totalActive={100} totalHealthy={80} totalDegraded={20} />,
    );
    expect(screen.getByText("100")).toBeDefined();
    expect(screen.getByText("80")).toBeDefined();
    expect(screen.getByText("20")).toBeDefined();
    expect(screen.getByText("80% of active mailboxes")).toBeDefined();
    expect(screen.getByText("20% of active mailboxes")).toBeDefined();
  });

  it("shows 'See all' links", () => {
    render(
      <RealHealthOverviewCards totalActive={50} totalHealthy={40} totalDegraded={10} />,
    );
    const links = screen.getAllByText("See all");
    expect(links).toHaveLength(3);
  });

  it("handles zero active mailboxes without division error", () => {
    render(
      <RealHealthOverviewCards totalActive={0} totalHealthy={0} totalDegraded={0} />,
    );
    const pctTexts = screen.getAllByText("0% of active mailboxes");
    expect(pctTexts.length).toBe(2);
  });
});

// ---------------------------------------------------------------------------
// HealthDashboardClient
// ---------------------------------------------------------------------------
describe("HealthDashboardClient", () => {
  const baseDashboard = {
    summary: { totalActive: 10, totalHealthy: 8, totalDegraded: 2, degradedDomains: 1 },
    degradedMailboxes: [],
    degradedDomains: [],
  };

  const emptyDashboard = {
    summary: { totalActive: 0, totalHealthy: 0, totalDegraded: 0, degradedDomains: 0 },
    degradedMailboxes: [],
    degradedDomains: [],
  };

  const baseProps = {
    analytics: { series: [], rangeLabel: "" } as any,
    domainOptions: [],
    mailboxOptions: [],
    sparklines: {},
    providerMetrics: [],
    heatmapCells: [],
  };

  it("renders PageHeader with title 'Analytics'", () => {
    render(<HealthDashboardClient dashboard={baseDashboard} {...baseProps} />);
    expect(screen.getByTestId("page-header")).toBeDefined();
    expect(screen.getByText("Analytics")).toBeDefined();
  });

  it("shows HealthEmptyState when totalActive is 0", () => {
    render(<HealthDashboardClient dashboard={emptyDashboard} {...baseProps} />);
    expect(screen.getByTestId("health-empty")).toBeDefined();
    expect(screen.queryByTestId("overview-cards")).toBeNull();
  });

  it("shows HealthOverviewCards when hasData is true", () => {
    render(<HealthDashboardClient dashboard={baseDashboard} {...baseProps} />);
    expect(screen.getByTestId("overview-cards")).toBeDefined();
    expect(screen.queryByTestId("health-empty")).toBeNull();
  });

  it("renders the HealthCheckButton inside the PageHeader", () => {
    render(<HealthDashboardClient dashboard={baseDashboard} {...baseProps} />);
    expect(screen.getByTestId("check-button")).toBeDefined();
  });

  it("renders diagnosis and provider comparison cards when hasData is true", () => {
    render(<HealthDashboardClient dashboard={baseDashboard} {...baseProps} />);
    expect(screen.getByTestId("diagnosis-card")).toBeDefined();
    expect(screen.getByTestId("provider-comparison")).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// HealthCheckButton (real component)
// ---------------------------------------------------------------------------
describe("HealthCheckButton", () => {
  it("renders a 'Check Now' button", () => {
    render(<RealHealthCheckButton />);
    expect(screen.getByText("Check Now")).toBeDefined();
  });
});
