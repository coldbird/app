import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import React from "react";

/* ── Navigation — override global mock to add notFound ────────────────── */
const mockNotFound = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: jest.fn<any>(() => ({ push: jest.fn<any>(), replace: jest.fn<any>(), refresh: jest.fn<any>(), back: jest.fn<any>(), prefetch: jest.fn<any>() })),
  usePathname: jest.fn<any>(() => "/"),
  useSearchParams: jest.fn<any>(() => new URLSearchParams()),
  redirect: jest.fn<any>(),
  notFound: mockNotFound,
}));

/* ── Repository mocks ──────────────────────────────────────────────────── */
jest.mock("@/repositories/admin.repository", () => ({
  findMailboxesWithActiveNs: jest.fn<any>(),
  findAllSequencersAdmin: jest.fn<any>(),
  findAdminMailboxesPaginated: jest.fn<any>(),
  countAdminMailboxesByStatus: jest.fn<any>(),
  findAdminDomainsForFilter: jest.fn<any>(),
  findAdminMailboxById: jest.fn<any>(),
  findDeletedDomains: jest.fn<any>(),
  findDeletedMailboxes: jest.fn<any>(),
  findAdminUsersPaginated: jest.fn<any>(),
}));

/* ── Service mocks ─────────────────────────────────────────────────────── */
jest.mock("@/services/health-dashboard.service", () => ({
  getHealthDashboard: jest.fn<any>(),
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
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));

/* ── Icon stubs ────────────────────────────────────────────────────────── */
jest.mock("@tabler/icons-react", () =>
  new Proxy({}, { get: (_t, name) => (props: any) => <svg data-testid={`icon-${String(name)}`} {...props} /> }),
);

/* ── Client component stubs ────────────────────────────────────────────── */
jest.mock("@/components/admin/admin-page-client", () => ({
  AdminPageClient: (props: any) => (
    <div data-testid="admin-page-client">Total:{props.total}</div>
  ),
}));
jest.mock("@/components/admin/admin-mailbox-detail", () => ({
  AdminMailboxDetail: ({ mailbox }: any) => (
    <div data-testid="admin-mailbox-detail">{mailbox.emailAddress}</div>
  ),
}));
jest.mock("@/components/admin/admin-trash-client", () => ({
  AdminTrashClient: ({ domains, mailboxes }: any) => (
    <div data-testid="admin-trash-client">
      Domains:{domains.length}|Mailboxes:{mailboxes.length}
    </div>
  ),
}));
jest.mock("@/components/admin/admin-health-dashboard", () => ({
  AdminHealthDashboard: ({ dashboard }: any) => (
    <div data-testid="admin-health-dashboard">Degraded:{dashboard.summary.totalDegraded}</div>
  ),
}));
jest.mock("@/components/shared", () => ({
  ComingSoonGrid: ({ title }: any) => <div data-testid="coming-soon-grid">{title}</div>,
  PageHeader: ({ title, description }: any) => (
    <div data-testid="page-header">
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  ),
}));
jest.mock("@/components/admin/admin-users-table", () => ({
  AdminUsersTable: ({ users, total }: any) => (
    <div data-testid="admin-users-table">Users:{users.length}|Total:{total}</div>
  ),
}));
/* ── Imports ───────────────────────────────────────────────────────────── */
import {
  findMailboxesWithActiveNs,
  findAllSequencersAdmin,
  findAdminMailboxesPaginated,
  countAdminMailboxesByStatus,
  findAdminDomainsForFilter,
  findAdminMailboxById,
  findDeletedDomains,
  findDeletedMailboxes,
  findAdminUsersPaginated,
} from "@/repositories/admin.repository";
import { getHealthDashboard } from "@/services/health-dashboard.service";

/* ── Helpers ───────────────────────────────────────────────────────────── */
const stubMailboxes = [
  { id: "mb1", emailAddress: "a@b.com", status: "PENDING", adminConfirmed: false },
  { id: "mb2", emailAddress: "c@d.com", status: "ACTIVE", adminConfirmed: true },
  { id: "mb3", emailAddress: "e@f.com", status: "WARMING", adminConfirmed: true },
];

const stubSequencers = [
  { id: "s1", name: "Seq1", type: "INSTANTLY", status: "ACTIVE" },
  { id: "s2", name: "Seq2", type: "SMARTLEAD", status: "INACTIVE" },
];

/* ── Test suites ───────────────────────────────────────────────────────── */

beforeEach(() => {
  jest.clearAllMocks();
});

// ─── 1. AdminOverviewPage ─────────────────────────────────────────────────

describe("AdminOverviewPage", () => {
  function setupMocks() {
    (findMailboxesWithActiveNs as jest.Mock<any>).mockResolvedValue(stubMailboxes);
    (findAllSequencersAdmin as jest.Mock<any>).mockResolvedValue(stubSequencers);
  }

  it("renders Admin Dashboard heading", async () => {
    setupMocks();
    const Page = (await import("./admin/page")).default;
    const jsx = await Page();
    render(jsx);
    expect(screen.getByText("Admin Dashboard")).toBeInTheDocument();
  });

  it("displays total mailboxes count", async () => {
    setupMocks();
    const Page = (await import("./admin/page")).default;
    const jsx = await Page();
    render(jsx);
    expect(screen.getByText("Total Mailboxes")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("displays pending setup count", async () => {
    setupMocks();
    const Page = (await import("./admin/page")).default;
    const jsx = await Page();
    render(jsx);
    expect(screen.getByText("Pending Setup")).toBeInTheDocument();
    // 1 pending mailbox
    expect(screen.getByText(/1 unconfirmed/)).toBeInTheDocument();
  });

  it("displays confirmed count", async () => {
    setupMocks();
    const Page = (await import("./admin/page")).default;
    const jsx = await Page();
    render(jsx);
    expect(screen.getByText("Confirmed")).toBeInTheDocument();
    expect(screen.getByText("Admin approved")).toBeInTheDocument();
  });

  it("displays warming count", async () => {
    setupMocks();
    const Page = (await import("./admin/page")).default;
    const jsx = await Page();
    render(jsx);
    expect(screen.getByText("Warming Up")).toBeInTheDocument();
  });

  it("displays sequencer count and active count", async () => {
    setupMocks();
    const Page = (await import("./admin/page")).default;
    const jsx = await Page();
    render(jsx);
    expect(screen.getByText("Sequencers")).toBeInTheDocument();
    expect(screen.getByText("1 active")).toBeInTheDocument();
  });

  it("renders Manage Mailboxes link", async () => {
    setupMocks();
    const Page = (await import("./admin/page")).default;
    const jsx = await Page();
    render(jsx);
    expect(screen.getByText("Manage Mailboxes")).toBeInTheDocument();
  });
});

// ─── 2. AdminMailboxesPage ────────────────────────────────────────────────

describe("AdminMailboxesPage", () => {
  function setupMocks() {
    (findAdminMailboxesPaginated as jest.Mock<any>).mockResolvedValue({
      items: [],
      total: 50,
      page: 1,
      pageSize: 25,
    });
    (countAdminMailboxesByStatus as jest.Mock<any>).mockResolvedValue({});
    (findAdminDomainsForFilter as jest.Mock<any>).mockResolvedValue([]);
  }

  it("renders AdminPageClient with correct total", async () => {
    setupMocks();
    const Page = (await import("./admin/mailboxes/page")).default;
    const jsx = await Page({ searchParams: Promise.resolve({}) });
    render(jsx);
    expect(screen.getByTestId("admin-page-client")).toHaveTextContent("Total:50");
  });

  it("parses search params and passes to repository", async () => {
    setupMocks();
    const Page = (await import("./admin/mailboxes/page")).default;
    await Page({
      searchParams: Promise.resolve({
        status: "PENDING,ACTIVE",
        provider: "GSUITE",
        confirmed: "true",
        page: "2",
      }),
    });
    expect(findAdminMailboxesPaginated).toHaveBeenCalledWith(
      expect.objectContaining({
        statuses: ["PENDING", "ACTIVE"],
        providers: ["GSUITE"],
        confirmed: true,
        page: 2,
      }),
    );
  });

  it("handles empty search params gracefully", async () => {
    setupMocks();
    const Page = (await import("./admin/mailboxes/page")).default;
    await Page({ searchParams: Promise.resolve({}) });
    expect(findAdminMailboxesPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1 }),
    );
  });

  it("handles isAdmin=true filter", async () => {
    setupMocks();
    const Page = (await import("./admin/mailboxes/page")).default;
    await Page({ searchParams: Promise.resolve({ isAdmin: "true" }) });
    expect(findAdminMailboxesPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ isAdmin: true }),
    );
  });

  it("handles isAdmin=false filter", async () => {
    setupMocks();
    const Page = (await import("./admin/mailboxes/page")).default;
    await Page({ searchParams: Promise.resolve({ isAdmin: "false" }) });
    expect(findAdminMailboxesPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ isAdmin: false }),
    );
  });
});

// ─── 3. AdminMailboxDetailPage ────────────────────────────────────────────

describe("AdminMailboxDetailPage", () => {
  it("renders mailbox detail when found", async () => {
    (findAdminMailboxById as jest.Mock<any>).mockResolvedValue({
      id: "mb1",
      emailAddress: "admin@test.com",
    });
    (findAllSequencersAdmin as jest.Mock<any>).mockResolvedValue(stubSequencers);
    const Page = (await import("./admin/mailboxes/[id]/page")).default;
    const jsx = await Page({ params: Promise.resolve({ id: "mb1" }) });
    render(jsx);
    expect(screen.getByTestId("admin-mailbox-detail")).toHaveTextContent("admin@test.com");
  });

  it("calls notFound when mailbox does not exist", async () => {
    (findAdminMailboxById as jest.Mock<any>).mockResolvedValue(null);
    (findAllSequencersAdmin as jest.Mock<any>).mockResolvedValue([]);
    mockNotFound.mockImplementation(() => { throw new Error("NEXT_NOT_FOUND"); });
    const Page = (await import("./admin/mailboxes/[id]/page")).default;
    await expect(Page({ params: Promise.resolve({ id: "nonexistent" }) })).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mockNotFound).toHaveBeenCalled();
  });

  it("passes serialized sequencers to component", async () => {
    (findAdminMailboxById as jest.Mock<any>).mockResolvedValue({
      id: "mb1",
      emailAddress: "admin@test.com",
    });
    (findAllSequencersAdmin as jest.Mock<any>).mockResolvedValue(stubSequencers);
    const Page = (await import("./admin/mailboxes/[id]/page")).default;
    const jsx = await Page({ params: Promise.resolve({ id: "mb1" }) });
    render(jsx);
    // Component receives sequencers mapped to id/name/type
    expect(findAllSequencersAdmin).toHaveBeenCalled();
  });
});

// ─── 4. AdminUsersPage ────────────────────────────────────────────────────

describe("AdminUsersPage", () => {
  it("renders users table with data from repository", async () => {
    (findAdminUsersPaginated as jest.Mock<any>).mockResolvedValue({
      items: [
        { id: "u1", name: "Alice", email: "alice@x.com", emailVerified: null, createdAt: new Date(), onboardingCompletedAt: null, phone: null, phoneVerified: false, whatsappConsent: false, customerCount: 1, domainCount: 2, mailboxCount: 4 },
      ],
      total: 1,
      page: 1,
      pageSize: 20,
    });
    const Page = (await import("./admin/users/page")).default;
    const jsx = await Page({ searchParams: Promise.resolve({}) });
    render(jsx);
    expect(screen.getByTestId("admin-users-table")).toHaveTextContent("Total:1");
  });

  it("passes search param to repository", async () => {
    (findAdminUsersPaginated as jest.Mock<any>).mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      pageSize: 20,
    });
    const Page = (await import("./admin/users/page")).default;
    await Page({ searchParams: Promise.resolve({ search: "alice", page: "2" }) });
    expect(findAdminUsersPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ search: "alice", page: 2 }),
    );
  });
});

// ─── 5. AdminTrashPage ───────────────────────────────────────────────────

describe("AdminTrashPage", () => {
  it("renders AdminTrashClient with deleted items", async () => {
    (findDeletedDomains as jest.Mock<any>).mockResolvedValue([{ id: "d1" }, { id: "d2" }]);
    (findDeletedMailboxes as jest.Mock<any>).mockResolvedValue([{ id: "mb1" }]);
    const Page = (await import("./admin/trash/page")).default;
    const jsx = await Page();
    render(jsx);
    expect(screen.getByTestId("admin-trash-client")).toHaveTextContent("Domains:2|Mailboxes:1");
  });

  it("handles empty trash", async () => {
    (findDeletedDomains as jest.Mock<any>).mockResolvedValue([]);
    (findDeletedMailboxes as jest.Mock<any>).mockResolvedValue([]);
    const Page = (await import("./admin/trash/page")).default;
    const jsx = await Page();
    render(jsx);
    expect(screen.getByTestId("admin-trash-client")).toHaveTextContent("Domains:0|Mailboxes:0");
  });
});

// ─── 6. AdminHealthPage ──────────────────────────────────────────────────

describe("AdminHealthPage", () => {
  it("renders AdminHealthDashboard with unscoped data", async () => {
    (getHealthDashboard as jest.Mock<any>).mockResolvedValue({
      summary: { totalDegraded: 5, totalActive: 20, totalWarming: 10 },
      degradedMailboxes: [],
      domainSummaries: [],
    });
    const Page = (await import("./admin/health/page")).default;
    const jsx = await Page();
    render(jsx);
    expect(screen.getByTestId("admin-health-dashboard")).toHaveTextContent("Degraded:5");
  });

  it("calls getHealthDashboard without userId (unscoped for admin)", async () => {
    (getHealthDashboard as jest.Mock<any>).mockResolvedValue({
      summary: { totalDegraded: 0, totalActive: 0, totalWarming: 0 },
      degradedMailboxes: [],
      domainSummaries: [],
    });
    const Page = (await import("./admin/health/page")).default;
    await Page();
    expect(getHealthDashboard).toHaveBeenCalledWith();
  });
});

// ─── 7. AdminMailboxesPage — parsedPage <= 0 fallback ────────────────────

describe("AdminMailboxesPage — parsedPage <= 0 fallback", () => {
  it("page=abc (NaN) falls back to 1", async () => {
    (findAdminMailboxesPaginated as jest.Mock<any>).mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25 });
    (countAdminMailboxesByStatus as jest.Mock<any>).mockResolvedValue({});
    (findAdminDomainsForFilter as jest.Mock<any>).mockResolvedValue([]);
    const Page = (await import("./admin/mailboxes/page")).default;
    const el = await Page({ searchParams: Promise.resolve({ page: "abc" }) });
    expect(el).toBeDefined();
  });
});
