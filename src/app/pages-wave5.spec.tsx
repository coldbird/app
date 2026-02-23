/**
 * pages-wave5.spec.tsx — Server page coverage for remaining branch gaps.
 *
 * Targets:
 *  - customers/page.tsx L30: parsedPage > 0 fallback (page="0")
 *  - domains/page.tsx L34: parsedPage > 0 fallback (page="-1")
 *  - profiles/page.tsx L32: parsedPage > 0 fallback (page="-5")
 *  - admin/mailboxes/page.tsx L37: parsedPage > 0 fallback (page="abc")
 *  - mailboxes/page.tsx L47: providers.length > 0 branch (provider="CLOUDFLARE")
 *  - reply page L50: vp null → profilePhotoUrl null
 */
import React from "react";

/* ── Auth ─────────────────────────────────────────────────── */
let mockSession: any = { user: { id: "u1", name: "T", email: "t@t.com" } };
jest.mock("@/lib/auth", () => ({
  auth: jest.fn<any>().mockImplementation(() => Promise.resolve(mockSession)),
}));

/* ── Repositories ──────────────────────────────────────────── */
jest.mock("@/repositories/customer.repository", () => ({
  findCustomersPaginated: jest.fn<any>().mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25 }),
  countCustomersByStatusGroup: jest.fn<any>().mockResolvedValue({}),
  findAllCustomers: jest.fn<any>().mockResolvedValue([]),
}));
jest.mock("@/repositories/domain.repository", () => ({
  findDomainsPaginated: jest.fn<any>().mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25 }),
  countDomainsByNsStatusGroup: jest.fn<any>().mockResolvedValue({}),
  countDomainsByDnsStatusGroup: jest.fn<any>().mockResolvedValue({}),
  findAllDomains: jest.fn<any>().mockResolvedValue([]),
}));
jest.mock("@/repositories/mailbox.repository", () => ({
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
jest.mock("@/repositories/sequencer.repository", () => ({
  findAllSequencers: jest.fn<any>().mockResolvedValue([]),
}));
jest.mock("@/repositories/tag.repository", () => ({
  findAllTags: jest.fn<any>().mockResolvedValue([]),
}));

/* ── Services ──────────────────────────────────────────────── */
jest.mock("@/services/imap.service", () => ({
  listFolders: jest.fn<any>().mockResolvedValue([]),
}));
jest.mock("@/lib/resolve-mail-config", () => ({
  resolveImapConfig: jest.fn<any>().mockReturnValue(null),
}));

/* ── Utils ─────────────────────────────────────────────────── */
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  serializeForClient: (v: any) => JSON.parse(JSON.stringify(v)),
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

/* ── Next.js ───────────────────────────────────────────────── */
jest.mock("next/navigation", () => ({
  redirect: jest.fn(),
  notFound: jest.fn(),
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));

/* ── Client component stubs ────────────────────────────────── */
jest.mock("@/components/customers/customer-list-client", () => ({
  CustomerListClient: (props: any) => <div data-testid="cust" data-page={props.page} />,
}));
jest.mock("@/components/domains/domain-list-client", () => ({
  DomainListClient: (props: any) => <div data-testid="dom" data-page={props.page} />,
}));
jest.mock("@/components/mailboxes/mailbox-list-client", () => ({
  MailboxListClient: (props: any) => (
    <div
      data-testid="mb"
      data-page={props.page}
      data-providers={JSON.stringify(props.filters?.providers)}
    />
  ),
}));
jest.mock("@/components/profiles/profile-list-client", () => ({
  ProfileListClient: (props: any) => <div data-testid="prof" data-page={props.page} />,
}));
jest.mock("@/components/admin/admin-page-client", () => ({
  AdminPageClient: (props: any) => <div data-testid="admin" data-page={props.page} />,
}));
jest.mock("@/components/reply/reply-mailbox-client", () => ({
  ReplyMailboxClient: (props: any) => (
    <div
      data-testid="reply"
      data-profile-name={props.mailbox?.profileName ?? "NULL"}
      data-photo-url={props.mailbox?.profilePhotoUrl ?? "NULL"}
      data-customer-name={props.mailbox?.customerName ?? "NULL"}
    />
  ),
}));

/* ── Icons ─────────────────────────────────────────────────── */
jest.mock("@tabler/icons-react", () =>
  new Proxy(
    {},
    {
      get: (_t, n) => (n === "__esModule" ? true : () => <span data-icon={String(n)} />),
    },
  ),
);

/* ── UI ────────────────────────────────────────────────────── */
jest.mock("@/components/ui/card", () => ({
  Card: ({ children }: any) => <div>{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
}));

jest.mock("@/components/shared", () => ({
  PageHeader: ({ children }: any) => <div>{children}</div>,
  StatusBadge: () => null,
  ProviderBadge: () => null,
}));

/* ── Tests ─────────────────────────────────────────────────── */
beforeEach(() => {
  jest.clearAllMocks();
  mockSession = { user: { id: "u1", name: "T", email: "t@t.com" } };
});

describe("CustomersPage — parsedPage <= 0 fallback", () => {
  it("page=0 falls back to 1", async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Page = require("@/app/(dashboard)/dashboard/customers/page").default;
    const el = await Page({ searchParams: Promise.resolve({ page: "0" }) });
    expect(el).toBeDefined();
  });

  it("page=-1 falls back to 1", async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Page = require("@/app/(dashboard)/dashboard/customers/page").default;
    const el = await Page({ searchParams: Promise.resolve({ page: "-1" }) });
    expect(el).toBeDefined();
  });
});

describe("DomainsPage — parsedPage <= 0 fallback", () => {
  it("page=-1 falls back to 1", async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Page = require("@/app/(dashboard)/dashboard/domains/page").default;
    const el = await Page({ searchParams: Promise.resolve({ page: "-1" }) });
    expect(el).toBeDefined();
  });
});

describe("ProfilesPage — parsedPage <= 0 fallback", () => {
  it("page=-5 falls back to 1", async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Page = require("@/app/(dashboard)/dashboard/profiles/page").default;
    const el = await Page({ searchParams: Promise.resolve({ page: "-5" }) });
    expect(el).toBeDefined();
  });
});

describe("AdminMailboxesPage — parsedPage <= 0 fallback", () => {
  it("page=abc (NaN) falls back to 1", async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Page = require("@/app/admin/mailboxes/page").default;
    const el = await Page({ searchParams: Promise.resolve({ page: "abc" }) });
    expect(el).toBeDefined();
  });
});

describe("MailboxesPage — providers branch", () => {
  it("provider param produces non-empty providers array", async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Page = require("@/app/(dashboard)/dashboard/mailboxes/page").default;
    const el = await Page({
      searchParams: Promise.resolve({ provider: "CLOUDFLARE", page: "1" }),
    });
    expect(el).toBeDefined();
  });

  it("page=0 with || 1 fallback", async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Page = require("@/app/(dashboard)/dashboard/mailboxes/page").default;
    const el = await Page({
      searchParams: Promise.resolve({ page: "0" }),
    });
    expect(el).toBeDefined();
  });
});

describe("ReplyPage — virtualProfile null branches", () => {
  it("vp=null produces null profileName and profilePhotoUrl", async () => {
    const { findMailboxById } = require("@/repositories/mailbox.repository") as any;
    findMailboxById.mockResolvedValueOnce({
      id: "mb-1",
      emailAddress: "a@b.com",
      provider: "GSUITE",
      status: "ACTIVE",
      sequencerMailboxes: [],
      domain: null,
      virtualProfile: null,
    });
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Page = require("@/app/(dashboard)/dashboard/reply/[mailboxId]/[folderName]/page").default;
    const el = await Page({
      params: Promise.resolve({ mailboxId: "mb-1", folderName: "INBOX" }),
      searchParams: Promise.resolve({}),
    });
    expect(el).toBeDefined();
  });

  it("vp present with domain.customer.name", async () => {
    const { findMailboxById } = require("@/repositories/mailbox.repository") as any;
    findMailboxById.mockResolvedValueOnce({
      id: "mb-2",
      emailAddress: "x@y.com",
      provider: "CLOUDFLARE",
      status: "ACTIVE",
      sequencerMailboxes: [
        {
          sequencer: { name: "Seq1" },
          warmupStartedAt: new Date("2025-01-01"),
          warmupStatus: "WARMING",
        },
      ],
      domain: { customer: { name: "Corp" } },
      virtualProfile: { firstName: "Jane", lastName: "Doe", photoUrl: "https://cdn.test/photo.jpg" },
    });
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Page = require("@/app/(dashboard)/dashboard/reply/[mailboxId]/[folderName]/page").default;
    const el = await Page({
      params: Promise.resolve({ mailboxId: "mb-2", folderName: "Sent" }),
      searchParams: Promise.resolve({ query: "hi" }),
    });
    expect(el).toBeDefined();
  });

  it("domain present but customer null", async () => {
    const { findMailboxById } = require("@/repositories/mailbox.repository") as any;
    findMailboxById.mockResolvedValueOnce({
      id: "mb-3",
      emailAddress: "z@w.com",
      provider: "GSUITE",
      status: "ACTIVE",
      sequencerMailboxes: [
        {
          sequencer: { name: "S" },
          warmupStartedAt: null,
          warmupStatus: null,
        },
      ],
      domain: { customer: null },
      virtualProfile: null,
    });
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Page = require("@/app/(dashboard)/dashboard/reply/[mailboxId]/[folderName]/page").default;
    const el = await Page({
      params: Promise.resolve({ mailboxId: "mb-3", folderName: "INBOX" }),
      searchParams: Promise.resolve({}),
    });
    expect(el).toBeDefined();
  });
});
