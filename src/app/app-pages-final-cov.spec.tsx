/**
 * Final coverage gaps for app pages — conditional rendering branches.
 *
 * Targets:
 *  - Home page redirect
 *  - Auth pages (login, signup, forgot-password, reset-password, verify-email)
 *  - ReplyPage (landing), ReplyMailboxPage (redirect to INBOX)
 *  - TagsPage sequencer filtering (status=ACTIVE filter, type mapping)
 *  - DomainsPage parseCommaSeparated  with filters
 *  - ProfilesPage parseCommaSeparated with filters
 *  - BookingsPage invalid page param
 *  - WarmupStrategiesPage tag option mapping
 *  - DomainProvidersPage provider field mapping
 */
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import React from "react";

/* ── Auth mock ─────────────────────────────────────────────── */
import { auth } from "@/lib/auth";

/* ── Navigation ────────────────────────────────────────────── */
const mockRedirect = jest.fn<any>();
const mockNotFound = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: jest.fn<any>(() => ({ push: jest.fn<any>(), replace: jest.fn<any>(), refresh: jest.fn<any>(), back: jest.fn<any>(), prefetch: jest.fn<any>() })),
  usePathname: jest.fn<any>(() => "/"),
  useSearchParams: jest.fn<any>(() => new URLSearchParams()),
  redirect: mockRedirect,
  notFound: mockNotFound,
}));

/* ── Repository mocks ─────────────────────────────────────── */
jest.mock("@/repositories/customer.repository", () => ({
  findAllCustomers: jest.fn<any>(),
  findCustomersPaginated: jest.fn<any>(),
  countCustomersByStatusGroup: jest.fn<any>(),
}));
jest.mock("@/repositories/domain.repository", () => ({
  findDomainsPaginated: jest.fn<any>(),
  countDomainsByNsStatusGroup: jest.fn<any>(),
  countDomainsByDnsStatusGroup: jest.fn<any>(),
  findAllDomains: jest.fn<any>(),
}));
jest.mock("@/repositories/mailbox.repository", () => ({
  findMailboxById: jest.fn<any>(),
  findMailboxOptions: jest.fn<any>(),
}));
jest.mock("@/repositories/virtual-profile.repository", () => ({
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
jest.mock("@/repositories/warmup-strategy.repository", () => ({
  findAllWarmupStrategies: jest.fn<any>(),
}));
jest.mock("@/repositories/domain-provider.repository", () => ({
  findAllDomainProviders: jest.fn<any>(),
}));

/* ── Service mocks ─────────────────────────────────────────── */
jest.mock("@/services/health-dashboard.service", () => ({
  getHealthSettings: jest.fn<any>(),
}));

/* ── Utility mocks ─────────────────────────────────────────── */
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: unknown[]) => args.filter(Boolean).join(" "),
  serializeForClient: <T,>(data: T): T => data,
}));
jest.mock("@/lib/constants", () => ({
  AUTH_ROUTES: { LOGIN: "/auth/login" },
  DASHBOARD_ROUTES: { REPLY: "/dashboard/reply" },
}));

/* ── UI component stubs ───────────────────────────────────── */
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

/* ── Icon stubs ───────────────────────────────────────────── */
jest.mock("@tabler/icons-react", () =>
  new Proxy({}, { get: (_t, name) => (props: any) => <svg data-testid={`icon-${String(name)}`} {...props} /> }),
);

/* ── Client component stubs ───────────────────────────────── */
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
  ReplyLandingClient: ({ mailboxes }: any) => (
    <div data-testid="reply-landing-client">Count:{mailboxes.length}</div>
  ),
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
jest.mock("@/components/tags/tag-list-client", () => ({
  TagListClient: (props: any) => (
    <div data-testid="tag-list-client">Tags:{props.tags.length}|Seq:{props.sequencers.length}</div>
  ),
}));
jest.mock("@/components/sequencers/warmup-strategy-list-client", () => ({
  WarmupStrategyListClient: (props: any) => (
    <div data-testid="warmup-strategy-list-client">Count:{props.strategies.length}|Tags:{props.tagOptions.length}</div>
  ),
}));
jest.mock("@/components/domain-providers/domain-provider-list-client", () => ({
  DomainProviderListClient: (props: any) => (
    <div data-testid="domain-provider-list-client">Count:{props.providers.length}</div>
  ),
}));
jest.mock("@/components/shared", () => ({
  PageHeader: ({ title, description }: any) => (
    <div data-testid="page-header"><h1>{title}</h1><p>{description}</p></div>
  ),
}));
jest.mock("@/components/health/health-settings-card", () => ({
  HealthSettingsCard: () => <div data-testid="health-settings-card" />,
}));
jest.mock("@/components/settings/theme-switcher-card", () => ({
  ThemeSwitcherCard: () => <div data-testid="theme-switcher-card" />,
}));

/* ── Imports ───────────────────────────────────────────────── */
import { findAllCustomers } from "@/repositories/customer.repository";
import { findDomainsPaginated, countDomainsByNsStatusGroup, countDomainsByDnsStatusGroup } from "@/repositories/domain.repository";
import { findMailboxById, findMailboxOptions } from "@/repositories/mailbox.repository";
import { findProfilesPaginated, countProfilesByGenderGroup } from "@/repositories/virtual-profile.repository";
import { findBookingsByUser } from "@/repositories/booking.repository";
import { findAllSequencers } from "@/repositories/sequencer.repository";
import { findAllTags } from "@/repositories/tag.repository";
import { findAllWarmupStrategies } from "@/repositories/warmup-strategy.repository";
import { findAllDomainProviders } from "@/repositories/domain-provider.repository";
import { getHealthSettings } from "@/services/health-dashboard.service";
import { redirect } from "next/navigation";

/* ── Helpers ───────────────────────────────────────────────── */
const mockSession = { user: { id: "u1", name: "Test User", email: "test@example.com", image: null } };

function mockAuth(session = mockSession) {
  (auth as jest.Mock<any>).mockResolvedValue(session);
}

beforeEach(() => {
  jest.clearAllMocks();
});

// ─── 1. Home page (root redirect) ────────────────────────────────────────

describe("Home page", () => {
  it("redirects to /dashboard", async () => {
    mockRedirect.mockImplementation(() => { throw new Error("NEXT_REDIRECT"); });
    const Page = (await import("../app/page")).default;
    expect(() => Page()).toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/dashboard");
  });
});

// ─── 2. Auth pages ───────────────────────────────────────────────────────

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

// ─── 3. ReplyPage (landing) ─────────────────────────────────────────────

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
    mockRedirect.mockImplementation(() => { throw new Error("NEXT_REDIRECT"); });
    const Page = (await import("./(dashboard)/dashboard/reply/page")).default;
    await expect(Page()).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/auth/login");
  });
});

// ─── 4. ReplyMailboxPage (redirect to INBOX) ────────────────────────────

describe("ReplyMailboxPage (redirect to /INBOX)", () => {
  it("redirects to INBOX folder when mailbox found", async () => {
    mockAuth();
    (findMailboxById as jest.Mock<any>).mockResolvedValue({ id: "mb1", emailAddress: "a@b.com" });
    mockRedirect.mockImplementation(() => { throw new Error("NEXT_REDIRECT"); });
    const Page = (await import("./(dashboard)/dashboard/reply/[mailboxId]/page")).default;
    await expect(
      Page({ params: Promise.resolve({ mailboxId: "mb1" }) }),
    ).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/dashboard/reply/mb1/INBOX");
  });

  it("calls notFound when mailbox not found", async () => {
    mockAuth();
    (findMailboxById as jest.Mock<any>).mockResolvedValue(null);
    mockNotFound.mockImplementation(() => { throw new Error("NOT_FOUND"); });
    const Page = (await import("./(dashboard)/dashboard/reply/[mailboxId]/page")).default;
    await expect(
      Page({ params: Promise.resolve({ mailboxId: "nonexistent" }) }),
    ).rejects.toThrow("NOT_FOUND");
    expect(mockNotFound).toHaveBeenCalled();
  });

  it("redirects to login when no session", async () => {
    (auth as jest.Mock<any>).mockResolvedValue(null);
    mockRedirect.mockImplementation(() => { throw new Error("NEXT_REDIRECT"); });
    const Page = (await import("./(dashboard)/dashboard/reply/[mailboxId]/page")).default;
    await expect(
      Page({ params: Promise.resolve({ mailboxId: "mb1" }) }),
    ).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/auth/login");
  });
});

// ─── 5. TagsPage — sequencer status filter ───────────────────────────────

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
    // Only ACTIVE sequencers should be passed (s1 and s3)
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

// ─── 6. DomainsPage — parseCommaSeparated branch coverage ────────────────

describe("DomainsPage — additional branches", () => {
  function setupMocks() {
    mockAuth();
    (findDomainsPaginated as jest.Mock<any>).mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25 });
    (countDomainsByNsStatusGroup as jest.Mock<any>).mockResolvedValue({});
    (countDomainsByDnsStatusGroup as jest.Mock<any>).mockResolvedValue({});
    (findAllCustomers as jest.Mock<any>).mockResolvedValue([]);
  }

  it("parses nsStatus and dnsStatus filters", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/domains/page")).default;
    await Page({ searchParams: Promise.resolve({ nsStatus: "ACTIVE,PENDING", dnsStatus: "VERIFIED" }) });
    expect(findDomainsPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ nsStatuses: ["ACTIVE", "PENDING"], dnsStatuses: ["VERIFIED"] }),
    );
  });

  it("handles empty filter params", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/domains/page")).default;
    await Page({ searchParams: Promise.resolve({}) });
    expect(findDomainsPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1 }),
    );
  });

  it("handles search + customer filters", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/domains/page")).default;
    await Page({ searchParams: Promise.resolve({ search: "acme", customer: "c1" }) });
    expect(findDomainsPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ search: "acme", customerId: "c1" }),
    );
  });
});

// ─── 7. ProfilesPage — filter branches ──────────────────────────────────

describe("ProfilesPage — filter branches", () => {
  function setupMocks() {
    mockAuth();
    (findProfilesPaginated as jest.Mock<any>).mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25 });
    (countProfilesByGenderGroup as jest.Mock<any>).mockResolvedValue({});
    (findAllCustomers as jest.Mock<any>).mockResolvedValue([]);
  }

  it("parses gender filters", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/profiles/page")).default;
    await Page({ searchParams: Promise.resolve({ gender: "MALE,FEMALE", page: "2" }) });
    expect(findProfilesPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ genders: ["MALE", "FEMALE"], page: 2 }),
    );
  });

  it("handles customer filter", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/profiles/page")).default;
    await Page({ searchParams: Promise.resolve({ customer: "c1", search: "john" }) });
    expect(findProfilesPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ customerId: "c1", search: "john" }),
    );
  });
});

// ─── 8. BookingsPage — invalid page param branch ────────────────────────

describe("BookingsPage — edge cases", () => {
  function setupMocks() {
    mockAuth();
    (findBookingsByUser as jest.Mock<any>).mockResolvedValue({
      items: [], total: 0, page: 1, pageSize: 25,
    });
  }

  it("clamps negative page to 1", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/bookings/page")).default;
    await Page({ searchParams: Promise.resolve({ page: "-5" }) });
    expect(findBookingsByUser).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1 }),
    );
  });

  it("clamps zero page to 1", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/bookings/page")).default;
    await Page({ searchParams: Promise.resolve({ page: "0" }) });
    expect(findBookingsByUser).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1 }),
    );
  });
});

// ─── 9. WarmupStrategiesPage — tag option mapping ───────────────────────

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

// ─── 10. DomainProvidersPage — provider field mapping ───────────────────

describe("DomainProvidersPage — field mapping", () => {
  it("maps provider to only required fields", async () => {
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

// ─── 11. SettingsPage — redirect branch ─────────────────────────────────

describe("SettingsPage — no-session redirect", () => {
  it("redirects to login when session user id is missing", async () => {
    (auth as jest.Mock<any>).mockResolvedValue({ user: { id: undefined } });
    mockRedirect.mockImplementation(() => { throw new Error("NEXT_REDIRECT"); });
    const Page = (await import("./(dashboard)/dashboard/settings/page")).default;
    await expect(Page()).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/auth/login");
  });
});
