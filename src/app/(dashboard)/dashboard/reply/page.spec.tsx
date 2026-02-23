import { describe, it, expect, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react";

jest.mock("@/lib/auth");
jest.mock("next/navigation", () => ({
  redirect: jest.fn<any>(),
}));
jest.mock("@/repositories/mailbox.repository");
jest.mock("@/components/reply/reply-landing-client", () => ({
  ReplyLandingClient: (props: { mailboxes: unknown[] }) => (
    <div data-testid="reply-landing-client">
      {JSON.stringify(props.mailboxes)}
    </div>
  ),
}));

const authModule = require("@/lib/auth") as { auth: jest.Mock<any> };
const navigation = require("next/navigation") as { redirect: jest.Mock<any> };
const mailboxRepo = require("@/repositories/mailbox.repository") as {
  findMailboxOptions: jest.Mock<any>;
};

describe("ReplyPage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should redirect to login when unauthenticated", async () => {
    authModule.auth.mockResolvedValue(null);
    navigation.redirect.mockImplementation(() => {
      throw new Error("NEXT_REDIRECT");
    });

    const { default: ReplyPage } = await import("./page");

    await expect(async () => {
      const jsx = await ReplyPage();
      render(jsx);
    }).rejects.toThrow("NEXT_REDIRECT");

    expect(navigation.redirect).toHaveBeenCalledWith("/auth/login");
  });

  it("should render ReplyLandingClient with serialized mailboxes when authenticated", async () => {
    authModule.auth.mockResolvedValue({
      user: { id: "user_1", email: "test@example.com" },
      expires: new Date(Date.now() + 86400000).toISOString(),
    });
    mailboxRepo.findMailboxOptions.mockResolvedValue([
      { id: "mb_1", emailAddress: "a@example.com", createdAt: new Date("2025-01-01") },
    ]);

    const { default: ReplyPage } = await import("./page");
    const jsx = await ReplyPage();
    render(jsx);

    expect(screen.getByTestId("reply-landing-client")).toBeInTheDocument();
  });
});
