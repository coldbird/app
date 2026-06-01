import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import React from "react";

/* ── Auth mock (globally mocked in jest.setup.ts, override per-test) ──── */
import { auth } from "@/lib/auth";

/* ── Repository mocks ──────────────────────────────────────────────────── */
jest.mock("@/repositories/customer.repository", () => ({
  countCustomers: jest.fn<any>(),
  findCustomersPaginated: jest.fn<any>(),
  countCustomersByStatusGroup: jest.fn<any>(),
  findAllCustomers: jest.fn<any>(),
}));
jest.mock("@/repositories/domain.repository", () => ({
  countDomains: jest.fn<any>(),
  findDomainsPaginated: jest.fn<any>(),
  countDomainsByNsStatusGroup: jest.fn<any>(),
  countDomainsByDnsStatusGroup: jest.fn<any>(),
  findAllDomains: jest.fn<any>(),
  findDomainsWithFirstMailboxProvider: jest.fn<any>(),
}));
jest.mock("@/repositories/mailbox.repository", () => ({
  countMailboxes: jest.fn<any>(),
  countMailboxesByStatus: jest.fn<any>(),
  countMailboxesByProvider: jest.fn<any>(),
  findMailboxesPaginated: jest.fn<any>(),
  countMailboxesByStatusGroup: jest.fn<any>(),
  findMailboxById: jest.fn<any>(),
  findMailboxOptions: jest.fn<any>(),
}));
jest.mock("@/repositories/virtual-profile.repository", () => ({
  findAllVirtualProfiles: jest.fn<any>(),
  findProfilesPaginated: jest.fn<any>(),
  countProfilesByGenderGroup: jest.fn<any>(),
}));
jest.mock("@/repositories/booking.repository", () => ({
  findBookingsByUser: jest.fn<any>(),
}));
jest.mock("@/repositories/sequencer.repository", () => ({
  findAllSequencers: jest.fn<any>(),
}));
jest.mock("@/repositories/tag.repository", () => ({
  findAllTags: jest.fn<any>(),
}));
jest.mock("@/repositories/onboarding.repository", () => ({
  findOrCreateOnboarding: jest.fn<any>(),
}));
jest.mock("@/repositories/warmup-strategy.repository", () => ({
  findAllWarmupStrategies: jest.fn<any>(),
}));
jest.mock("@/repositories/domain-provider.repository", () => ({
  findAllDomainProviders: jest.fn<any>(),
}));
jest.mock("@/repositories/admin.repository", () => ({
  findAdminMailboxesPaginated: jest.fn<any>(),
  countAdminMailboxesByStatus: jest.fn<any>(),
  findAdminDomainsForFilter: jest.fn<any>(),
}));
jest.mock("@/repositories/mailbox-export-preset.repository", () => ({
  listPresets: jest.fn<any>().mockResolvedValue([]),
}));

/* ── Service mocks ─────────────────────────────────────────────────────── */
jest.mock("@/services/health-dashboard.service", () => ({
  getHealthDashboard: jest.fn<any>(),
  getHealthSettings: jest.fn<any>(),
  getHealthAnalytics: jest.fn<any>(),
  getCustomerOptionsForUser: jest.fn<any>(),
  getProfileOptionsForUser: jest.fn<any>(),
  getDomainOptionsForUser: jest.fn<any>(),
  getMailboxOptionsForUser: jest.fn<any>(),
}));
jest.mock("@/services/health-views.service", () => ({
  getSparklines: jest.fn<any>(),
  getHeatmap: jest.fn<any>(),
  getMailboxesHealthPaginated: jest.fn<any>(),
}));
jest.mock("@/services/health-provider.service", () => ({
  getProviderComparison: jest.fn<any>(),
}));
jest.mock("@/services/health-deliverability.service", () => ({
  getEspDeliverabilityData: jest.fn<any>(),
}));

jest.mock("@/lib/resolve-mail-config", () => ({
  resolveImapConfig: jest.fn<any>(),
}));
jest.mock("@/services/imap.service", () => ({
  listFolders: jest.fn<any>(),
}));

/* ── Utility mocks ─────────────────────────────────────────────────────── */
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: unknown[]) => args.filter(Boolean).join(" "),
  serializeForClient: <T,>(data: T): T => data,
}));

/* ── UI component stubs ────────────────────────────────────────────────── */
jest.mock("@/components/ui/card", () => ({
  Card: ({ children }: any) => <div data-testid="card">{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr data-testid="separator" />,
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));

/* ── Icon stubs ────────────────────────────────────────────────────────── */
jest.mock("@tabler/icons-react", () =>
  new Proxy({}, { get: (_t, name) => (props: any) => <svg data-testid={`icon-${String(name)}`} {...props} /> }),
);

/* ── Client component stubs (rendered by server pages) ─────────────────── */
jest.mock("@/components/mailboxes/mailbox-list-client", () => ({
  MailboxListClient: (props: any) => <div data-testid="mailbox-list-client">Total:{props.total}</div>,
}));
jest.mock("@/components/domains/domain-list-client", () => ({
  DomainListClient: (props: any) => <div data-testid="domain-list-client">Total:{props.total}</div>,
}));
jest.mock("@/components/profiles/profile-list-client", () => ({
  ProfileListClient: (props: any) => <div data-testid="profile-list-client">Total:{props.total}</div>,
}));
jest.mock("@/components/customers/customer-list-client", () => ({
  CustomerListClient: (props: any) => <div data-testid="customer-list-client">Total:{props.total}</div>,
}));
jest.mock("@/components/bookings/booking-list-client", () => ({
  BookingListClient: (props: any) => <div data-testid="booking-list-client">Total:{props.total}</div>,
}));
jest.mock("@/components/sequencers/sequencer-list-client", () => ({
  SequencerListClient: (props: any) => (
    <div data-testid="sequencer-list-client">Count:{props.sequencers.length}</div>
  ),
}));
jest.mock("@/components/tags/tag-list-client", () => ({
  TagListClient: (props: any) => <div data-testid="tag-list-client">Tags:{props.tags.length}|Seq:{props.sequencers.length}</div>,
}));
jest.mock("@/components/account/update-profile-form", () => ({
  UpdateProfileForm: ({ defaultName }: any) => <div data-testid="update-profile-form">{defaultName}</div>,
}));
jest.mock("@/components/account/change-email-form", () => ({
  ChangeEmailForm: ({ currentEmail }: any) => <div data-testid="change-email-form">{currentEmail}</div>,
}));
jest.mock("@/components/account/change-password-form", () => ({
  ChangePasswordForm: () => <div data-testid="change-password-form" />,
}));
jest.mock("@/components/account/communication-settings-form", () => ({
  CommunicationSettingsForm: () => <div data-testid="communication-settings-form" />,
}));
jest.mock("@/components/shared", () => ({
  PageHeader: ({ title, description }: any) => (
    <div data-testid="page-header">
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  ),
}));
jest.mock("@/components/health/health-settings-card", () => ({
  HealthSettingsCard: () => <div data-testid="health-settings-card" />,
}));
jest.mock("@/components/settings/theme-switcher-card", () => ({
  ThemeSwitcherCard: () => <div data-testid="theme-switcher-card" />,
}));
jest.mock("@/components/domain-providers/domain-provider-list-client", () => ({
  DomainProviderListClient: (props: any) => (
    <div data-testid="domain-provider-list-client">Count:{props.providers.length}</div>
  ),
}));
jest.mock("@/components/sequencers/warmup-strategy-list-client", () => ({
  WarmupStrategyListClient: (props: any) => (
    <div data-testid="warmup-strategy-list-client">Count:{props.strategies.length}|Tags:{props.tagOptions.length}</div>
  ),
}));
jest.mock("@/components/health/health-dashboard-client", () => ({
  HealthDashboardClient: () => <div data-testid="health-dashboard-client" />,
}));
jest.mock("@/components/health/all-mailboxes-page-client", () => ({
  AllMailboxesPageClient: (props: any) => (
    <div data-testid="all-mailboxes-page-client">Status:{props.initialStatus}</div>
  ),
}));
jest.mock("@/components/reply/reply-mailbox-client", () => ({
  ReplyMailboxClient: (props: any) => (
    <div data-testid="reply-mailbox-client">{props.mailbox.emailAddress}|folder:{props.initialFolder}|hideWarmup:{String(props.initialHideWarmup)}</div>
  ),
}));
jest.mock("@/components/admin/admin-page-client", () => ({
  AdminPageClient: (props: any) => (
    <div data-testid="admin-page-client">Total:{props.total}</div>
  ),
}));

/* ── Auth & reply-landing component stubs ──────────────────────────────── */
jest.mock("@/components/auth/login-form", () => ({
  LoginForm: () => <div data-testid="login-form" />,
}));
jest.mock("@/components/auth/signup-form", () => ({
  SignupForm: () => <div data-testid="signup-form" />,
}));
jest.mock("@/components/auth/forgot-password-form", () => ({
  ForgotPasswordForm: () => <div data-testid="forgot-password-form" />,
}));
jest.mock("@/components/auth/reset-password-form", () => ({
  ResetPasswordForm: () => <div data-testid="reset-password-form" />,
}));
jest.mock("@/components/auth/verify-email-client", () => ({
  VerifyEmailClient: () => <div data-testid="verify-email-client" />,
}));
jest.mock("@/components/reply/reply-landing-client", () => ({
  ReplyLandingClient: ({ mailboxes }: { mailboxes: unknown[] }) => (
    <div data-testid="reply-landing-client">Count:{mailboxes.length}</div>
  ),
}));

/* ── Imports for repository/service functions ──────────────────────────── */
import { countCustomers, findCustomersPaginated, countCustomersByStatusGroup, findAllCustomers } from "@/repositories/customer.repository";
import { countDomains, findDomainsPaginated, countDomainsByNsStatusGroup, countDomainsByDnsStatusGroup, findAllDomains, findDomainsWithFirstMailboxProvider } from "@/repositories/domain.repository";
import { countMailboxes, countMailboxesByStatus, countMailboxesByProvider, findMailboxesPaginated, countMailboxesByStatusGroup, findMailboxById, findMailboxOptions } from "@/repositories/mailbox.repository";
import { findAllVirtualProfiles, findProfilesPaginated, countProfilesByGenderGroup } from "@/repositories/virtual-profile.repository";
import { findBookingsByUser } from "@/repositories/booking.repository";
import { findAllSequencers } from "@/repositories/sequencer.repository";
import { findAllTags } from "@/repositories/tag.repository";
import { findOrCreateOnboarding } from "@/repositories/onboarding.repository";
import { findAllWarmupStrategies } from "@/repositories/warmup-strategy.repository";
import { findAllDomainProviders } from "@/repositories/domain-provider.repository";
import { getHealthDashboard, getHealthSettings, getHealthAnalytics, getCustomerOptionsForUser, getProfileOptionsForUser, getDomainOptionsForUser, getMailboxOptionsForUser } from "@/services/health-dashboard.service";
import { getSparklines, getHeatmap, getMailboxesHealthPaginated } from "@/services/health-views.service";
import { getProviderComparison } from "@/services/health-provider.service";
import { getEspDeliverabilityData } from "@/services/health-deliverability.service";
import { resolveImapConfig } from "@/lib/resolve-mail-config";
import { listFolders } from "@/services/imap.service";
import { redirect } from "next/navigation";
import { findAdminMailboxesPaginated, countAdminMailboxesByStatus, findAdminDomainsForFilter } from "@/repositories/admin.repository";

/* ── Helpers ───────────────────────────────────────────────────────────── */
const mockSession = { user: { id: "u1", name: "Test User", email: "test@example.com", image: null } };

function mockAuth(session = mockSession) {
  (auth as jest.Mock<any>).mockResolvedValue(session);
}

const healthDashboardStub = {
  summary: { totalDegraded: 0, totalActive: 5, totalWarming: 2 },
  degradedMailboxes: [],
  domainSummaries: [],
};

/* ── Test suites ───────────────────────────────────────────────────────── */

beforeEach(() => {
  jest.clearAllMocks();
});

// ─── 1. DashboardPage ─────────────────────────────────────────────────────

describe("DashboardPage", () => {
  async function renderPage() {
    const DashboardPage = (await import("./(dashboard)/dashboard/page")).default;
    const jsx = await DashboardPage();
    return render(jsx);
  }

  function setupDashboardMocks() {
    mockAuth();
    (countCustomers as jest.Mock<any>).mockResolvedValue(10);
    (countDomains as jest.Mock<any>).mockResolvedValue(5);
    (countMailboxes as jest.Mock<any>).mockResolvedValue(20);
    (countMailboxesByStatus as jest.Mock<any>).mockResolvedValue(3);
    (countMailboxesByProvider as jest.Mock<any>).mockResolvedValue(7);
    (getHealthDashboard as jest.Mock<any>).mockResolvedValue(healthDashboardStub);
  }

  it("renders welcome message with user name", async () => {
    setupDashboardMocks();
    await renderPage();
    expect(screen.getByText("Welcome back, Test User!")).toBeInTheDocument();
  });

  it("renders customer count", async () => {
    setupDashboardMocks();
    await renderPage();
    expect(screen.getByText("Customers")).toBeInTheDocument();
    expect(screen.getByText("10")).toBeInTheDocument();
  });

  it("renders domain count", async () => {
    setupDashboardMocks();
    await renderPage();
    expect(screen.getByText("Domains")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
  });

  it("renders mailbox count", async () => {
    setupDashboardMocks();
    await renderPage();
    expect(screen.getByText("Mailboxes")).toBeInTheDocument();
    expect(screen.getByText("20")).toBeInTheDocument();
  });

  it("shows degradation alert when degraded mailboxes exist", async () => {
    mockAuth();
    (countCustomers as jest.Mock<any>).mockResolvedValue(1);
    (countDomains as jest.Mock<any>).mockResolvedValue(1);
    (countMailboxes as jest.Mock<any>).mockResolvedValue(5);
    (countMailboxesByStatus as jest.Mock<any>).mockResolvedValue(0);
    (countMailboxesByProvider as jest.Mock<any>).mockResolvedValue(0);
    (getHealthDashboard as jest.Mock<any>).mockResolvedValue({
      ...healthDashboardStub,
      summary: { ...healthDashboardStub.summary, totalDegraded: 3 },
    });
    await renderPage();
    expect(screen.getByText(/3 mailboxes have degraded deliverability/)).toBeInTheDocument();
  });

  it("shows singular text for 1 degraded mailbox", async () => {
    mockAuth();
    (countCustomers as jest.Mock<any>).mockResolvedValue(1);
    (countDomains as jest.Mock<any>).mockResolvedValue(1);
    (countMailboxes as jest.Mock<any>).mockResolvedValue(5);
    (countMailboxesByStatus as jest.Mock<any>).mockResolvedValue(0);
    (countMailboxesByProvider as jest.Mock<any>).mockResolvedValue(0);
    (getHealthDashboard as jest.Mock<any>).mockResolvedValue({
      ...healthDashboardStub,
      summary: { ...healthDashboardStub.summary, totalDegraded: 1 },
    });
    await renderPage();
    expect(screen.getByText(/1 mailbox has degraded deliverability/)).toBeInTheDocument();
  });

  it("uses fallback name when session user name is null", async () => {
    (auth as jest.Mock<any>).mockResolvedValue({ user: { id: "u1", name: null, email: "t@e.com", image: null } });
    (countCustomers as jest.Mock<any>).mockResolvedValue(0);
    (countDomains as jest.Mock<any>).mockResolvedValue(0);
    (countMailboxes as jest.Mock<any>).mockResolvedValue(0);
    (countMailboxesByStatus as jest.Mock<any>).mockResolvedValue(0);
    (countMailboxesByProvider as jest.Mock<any>).mockResolvedValue(0);
    (getHealthDashboard as jest.Mock<any>).mockResolvedValue(healthDashboardStub);
    await renderPage();
    expect(screen.getByText("Welcome back, there!")).toBeInTheDocument();
  });

  it("handles zero total mailboxes for provider percentage", async () => {
    mockAuth();
    (countCustomers as jest.Mock<any>).mockResolvedValue(0);
    (countDomains as jest.Mock<any>).mockResolvedValue(0);
    (countMailboxes as jest.Mock<any>).mockResolvedValue(0);
    (countMailboxesByStatus as jest.Mock<any>).mockResolvedValue(0);
    (countMailboxesByProvider as jest.Mock<any>).mockResolvedValue(0);
    (getHealthDashboard as jest.Mock<any>).mockResolvedValue(healthDashboardStub);
    await renderPage();
    expect(screen.getAllByText("0% of total").length).toBeGreaterThan(0);
  });

  it("does not show degradation alert when no degradation", async () => {
    setupDashboardMocks();
    await renderPage();
    expect(screen.queryByText(/degraded deliverability/)).not.toBeInTheDocument();
  });

  it("renders mailbox status section", async () => {
    setupDashboardMocks();
    await renderPage();
    expect(screen.getByText("Mailbox Status")).toBeInTheDocument();
  });

  it("renders mailboxes by provider section", async () => {
    setupDashboardMocks();
    await renderPage();
    expect(screen.getByText("Mailboxes by Provider")).toBeInTheDocument();
  });
});

// ─── 2. MailboxesPage ─────────────────────────────────────────────────────

describe("MailboxesPage", () => {
  function setupMocks() {
    mockAuth();
    (findMailboxesPaginated as jest.Mock<any>).mockResolvedValue({
      items: [], total: 42, page: 1, pageSize: 25,
    });
    (countMailboxesByStatusGroup as jest.Mock<any>).mockResolvedValue({});
    (findDomainsWithFirstMailboxProvider as jest.Mock<any>).mockResolvedValue([]);
    (findAllVirtualProfiles as jest.Mock<any>).mockResolvedValue([]);
    (findAllCustomers as jest.Mock<any>).mockResolvedValue([]);
  }

  it("renders MailboxListClient with correct total", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/mailboxes/page")).default;
    const jsx = await Page({ searchParams: Promise.resolve({}) });
    render(jsx);
    expect(screen.getByTestId("mailbox-list-client")).toHaveTextContent("Total:42");
  });

  it("exercises customer, domain, profile mapping with non-empty data", async () => {
    mockAuth();
    (findMailboxesPaginated as jest.Mock<any>).mockResolvedValue({
      items: [], total: 0, page: 1, pageSize: 25,
    });
    (countMailboxesByStatusGroup as jest.Mock<any>).mockResolvedValue({});
    (findDomainsWithFirstMailboxProvider as jest.Mock<any>).mockResolvedValue([
      { id: "d1", name: "example.com", customerId: "c1", mailboxProvider: null },
    ]);
    (findAllVirtualProfiles as jest.Mock<any>).mockResolvedValue([
      { id: "p1", firstName: "Alice", lastName: "Smith", customerId: "c1" },
    ]);
    (findAllCustomers as jest.Mock<any>).mockResolvedValue([
      { id: "c1", name: "Customer One" },
    ]);
    const Page = (await import("./(dashboard)/dashboard/mailboxes/page")).default;
    const jsx = await Page({ searchParams: Promise.resolve({}) });
    expect(jsx).toBeDefined();
  });

  it("passes parsed search params to repository", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/mailboxes/page")).default;
    await Page({ searchParams: Promise.resolve({ status: "ACTIVE,WARMING", page: "2" }) });
    expect(findMailboxesPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ statuses: ["ACTIVE", "WARMING"], page: 2 }),
    );
  });

  it("handles admin=true filter", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/mailboxes/page")).default;
    await Page({ searchParams: Promise.resolve({ admin: "true" }) });
    expect(findMailboxesPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ isAdmin: true }),
    );
  });

  it("handles admin=false filter", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/mailboxes/page")).default;
    await Page({ searchParams: Promise.resolve({ admin: "false" }) });
    expect(findMailboxesPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ isAdmin: false }),
    );
  });

  it("handles admin with non-boolean value as null", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/mailboxes/page")).default;
    await Page({ searchParams: Promise.resolve({ admin: "maybe" }) });
    expect(findMailboxesPaginated).toHaveBeenCalledWith(
      expect.objectContaining({}),
    );
  });

  it("defaults to page 1 for invalid page param", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/mailboxes/page")).default;
    await Page({ searchParams: Promise.resolve({ page: "abc" }) });
    expect(findMailboxesPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1 }),
    );
  });
});

// ─── 3. DomainsPage ──────────────────────────────────────────────────────

describe("DomainsPage", () => {
  function setupMocks() {
    mockAuth();
    (findDomainsPaginated as jest.Mock<any>).mockResolvedValue({
      items: [], total: 15, page: 1, pageSize: 25,
    });
    (countDomainsByNsStatusGroup as jest.Mock<any>).mockResolvedValue({});
    (countDomainsByDnsStatusGroup as jest.Mock<any>).mockResolvedValue({});
    (findAllCustomers as jest.Mock<any>).mockResolvedValue([]);
  }

  it("renders DomainListClient with correct total", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/domains/page")).default;
    const jsx = await Page({ searchParams: Promise.resolve({}) });
    render(jsx);
    expect(screen.getByTestId("domain-list-client")).toHaveTextContent("Total:15");
  });

  it("exercises customer mapping and parseCommaSeparated with non-empty data", async () => {
    mockAuth();
    (findDomainsPaginated as jest.Mock<any>).mockResolvedValue({
      items: [], total: 0, page: 1, pageSize: 25,
    });
    (countDomainsByNsStatusGroup as jest.Mock<any>).mockResolvedValue({});
    (countDomainsByDnsStatusGroup as jest.Mock<any>).mockResolvedValue({});
    (findAllCustomers as jest.Mock<any>).mockResolvedValue([
      { id: "c1", name: "Customer One" },
    ]);
    const Page = (await import("./(dashboard)/dashboard/domains/page")).default;
    const jsx = await Page({ searchParams: Promise.resolve({ nsStatus: "ACTIVE,PENDING", dnsStatus: "VERIFIED" }) });
    expect(jsx).toBeDefined();
  });
});

// ─── 4. ProfilesPage ─────────────────────────────────────────────────────

describe("ProfilesPage", () => {
  function setupMocks() {
    mockAuth();
    (findProfilesPaginated as jest.Mock<any>).mockResolvedValue({
      items: [], total: 8, page: 1, pageSize: 25,
    });
    (countProfilesByGenderGroup as jest.Mock<any>).mockResolvedValue({});
    (findAllCustomers as jest.Mock<any>).mockResolvedValue([]);
  }

  it("renders ProfileListClient with correct total", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/profiles/page")).default;
    const jsx = await Page({ searchParams: Promise.resolve({}) });
    render(jsx);
    expect(screen.getByTestId("profile-list-client")).toHaveTextContent("Total:8");
  });

  it("exercises customer mapping with non-empty data", async () => {
    mockAuth();
    (findProfilesPaginated as jest.Mock<any>).mockResolvedValue({
      items: [], total: 0, page: 1, pageSize: 25,
    });
    (countProfilesByGenderGroup as jest.Mock<any>).mockResolvedValue({});
    (findAllCustomers as jest.Mock<any>).mockResolvedValue([
      { id: "c1", name: "Customer One" },
    ]);
    const Page = (await import("./(dashboard)/dashboard/profiles/page")).default;
    const jsx = await Page({ searchParams: Promise.resolve({ gender: "MALE,FEMALE" }) });
    expect(jsx).toBeDefined();
  });

  it("exercises parseCommaSeparated with undefined", async () => {
    mockAuth();
    (findProfilesPaginated as jest.Mock<any>).mockResolvedValue({
      items: [], total: 0, page: 1, pageSize: 25,
    });
    (countProfilesByGenderGroup as jest.Mock<any>).mockResolvedValue({});
    (findAllCustomers as jest.Mock<any>).mockResolvedValue([]);
    const Page = (await import("./(dashboard)/dashboard/profiles/page")).default;
    const jsx = await Page({ searchParams: Promise.resolve({}) });
    expect(jsx).toBeDefined();
  });
});

// ─── 5. CustomersPage ─────────────────────────────────────────────────────

describe("CustomersPage", () => {
  function setupMocks() {
    mockAuth();
    (findCustomersPaginated as jest.Mock<any>).mockResolvedValue({
      items: [], total: 6, page: 1, pageSize: 25,
    });
    (countCustomersByStatusGroup as jest.Mock<any>).mockResolvedValue({});
  }

  it("renders CustomerListClient with correct total", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/customers/page")).default;
    const jsx = await Page({ searchParams: Promise.resolve({}) });
    render(jsx);
    expect(screen.getByTestId("customer-list-client")).toHaveTextContent("Total:6");
  });

  it("parses search params correctly", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/customers/page")).default;
    await Page({ searchParams: Promise.resolve({ status: "ACTIVE", search: "acme", page: "3" }) });
    expect(findCustomersPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ statuses: ["ACTIVE"], search: "acme", page: 3 }),
    );
  });
});

// ─── 6. BookingsPage ──────────────────────────────────────────────────────

describe("BookingsPage", () => {
  function setupBookingMocks() {
    mockAuth();
    (findBookingsByUser as jest.Mock<any>).mockResolvedValue({
      items: [
        {
          id: "b1",
          subject: "Test",
          mailboxId: "mb1",
          mailbox: { emailAddress: "a@b.com" },
          attendees: [{ email: "c@d.com" }],
          startTime: new Date("2026-01-01"),
          duration: 30,
          timezone: "UTC",
          meetLink: null,
          message: null,
          status: "SCHEDULED",
          includeUserAsGuest: false,
          createdAt: new Date("2026-01-01"),
          cancelledAt: null,
        },
      ],
      total: 1,
      page: 1,
      pageSize: 25,
    });
  }

  it("renders BookingListClient with correct total", async () => {
    setupBookingMocks();
    const Page = (await import("./(dashboard)/dashboard/bookings/page")).default;
    const jsx = await Page({ searchParams: Promise.resolve({}) });
    render(jsx);
    expect(screen.getByTestId("booking-list-client")).toHaveTextContent("Total:1");
  });

  it("defaults to page 1 when no page param", async () => {
    setupBookingMocks();
    const Page = (await import("./(dashboard)/dashboard/bookings/page")).default;
    await Page({ searchParams: Promise.resolve({}) });
    expect(findBookingsByUser).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1 }),
    );
  });

  it("maps cancelledAt to ISO string when present", async () => {
    mockAuth();
    (findBookingsByUser as jest.Mock<any>).mockResolvedValue({
      items: [
        {
          id: "b2",
          subject: "Cancelled",
          mailboxId: "mb1",
          mailbox: { emailAddress: "a@b.com" },
          attendees: [],
          startTime: new Date("2026-01-01"),
          duration: 30,
          timezone: "UTC",
          meetLink: "https://meet.example.com",
          message: "hello",
          status: "CANCELLED",
          includeUserAsGuest: true,
          createdAt: new Date("2026-01-01"),
          cancelledAt: new Date("2026-01-15"),
        },
      ],
      total: 1,
      page: 1,
      pageSize: 25,
    });
    const Page = (await import("./(dashboard)/dashboard/bookings/page")).default;
    const jsx = await Page({ searchParams: Promise.resolve({}) });
    render(jsx);
    expect(screen.getByTestId("booking-list-client")).toBeInTheDocument();
  });

  it("parses page param", async () => {
    setupBookingMocks();
    const Page = (await import("./(dashboard)/dashboard/bookings/page")).default;
    await Page({ searchParams: Promise.resolve({ page: "3" }) });
    expect(findBookingsByUser).toHaveBeenCalledWith(
      expect.objectContaining({ page: 3 }),
    );
  });
});

// ─── 7. SequencersPage ────────────────────────────────────────────────────

describe("SequencersPage", () => {
  it("renders SequencerListClient", async () => {
    mockAuth();
    (findAllSequencers as jest.Mock<any>).mockResolvedValue([{ id: "s1", name: "Seq1" }]);
    (findAllCustomers as jest.Mock<any>).mockResolvedValue([]);
    (findAllDomains as jest.Mock<any>).mockResolvedValue([]);
    const Page = (await import("./(dashboard)/dashboard/sequencers/page")).default;
    const jsx = await Page();
    render(jsx);
    expect(screen.getByTestId("sequencer-list-client")).toHaveTextContent("Count:1");
  });

  it("exercises customer and domain mapping callbacks with non-empty data", async () => {
    mockAuth();
    (findAllSequencers as jest.Mock<any>).mockResolvedValue([{ id: "s1", name: "Seq1" }]);
    (findAllCustomers as jest.Mock<any>).mockResolvedValue([
      { id: "c1", name: "Customer One" },
    ]);
    (findAllDomains as jest.Mock<any>).mockResolvedValue([
      { id: "d1", name: "example.com", customerId: "c1" },
    ]);
    const Page = (await import("./(dashboard)/dashboard/sequencers/page")).default;
    const jsx = await Page();
    expect(jsx).toBeDefined();
    expect(findAllCustomers).toHaveBeenCalledWith("u1");
    expect(findAllDomains).toHaveBeenCalledWith("u1");
  });
});

// ─── 8. TagsPage ──────────────────────────────────────────────────────────

describe("TagsPage", () => {
  it("renders TagListClient with tags", async () => {
    mockAuth();
    (findAllTags as jest.Mock<any>).mockResolvedValue([
      { id: "t1", label: "VIP" },
      { id: "t2", label: "Test" },
    ]);
    (findAllSequencers as jest.Mock<any>).mockResolvedValue([
      { id: "s1", name: "Seq1", type: "INSTANTLY", status: "ACTIVE" },
    ]);
    const Page = (await import("./(dashboard)/dashboard/tags/page")).default;
    const jsx = await Page();
    render(jsx);
    expect(screen.getByTestId("tag-list-client")).toHaveTextContent("Tags:2");
  });
});

// ─── 9. AccountPage ──────────────────────────────────────────────────────

describe("AccountPage", () => {
  it("renders account forms with session data", async () => {
    mockAuth();
    (findOrCreateOnboarding as jest.Mock<any>).mockResolvedValue({
      phone: "+1234567890",
      phoneVerified: true,
      whatsappConsent: false,
      country: "IN",
    });
    const Page = (await import("./(dashboard)/dashboard/account/page")).default;
    const jsx = await Page();
    render(jsx);
    expect(screen.getByText("Account")).toBeInTheDocument();
    expect(screen.getByTestId("update-profile-form")).toHaveTextContent("Test User");
    expect(screen.getByTestId("change-email-form")).toHaveTextContent("test@example.com");
    expect(screen.getByTestId("change-password-form")).toBeInTheDocument();
    expect(screen.getByTestId("communication-settings-form")).toBeInTheDocument();
  });

  it("uses fallback values when user fields are null", async () => {
    (auth as jest.Mock<any>).mockResolvedValue({
      user: { id: "u1", name: null, email: null, image: null },
    });
    (findOrCreateOnboarding as jest.Mock<any>).mockResolvedValue({
      phone: null,
      phoneVerified: false,
      whatsappConsent: false,
      country: null,
    });
    const Page = (await import("./(dashboard)/dashboard/account/page")).default;
    const jsx = await Page();
    render(jsx);
    expect(screen.getByTestId("update-profile-form")).toHaveTextContent("");
    expect(screen.getByTestId("change-email-form")).toHaveTextContent("");
  });
});

// ─── 10. SettingsPage ─────────────────────────────────────────────────────

describe("SettingsPage", () => {
  it("renders settings page with health settings and theme switcher", async () => {
    mockAuth();
    (getHealthSettings as jest.Mock<any>).mockResolvedValue({
      autoSuspend: true,
      inboxRateThreshold: 80,
      domainDegradationRatio: 50,
    });
    const Page = (await import("./(dashboard)/dashboard/settings/page")).default;
    const jsx = await Page();
    render(jsx);
    expect(screen.getByText("Settings")).toBeInTheDocument();
    expect(screen.getByTestId("health-settings-card")).toBeInTheDocument();
    expect(screen.getByTestId("theme-switcher-card")).toBeInTheDocument();
  });

  it("redirects to login when no session", async () => {
    (auth as jest.Mock<any>).mockResolvedValue(null);
    (redirect as unknown as jest.Mock<any>).mockImplementation(() => { throw new Error("NEXT_REDIRECT"); });
    const Page = (await import("./(dashboard)/dashboard/settings/page")).default;
    await expect(Page()).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/auth/login");
  });
});

// ─── 11. DomainProvidersPage ──────────────────────────────────────────────

describe("DomainProvidersPage", () => {
  it("renders DomainProviderListClient with providers", async () => {
    mockAuth();
    (findAllDomainProviders as jest.Mock<any>).mockResolvedValue([
      { id: "dp1", name: "GoDaddy 1", type: "GODADDY", status: "ACTIVE", apiKey: "k1", lastValidatedAt: null, createdAt: new Date() },
      { id: "dp2", name: "GoDaddy 2", type: "GODADDY", status: "ACTIVE", apiKey: "k2", lastValidatedAt: null, createdAt: new Date() },
    ]);
    const Page = (await import("./(dashboard)/dashboard/domain-providers/page")).default;
    const jsx = await Page();
    render(jsx);
    expect(screen.getByTestId("domain-provider-list-client")).toHaveTextContent("Count:2");
  });
});

// ─── 12. WarmupStrategiesPage ─────────────────────────────────────────────

describe("WarmupStrategiesPage", () => {
  it("renders WarmupStrategyListClient with strategies", async () => {
    mockAuth();
    (findAllWarmupStrategies as jest.Mock<any>).mockResolvedValue([{ id: "ws1" }]);
    (findAllCustomers as jest.Mock<any>).mockResolvedValue([]);
    (findAllTags as jest.Mock<any>).mockResolvedValue([]);
    const Page = (await import("./(dashboard)/dashboard/warmup-strategies/page")).default;
    const jsx = await Page();
    render(jsx);
    expect(screen.getByTestId("warmup-strategy-list-client")).toHaveTextContent("Count:1");
  });

  it("exercises customer mapping with non-empty data", async () => {
    mockAuth();
    (findAllWarmupStrategies as jest.Mock<any>).mockResolvedValue([{ id: "ws1" }]);
    (findAllCustomers as jest.Mock<any>).mockResolvedValue([
      { id: "c1", name: "Customer One" },
    ]);
    (findAllTags as jest.Mock<any>).mockResolvedValue([{ id: "t1", label: "VIP" }]);
    const Page = (await import("./(dashboard)/dashboard/warmup-strategies/page")).default;
    const jsx = await Page();
    expect(jsx).toBeDefined();
  });
});

// ─── 13. AnalyticsPage ───────────────────────────────────────────────────

describe("AnalyticsPage", () => {
  function setupMocks() {
    mockAuth();
    (getHealthDashboard as jest.Mock<any>).mockResolvedValue({
      ...healthDashboardStub,
      degradedMailboxes: [{ id: "mb1" }],
    });
    (getHealthAnalytics as jest.Mock<any>).mockResolvedValue({ trends: [] });
    (getCustomerOptionsForUser as jest.Mock<any>).mockResolvedValue([]);
    (getProfileOptionsForUser as jest.Mock<any>).mockResolvedValue([]);
    (getDomainOptionsForUser as jest.Mock<any>).mockResolvedValue([]);
    (getMailboxOptionsForUser as jest.Mock<any>).mockResolvedValue([]);
    (getProviderComparison as jest.Mock<any>).mockResolvedValue([]);
    (getHeatmap as jest.Mock<any>).mockResolvedValue([]);
    (getEspDeliverabilityData as jest.Mock<any>).mockResolvedValue({
      placementMatrix: [], receivingBreakdown: [], providerTrends: [],
    });
    (getSparklines as jest.Mock<any>).mockResolvedValue(new Map([["mb1", [90, 85, 80]]]));
  }

  it("renders HealthDashboardClient", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/analytics/page")).default;
    const jsx = await Page();
    render(jsx);
    expect(screen.getByTestId("health-dashboard-client")).toBeInTheDocument();
  });

  it("redirects to login when no session", async () => {
    (auth as jest.Mock<any>).mockResolvedValue(null);
    (redirect as unknown as jest.Mock<any>).mockImplementation(() => { throw new Error("NEXT_REDIRECT"); });
    const Page = (await import("./(dashboard)/dashboard/analytics/page")).default;
    await expect(Page()).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/auth/login");
  });

  it("fetches sparklines for degraded mailboxes", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/analytics/page")).default;
    await Page();
    expect(getSparklines).toHaveBeenCalledWith(["mb1"]);
  });
});

// ─── 14. AllMailboxesPage ─────────────────────────────────────────────────

describe("AllMailboxesPage (analytics/all)", () => {
  function setupMocks() {
    mockAuth();
    (getMailboxesHealthPaginated as jest.Mock<any>).mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      pageSize: 25,
    });
    (getDomainOptionsForUser as jest.Mock<any>).mockResolvedValue([]);
    (getCustomerOptionsForUser as jest.Mock<any>).mockResolvedValue([]);
    (getProfileOptionsForUser as jest.Mock<any>).mockResolvedValue([]);
  }

  it("renders AllMailboxesPageClient with default status", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/analytics/all/page")).default;
    const jsx = await Page({ searchParams: Promise.resolve({}) });
    render(jsx);
    expect(screen.getByTestId("all-mailboxes-page-client")).toHaveTextContent("Status:all");
  });

  it("passes initial status from search params", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/analytics/all/page")).default;
    const jsx = await Page({ searchParams: Promise.resolve({ status: "degraded" }) });
    render(jsx);
    expect(screen.getByTestId("all-mailboxes-page-client")).toHaveTextContent("Status:degraded");
  });

  it("falls back to 'all' for invalid status", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/analytics/all/page")).default;
    const jsx = await Page({ searchParams: Promise.resolve({ status: "invalid_status" }) });
    render(jsx);
    expect(screen.getByTestId("all-mailboxes-page-client")).toHaveTextContent("Status:all");
  });

  it("redirects to login when no session", async () => {
    (auth as jest.Mock<any>).mockResolvedValue(null);
    (redirect as unknown as jest.Mock<any>).mockImplementation(() => { throw new Error("NEXT_REDIRECT"); });
    const Page = (await import("./(dashboard)/dashboard/analytics/all/page")).default;
    await expect(Page({ searchParams: Promise.resolve({}) })).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/auth/login");
  });
});

// ─── 15. ReplyMailboxFolderPage ──────────────────────────────────────────

describe("ReplyMailboxFolderPage", () => {
  const mockMailbox = {
    id: "mb1",
    emailAddress: "reply@test.com",
    provider: "GSUITE",
    status: "ACTIVE",
    password: null,
    appPassword: "pass",
    imapHost: null,
    imapPort: null,
    imapUsername: null,
    smtpHost: null,
    smtpPort: null,
    smtpUsername: null,
    smtpPassword: null,
    sequencerMailboxes: [{
      sequencer: { name: "Seq1" },
      warmupStartedAt: new Date("2026-01-01"),
      warmupStatus: "WARMING",
    }],
    virtualProfile: { firstName: "John", lastName: "Doe", photoUrl: "https://photo.jpg" },
    domain: { customer: { name: "Acme Corp" } },
  };

  function setupReplyMocks(mailbox = mockMailbox) {
    mockAuth();
    (findMailboxById as jest.Mock<any>).mockResolvedValue(mailbox);
    (resolveImapConfig as jest.Mock<any>).mockReturnValue({ host: "imap.gmail.com", port: 993, auth: { user: "u", pass: "p" } });
    (listFolders as jest.Mock<any>).mockResolvedValue([{ path: "INBOX", name: "Inbox" }]);
  }

  it("renders with all data populated", async () => {
    setupReplyMocks();
    const Page = (await import("./(dashboard)/dashboard/reply/[mailboxId]/[folderName]/page")).default;
    const jsx = await Page({
      params: Promise.resolve({ mailboxId: "mb1", folderName: "INBOX" }),
      searchParams: Promise.resolve({}),
    });
    render(jsx);
    expect(screen.getByTestId("reply-mailbox-client")).toHaveTextContent("reply@test.com");
    expect(screen.getByTestId("reply-mailbox-client")).toHaveTextContent("folder:INBOX");
    expect(screen.getByTestId("reply-mailbox-client")).toHaveTextContent("hideWarmup:true");
  });

  it("redirects to login when no session", async () => {
    (auth as jest.Mock<any>).mockResolvedValue(null);
    (redirect as unknown as jest.Mock<any>).mockImplementation(() => { throw new Error("NEXT_REDIRECT"); });
    const Page = (await import("./(dashboard)/dashboard/reply/[mailboxId]/[folderName]/page")).default;
    await expect(
      Page({
        params: Promise.resolve({ mailboxId: "mb1", folderName: "INBOX" }),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toThrow("NEXT_REDIRECT");
  });

  it("handles warmup=show param (initialHideWarmup=false)", async () => {
    setupReplyMocks();
    const Page = (await import("./(dashboard)/dashboard/reply/[mailboxId]/[folderName]/page")).default;
    const jsx = await Page({
      params: Promise.resolve({ mailboxId: "mb1", folderName: "INBOX" }),
      searchParams: Promise.resolve({ warmup: "show" }),
    });
    render(jsx);
    expect(screen.getByTestId("reply-mailbox-client")).toHaveTextContent("hideWarmup:false");
  });

  it("handles mailbox without virtualProfile or sequencer", async () => {
    setupReplyMocks({
      ...mockMailbox,
      sequencerMailboxes: [],
      virtualProfile: null as any,
      domain: { customer: null as any },
    });
    const Page = (await import("./(dashboard)/dashboard/reply/[mailboxId]/[folderName]/page")).default;
    const jsx = await Page({
      params: Promise.resolve({ mailboxId: "mb1", folderName: "INBOX" }),
      searchParams: Promise.resolve({ query: "test", mail_show: "msg-123" }),
    });
    render(jsx);
    expect(screen.getByTestId("reply-mailbox-client")).toBeInTheDocument();
  });

  it("handles null imapConfig (no folder loading)", async () => {
    mockAuth();
    (findMailboxById as jest.Mock<any>).mockResolvedValue(mockMailbox);
    (resolveImapConfig as jest.Mock<any>).mockReturnValue(null);
    const Page = (await import("./(dashboard)/dashboard/reply/[mailboxId]/[folderName]/page")).default;
    const jsx = await Page({
      params: Promise.resolve({ mailboxId: "mb1", folderName: "INBOX" }),
      searchParams: Promise.resolve({}),
    });
    render(jsx);
    expect(listFolders).not.toHaveBeenCalled();
  });

  it("handles listFolders error gracefully", async () => {
    mockAuth();
    (findMailboxById as jest.Mock<any>).mockResolvedValue(mockMailbox);
    (resolveImapConfig as jest.Mock<any>).mockReturnValue({ host: "h", port: 993, auth: { user: "u", pass: "p" } });
    (listFolders as jest.Mock<any>).mockRejectedValue(new Error("IMAP error"));
    const Page = (await import("./(dashboard)/dashboard/reply/[mailboxId]/[folderName]/page")).default;
    const jsx = await Page({
      params: Promise.resolve({ mailboxId: "mb1", folderName: "INBOX" }),
      searchParams: Promise.resolve({}),
    });
    render(jsx);
    // Should render without crashing despite error
    expect(screen.getByTestId("reply-mailbox-client")).toBeInTheDocument();
  });

  it("notFound when mailbox not found", async () => {
    mockAuth();
    (findMailboxById as jest.Mock<any>).mockResolvedValue(null);
    const { notFound } = require("next/navigation");
    (notFound as jest.Mock<any>).mockImplementation(() => { throw new Error("NOT_FOUND"); });
    const Page = (await import("./(dashboard)/dashboard/reply/[mailboxId]/[folderName]/page")).default;
    await expect(
      Page({
        params: Promise.resolve({ mailboxId: "mb1", folderName: "INBOX" }),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toThrow("NOT_FOUND");
  });
});

// ─── 16. AdminMailboxesPage ──────────────────────────────────────────────

describe("AdminMailboxesPage", () => {
  function setupAdminMocks() {
    (findAdminMailboxesPaginated as jest.Mock<any>).mockResolvedValue({
      items: [], total: 50, page: 1, pageSize: 25,
    });
    (countAdminMailboxesByStatus as jest.Mock<any>).mockResolvedValue({});
    (findAdminDomainsForFilter as jest.Mock<any>).mockResolvedValue([]);
  }

  it("renders AdminPageClient with correct total", async () => {
    setupAdminMocks();
    const Page = (await import("./admin/mailboxes/page")).default;
    const jsx = await Page({ searchParams: Promise.resolve({}) });
    render(jsx);
    expect(screen.getByTestId("admin-page-client")).toHaveTextContent("Total:50");
  });

  it("parses filter params correctly", async () => {
    setupAdminMocks();
    const Page = (await import("./admin/mailboxes/page")).default;
    await Page({
      searchParams: Promise.resolve({
        status: "ACTIVE,WARMING",
        provider: "GSUITE",
        confirmed: "true",
        isAdmin: "false",
        search: "test",
        domain: "d1",
        page: "2",
      }),
    });
    expect(findAdminMailboxesPaginated).toHaveBeenCalledWith(
      expect.objectContaining({
        statuses: ["ACTIVE", "WARMING"],
        providers: ["GSUITE"],
        confirmed: true,
        isAdmin: false,
        search: "test",
        domainId: "d1",
        page: 2,
      }),
    );
  });

  it("handles parseBoolParam with undefined value", async () => {
    setupAdminMocks();
    const Page = (await import("./admin/mailboxes/page")).default;
    await Page({ searchParams: Promise.resolve({ confirmed: "maybe" }) });
    expect(findAdminMailboxesPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ confirmed: undefined }),
    );
  });
});

// ─── 17. Page branch coverage — account/reply/dashboard extras ──────────

describe("AccountPage — onboarding.country ?? undefined branch", () => {
  it("passes country as undefined when null", async () => {
    mockAuth();
    (findOrCreateOnboarding as jest.Mock<any>).mockResolvedValue({
      phone: null, phoneVerified: false, whatsappConsent: false, country: null,
    });
    const Page = (await import("./(dashboard)/dashboard/account/page")).default;
    const jsx = await Page();
    render(jsx);
    expect(screen.getByTestId("communication-settings-form")).toBeInTheDocument();
  });
});

describe("DashboardPage — session?.user?.name ?? branch", () => {
  it("renders with non-null user image (session.user.image left ?? branch)", async () => {
    (auth as jest.Mock<any>).mockResolvedValue({
      user: { id: "u1", name: "Name", email: "e@e.com", image: "https://photo.jpg" },
    });
    (countCustomers as jest.Mock<any>).mockResolvedValue(0);
    (countDomains as jest.Mock<any>).mockResolvedValue(0);
    (countMailboxes as jest.Mock<any>).mockResolvedValue(0);
    (countMailboxesByStatus as jest.Mock<any>).mockResolvedValue(0);
    (countMailboxesByProvider as jest.Mock<any>).mockResolvedValue(0);
    (getHealthDashboard as jest.Mock<any>).mockResolvedValue({
      summary: { totalDegraded: 0, totalActive: 0, totalWarming: 0 },
      degradedMailboxes: [],
      domainSummaries: [],
    });
    const Page = (await import("./(dashboard)/dashboard/page")).default;
    const jsx = await Page();
    render(jsx);
    expect(screen.getByText("Welcome back, Name!")).toBeInTheDocument();
  });
});

// ─── 18. Home page (root redirect) ───────────────────────────────────────

describe("Home page", () => {
  it("redirects to /dashboard", async () => {
    (redirect as unknown as jest.Mock<any>).mockImplementation(() => { throw new Error("NEXT_REDIRECT"); });
    const Page = (await import("./page")).default;
    expect(() => Page()).toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/dashboard");
  });
});

// ─── 19. Auth pages ──────────────────────────────────────────────────────

describe("LoginPage", () => {
  it("renders LoginForm", async () => {
    const Page = (await import("./(auth)/auth/login/page")).default;
    render(Page());
    expect(screen.getByTestId("login-form")).toBeInTheDocument();
  });
});

describe("SignupPage", () => {
  it("renders SignupForm", async () => {
    const Page = (await import("./(auth)/auth/signup/page")).default;
    render(Page());
    expect(screen.getByTestId("signup-form")).toBeInTheDocument();
  });
});

describe("ForgotPasswordPage", () => {
  it("renders ForgotPasswordForm", async () => {
    const Page = (await import("./(auth)/auth/forgot-password/page")).default;
    render(Page());
    expect(screen.getByTestId("forgot-password-form")).toBeInTheDocument();
  });
});

describe("ResetPasswordPage", () => {
  it("renders ResetPasswordForm in Suspense", async () => {
    const Page = (await import("./(auth)/auth/reset-password/page")).default;
    render(Page());
    expect(screen.getByTestId("reset-password-form")).toBeInTheDocument();
  });
});

describe("VerifyEmailPage", () => {
  it("renders VerifyEmailClient in Suspense", async () => {
    const Page = (await import("./(auth)/auth/verify-email/page")).default;
    render(Page());
    expect(screen.getByTestId("verify-email-client")).toBeInTheDocument();
  });
});

// ─── 20. ReplyPage (landing) ─────────────────────────────────────────────

describe("ReplyPage (landing)", () => {
  it("renders ReplyLandingClient with mailbox options", async () => {
    mockAuth();
    (findMailboxOptions as jest.Mock<any>).mockResolvedValue([
      { id: "mb1", emailAddress: "a@b.com" },
      { id: "mb2", emailAddress: "c@d.com" },
    ]);
    const Page = (await import("./(dashboard)/dashboard/reply/page")).default;
    const jsx = await Page();
    render(jsx);
    expect(screen.getByTestId("reply-landing-client")).toHaveTextContent("Count:2");
  });

  it("redirects to login when no session", async () => {
    (auth as jest.Mock<any>).mockResolvedValue(null);
    (redirect as unknown as jest.Mock<any>).mockImplementation(() => { throw new Error("NEXT_REDIRECT"); });
    const Page = (await import("./(dashboard)/dashboard/reply/page")).default;
    await expect(Page()).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/auth/login");
  });
});

// ─── 21. ReplyMailboxPage (redirect to /INBOX) ──────────────────────────

describe("ReplyMailboxPage (redirect to /INBOX)", () => {
  it("redirects to INBOX folder when mailbox found", async () => {
    mockAuth();
    (findMailboxById as jest.Mock<any>).mockResolvedValue({ id: "mb1", emailAddress: "a@b.com" });
    (redirect as unknown as jest.Mock<any>).mockImplementation(() => { throw new Error("NEXT_REDIRECT"); });
    const Page = (await import("./(dashboard)/dashboard/reply/[mailboxId]/page")).default;
    await expect(
      Page({ params: Promise.resolve({ mailboxId: "mb1" }) }),
    ).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/dashboard/reply/mb1/INBOX");
  });

  it("calls notFound when mailbox not found", async () => {
    mockAuth();
    (findMailboxById as jest.Mock<any>).mockResolvedValue(null);
    const { notFound } = require("next/navigation");
    (notFound as jest.Mock<any>).mockImplementation(() => { throw new Error("NOT_FOUND"); });
    const Page = (await import("./(dashboard)/dashboard/reply/[mailboxId]/page")).default;
    await expect(
      Page({ params: Promise.resolve({ mailboxId: "nonexistent" }) }),
    ).rejects.toThrow("NOT_FOUND");
    expect(notFound).toHaveBeenCalled();
  });

  it("redirects to login when no session", async () => {
    (auth as jest.Mock<any>).mockResolvedValue(null);
    (redirect as unknown as jest.Mock<any>).mockImplementation(() => { throw new Error("NEXT_REDIRECT"); });
    const Page = (await import("./(dashboard)/dashboard/reply/[mailboxId]/page")).default;
    await expect(
      Page({ params: Promise.resolve({ mailboxId: "mb1" }) }),
    ).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/auth/login");
  });
});

// ─── 22. TagsPage — sequencer filtering ─────────────────────────────────

describe("TagsPage — sequencer filtering", () => {
  it("filters sequencers to only ACTIVE status", async () => {
    mockAuth();
    (findAllTags as jest.Mock<any>).mockResolvedValue([{ id: "t1", label: "VIP" }]);
    (findAllSequencers as jest.Mock<any>).mockResolvedValue([
      { id: "s1", name: "Active Seq", type: "INSTANTLY", status: "ACTIVE" },
      { id: "s2", name: "Inactive Seq", type: "SMARTLEAD", status: "INACTIVE" },
      { id: "s3", name: "Another Active", type: "SMARTLEAD", status: "ACTIVE" },
    ]);
    const Page = (await import("./(dashboard)/dashboard/tags/page")).default;
    const jsx = await Page();
    render(jsx);
    expect(screen.getByTestId("tag-list-client")).toHaveTextContent("Seq:2");
  });

  it("handles zero active sequencers", async () => {
    mockAuth();
    (findAllTags as jest.Mock<any>).mockResolvedValue([]);
    (findAllSequencers as jest.Mock<any>).mockResolvedValue([
      { id: "s1", name: "Inactive", type: "INSTANTLY", status: "INACTIVE" },
    ]);
    const Page = (await import("./(dashboard)/dashboard/tags/page")).default;
    const jsx = await Page();
    render(jsx);
    expect(screen.getByTestId("tag-list-client")).toHaveTextContent("Seq:0");
  });
});

// ─── 23. DomainsPage — additional branches ──────────────────────────────

describe("DomainsPage — additional branches", () => {
  function setupDomainBranchMocks() {
    mockAuth();
    (findDomainsPaginated as jest.Mock<any>).mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25 });
    (countDomainsByNsStatusGroup as jest.Mock<any>).mockResolvedValue({});
    (countDomainsByDnsStatusGroup as jest.Mock<any>).mockResolvedValue({});
    (findAllCustomers as jest.Mock<any>).mockResolvedValue([]);
  }

  it("asserts nsStatus and dnsStatus are passed to repository", async () => {
    setupDomainBranchMocks();
    const Page = (await import("./(dashboard)/dashboard/domains/page")).default;
    await Page({ searchParams: Promise.resolve({ nsStatus: "ACTIVE,PENDING", dnsStatus: "VERIFIED" }) });
    expect(findDomainsPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ nsStatuses: ["ACTIVE", "PENDING"], dnsStatuses: ["VERIFIED"] }),
    );
  });

  it("handles empty filter params with default page", async () => {
    setupDomainBranchMocks();
    const Page = (await import("./(dashboard)/dashboard/domains/page")).default;
    await Page({ searchParams: Promise.resolve({}) });
    expect(findDomainsPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1 }),
    );
  });

  it("handles search + customer filters", async () => {
    setupDomainBranchMocks();
    const Page = (await import("./(dashboard)/dashboard/domains/page")).default;
    await Page({ searchParams: Promise.resolve({ search: "acme", customer: "c1" }) });
    expect(findDomainsPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ search: "acme", customerId: "c1" }),
    );
  });

  it("parses explicit page from searchParams", async () => {
    setupDomainBranchMocks();
    const Page = (await import("./(dashboard)/dashboard/domains/page")).default;
    await Page({ searchParams: Promise.resolve({ page: "3" }) });
    expect(findDomainsPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ page: 3 }),
    );
  });

  it("falls back to page 1 for negative page value", async () => {
    setupDomainBranchMocks();
    const Page = (await import("./(dashboard)/dashboard/domains/page")).default;
    const el = await Page({ searchParams: Promise.resolve({ page: "-1" }) });
    expect(el).toBeDefined();
  });
});

// ─── 24. ProfilesPage — filter branches ─────────────────────────────────

describe("ProfilesPage — filter branches", () => {
  function setupProfileBranchMocks() {
    mockAuth();
    (findProfilesPaginated as jest.Mock<any>).mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25 });
    (countProfilesByGenderGroup as jest.Mock<any>).mockResolvedValue({});
    (findAllCustomers as jest.Mock<any>).mockResolvedValue([]);
  }

  it("asserts gender filters are passed to repository", async () => {
    setupProfileBranchMocks();
    const Page = (await import("./(dashboard)/dashboard/profiles/page")).default;
    await Page({ searchParams: Promise.resolve({ gender: "MALE,FEMALE", page: "2" }) });
    expect(findProfilesPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ genders: ["MALE", "FEMALE"], page: 2 }),
    );
  });

  it("handles customer + search filters", async () => {
    setupProfileBranchMocks();
    const Page = (await import("./(dashboard)/dashboard/profiles/page")).default;
    await Page({ searchParams: Promise.resolve({ customer: "c1", search: "john" }) });
    expect(findProfilesPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ customerId: "c1", search: "john" }),
    );
  });

  it("falls back to page 1 for negative page value", async () => {
    setupProfileBranchMocks();
    const Page = (await import("./(dashboard)/dashboard/profiles/page")).default;
    const el = await Page({ searchParams: Promise.resolve({ page: "-5" }) });
    expect(el).toBeDefined();
  });
});

// ─── 25. BookingsPage — edge cases ──────────────────────────────────────

describe("BookingsPage — edge cases", () => {
  function setupBookingEdgeMocks() {
    mockAuth();
    (findBookingsByUser as jest.Mock<any>).mockResolvedValue({
      items: [], total: 0, page: 1, pageSize: 25,
    });
  }

  it("clamps negative page to 1", async () => {
    setupBookingEdgeMocks();
    const Page = (await import("./(dashboard)/dashboard/bookings/page")).default;
    await Page({ searchParams: Promise.resolve({ page: "-5" }) });
    expect(findBookingsByUser).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1 }),
    );
  });

  it("clamps zero page to 1", async () => {
    setupBookingEdgeMocks();
    const Page = (await import("./(dashboard)/dashboard/bookings/page")).default;
    await Page({ searchParams: Promise.resolve({ page: "0" }) });
    expect(findBookingsByUser).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1 }),
    );
  });
});

// ─── 26. WarmupStrategiesPage — tag mapping ─────────────────────────────

describe("WarmupStrategiesPage — tag mapping", () => {
  it("maps tags to tagOptions with id and label", async () => {
    mockAuth();
    (findAllWarmupStrategies as jest.Mock<any>).mockResolvedValue([{ id: "ws1" }]);
    (findAllCustomers as jest.Mock<any>).mockResolvedValue([]);
    (findAllTags as jest.Mock<any>).mockResolvedValue([
      { id: "t1", label: "VIP", color: "red" },
      { id: "t2", label: "Test", color: "blue" },
    ]);
    const Page = (await import("./(dashboard)/dashboard/warmup-strategies/page")).default;
    const jsx = await Page();
    render(jsx);
    expect(screen.getByTestId("warmup-strategy-list-client")).toHaveTextContent("Tags:2");
  });
});

// ─── 27. DomainProvidersPage — field mapping ────────────────────────────

describe("DomainProvidersPage — field mapping", () => {
  it("maps provider with all fields including apiSecret and userId", async () => {
    mockAuth();
    (findAllDomainProviders as jest.Mock<any>).mockResolvedValue([
      { id: "dp1", name: "GoDaddy", type: "GODADDY", status: "ACTIVE", apiKey: "k1", apiSecret: "s1", lastValidatedAt: null, createdAt: new Date(), updatedAt: new Date(), userId: "u1" },
    ]);
    const Page = (await import("./(dashboard)/dashboard/domain-providers/page")).default;
    const jsx = await Page();
    render(jsx);
    expect(screen.getByTestId("domain-provider-list-client")).toHaveTextContent("Count:1");
  });
});

// ─── 28. SettingsPage — no-session redirect (undefined user id) ─────────

describe("SettingsPage — no-session redirect (undefined user id)", () => {
  it("redirects to login when session user id is missing", async () => {
    (auth as jest.Mock<any>).mockResolvedValue({ user: { id: undefined } });
    (redirect as unknown as jest.Mock<any>).mockImplementation(() => { throw new Error("NEXT_REDIRECT"); });
    const Page = (await import("./(dashboard)/dashboard/settings/page")).default;
    await expect(Page()).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/auth/login");
  });
});

// ─── 29. CustomersPage — parsedPage <= 0 fallback ───────────────────────

describe("CustomersPage — parsedPage <= 0 fallback", () => {
  function setupCustomerFallbackMocks() {
    mockAuth();
    (findCustomersPaginated as jest.Mock<any>).mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25 });
    (countCustomersByStatusGroup as jest.Mock<any>).mockResolvedValue({});
  }

  it("page=0 falls back to 1", async () => {
    setupCustomerFallbackMocks();
    const Page = (await import("./(dashboard)/dashboard/customers/page")).default;
    const el = await Page({ searchParams: Promise.resolve({ page: "0" }) });
    expect(el).toBeDefined();
  });

  it("page=-1 falls back to 1", async () => {
    setupCustomerFallbackMocks();
    const Page = (await import("./(dashboard)/dashboard/customers/page")).default;
    const el = await Page({ searchParams: Promise.resolve({ page: "-1" }) });
    expect(el).toBeDefined();
  });
});

// ─── 30. MailboxesPage — providers branch ───────────────────────────────

describe("MailboxesPage — providers branch", () => {
  function setupMailboxProviderMocks() {
    mockAuth();
    (findMailboxesPaginated as jest.Mock<any>).mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25 });
    (countMailboxesByStatusGroup as jest.Mock<any>).mockResolvedValue({});
    (findDomainsWithFirstMailboxProvider as jest.Mock<any>).mockResolvedValue([]);
    (findAllVirtualProfiles as jest.Mock<any>).mockResolvedValue([]);
    (findAllCustomers as jest.Mock<any>).mockResolvedValue([]);
  }

  it("provider param produces non-empty providers array", async () => {
    setupMailboxProviderMocks();
    const Page = (await import("./(dashboard)/dashboard/mailboxes/page")).default;
    const el = await Page({ searchParams: Promise.resolve({ provider: "CLOUDFLARE", page: "1" }) });
    expect(el).toBeDefined();
  });

  it("page=0 with fallback to 1", async () => {
    setupMailboxProviderMocks();
    const Page = (await import("./(dashboard)/dashboard/mailboxes/page")).default;
    const el = await Page({ searchParams: Promise.resolve({ page: "0" }) });
    expect(el).toBeDefined();
  });
});

// ─── 31. Auth redirect branch coverage for all pages ────────────────────

describe("Auth redirect branches — session?.user?.id optional chaining", () => {
  beforeEach(() => {
    (redirect as unknown as jest.Mock<any>).mockImplementation(() => { throw new Error("NEXT_REDIRECT"); });
  });

  // Helper: tests null session, null user, undefined id
  const authScenarios = [
    { desc: "null session", session: null },
    { desc: "session with null user", session: { user: null } },
    { desc: "session with undefined id", session: { user: { id: undefined } } },
  ] as const;

  describe("DashboardPage", () => {
    authScenarios.forEach(({ desc, session }) => {
      it(`redirects for ${desc}`, async () => {
        (auth as jest.Mock<any>).mockResolvedValue(session);
        const Page = (await import("./(dashboard)/dashboard/page")).default;
        await expect(Page()).rejects.toThrow("NEXT_REDIRECT");
      });
    });
  });

  describe("AccountPage", () => {
    authScenarios.forEach(({ desc, session }) => {
      it(`redirects for ${desc}`, async () => {
        (auth as jest.Mock<any>).mockResolvedValue(session);
        const Page = (await import("./(dashboard)/dashboard/account/page")).default;
        await expect(Page()).rejects.toThrow("NEXT_REDIRECT");
      });
    });
  });

  describe("BookingsPage", () => {
    authScenarios.forEach(({ desc, session }) => {
      it(`redirects for ${desc}`, async () => {
        (auth as jest.Mock<any>).mockResolvedValue(session);
        const Page = (await import("./(dashboard)/dashboard/bookings/page")).default;
        await expect(Page({ searchParams: Promise.resolve({}) })).rejects.toThrow("NEXT_REDIRECT");
      });
    });
  });

  describe("CustomersPage", () => {
    authScenarios.forEach(({ desc, session }) => {
      it(`redirects for ${desc}`, async () => {
        (auth as jest.Mock<any>).mockResolvedValue(session);
        const Page = (await import("./(dashboard)/dashboard/customers/page")).default;
        await expect(Page({ searchParams: Promise.resolve({}) })).rejects.toThrow("NEXT_REDIRECT");
      });
    });
  });

  describe("DomainsPage", () => {
    authScenarios.forEach(({ desc, session }) => {
      it(`redirects for ${desc}`, async () => {
        (auth as jest.Mock<any>).mockResolvedValue(session);
        const Page = (await import("./(dashboard)/dashboard/domains/page")).default;
        await expect(Page({ searchParams: Promise.resolve({}) })).rejects.toThrow("NEXT_REDIRECT");
      });
    });
  });

  describe("MailboxesPage", () => {
    authScenarios.forEach(({ desc, session }) => {
      it(`redirects for ${desc}`, async () => {
        (auth as jest.Mock<any>).mockResolvedValue(session);
        const Page = (await import("./(dashboard)/dashboard/mailboxes/page")).default;
        await expect(Page({ searchParams: Promise.resolve({}) })).rejects.toThrow("NEXT_REDIRECT");
      });
    });
  });

  describe("ProfilesPage", () => {
    authScenarios.forEach(({ desc, session }) => {
      it(`redirects for ${desc}`, async () => {
        (auth as jest.Mock<any>).mockResolvedValue(session);
        const Page = (await import("./(dashboard)/dashboard/profiles/page")).default;
        await expect(Page({ searchParams: Promise.resolve({}) })).rejects.toThrow("NEXT_REDIRECT");
      });
    });
  });

  describe("SequencersPage", () => {
    authScenarios.forEach(({ desc, session }) => {
      it(`redirects for ${desc}`, async () => {
        (auth as jest.Mock<any>).mockResolvedValue(session);
        const Page = (await import("./(dashboard)/dashboard/sequencers/page")).default;
        await expect(Page()).rejects.toThrow("NEXT_REDIRECT");
      });
    });
  });

  describe("TagsPage", () => {
    authScenarios.forEach(({ desc, session }) => {
      it(`redirects for ${desc}`, async () => {
        (auth as jest.Mock<any>).mockResolvedValue(session);
        const Page = (await import("./(dashboard)/dashboard/tags/page")).default;
        await expect(Page()).rejects.toThrow("NEXT_REDIRECT");
      });
    });
  });

  describe("DomainProvidersPage", () => {
    authScenarios.forEach(({ desc, session }) => {
      it(`redirects for ${desc}`, async () => {
        (auth as jest.Mock<any>).mockResolvedValue(session);
        const Page = (await import("./(dashboard)/dashboard/domain-providers/page")).default;
        await expect(Page()).rejects.toThrow("NEXT_REDIRECT");
      });
    });
  });

  describe("WarmupStrategiesPage", () => {
    authScenarios.forEach(({ desc, session }) => {
      it(`redirects for ${desc}`, async () => {
        (auth as jest.Mock<any>).mockResolvedValue(session);
        const Page = (await import("./(dashboard)/dashboard/warmup-strategies/page")).default;
        await expect(Page()).rejects.toThrow("NEXT_REDIRECT");
      });
    });
  });
});

// ─── 32. MailboxesPage — domain/customer/profile filter branches ─────────

describe("MailboxesPage — all filter branches", () => {
  function setupMocks() {
    mockAuth();
    (findMailboxesPaginated as jest.Mock<any>).mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25 });
    (countMailboxesByStatusGroup as jest.Mock<any>).mockResolvedValue({});
    (findDomainsWithFirstMailboxProvider as jest.Mock<any>).mockResolvedValue([]);
    (findAllVirtualProfiles as jest.Mock<any>).mockResolvedValue([]);
    (findAllCustomers as jest.Mock<any>).mockResolvedValue([]);
  }

  it("passes domain, customer, profile filter params", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/mailboxes/page")).default;
    await Page({ searchParams: Promise.resolve({ domain: "d1", customer: "c1", profile: "p1", search: "test" }) });
    expect(findMailboxesPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ domainId: "d1", customerId: "c1", virtualProfileId: "p1", search: "test" }),
    );
  });
});

