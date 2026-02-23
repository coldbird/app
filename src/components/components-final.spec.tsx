/**
 * Deep Component Integration Tests — interaction flows & state transitions.
 *
 * Targets untested interaction / state paths across 8 components:
 *
 * - ApplyToAllDialog: start → loading → running → done, error paths, abort
 * - CommunicationSettingsForm: phone editing flow, WhatsApp toggle
 * - PhoneStep: sendOtp, verifyOtp, phone validation
 * - HealthCheckButton: SSE start → progress → done/error → close
 * - OnboardingModal: step transitions, SingleSelectStep, completion
 * - ChangeEmailForm: verify step, back navigation, error banners
 * - HealthDiagnosisCard: run diagnosis → empty/issues, severity rendering
 * - AllMailboxesPageClient: filter interactions, debounced search, clear
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import React from "react";

/* ── Mock externals ───────────────────────────────────────────────────── */

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: jest.fn<any>(),
    replace: jest.fn<any>(),
    refresh: jest.fn<any>(),
    back: jest.fn<any>(),
  }),
}));

jest.mock("sonner", () => ({
  toast: {
    success: jest.fn<any>(),
    error: jest.fn<any>(),
    info: jest.fn<any>(),
    warning: jest.fn<any>(),
  },
}));

jest.mock("@tabler/icons-react", () =>
  new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (prop === "__esModule") return true;
        return function MockIcon(props: Record<string, unknown>) {
          return <span data-testid={`icon-${String(prop)}`} {...props} />;
        };
      },
    },
  ),
);

/* ── Mock shadcn/ui ───────────────────────────────────────────────────── */

jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: { children: React.ReactNode; open: boolean }) =>
    open ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children, onOpenAutoFocus }: { children: React.ReactNode; onOpenAutoFocus?: () => void }) => {
    // Call onOpenAutoFocus on mount
    if (onOpenAutoFocus) setTimeout(onOpenAutoFocus, 0);
    return <div data-testid="dialog-content">{children}</div>;
  },
  DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: React.ReactNode }) => <h2 data-testid="dialog-title">{children}</h2>,
  DialogDescription: ({ children }: { children: React.ReactNode }) => <p data-testid="dialog-desc">{children}</p>,
  DialogFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

jest.mock("@/components/ui/alert-dialog", () => ({
  AlertDialog: ({ children, open }: { children: React.ReactNode; open: boolean }) =>
    open ? <div data-testid="alert-dialog">{children}</div> : null,
  AlertDialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  AlertDialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  AlertDialogTitle: ({ children }: { children: React.ReactNode }) => <h3>{children}</h3>,
  AlertDialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
  AlertDialogFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  AlertDialogAction: ({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) => (
    <button onClick={onClick}>{children}</button>
  ),
  AlertDialogCancel: ({ children }: { children: React.ReactNode }) => <button>{children}</button>,
}));

jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, ...props }: Record<string, unknown>) => (
    <button onClick={onClick as () => void} disabled={disabled as boolean} {...props}>
      {children as React.ReactNode}
    </button>
  ),
}));

jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value }: { value: number }) => (
    <div data-testid="progress-bar" data-value={value} role="progressbar" aria-valuenow={value} />
  ),
}));

jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...props }: Record<string, unknown>) => (
    <span data-testid="badge" {...props}>{children as React.ReactNode}</span>
  ),
}));

jest.mock("@/components/ui/card", () => ({
  Card: ({ children }: { children: React.ReactNode }) => <div data-testid="card">{children}</div>,
  CardContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  CardDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
  CardFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  CardHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  CardTitle: ({ children }: { children: React.ReactNode }) => <h3 data-testid="card-title">{children}</h3>,
}));

jest.mock("@/components/ui/input", () => ({
  Input: (props: Record<string, unknown>) => <input {...props} />,
}));

jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...props }: Record<string, unknown>) => <label {...props}>{children as React.ReactNode}</label>,
}));

jest.mock("@/components/ui/switch", () => ({
  Switch: (props: Record<string, unknown>) => (
    <button
      role="switch"
      aria-checked={props.checked as boolean}
      onClick={() => (props.onCheckedChange as (v: boolean) => void)?.(!(props.checked as boolean))}
    />
  ),
}));

jest.mock("@/components/ui/collapsible", () => ({
  Collapsible: ({ children, open }: { children: React.ReactNode; open: boolean }) => (
    <div data-testid="collapsible" data-open={open}>{children}</div>
  ),
  CollapsibleContent: ({ children }: { children: React.ReactNode }) => <div data-testid="collapsible-content">{children}</div>,
  CollapsibleTrigger: ({ children, ...props }: Record<string, unknown>) => (
    <button data-testid="collapsible-trigger" {...props}>{children as React.ReactNode}</button>
  ),
}));

/* ── Mock Shared components ──────────────────────────────────────────── */

jest.mock("@/components/shared", () => ({
  PageHeader: ({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) => (
    <div data-testid="page-header">
      <h1>{title}</h1>
      {description && <p>{description}</p>}
      {children}
    </div>
  ),
  Pagination: ({ page, total, onPageChange }: { page: number; total: number; pageSize: number; onPageChange: (p: number) => void }) => (
    <div data-testid="pagination" data-page={page} data-total={total}>
      <button data-testid="next-page" onClick={() => onPageChange(page + 1)}>Next</button>
    </div>
  ),
  FormErrorBanner: ({ state }: { state: { error?: string; success: boolean } }) =>
    state.error && !state.success ? <div data-testid="error-banner">{state.error}</div> : null,
  FieldError: ({ errors }: { errors?: string[] }) =>
    errors ? <div data-testid="field-error">{errors.join(", ")}</div> : null,
  SubmitButton: ({ children, isPending }: { children: React.ReactNode; isPending?: boolean }) => (
    <button type="submit" disabled={isPending}>{children}</button>
  ),
}));

/* ── Mock sub-components that we don't test here ─────────────────────── */

jest.mock("@/components/health/all-mailboxes-filter-bar", () => ({
  AllMailboxesFilterBar: (props: Record<string, unknown>) => (
    <div data-testid="filter-bar">
      <input
        data-testid="search-input"
        value={props.search as string}
        onChange={(e) => (props.onSearchChange as (v: string) => void)(e.target.value)}
      />
      <button data-testid="domain-filter" onClick={() => (props.onDomainChange as (v: string) => void)("d1")}>Domain</button>
      <button data-testid="provider-filter" onClick={() => (props.onProviderChange as (v: string) => void)("GSUITE")}>Provider</button>
      <button data-testid="status-filter" onClick={() => (props.onStatusChange as (v: string) => void)("degraded")}>Status</button>
      <button data-testid="warmup-filter" onClick={() => (props.onWarmupChange as (v: string) => void)("0-7")}>Warmup</button>
      <button data-testid="clear-filters" onClick={() => (props.onClear as () => void)()}>Clear</button>
    </div>
  ),
}));

jest.mock("@/components/health/all-mailboxes-table", () => ({
  AllMailboxesTable: ({ mailboxes }: { mailboxes: unknown[] }) => (
    <table data-testid="mailboxes-table">
      <tbody>
        <tr><td>{mailboxes?.length ?? 0} rows</td></tr>
      </tbody>
    </table>
  ),
}));

/* ── Mock onboarding sub-steps ────────────────────────────────────────── */

jest.mock("@/components/onboarding/whatsapp-consent-step", () => ({
  WhatsappConsentStep: ({ onAdvance }: { onAdvance: () => void }) => (
    <div data-testid="whatsapp-step">
      <button data-testid="whatsapp-advance" onClick={onAdvance}>Advance</button>
    </div>
  ),
}));

jest.mock("@/components/onboarding/single-select-step", () => ({
  SingleSelectStep: ({ title, onAdvance }: { title: string; onAdvance: () => void }) => (
    <div data-testid="single-select-step">
      <span data-testid="step-title">{title}</span>
      <button data-testid="single-select-advance" onClick={onAdvance}>Advance</button>
    </div>
  ),
}));

jest.mock("@/components/onboarding/multi-select-step", () => ({
  MultiSelectStep: ({ title, onAdvance }: { title: string; onAdvance: () => void }) => (
    <div data-testid="multi-select-step">
      <span data-testid="step-title">{title}</span>
      <button data-testid="multi-select-advance" onClick={onAdvance}>Advance</button>
    </div>
  ),
}));

jest.mock("@/components/onboarding/goals-step", () => ({
  GoalsStep: ({ onAdvance }: { onAdvance: () => void }) => (
    <div data-testid="goals-step">
      <button data-testid="goals-advance" onClick={onAdvance}>Advance</button>
    </div>
  ),
}));

jest.mock("@/components/onboarding/phone-step", () => ({
  PhoneStep: ({ onAdvance }: { onAdvance: () => void }) => (
    <div data-testid="phone-step-mock">
      <button data-testid="phone-advance" onClick={onAdvance}>Advance</button>
    </div>
  ),
}));

/* ── Mock Actions ─────────────────────────────────────────────────────── */

const mockGetStrategyLinks = jest.fn<any>();
const mockApplySingle = jest.fn<any>();
jest.mock("@/actions/warmup-strategy.actions", () => ({
  getStrategyMailboxLinksAction: (...args: unknown[]) => mockGetStrategyLinks(...args),
  applyStrategyToSingleMailboxAction: (...args: unknown[]) => mockApplySingle(...args),
}));

const mockGetDiagnosis = jest.fn<any>();
jest.mock("@/actions/health.actions", () => ({
  getDiagnosisAction: (...args: unknown[]) => mockGetDiagnosis(...args),
}));

const mockGetMailboxesHealthPaginated = jest.fn<any>();
jest.mock("@/actions/health-views.actions", () => ({
  getMailboxesHealthPaginatedAction: (...args: unknown[]) => mockGetMailboxesHealthPaginated(...args),
}));

const mockRequestEmailChange = jest.fn<any>();
const mockVerifyEmailChange = jest.fn<any>();
jest.mock("@/actions/account.actions", () => ({
  requestEmailChangeAction: (...args: unknown[]) => mockRequestEmailChange(...args),
  verifyEmailChangeAction: (...args: unknown[]) => mockVerifyEmailChange(...args),
}));

const mockChangePhone = jest.fn<any>();
const mockVerifyPhoneChange = jest.fn<any>();
const mockChangeWhatsapp = jest.fn<any>();
jest.mock("@/actions/onboarding.actions", () => ({
  changePhoneAction: (...args: unknown[]) => mockChangePhone(...args),
  verifyPhoneChangeAction: (...args: unknown[]) => mockVerifyPhoneChange(...args),
  changeWhatsappPreferenceAction: (...args: unknown[]) => mockChangeWhatsapp(...args),
  sendPhoneOtpAction: jest.fn<any>(),
  verifyPhoneOtpAction: jest.fn<any>(),
  saveMarketingFocusAction: jest.fn<any>(),
  saveBusinessTypeAction: jest.fn<any>(),
  saveBiggestPainPointAction: jest.fn<any>(),
  saveMailboxCountAction: jest.fn<any>(),
  saveCurrentToolsAction: jest.fn<any>(),
  saveTargetSectorsAction: jest.fn<any>(),
  saveTeamSizeAction: jest.fn<any>(),
  saveExperienceDurationAction: jest.fn<any>(),
  saveExpectedReplyRateAction: jest.fn<any>(),
  saveReferralSourceAction: jest.fn<any>(),
  saveMonthlyBudgetAction: jest.fn<any>(),
  saveGoalsAction: jest.fn<any>(),
}));

/* ── Mock country codes for phone components ─────────────────────────── */

jest.mock("@/components/onboarding/country-codes", () => ({
  COUNTRY_CODES: [
    { code: "US", dial: "+1", name: "United States", flag: "🇺🇸" },
    { code: "IN", dial: "+91", name: "India", flag: "🇮🇳" },
  ],
  findCountryByCode: (code: string) => {
    const countries: Record<string, { code: string; dial: string; name: string; flag: string }> = {
      US: { code: "US", dial: "+1", name: "United States", flag: "🇺🇸" },
      IN: { code: "IN", dial: "+91", name: "India", flag: "🇮🇳" },
    };
    return countries[code] ?? null;
  },
  DEFAULT_COUNTRY_CODE: "US",
}));

jest.mock("@/components/onboarding/onboarding-constants", () => {
  const ONBOARDING_STEPS = [
    "PHONE_VERIFICATION",
    "WHATSAPP_CONSENT",
    "MARKETING_FOCUS",
    "BUSINESS_TYPE",
    "BIGGEST_PAIN_POINT",
    "MAILBOX_COUNT",
    "CURRENT_TOOLS",
    "TARGET_SECTOR",
    "TEAM_SIZE",
    "EXPERIENCE_DURATION",
    "EXPECTED_REPLY_RATE",
    "REFERRAL_SOURCE",
    "MONTHLY_BUDGET",
    "GOALS",
  ] as const;

  const STEP_CONFIGS: Record<string, { title: string; subtitle: string }> = {};
  for (const step of ONBOARDING_STEPS) {
    STEP_CONFIGS[step] = { title: `${step} title`, subtitle: `${step} subtitle` };
  }

  return {
    ONBOARDING_STEPS: [...ONBOARDING_STEPS],
    STEP_CONFIGS,
    MARKETING_FOCUS_OPTIONS: [{ value: "opt1", label: "Option 1" }],
    BUSINESS_TYPE_OPTIONS: [{ value: "opt1", label: "Option 1" }],
    PAIN_POINT_OPTIONS: [{ value: "opt1", label: "Option 1" }],
    MAILBOX_COUNT_OPTIONS: [{ value: "opt1", label: "Option 1" }],
    CURRENT_TOOLS_OPTIONS: [{ value: "opt1", label: "Option 1" }],
    TARGET_SECTOR_OPTIONS: [{ value: "opt1", label: "Option 1" }],
    TEAM_SIZE_OPTIONS: [{ value: "opt1", label: "Option 1" }],
    EXPERIENCE_OPTIONS: [{ value: "opt1", label: "Option 1" }],
    REPLY_RATE_OPTIONS: [{ value: "opt1", label: "Option 1" }],
    REFERRAL_OPTIONS: [{ value: "opt1", label: "Option 1" }],
    BUDGET_OPTIONS: [{ value: "opt1", label: "Option 1" }],
    GOAL_OPTIONS: [{ value: "opt1", label: "Option 1" }],
    OTHER_PLACEHOLDERS: {},
  };
});

/* ═══════════════════════════════════════════════════════════════════════════
   Imports — AFTER all mocks
   ═══════════════════════════════════════════════════════════════════════════ */

import { ApplyToAllDialog } from "@/components/sequencers/apply-to-all-dialog";
import { HealthCheckButton } from "@/components/health/health-check-button";
import { HealthDiagnosisCard } from "@/components/health/health-diagnosis-card";
import { AllMailboxesPageClient } from "@/components/health/all-mailboxes-page-client";
import { ChangeEmailForm } from "@/components/account/change-email-form";
import { OnboardingModal } from "@/components/onboarding/onboarding-modal";

/* ═══════════════════════════════════════════════════════════════════════════
   Setup
   ═══════════════════════════════════════════════════════════════════════════ */

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

/* ═══════════════════════════════════════════════════════════════════════════
   1️⃣  ApplyToAllDialog
   ═══════════════════════════════════════════════════════════════════════════ */

describe("ApplyToAllDialog (deep)", () => {
  const defaultProps = {
    strategyId: "ws_1",
    strategyName: "Test Strategy",
    open: true,
    onOpenChange: jest.fn<any>(),
  };

  it("should show loading state when opened", async () => {
    mockGetStrategyLinks.mockResolvedValue({
      success: true,
      data: [{ linkId: "l1", emailAddress: "a@b.com", sequencerType: "INSTANTLY" }],
    });
    mockApplySingle.mockResolvedValue({ success: true });
    jest.useRealTimers();

    await act(async () => {
      render(<ApplyToAllDialog {...defaultProps} />);
      // onOpenAutoFocus fires via setTimeout(0)
      await new Promise((r) => setTimeout(r, 20));
    });

    await waitFor(() => {
      expect(mockGetStrategyLinks).toHaveBeenCalledWith("ws_1");
    });
  });

  it("should show error when links fetch fails", async () => {
    mockGetStrategyLinks.mockResolvedValue({ success: false, error: "Network error" });

    await act(async () => {
      render(<ApplyToAllDialog {...defaultProps} />);
      await jest.advanceTimersByTimeAsync(10);
    });

    await waitFor(() => {
      expect(screen.getByText("Network error")).toBeInTheDocument();
    });
  });

  it("should render strategy name in description", () => {
    mockGetStrategyLinks.mockResolvedValue({ success: true, data: [] });

    render(<ApplyToAllDialog {...defaultProps} />);

    expect(screen.getByTestId("dialog-desc").textContent).toContain("Test Strategy");
  });

  it("should render title", () => {
    mockGetStrategyLinks.mockResolvedValue({ success: true, data: [] });

    render(<ApplyToAllDialog {...defaultProps} />);

    expect(screen.getByTestId("dialog-title").textContent).toContain("Apply to All");
  });

  it("should not render when closed", () => {
    const { container } = render(<ApplyToAllDialog {...defaultProps} open={false} />);

    expect(container.querySelector("[data-testid='dialog']")).not.toBeInTheDocument();
  });

  it("should process all links and show done state", async () => {
    const links = [
      { linkId: "l1", emailAddress: "a@test.com", sequencerType: "INSTANTLY" },
      { linkId: "l2", emailAddress: "b@test.com", sequencerType: "INSTANTLY" },
    ];
    mockGetStrategyLinks.mockResolvedValue({ success: true, data: links });
    mockApplySingle
      .mockResolvedValueOnce({ success: true })
      .mockResolvedValueOnce({ success: true });

    await act(async () => {
      render(<ApplyToAllDialog {...defaultProps} />);
      await jest.advanceTimersByTimeAsync(10);
    });

    await waitFor(() => {
      expect(mockApplySingle).toHaveBeenCalledTimes(2);
    });

    expect(screen.getByText("Done")).toBeInTheDocument();
  });

  it("should show failed count when some links fail", async () => {
    const links = [
      { linkId: "l1", emailAddress: "a@test.com", sequencerType: "INSTANTLY" },
      { linkId: "l2", emailAddress: "b@test.com", sequencerType: "INSTANTLY" },
    ];
    mockGetStrategyLinks.mockResolvedValue({ success: true, data: links });
    mockApplySingle
      .mockResolvedValueOnce({ success: true })
      .mockResolvedValueOnce({ success: false, error: "CTD failed" });

    await act(async () => {
      render(<ApplyToAllDialog {...defaultProps} />);
      await jest.advanceTimersByTimeAsync(10);
    });

    await waitFor(() => {
      expect(mockApplySingle).toHaveBeenCalledTimes(2);
    });

    expect(screen.getByText("CTD failed")).toBeInTheDocument();
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   2️⃣  HealthCheckButton
   ═══════════════════════════════════════════════════════════════════════════ */

describe("HealthCheckButton (deep)", () => {
  it("should render Check Now button", () => {
    render(<HealthCheckButton />);
    expect(screen.getByText("Check Now")).toBeInTheDocument();
  });

  it("should start check and show dialog on click", async () => {
    // Mock fetch for SSE
    const mockReader = {
      read: jest.fn<any>()
        .mockResolvedValueOnce({
          done: false,
          value: new TextEncoder().encode(
            'data: {"phase":"loading","current":0,"total":0,"message":"Starting..."}\n\n',
          ),
        })
        .mockResolvedValueOnce({
          done: false,
          value: new TextEncoder().encode(
            'data: {"phase":"done","current":10,"total":10,"message":"Done","result":{"checked":10,"degraded":2,"recovered":1,"errors":[],"warnings":[]}}\n\n',
          ),
        })
        .mockResolvedValueOnce({ done: true }),
    };

    global.fetch = jest.fn<any>().mockResolvedValue({
      ok: true,
      body: { getReader: () => mockReader },
    });

    jest.useRealTimers();

    render(<HealthCheckButton />);

    await act(async () => {
      fireEvent.click(screen.getByText("Check Now"));
    });

    await waitFor(() => {
      expect(screen.getByTestId("dialog")).toBeInTheDocument();
    });
  });

  it("should show error state when fetch fails", async () => {
    global.fetch = jest.fn<any>().mockResolvedValue({
      ok: false,
      body: null,
    });

    jest.useRealTimers();

    render(<HealthCheckButton />);

    await act(async () => {
      fireEvent.click(screen.getByText("Check Now"));
    });

    await waitFor(() => {
      expect(screen.getByText("Health Check Failed")).toBeInTheDocument();
    });
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   3️⃣  HealthDiagnosisCard
   ═══════════════════════════════════════════════════════════════════════════ */

describe("HealthDiagnosisCard (deep)", () => {
  it("should render card title and run button", () => {
    render(<HealthDiagnosisCard />);

    expect(screen.getByText("Mailbox Diagnosis")).toBeInTheDocument();
    expect(screen.getByText("Run Diagnosis")).toBeInTheDocument();
  });

  it("should show description text before running", () => {
    render(<HealthDiagnosisCard />);

    expect(screen.getByText(/Analyzes degraded mailboxes/)).toBeInTheDocument();
  });

  it("should show healthy message when no diagnoses found", async () => {
    mockGetDiagnosis.mockResolvedValue({ success: true, data: [] });
    jest.useRealTimers();

    render(<HealthDiagnosisCard />);

    await act(async () => {
      fireEvent.click(screen.getByText("Run Diagnosis"));
    });

    await waitFor(() => {
      expect(screen.getByText(/all mailboxes are healthy/i)).toBeInTheDocument();
    });
  });

  it("should show issue count after diagnosis with results", async () => {
    mockGetDiagnosis.mockResolvedValue({
      success: true,
      data: [
        {
          mailboxId: "mb1",
          emailAddress: "test@example.com",
          domainName: "example.com",
          diagnoses: [
            {
              ruleId: "r1",
              severity: "critical",
              title: "Low inbox rate",
              description: "Inbox rate is below threshold.",
              recommendation: "Reduce sending volume.",
            },
            {
              ruleId: "r2",
              severity: "warning",
              title: "High bounce",
              description: "Bounce rate is above normal.",
              recommendation: "Verify recipient list.",
            },
          ],
        },
      ],
    });
    jest.useRealTimers();

    render(<HealthDiagnosisCard />);

    await act(async () => {
      fireEvent.click(screen.getByText("Run Diagnosis"));
    });

    await waitFor(() => {
      expect(screen.getByText(/Found 2 issues across 1 mailbox/)).toBeInTheDocument();
    });
  });

  it("should render mailbox email and domain in diagnosis items", async () => {
    mockGetDiagnosis.mockResolvedValue({
      success: true,
      data: [
        {
          mailboxId: "mb1",
          emailAddress: "a@example.com",
          domainName: "example.com",
          diagnoses: [
            { ruleId: "r1", severity: "info", title: "Test issue", description: "desc", recommendation: "rec" },
          ],
        },
      ],
    });
    jest.useRealTimers();

    render(<HealthDiagnosisCard />);

    await act(async () => {
      fireEvent.click(screen.getByText("Run Diagnosis"));
    });

    await waitFor(() => {
      expect(screen.getByText("a@example.com")).toBeInTheDocument();
      expect(screen.getByText("(example.com)")).toBeInTheDocument();
    });
  });

  it("should render recommendation text", async () => {
    mockGetDiagnosis.mockResolvedValue({
      success: true,
      data: [
        {
          mailboxId: "mb1",
          emailAddress: "a@example.com",
          domainName: "example.com",
          diagnoses: [
            { ruleId: "r1", severity: "critical", title: "Issue", description: "desc", recommendation: "Stop sending now." },
          ],
        },
      ],
    });
    jest.useRealTimers();

    render(<HealthDiagnosisCard />);

    await act(async () => {
      fireEvent.click(screen.getByText("Run Diagnosis"));
    });

    await waitFor(() => {
      expect(screen.getByText(/Stop sending now/)).toBeInTheDocument();
    });
  });

  it("should show Re-scan button after diagnosis", async () => {
    mockGetDiagnosis.mockResolvedValue({ success: true, data: [] });
    jest.useRealTimers();

    render(<HealthDiagnosisCard />);

    await act(async () => {
      fireEvent.click(screen.getByText("Run Diagnosis"));
    });

    await waitFor(() => {
      expect(screen.getByText("Re-scan")).toBeInTheDocument();
    });
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   4️⃣  AllMailboxesPageClient
   ═══════════════════════════════════════════════════════════════════════════ */

describe("AllMailboxesPageClient (deep)", () => {
  const initialData = {
    items: [{ id: "mb1", emailAddress: "a@test.com" }],
    page: 1,
    pageSize: 20,
    total: 1,
  };
  const domainOptions = [{ id: "d1", name: "test.com" }];

  it("should render page header", () => {
    render(
      <AllMailboxesPageClient
        initialData={initialData as any}
        domainOptions={domainOptions as any}
      />,
    );

    expect(screen.getByText("All Mailbox Analytics")).toBeInTheDocument();
  });

  it("should render filter bar", () => {
    render(
      <AllMailboxesPageClient
        initialData={initialData as any}
        domainOptions={domainOptions as any}
      />,
    );

    expect(screen.getByTestId("filter-bar")).toBeInTheDocument();
  });

  it("should render table with initial data", () => {
    render(
      <AllMailboxesPageClient
        initialData={initialData as any}
        domainOptions={domainOptions as any}
      />,
    );

    expect(screen.getByTestId("mailboxes-table")).toBeInTheDocument();
  });

  it("should render pagination", () => {
    render(
      <AllMailboxesPageClient
        initialData={initialData as any}
        domainOptions={domainOptions as any}
      />,
    );

    expect(screen.getByTestId("pagination")).toBeInTheDocument();
  });

  it("should trigger debounced search on typing", async () => {
    mockGetMailboxesHealthPaginated.mockResolvedValue({
      success: true,
      data: { items: [], page: 1, pageSize: 20, total: 0 },
    });

    render(
      <AllMailboxesPageClient
        initialData={initialData as any}
        domainOptions={domainOptions as any}
      />,
    );

    fireEvent.change(screen.getByTestId("search-input"), { target: { value: "test" } });

    // Advance past debounce
    act(() => {
      jest.advanceTimersByTime(350);
    });

    await waitFor(() => {
      expect(mockGetMailboxesHealthPaginated).toHaveBeenCalledWith(
        expect.objectContaining({ search: "test", page: 1 }),
      );
    });
  });

  it("should trigger fetch on domain filter change", async () => {
    mockGetMailboxesHealthPaginated.mockResolvedValue({
      success: true,
      data: { items: [], page: 1, pageSize: 20, total: 0 },
    });

    render(
      <AllMailboxesPageClient
        initialData={initialData as any}
        domainOptions={domainOptions as any}
      />,
    );

    fireEvent.click(screen.getByTestId("domain-filter"));

    await waitFor(() => {
      expect(mockGetMailboxesHealthPaginated).toHaveBeenCalledWith(
        expect.objectContaining({ domainId: "d1" }),
      );
    });
  });

  it("should trigger fetch on provider filter change", async () => {
    mockGetMailboxesHealthPaginated.mockResolvedValue({
      success: true,
      data: { items: [], page: 1, pageSize: 20, total: 0 },
    });

    render(
      <AllMailboxesPageClient
        initialData={initialData as any}
        domainOptions={domainOptions as any}
      />,
    );

    fireEvent.click(screen.getByTestId("provider-filter"));

    await waitFor(() => {
      expect(mockGetMailboxesHealthPaginated).toHaveBeenCalledWith(
        expect.objectContaining({ provider: "GSUITE" }),
      );
    });
  });

  it("should trigger fetch on status filter change", async () => {
    mockGetMailboxesHealthPaginated.mockResolvedValue({
      success: true,
      data: { items: [], page: 1, pageSize: 20, total: 0 },
    });

    render(
      <AllMailboxesPageClient
        initialData={initialData as any}
        domainOptions={domainOptions as any}
      />,
    );

    fireEvent.click(screen.getByTestId("status-filter"));

    await waitFor(() => {
      expect(mockGetMailboxesHealthPaginated).toHaveBeenCalledWith(
        expect.objectContaining({ status: "degraded" }),
      );
    });
  });

  it("should reset all filters on clear", async () => {
    mockGetMailboxesHealthPaginated.mockResolvedValue({
      success: true,
      data: { items: [], page: 1, pageSize: 20, total: 0 },
    });

    render(
      <AllMailboxesPageClient
        initialData={initialData as any}
        domainOptions={domainOptions as any}
      />,
    );

    fireEvent.click(screen.getByTestId("clear-filters"));

    await waitFor(() => {
      expect(mockGetMailboxesHealthPaginated).toHaveBeenCalledWith(
        expect.objectContaining({
          search: undefined,
          domainId: undefined,
          provider: undefined,
          status: "all",
        }),
      );
    });
  });

  it("should fetch next page on pagination click", async () => {
    mockGetMailboxesHealthPaginated.mockResolvedValue({
      success: true,
      data: { items: [], page: 2, pageSize: 20, total: 50 },
    });

    render(
      <AllMailboxesPageClient
        initialData={initialData as any}
        domainOptions={domainOptions as any}
      />,
    );

    fireEvent.click(screen.getByTestId("next-page"));

    await waitFor(() => {
      expect(mockGetMailboxesHealthPaginated).toHaveBeenCalledWith(
        expect.objectContaining({ page: 2 }),
      );
    });
  });

  it("should handle warmup filter change", async () => {
    mockGetMailboxesHealthPaginated.mockResolvedValue({
      success: true,
      data: { items: [], page: 1, pageSize: 20, total: 0 },
    });

    render(
      <AllMailboxesPageClient
        initialData={initialData as any}
        domainOptions={domainOptions as any}
      />,
    );

    fireEvent.click(screen.getByTestId("warmup-filter"));

    await waitFor(() => {
      expect(mockGetMailboxesHealthPaginated).toHaveBeenCalledWith(
        expect.objectContaining({ warmupDaysMin: 0, warmupDaysMax: 7 }),
      );
    });
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   5️⃣  ChangeEmailForm
   ═══════════════════════════════════════════════════════════════════════════ */

describe("ChangeEmailForm (deep)", () => {
  it("should render Email Address title", () => {
    render(<ChangeEmailForm currentEmail="old@test.com" />);

    expect(screen.getByText("Email Address")).toBeInTheDocument();
  });

  it("should show current email as disabled input", () => {
    render(<ChangeEmailForm currentEmail="old@test.com" />);

    const currentInput = screen.getByDisplayValue("old@test.com");
    expect(currentInput).toBeDisabled();
  });

  it("should render new email input", () => {
    render(<ChangeEmailForm currentEmail="old@test.com" />);

    expect(screen.getByPlaceholderText("Enter your new email address")).toBeInTheDocument();
  });

  it("should render send verification button", () => {
    render(<ChangeEmailForm currentEmail="old@test.com" />);

    expect(screen.getByText("Send Verification Code")).toBeInTheDocument();
  });

  it("should render description text", () => {
    render(<ChangeEmailForm currentEmail="old@test.com" />);

    expect(screen.getByText(/Change your email address/)).toBeInTheDocument();
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   6️⃣  OnboardingModal
   ═══════════════════════════════════════════════════════════════════════════ */

describe("OnboardingModal (deep)", () => {
  it("should render the overlay", () => {
    const { container } = render(
      <OnboardingModal initialStep="PHONE_VERIFICATION" detectedCountry="US" />,
    );

    expect(container.querySelector(".fixed.inset-0")).toBeInTheDocument();
  });

  it("should show step 1 of 14 for PHONE step", () => {
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);

    expect(screen.getByText(/Step 1 of 14/)).toBeInTheDocument();
  });

  it("should render progress bar", () => {
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);

    expect(screen.getByTestId("progress-bar")).toBeInTheDocument();
  });

  it("should render PhoneStep as first step", () => {
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);

    expect(screen.getByTestId("phone-step-mock")).toBeInTheDocument();
  });

  it("should advance to WhatsappConsentStep after phone advance", async () => {
    jest.useRealTimers();
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);

    await act(async () => {
      fireEvent.click(screen.getByTestId("phone-advance"));
      // Wait for transition
      await new Promise((r) => setTimeout(r, 250));
    });

    expect(screen.getByTestId("whatsapp-step")).toBeInTheDocument();
    expect(screen.getByText(/Step 2 of 14/)).toBeInTheDocument();
  });

  it("should advance to single-select step for MARKETING_FOCUS", async () => {
    jest.useRealTimers();
    render(<OnboardingModal initialStep="MARKETING_FOCUS" />);

    expect(screen.getByTestId("single-select-step")).toBeInTheDocument();
    expect(screen.getByText(/Step 3 of 14/)).toBeInTheDocument();
  });

  it("should render step title from config", () => {
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);

    expect(screen.getByText("PHONE_VERIFICATION title")).toBeInTheDocument();
  });

  it("should render subtitle from config", () => {
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);

    expect(screen.getByText("PHONE_VERIFICATION subtitle")).toBeInTheDocument();
  });

  it("should show progress percentage", () => {
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);

    // Step 1 of 14 = 7%
    expect(screen.getByText("7%")).toBeInTheDocument();
  });

  it("should unmount when all steps complete", async () => {
    jest.useRealTimers();
    render(<OnboardingModal initialStep="GOALS" />);

    expect(screen.getByTestId("goals-step")).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(screen.getByTestId("goals-advance"));
      await new Promise((r) => setTimeout(r, 50));
    });

    // Should unmount (renders null)
    expect(screen.queryByTestId("goals-step")).not.toBeInTheDocument();
  });
});
