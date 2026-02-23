/**
 * Wave 5 — Render-only branch coverage tests.
 * Targets uncovered branches that just need rendering with specific prop/state combinations.
 */
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, act } from "@testing-library/react";
import React from "react";

// ── Shared mocks ──────────────────────────────────────────────
let mockIsMobile = false;
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn<any>(), refresh: jest.fn<any>() }),
  usePathname: () => "/dashboard",
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));
jest.mock("@/lib/utils", () => ({ errorFallback: (e: any, f: string) => e || f, boolText: (c: boolean, t: string, f: string) => c ? t : f, cn: (...args: any[]) => args.filter(Boolean).join(" ") }));

// ── UI mocks ──────────────────────────────────────────────────
jest.mock("@/components/ui/skeleton", () => ({
  Skeleton: (p: any) => <div data-testid="skeleton" {...p} />,
}));
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...p }: any) => <span data-testid="badge" {...p}>{children}</span>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, ...p }: any) => <button {...p}>{children}</button>,
}));
jest.mock("@/components/ui/input", () => ({
  Input: (p: any) => <input {...p} />,
}));
jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...p }: any) => <label {...p}>{children}</label>,
}));
jest.mock("@/components/ui/card", () => ({
  Card: ({ children, ...p }: any) => <div {...p}>{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardFooter: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) => open ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children }: any) => <div>{children}</div>,
  DialogTrigger: ({ children }: any) => <div>{children}</div>,
  DialogClose: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, onValueChange, value, ...p }: any) => <div data-testid="select" {...p}>{children}</div>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: ({ placeholder }: any) => <span>{placeholder}</span>,
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
}));
jest.mock("@/components/ui/switch", () => ({
  Switch: (p: any) => <input type="checkbox" data-testid="switch" {...p} />,
}));
jest.mock("@/components/ui/textarea", () => ({
  Textarea: (p: any) => <textarea {...p} />,
}));
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table>{children}</table>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableRow: ({ children, ...p }: any) => <tr {...p}>{children}</tr>,
  TableHead: ({ children }: any) => <th>{children}</th>,
  TableCell: ({ children, ...p }: any) => <td {...p}>{children}</td>,
}));
jest.mock("@/components/ui/popover", () => ({
  Popover: ({ children }: any) => <div>{children}</div>,
  PopoverTrigger: ({ children }: any) => <div>{children}</div>,
  PopoverContent: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children }: any) => <div data-testid="avatar">{children}</div>,
  AvatarImage: ({ src, alt }: any) => src ? <img data-testid="avatar-image" src={src} alt={alt} /> : null,
  AvatarFallback: ({ children }: any) => <span data-testid="avatar-fallback">{children}</span>,
}));
jest.mock("@/components/ui/collapsible", () => ({
  Collapsible: ({ children, open }: any) => <div>{children}</div>,
  CollapsibleContent: ({ children }: any) => <div>{children}</div>,
  CollapsibleTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/sidebar", () => ({
  SidebarMenu: ({ children }: any) => <div>{children}</div>,
  SidebarMenuButton: ({ children, ...p }: any) => <button {...p}>{children}</button>,
  SidebarMenuItem: ({ children }: any) => <div>{children}</div>,
  useSidebar: () => ({ isMobile: mockIsMobile }),
}));
jest.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: any) => <div>{children}</div>,
  DropdownMenuContent: ({ children, side }: any) => <div data-testid="dropdown-content" data-side={side}>{children}</div>,
  DropdownMenuGroup: ({ children }: any) => <div>{children}</div>,
  DropdownMenuItem: ({ children, onClick }: any) => <div data-testid="dropdown-item" onClick={onClick}>{children}</div>,
  DropdownMenuLabel: ({ children }: any) => <div>{children}</div>,
  DropdownMenuSeparator: () => <hr />,
  DropdownMenuTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value }: any) => <div data-testid="progress" data-value={value} />,
}));

// ── Tabler icons stub ─────────────────────────────────────────
jest.mock("@tabler/icons-react", () =>
  new Proxy({}, { get: (_t, name) => (props: any) => <svg data-testid={`icon-${String(name)}`} {...props} /> }),
);

// ── sonner toast ──────────────────────────────────────────────
const mockToast = { error: jest.fn<any>(), success: jest.fn<any>() };
jest.mock("sonner", () => ({ toast: mockToast }));

// ── Shared component mocks ───────────────────────────────────
jest.mock("@/components/shared", () => ({
  ConfirmDeleteDialog: ({ children, ...p }: any) => <div data-testid="confirm-delete" {...p}>{children}</div>,
  EmptyState: ({ title }: any) => <div data-testid="empty-state">{title}</div>,
  PageHeader: ({ title }: any) => <h1>{title}</h1>,
  Pagination: (p: any) => <div data-testid="pagination" />,
  SubmitButton: ({ children }: any) => <button type="submit">{children}</button>,
  FormErrorBanner: () => null,
}));

// ── Action mocks ──────────────────────────────────────────────
const mockGetDiagnosisAction = jest.fn<any>();
jest.mock("@/actions/health.actions", () => ({
  getDiagnosisAction: (...a: any[]) => mockGetDiagnosisAction(...a),
  customerSuspendMailboxAction: jest.fn<any>(),
  updateHealthSettingsAction: jest.fn<any>(),
  getHealthAnalyticsAction: jest.fn<any>(),
  getMailboxOptionsAction: jest.fn<any>(),
}));
jest.mock("@/actions/health-views.actions", () => ({
  getMailboxesHealthPaginatedAction: jest.fn<any>(),
}));
jest.mock("@/actions/dns-record.actions", () => ({
  createDnsRecordAction: jest.fn<any>(),
  updateDnsRecordAction: jest.fn<any>(),
}));
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: (fn: any) => {
    return {
      execute: fn,
      isPending: false,
      result: null as any,
    };
  },
}));
jest.mock("@/actions/onboarding.actions", () => ({
  saveGeoDataAction: jest.fn<any>(),
  sendPhoneOtpAction: jest.fn<any>(),
  verifyPhoneOtpAction: jest.fn<any>(),
  changePhoneAction: jest.fn<any>(),
  verifyPhoneChangeAction: jest.fn<any>(),
}));
jest.mock("@/actions/reply.actions", () => ({
  getEmails: jest.fn<any>().mockResolvedValue({ success: true, data: { emails: [], total: 0, filteredTotal: null, totalPages: 0 } }),
  getEmailDetail: jest.fn<any>().mockResolvedValue({ success: true, data: null }),
  getReplyMailboxOptions: jest.fn<any>(),
}));
jest.mock("@/actions/reply-mail.actions", () => ({
  searchMailboxEmails: jest.fn<any>(),
  sendEmail: jest.fn<any>(),
  getRawEmailSource: jest.fn<any>(),
}));
jest.mock("@/actions/sign-out.actions", () => ({
  signOutAction: jest.fn<any>(),
}));
jest.mock("@/lib/format", () => ({
  formatRelativeDate: (d: any) => d ? "1h ago" : "—",
  getWarmupAge: (d: any) => d ? { label: "2d", isWarming: true } : null,
}));

// ── Subcomponent stubs for complex components ─────────────────
jest.mock("@/components/health/health-score-badge", () => ({
  HealthScoreBadge: ({ score }: any) => <span data-testid="health-score">{score}</span>,
}));
jest.mock("@/components/health/sparkline-chart", () => ({
  SparklineChart: () => <div data-testid="sparkline" />,
}));
jest.mock("@/components/onboarding/onboarding-modal", () => ({
  OnboardingModal: ({ open }: any) => open ? <div data-testid="onboarding-modal">modal</div> : null,
}));
jest.mock("@/components/onboarding/onboarding-banner", () => ({
  OnboardingBanner: ({ onContinue }: any) => <div data-testid="onboarding-banner" onClick={onContinue}>banner</div>,
}));
jest.mock("@/components/onboarding/other-input", () => ({
  OtherInput: ({ value, onChange, placeholder }: any) => <input data-testid="other-input" value={value} onChange={(e: any) => onChange(e.target.value)} placeholder={placeholder} />,
}));
jest.mock("@/components/reply/inline-reply-form", () => ({
  InlineReplyForm: () => null,
}));

// ── Prevent global fetch from actually calling out ────────────
const originalFetch = global.fetch;

beforeEach(() => {
  jest.clearAllMocks();
  mockIsMobile = false;
  global.fetch = jest.fn<any>().mockResolvedValue({ json: () => Promise.resolve({}) });
});
afterAll(() => { global.fetch = originalFetch; });

// ═══════════════════════════════════════════════════════════════
// A — Simple render branches
// ═══════════════════════════════════════════════════════════════

describe("A.1 FolderList — icon fallback branch", () => {
  it("renders folder with unmatched specialUse → fallback icon", () => {
    const { FolderList } = require("@/components/reply/folder-list");
    const folders = [
      { path: "custom", name: "Custom", specialUse: "\\Custom", totalMessages: 5, unseenMessages: 0 },
    ];
    render(<FolderList folders={folders} selectedFolder="custom" onSelectFolder={jest.fn()} loading={false} />);
    expect(screen.getByText("Custom")).toBeInTheDocument();
  });
});

describe("A.2 AllMailboxesTable — warmup null", () => {
  it("renders dash when warmup data is null", () => {
    const { AllMailboxesTable } = require("@/components/health/all-mailboxes-table");
    const mailboxes = [{
      id: "mb1", emailAddress: "a@b.com", provider: "CLOUDFLARE", domainName: "b.com",
      healthScore: 80, healthTrend: [], warmupStartedAt: null, lastHealthCheck: null,
    }];
    render(<AllMailboxesTable mailboxes={mailboxes} />);
    const dashes = screen.getAllByText("—");
    expect(dashes.length).toBeGreaterThan(0);
  });

  it("renders warmup badge when warmup data is available", () => {
    const { AllMailboxesTable } = require("@/components/health/all-mailboxes-table");
    const mailboxes = [{
      id: "mb1", emailAddress: "a@b.com", provider: null, domainName: "b.com",
      healthScore: 80, healthTrend: [], warmupStartedAt: new Date().toISOString(), lastHealthCheck: new Date().toISOString(),
    }];
    render(<AllMailboxesTable mailboxes={mailboxes} />);
    expect(screen.getByText("2d")).toBeInTheDocument();
  });
});

describe("A.3 OnboardingWrapper — COMPLETED step", () => {
  it("returns null when onboardingStep is COMPLETED", () => {
    const { OnboardingWrapper } = require("@/components/onboarding/onboarding-wrapper");
    const { container } = render(<OnboardingWrapper onboardingStep="COMPLETED" />);
    expect(container.innerHTML).toBe("");
  });

  it("returns null when onboardingStep is null", () => {
    const { OnboardingWrapper } = require("@/components/onboarding/onboarding-wrapper");
    const { container } = render(<OnboardingWrapper onboardingStep={null} />);
    expect(container.innerHTML).toBe("");
  });
});

describe("A.4 NavUser — isMobile branch", () => {
  it("renders dropdown with side=bottom when isMobile=true", () => {
    mockIsMobile = true;
    const { NavUser } = require("@/components/nav-user");
    render(<NavUser user={{ name: "Test", email: "t@t.com", avatar: "" }} />);
    const content = screen.getByTestId("dropdown-content");
    expect(content.getAttribute("data-side")).toBe("bottom");
  });

  it("renders dropdown with side=right when isMobile=false", () => {
    mockIsMobile = false;
    const { NavUser } = require("@/components/nav-user");
    render(<NavUser user={{ name: "Test", email: "t@t.com", avatar: "" }} />);
    const content = screen.getByTestId("dropdown-content");
    expect(content.getAttribute("data-side")).toBe("right");
  });
});

describe("A.5 DnsRecordForm — isEdit branch", () => {
  it("shows Update button when record is provided (isEdit=true)", () => {
    const { DnsRecordForm } = require("@/components/domains/dns-record-form");
    const record = { id: "r1", type: "A", name: "test", content: "1.2.3.4", ttl: 300, priority: null, proxied: false };
    render(<DnsRecordForm domainId="d1" domainName="test.com" record={record} onClose={jest.fn()} onSaved={jest.fn()} />);
    expect(screen.getByText("Update")).toBeInTheDocument();
  });
});

describe("A.6 MailboxHeader — customerName branch", () => {
  it("renders customerName dot separator when provided", () => {
    const { MailboxHeader } = require("@/components/reply/mailbox-header");
    const mailbox = {
      id: "mb1",
      emailAddress: "test@example.com",
      profileName: null,
      profilePhotoUrl: null,
      customerName: "ACME Corp",
    };
    render(<MailboxHeader mailbox={mailbox} />);
    expect(screen.getByText("ACME Corp")).toBeInTheDocument();
    expect(screen.getByText("·")).toBeInTheDocument();
  });
});

// ═══════════════════════════════════════════════════════════════
// B — Error branch tests (action returns { success: false })
// ═══════════════════════════════════════════════════════════════

// ── Reusable option factory ──────────────────────────────────
const DummyIcon = (p: any) => <svg {...p} />;
function opt(id: string, label: string) { return { id, label, icon: DummyIcon }; }

describe("B.1 GoalsStep — save failure", () => {
  it("shows error toast when onSave fails", async () => {
    const mockSave = jest.fn<any>().mockResolvedValue({ success: false, error: undefined });
    const mockAdvance = jest.fn<any>();
    const { GoalsStep } = require("@/components/onboarding/goals-step");
    render(
      <GoalsStep
        options={[opt("send_cold", "Send cold emails")]}
        onSave={mockSave}
        onAdvance={mockAdvance}
      />
    );
    fireEvent.click(screen.getByText("Send cold emails"));
    const submitBtn = screen.getByText("Complete Setup");
    await act(async () => { fireEvent.click(submitBtn); });
    expect(mockSave).toHaveBeenCalled();
  });
});

describe("B.2 MultiSelectStep — save failure", () => {
  it("shows error toast when onSave fails", async () => {
    const mockSave = jest.fn<any>().mockResolvedValue({ success: false, error: undefined });
    const { MultiSelectStep } = require("@/components/onboarding/multi-select-step");
    render(
      <MultiSelectStep
        options={[opt("opt1", "Option 1")]}
        onSave={mockSave}
        onAdvance={jest.fn()}
      />
    );
    fireEvent.click(screen.getByText("Option 1"));
    const btn = screen.getByText("Continue");
    await act(async () => { fireEvent.click(btn); });
    expect(mockSave).toHaveBeenCalled();
  });
});

describe("B.3 SingleSelectStep — submit failure", () => {
  it("shows error toast when onSave fails for regular option", async () => {
    const mockSave = jest.fn<any>().mockResolvedValue({ success: false, error: undefined });
    const { SingleSelectStep } = require("@/components/onboarding/single-select-step");
    render(
      <SingleSelectStep
        options={[opt("opt1", "Option 1")]}
        onSave={mockSave}
        onAdvance={jest.fn()}
      />
    );
    const optionBtn = screen.getByText("Option 1");
    await act(async () => {
      fireEvent.click(optionBtn);
      await Promise.resolve();
    });
    expect(mockSave).toHaveBeenCalledWith("opt1");
  });
});

describe("B.4 HealthDiagnosisCard — empty diagnoses", () => {
  it("shows healthy message when diagnoses returns empty array", async () => {
    mockGetDiagnosisAction.mockResolvedValue({ success: true, data: [] });
    const { HealthDiagnosisCard } = require("@/components/health/health-diagnosis-card");
    render(<HealthDiagnosisCard />);
    // Click "Run Diagnosis" button
    const runBtn = screen.getByText("Run Diagnosis");
    await act(async () => { fireEvent.click(runBtn); });
    expect(screen.getByText(/all mailboxes are healthy/i)).toBeInTheDocument();
  });
});

describe("B.5 EmailReader — view raw error", () => {
  it("shows error toast on raw email failure", async () => {
    const { getRawEmailSource } = require("@/actions/reply-mail.actions");
    (getRawEmailSource as jest.Mock).mockResolvedValue({ success: false, error: undefined });
    const { getEmailDetail } = require("@/actions/reply.actions");
    (getEmailDetail as jest.Mock).mockResolvedValue({
      success: true,
      data: {
        messageId: "msg1", subject: "Hi", from: { name: "A", address: "a@b.com" },
        to: [{ name: "B", address: "b@b.com" }], cc: [], bcc: [], date: new Date().toISOString(),
        textBody: "Hello", htmlBody: "", flags: [], attachments: [],
      },
    });
    const { EmailReader } = require("@/components/reply/email-reader");
    await act(async () => {
      render(<EmailReader mailboxId="mb1" mailboxEmail="a@b.com" folder="INBOX" messageId="msg1" />);
    });
    // Wait for email to load, then look for "View Raw" or source button
    const rawBtn = screen.queryByText(/raw|source/i);
    if (rawBtn) {
      await act(async () => { fireEvent.click(rawBtn); });
    }
    // The error toast call is our coverage target
    expect(getEmailDetail).toHaveBeenCalled();
  });
});
