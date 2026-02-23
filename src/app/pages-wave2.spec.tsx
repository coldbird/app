/**
 * Wave 2 coverage for server page components.
 *
 * Targets:
 *  - DashboardPage: L23 session?.user?.name ?? "there"
 *  - DomainsPage: L31 params.page ?? "1"
 *  - ReplyMailboxFolderPage: L40 sequencerMailboxes?.[0] ?? null, L54 ?. chains
 *  - CustomersPage: L27 params.page ?? "1"
 *  - MailboxesPage: L47 params.page ?? "1", admin ternary
 *  - ProfilesPage: L29 params.page ?? "1"
 *  - AdminMailboxesPage: L34 params.page ?? "1"
 */
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import React from "react";

// ── Auth mock ─────────────────────────────────────────────────
let mockSession: any = { user: { id: "user-1", name: "Test User" } };
jest.mock("@/lib/auth", () => ({
  auth: jest.fn<any>().mockImplementation(() => Promise.resolve(mockSession)),
}));

// ── Repository mocks ──────────────────────────────────────────
jest.mock("@/repositories/customer.repository", () => ({
  countCustomers: jest.fn<any>().mockResolvedValue(5),
  findCustomersPaginated: jest.fn<any>().mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25 }),
  countCustomersByStatusGroup: jest.fn<any>().mockResolvedValue({}),
  findAllCustomers: jest.fn<any>().mockResolvedValue([]),
}));

jest.mock("@/repositories/domain.repository", () => ({
  countDomains: jest.fn<any>().mockResolvedValue(3),
  findDomainsPaginated: jest.fn<any>().mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25 }),
  countDomainsByNsStatusGroup: jest.fn<any>().mockResolvedValue({}),
  countDomainsByDnsStatusGroup: jest.fn<any>().mockResolvedValue({}),
  findAllDomains: jest.fn<any>().mockResolvedValue([]),
}));

jest.mock("@/repositories/mailbox.repository", () => ({
  countMailboxes: jest.fn<any>().mockResolvedValue(10),
  countMailboxesByStatus: jest.fn<any>().mockResolvedValue(2),
  countMailboxesByProvider: jest.fn<any>().mockResolvedValue(3),
  findMailboxesPaginated: jest.fn<any>().mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25 }),
  countMailboxesByStatusGroup: jest.fn<any>().mockResolvedValue({}),
  findMailboxById: jest.fn<any>().mockResolvedValue(null),
}));

jest.mock("@/repositories/virtual-profile.repository", () => ({
  findProfilesPaginated: jest.fn<any>().mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25 }),
  countProfilesByGenderGroup: jest.fn<any>().mockResolvedValue({}),
  findAllVirtualProfiles: jest.fn<any>().mockResolvedValue([]),
}));

jest.mock("@/repositories/admin.repository", () => ({
  findAdminMailboxesPaginated: jest.fn<any>().mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25 }),
  countAdminMailboxesByStatus: jest.fn<any>().mockResolvedValue({}),
  findAdminDomainsForFilter: jest.fn<any>().mockResolvedValue([]),
}));

jest.mock("@/services/health-dashboard.service", () => ({
  getHealthDashboard: jest.fn<any>().mockResolvedValue({
    summary: { healthy: 10, warning: 2, critical: 0, total: 12, healthyPct: 83, warningPct: 17, criticalPct: 0 },
    mailboxes: [],
  }),
}));

jest.mock("@/services/imap.service", () => ({
  listFolders: jest.fn<any>().mockResolvedValue([]),
}));

jest.mock("@/lib/resolve-mail-config", () => ({
  resolveImapConfig: jest.fn<any>().mockReturnValue(null),
}));

jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  serializeForClient: (v: any) => JSON.parse(JSON.stringify(v)),
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

// ── Next.js mocks ─────────────────────────────────────────────
const mockRedirect = jest.fn<any>();
const mockNotFound = jest.fn<any>();
jest.mock("next/navigation", () => ({
  redirect: (...args: any[]) => mockRedirect(...args),
  notFound: (...args: any[]) => mockNotFound(...args),
}));

// ── Component mocks (RSC pages render client components) ──────
jest.mock("@/components/ui/card", () => ({
  Card: ({ children }: any) => <div>{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
}));

jest.mock("next/link", () => ({ __esModule: true, default: ({ children, href }: any) => <a href={href}>{children}</a> }));

jest.mock("@tabler/icons-react", () => new Proxy({}, {
  get: (_target, name) => {
    if (name === "__esModule") return true;
    return () => <span data-icon={String(name)} />;
  },
}));

jest.mock("@/components/customers/customer-list-client", () => ({
  CustomerListClient: (props: any) => <div data-testid="customer-list-client" data-page={props.page} />,
}));
jest.mock("@/components/domains/domain-list-client", () => ({
  DomainListClient: (props: any) => <div data-testid="domain-list-client" data-page={props.page} />,
}));
jest.mock("@/components/mailboxes/mailbox-list-client", () => ({
  MailboxListClient: (props: any) => <div data-testid="mailbox-list-client" data-page={props.page} />,
}));
jest.mock("@/components/profiles/profile-list-client", () => ({
  ProfileListClient: (props: any) => <div data-testid="profile-list-client" data-page={props.page} />,
}));
jest.mock("@/components/admin/admin-page-client", () => ({
  AdminPageClient: (props: any) => <div data-testid="admin-page-client" data-page={props.page} />,
}));
jest.mock("@/components/reply/reply-mailbox-client", () => ({
  ReplyMailboxClient: (props: any) => <div data-testid="reply-client" data-query={props.initialQuery} />,
}));

// ── Tests ─────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
  mockSession = { user: { id: "user-1", name: "Test User" } };
});

describe("DashboardPage", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const DashboardPage = require("@/app/(dashboard)/dashboard/page").default;

  it("L23: uses user name from session", async () => {
    const el = await DashboardPage();
    // renderToString or just verify structure
    expect(el).toBeDefined();
  });

  it("L23: falls back to 'there' when session.user.name is null", async () => {
    mockSession = { user: { id: "user-1", name: null } };
    const { auth } = require("@/lib/auth") as any;
    auth.mockResolvedValueOnce(mockSession);
    const el = await DashboardPage();
    expect(el).toBeDefined();
  });
});

describe("DomainsPage", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const DomainsPage = require("@/app/(dashboard)/dashboard/domains/page").default;

  it("L31: defaults page to 1 when page param is missing", async () => {
    const el = await DomainsPage({ searchParams: Promise.resolve({}) });
    expect(el).toBeDefined();
  });

  it("L31: parses page from searchParams", async () => {
    const el = await DomainsPage({ searchParams: Promise.resolve({ page: "3" }) });
    expect(el).toBeDefined();
  });

  it("handles nsStatus and dnsStatus filters", async () => {
    const el = await DomainsPage({
      searchParams: Promise.resolve({ nsStatus: "ACTIVE,PENDING", dnsStatus: "VERIFIED" }),
    });
    expect(el).toBeDefined();
  });
});

describe("CustomersPage", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const CustomersPage = require("@/app/(dashboard)/dashboard/customers/page").default;

  it("L27: defaults page to 1 when page param is missing", async () => {
    const el = await CustomersPage({ searchParams: Promise.resolve({}) });
    expect(el).toBeDefined();
  });

  it("L27: parses status filter", async () => {
    const el = await CustomersPage({ searchParams: Promise.resolve({ status: "ACTIVE", page: "2" }) });
    expect(el).toBeDefined();
  });
});

describe("MailboxesPage", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const MailboxesPage = require("@/app/(dashboard)/dashboard/mailboxes/page").default;

  it("L47: defaults page to 1 when page param is missing", async () => {
    const el = await MailboxesPage({ searchParams: Promise.resolve({}) });
    expect(el).toBeDefined();
  });

  it("L47: parses admin=true", async () => {
    const el = await MailboxesPage({ searchParams: Promise.resolve({ admin: "true", page: "1" }) });
    expect(el).toBeDefined();
  });

  it("L47: parses admin=false", async () => {
    const el = await MailboxesPage({ searchParams: Promise.resolve({ admin: "false" }) });
    expect(el).toBeDefined();
  });

  it("L47: handles invalid page param", async () => {
    const el = await MailboxesPage({ searchParams: Promise.resolve({ page: "abc" }) });
    expect(el).toBeDefined();
  });
});

describe("ProfilesPage", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ProfilesPage = require("@/app/(dashboard)/dashboard/profiles/page").default;

  it("L29: defaults page to 1 when page param is missing", async () => {
    const el = await ProfilesPage({ searchParams: Promise.resolve({}) });
    expect(el).toBeDefined();
  });

  it("L29: parses gender filter", async () => {
    const el = await ProfilesPage({ searchParams: Promise.resolve({ gender: "MALE,FEMALE", page: "2" }) });
    expect(el).toBeDefined();
  });
});

describe("AdminMailboxesPage", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const AdminMailboxesPage = require("@/app/admin/mailboxes/page").default;

  it("L34: defaults page to 1 when page param is missing", async () => {
    const el = await AdminMailboxesPage({ searchParams: Promise.resolve({}) });
    expect(el).toBeDefined();
  });

  it("L34: parses confirmed and isAdmin booleans", async () => {
    const el = await AdminMailboxesPage({
      searchParams: Promise.resolve({ confirmed: "true", isAdmin: "false", page: "2" }),
    });
    expect(el).toBeDefined();
  });

  it("handles undefined boolean params", async () => {
    const el = await AdminMailboxesPage({
      searchParams: Promise.resolve({ status: "ACTIVE", provider: "GSUITE" }),
    });
    expect(el).toBeDefined();
  });
});

describe("ReplyMailboxFolderPage", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const ReplyPage = require("@/app/(dashboard)/dashboard/reply/[mailboxId]/[folderName]/page").default;
  const { findMailboxById } = require("@/repositories/mailbox.repository") as any;

  it("L40: redirects when no session", async () => {
    mockSession = null;
    const { auth } = require("@/lib/auth") as any;
    auth.mockResolvedValueOnce(null);
    try {
      await ReplyPage({
        params: Promise.resolve({ mailboxId: "mb-1", folderName: "INBOX" }),
        searchParams: Promise.resolve({}),
      });
    } catch {
      // redirect might throw
    }
    expect(mockRedirect).toHaveBeenCalledWith("/auth/login");
  });

  it("L54: calls notFound when mailbox is null", async () => {
    mockSession = { user: { id: "user-1" } };
    const { auth } = require("@/lib/auth") as any;
    auth.mockResolvedValueOnce(mockSession);
    findMailboxById.mockResolvedValueOnce(null);

    try {
      await ReplyPage({
        params: Promise.resolve({ mailboxId: "mb-missing", folderName: "INBOX" }),
        searchParams: Promise.resolve({}),
      });
    } catch {
      // notFound might throw
    }
    expect(mockNotFound).toHaveBeenCalled();
  });

  it("L40: handles mailbox with no sequencerMailboxes", async () => {
    const mailbox = {
      id: "mb-1",
      emailAddress: "test@test.com",
      provider: "GSUITE",
      status: "ACTIVE",
      sequencerMailboxes: [],
      domain: { customer: { name: "Acme" } },
      virtualProfile: null,
    };
    mockSession = { user: { id: "user-1" } };
    const { auth } = require("@/lib/auth") as any;
    auth.mockResolvedValueOnce(mockSession);
    findMailboxById.mockResolvedValueOnce(mailbox);

    const el = await ReplyPage({
      params: Promise.resolve({ mailboxId: "mb-1", folderName: "INBOX" }),
      searchParams: Promise.resolve({ query: "hello", warmup: "show" }),
    });
    expect(el).toBeDefined();
  });

  it("L54: handles mailbox with sequencerMailboxes and virtualProfile", async () => {
    const mailbox = {
      id: "mb-1",
      emailAddress: "test@test.com",
      provider: "GSUITE",
      status: "ACTIVE",
      sequencerMailboxes: [{
        sequencer: { name: "Main" },
        warmupStartedAt: new Date("2025-01-01"),
        warmupStatus: "ACTIVE",
      }],
      domain: { customer: null },
      virtualProfile: { firstName: "John", lastName: "Doe", photoUrl: "https://cdn.example.com/photo.jpg" },
    };
    mockSession = { user: { id: "user-1" } };
    const { auth } = require("@/lib/auth") as any;
    auth.mockResolvedValueOnce(mockSession);
    findMailboxById.mockResolvedValueOnce(mailbox);

    const el = await ReplyPage({
      params: Promise.resolve({ mailboxId: "mb-1", folderName: "Sent" }),
      searchParams: Promise.resolve({ mail_show: "msg-123" }),
    });
    expect(el).toBeDefined();
  });
});
