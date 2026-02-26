import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import React from "react";

/* ── Auth mock (globally mocked in jest.setup.ts, override per-test) ──── */
import { auth } from "@/lib/auth";

/* ── Navigation — override global mock to add notFound ────────────────── */
const mockRedirect = jest.fn<any>();
const mockNotFound = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: jest.fn<any>(() => ({ push: jest.fn<any>(), replace: jest.fn<any>(), refresh: jest.fn<any>(), back: jest.fn<any>(), prefetch: jest.fn<any>() })),
  usePathname: jest.fn<any>(() => "/"),
  useSearchParams: jest.fn<any>(() => new URLSearchParams()),
  redirect: mockRedirect,
  notFound: mockNotFound,
}));

/* ── Repository mocks ──────────────────────────────────────────────────── */
jest.mock("@/repositories/customer.repository", () => ({
  findCustomerById: jest.fn<any>(),
}));
jest.mock("@/repositories/domain.repository", () => ({
  findDomainById: jest.fn<any>(),
}));
jest.mock("@/repositories/mailbox.repository", () => ({
  findMailboxById: jest.fn<any>(),
}));

/* ── Service mocks ─────────────────────────────────────────────────────── */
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
jest.mock("@/lib/constants", () => ({
  AUTH_ROUTES: { LOGIN: "/auth/login" },
  DASHBOARD_ROUTES: { REPLY: "/dashboard/reply" },
}));

/* ── Client component stubs ────────────────────────────────────────────── */
jest.mock("@/components/customers/customer-detail-client", () => ({
  CustomerDetailClient: ({ customer }: any) => (
    <div data-testid="customer-detail-client">{customer.name}</div>
  ),
}));
jest.mock("@/components/domains/domain-detail-client", () => ({
  DomainDetailClient: ({ domain }: any) => (
    <div data-testid="domain-detail-client">{domain.name}</div>
  ),
}));
jest.mock("@/components/mailboxes/mailbox-detail-client", () => ({
  MailboxDetailClient: ({ mailbox }: any) => (
    <div data-testid="mailbox-detail-client">{mailbox.emailAddress}</div>
  ),
}));
jest.mock("@/components/reply/reply-mailbox-client", () => ({
  ReplyMailboxClient: ({ mailbox, initialFolder }: any) => (
    <div data-testid="reply-mailbox-client">
      {mailbox.emailAddress}|{initialFolder}
    </div>
  ),
}));

/* ── Imports ───────────────────────────────────────────────────────────── */
import { findCustomerById } from "@/repositories/customer.repository";
import { findDomainById } from "@/repositories/domain.repository";
import { findMailboxById } from "@/repositories/mailbox.repository";
import { resolveImapConfig } from "@/lib/resolve-mail-config";
import { listFolders } from "@/services/imap.service";

/* ── Helpers ───────────────────────────────────────────────────────────── */
const mockSession = { user: { id: "u1", name: "Test User", email: "test@example.com", image: null } };

function mockAuth(session = mockSession) {
  (auth as jest.Mock<any>).mockResolvedValue(session);
}

const stubCustomer = {
  id: "c1",
  name: "Acme Corp",
  email: "acme@test.com",
  status: "ACTIVE",
  createdAt: new Date().toISOString(),
};

const stubDomain = {
  id: "d1",
  name: "acme.com",
  nsStatus: "ACTIVE",
  dnsStatus: "VERIFIED",
  customerId: "c1",
  createdAt: new Date().toISOString(),
};

const stubMailbox = {
  id: "mb1",
  emailAddress: "john@acme.com",
  provider: "GSUITE",
  status: "ACTIVE",
  domainId: "d1",
  domain: { id: "d1", name: "acme.com", customer: { name: "Acme" } },
  virtualProfile: { firstName: "John", lastName: "Doe", photoUrl: null },
  sequencerMailboxes: [
    {
      sequencer: { name: "Seq1" },
      warmupStartedAt: new Date("2026-01-01"),
      warmupStatus: "ENABLED",
    },
  ],
};

/* ── Test suites ───────────────────────────────────────────────────────── */

beforeEach(() => {
  jest.clearAllMocks();
});

// ─── 1. CustomerDetailPage ────────────────────────────────────────────────

describe("CustomerDetailPage", () => {
  it("renders customer detail when customer is found", async () => {
    mockAuth();
    (findCustomerById as jest.Mock<any>).mockResolvedValue(stubCustomer);
    const Page = (await import("./(dashboard)/dashboard/customers/[id]/page")).default;
    const jsx = await Page({ params: Promise.resolve({ id: "c1" }) });
    render(jsx);
    expect(screen.getByTestId("customer-detail-client")).toHaveTextContent("Acme Corp");
  });

  it("calls notFound when customer is null", async () => {
    mockAuth();
    (findCustomerById as jest.Mock<any>).mockResolvedValue(null);
    mockNotFound.mockImplementation(() => { throw new Error("NEXT_NOT_FOUND"); });
    const Page = (await import("./(dashboard)/dashboard/customers/[id]/page")).default;
    await expect(Page({ params: Promise.resolve({ id: "nonexistent" }) })).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mockNotFound).toHaveBeenCalled();
  });

  it("passes userId from session to repository", async () => {
    mockAuth();
    (findCustomerById as jest.Mock<any>).mockResolvedValue(stubCustomer);
    const Page = (await import("./(dashboard)/dashboard/customers/[id]/page")).default;
    await Page({ params: Promise.resolve({ id: "c1" }) });
    expect(findCustomerById).toHaveBeenCalledWith("c1", "u1");
  });
});

// ─── 2. DomainDetailPage ─────────────────────────────────────────────────

describe("DomainDetailPage", () => {
  it("renders domain detail when domain is found", async () => {
    mockAuth();
    (findDomainById as jest.Mock<any>).mockResolvedValue(stubDomain);
    const Page = (await import("./(dashboard)/dashboard/domains/[id]/page")).default;
    const jsx = await Page({ params: Promise.resolve({ id: "d1" }) });
    render(jsx);
    expect(screen.getByTestId("domain-detail-client")).toHaveTextContent("acme.com");
  });

  it("calls notFound when domain is null", async () => {
    mockAuth();
    (findDomainById as jest.Mock<any>).mockResolvedValue(null);
    mockNotFound.mockImplementation(() => { throw new Error("NEXT_NOT_FOUND"); });
    const Page = (await import("./(dashboard)/dashboard/domains/[id]/page")).default;
    await expect(Page({ params: Promise.resolve({ id: "nonexistent" }) })).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mockNotFound).toHaveBeenCalled();
  });

  it("passes userId from session to repository", async () => {
    mockAuth();
    (findDomainById as jest.Mock<any>).mockResolvedValue(stubDomain);
    const Page = (await import("./(dashboard)/dashboard/domains/[id]/page")).default;
    await Page({ params: Promise.resolve({ id: "d1" }) });
    expect(findDomainById).toHaveBeenCalledWith("d1", "u1");
  });
});

// ─── 3. MailboxDetailPage ─────────────────────────────────────────────────

describe("MailboxDetailPage", () => {
  it("renders mailbox detail when found", async () => {
    mockAuth();
    (findMailboxById as jest.Mock<any>).mockResolvedValue(stubMailbox);
    const Page = (await import("./(dashboard)/dashboard/mailboxes/[id]/page")).default;
    const jsx = await Page({ params: Promise.resolve({ id: "mb1" }) });
    render(jsx);
    expect(screen.getByTestId("mailbox-detail-client")).toHaveTextContent("john@acme.com");
  });

  it("calls notFound when mailbox is null", async () => {
    mockAuth();
    (findMailboxById as jest.Mock<any>).mockResolvedValue(null);
    mockNotFound.mockImplementation(() => { throw new Error("NEXT_NOT_FOUND"); });
    const Page = (await import("./(dashboard)/dashboard/mailboxes/[id]/page")).default;
    await expect(Page({ params: Promise.resolve({ id: "nonexistent" }) })).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mockNotFound).toHaveBeenCalled();
  });

  it("passes userId from session to repository", async () => {
    mockAuth();
    (findMailboxById as jest.Mock<any>).mockResolvedValue(stubMailbox);
    const Page = (await import("./(dashboard)/dashboard/mailboxes/[id]/page")).default;
    await Page({ params: Promise.resolve({ id: "mb1" }) });
    expect(findMailboxById).toHaveBeenCalledWith("mb1", "u1");
  });
});

// ─── 4. ReplyMailboxPage (redirect page) ──────────────────────────────────

describe("ReplyMailboxPage", () => {
  it("redirects to INBOX folder when mailbox exists", async () => {
    mockAuth();
    (findMailboxById as jest.Mock<any>).mockResolvedValue(stubMailbox);
    const Page = (await import("./(dashboard)/dashboard/reply/[mailboxId]/page")).default;
    await Page({ params: Promise.resolve({ mailboxId: "mb1" }) });
    expect(mockRedirect).toHaveBeenCalledWith("/dashboard/reply/mb1/INBOX");
  });

  it("calls notFound when mailbox does not exist", async () => {
    mockAuth();
    (findMailboxById as jest.Mock<any>).mockResolvedValue(null);
    mockNotFound.mockImplementation(() => { throw new Error("NEXT_NOT_FOUND"); });
    const Page = (await import("./(dashboard)/dashboard/reply/[mailboxId]/page")).default;
    await expect(Page({ params: Promise.resolve({ mailboxId: "nonexistent" }) })).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mockNotFound).toHaveBeenCalled();
  });

  it("redirects to login when no session", async () => {
    (auth as jest.Mock<any>).mockResolvedValue(null);
    mockRedirect.mockImplementation(() => { throw new Error("NEXT_REDIRECT"); });
    const Page = (await import("./(dashboard)/dashboard/reply/[mailboxId]/page")).default;
    await expect(Page({ params: Promise.resolve({ mailboxId: "mb1" }) })).rejects.toThrow("NEXT_REDIRECT");
    expect(mockRedirect).toHaveBeenCalledWith("/auth/login");
  });
});

// ─── 5. ReplyMailboxFolderPage ────────────────────────────────────────────

describe("ReplyMailboxFolderPage", () => {
  function setupMocks() {
    mockAuth();
    (findMailboxById as jest.Mock<any>).mockResolvedValue(stubMailbox);
    (resolveImapConfig as jest.Mock<any>).mockReturnValue({
      host: "imap.gmail.com",
      port: 993,
      secure: true,
      auth: { user: "john@acme.com", pass: "secret" },
    });
    (listFolders as jest.Mock<any>).mockResolvedValue([
      { path: "INBOX", name: "INBOX", delimiter: "/", specialUse: "\\Inbox" },
      { path: "Sent", name: "Sent", delimiter: "/", specialUse: "\\Sent" },
    ]);
  }

  it("renders ReplyMailboxClient with mailbox and folder", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/reply/[mailboxId]/[folderName]/page")).default;
    const jsx = await Page({
      params: Promise.resolve({ mailboxId: "mb1", folderName: "INBOX" }),
      searchParams: Promise.resolve({}),
    });
    render(jsx);
    expect(screen.getByTestId("reply-mailbox-client")).toHaveTextContent("john@acme.com|INBOX");
  });

  it("calls notFound when mailbox does not exist", async () => {
    mockAuth();
    (findMailboxById as jest.Mock<any>).mockResolvedValue(null);
    mockNotFound.mockImplementation(() => { throw new Error("NEXT_NOT_FOUND"); });
    const Page = (await import("./(dashboard)/dashboard/reply/[mailboxId]/[folderName]/page")).default;
    await expect(
      Page({
        params: Promise.resolve({ mailboxId: "nonexistent", folderName: "INBOX" }),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mockNotFound).toHaveBeenCalled();
  });

  it("redirects to login when no session", async () => {
    (auth as jest.Mock<any>).mockResolvedValue(null);
    mockRedirect.mockImplementation(() => { throw new Error("NEXT_REDIRECT"); });
    const Page = (await import("./(dashboard)/dashboard/reply/[mailboxId]/[folderName]/page")).default;
    await expect(
      Page({
        params: Promise.resolve({ mailboxId: "mb1", folderName: "INBOX" }),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toThrow("NEXT_REDIRECT");
    expect(mockRedirect).toHaveBeenCalledWith("/auth/login");
  });

  it("gracefully handles IMAP folder listing failure", async () => {
    mockAuth();
    (findMailboxById as jest.Mock<any>).mockResolvedValue(stubMailbox);
    (resolveImapConfig as jest.Mock<any>).mockReturnValue({ host: "imap.test.com" });
    (listFolders as jest.Mock<any>).mockRejectedValue(new Error("Connection failed"));
    const Page = (await import("./(dashboard)/dashboard/reply/[mailboxId]/[folderName]/page")).default;
    const jsx = await Page({
      params: Promise.resolve({ mailboxId: "mb1", folderName: "INBOX" }),
      searchParams: Promise.resolve({}),
    });
    render(jsx);
    expect(screen.getByTestId("reply-mailbox-client")).toBeInTheDocument();
  });

  it("resolves IMAP config and lists folders", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/reply/[mailboxId]/[folderName]/page")).default;
    await Page({
      params: Promise.resolve({ mailboxId: "mb1", folderName: "INBOX" }),
      searchParams: Promise.resolve({}),
    });
    expect(resolveImapConfig).toHaveBeenCalledWith(expect.objectContaining(stubMailbox));
    expect(listFolders).toHaveBeenCalled();
  });

  it("decodes folder name from URL", async () => {
    setupMocks();
    const Page = (await import("./(dashboard)/dashboard/reply/[mailboxId]/[folderName]/page")).default;
    const jsx = await Page({
      params: Promise.resolve({ mailboxId: "mb1", folderName: "Sent%20Mail" }),
      searchParams: Promise.resolve({}),
    });
    render(jsx);
    expect(screen.getByTestId("reply-mailbox-client")).toHaveTextContent("Sent Mail");
  });
});

// ─── 6. Auth redirect branch coverage — session?.user?.id chaining ──────

describe("Detail pages — auth redirect branches", () => {
  beforeEach(() => {
    mockRedirect.mockImplementation(() => { throw new Error("NEXT_REDIRECT"); });
  });

  const authScenarios = [
    { desc: "null session", session: null },
    { desc: "session with null user", session: { user: null } },
    { desc: "session with undefined id", session: { user: { id: undefined } } },
  ] as const;

  describe("CustomerDetailPage", () => {
    authScenarios.forEach(({ desc, session }) => {
      it(`redirects for ${desc}`, async () => {
        (auth as jest.Mock<any>).mockResolvedValue(session);
        const Page = (await import("./(dashboard)/dashboard/customers/[id]/page")).default;
        await expect(Page({ params: Promise.resolve({ id: "c1" }) })).rejects.toThrow("NEXT_REDIRECT");
      });
    });
  });

  describe("DomainDetailPage", () => {
    authScenarios.forEach(({ desc, session }) => {
      it(`redirects for ${desc}`, async () => {
        (auth as jest.Mock<any>).mockResolvedValue(session);
        const Page = (await import("./(dashboard)/dashboard/domains/[id]/page")).default;
        await expect(Page({ params: Promise.resolve({ id: "d1" }) })).rejects.toThrow("NEXT_REDIRECT");
      });
    });
  });

  describe("MailboxDetailPage", () => {
    authScenarios.forEach(({ desc, session }) => {
      it(`redirects for ${desc}`, async () => {
        (auth as jest.Mock<any>).mockResolvedValue(session);
        const Page = (await import("./(dashboard)/dashboard/mailboxes/[id]/page")).default;
        await expect(Page({ params: Promise.resolve({ id: "mb1" }) })).rejects.toThrow("NEXT_REDIRECT");
      });
    });
  });
});
