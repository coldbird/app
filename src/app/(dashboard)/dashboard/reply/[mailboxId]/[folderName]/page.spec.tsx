import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen } from "@testing-library/react";

jest.mock("@/lib/auth");
jest.mock("next/navigation", () => ({
  redirect: jest.fn<any>(),
  notFound: jest.fn<any>(),
}));
jest.mock("@/repositories/mailbox.repository");
jest.mock("@/lib/resolve-mail-config");
jest.mock("@/services/imap.service");
jest.mock("@/lib/utils", () => {
  const actual = jest.requireActual("@/lib/utils") as Record<string, unknown>;
  return { ...actual };
});
jest.mock("@/components/reply/reply-mailbox-client", () => ({
  ReplyMailboxClient: (props: Record<string, unknown>) => (
    <div data-testid="reply-mailbox-client">{JSON.stringify(props.mailbox)}</div>
  ),
}));

const authModule = require("@/lib/auth") as { auth: jest.Mock<any> };
const navigation = require("next/navigation") as {
  redirect: jest.Mock<any>;
  notFound: jest.Mock<any>;
};
const mailboxRepo = require("@/repositories/mailbox.repository") as {
  findMailboxById: jest.Mock<any>;
};
const resolveMailConfig = require("@/lib/resolve-mail-config") as {
  resolveImapConfig: jest.Mock<any>;
};
const imapService = require("@/services/imap.service") as {
  listFolders: jest.Mock<any>;
};

const makeParams = (mailboxId = "mb-1", folderName = "INBOX") =>
  Promise.resolve({ mailboxId, folderName });
const makeSearchParams = (overrides: Record<string, string> = {}) =>
  Promise.resolve(overrides);

const makeMailbox = (overrides: Record<string, unknown> = {}) => ({
  id: "mb-1",
  emailAddress: "user@example.com",
  provider: "GOOGLE",
  status: "ACTIVE",
  sequencerMailboxes: [],
  virtualProfile: null,
  domain: null,
  ...overrides,
});

describe("ReplyMailboxFolderPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    authModule.auth.mockResolvedValue({
      user: { id: "user_1", email: "test@example.com" },
      expires: new Date(Date.now() + 86400000).toISOString(),
    });
    resolveMailConfig.resolveImapConfig.mockReturnValue(null);
  });

  it("should redirect to login when unauthenticated", async () => {
    authModule.auth.mockResolvedValue(null);
    navigation.redirect.mockImplementation(() => {
      throw new Error("NEXT_REDIRECT");
    });

    const { default: Page } = await import("./page");

    await expect(async () => {
      const jsx = await Page({ params: makeParams(), searchParams: makeSearchParams() });
      render(jsx);
    }).rejects.toThrow("NEXT_REDIRECT");

    expect(navigation.redirect).toHaveBeenCalledWith("/auth/login");
  });

  it("should call notFound when mailbox does not exist", async () => {
    mailboxRepo.findMailboxById.mockResolvedValue(null);
    navigation.notFound.mockImplementation(() => {
      throw new Error("NEXT_NOT_FOUND");
    });

    const { default: Page } = await import("./page");

    await expect(async () => {
      const jsx = await Page({ params: makeParams(), searchParams: makeSearchParams() });
      render(jsx);
    }).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("should render with domain customer data when domain exists (L50 truthy branch)", async () => {
    const mailbox = makeMailbox({
      domain: {
        customer: { name: "Acme Corp" },
      },
    });
    mailboxRepo.findMailboxById.mockResolvedValue(mailbox);

    const { default: Page } = await import("./page");
    const jsx = await Page({ params: makeParams(), searchParams: makeSearchParams() });
    render(jsx);

    const el = screen.getByTestId("reply-mailbox-client");
    expect(el.textContent).toContain("Acme Corp");
  });

  it("should render with null customerName when domain is null (L50 falsy branch)", async () => {
    const mailbox = makeMailbox({ domain: null });
    mailboxRepo.findMailboxById.mockResolvedValue(mailbox);

    const { default: Page } = await import("./page");
    const jsx = await Page({ params: makeParams(), searchParams: makeSearchParams() });
    render(jsx);

    const el = screen.getByTestId("reply-mailbox-client");
    const parsed = JSON.parse(el.textContent!);
    expect(parsed.customerName).toBeNull();
  });
});
