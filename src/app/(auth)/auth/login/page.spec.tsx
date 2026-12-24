import { describe, it, expect, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react";

jest.mock("@/components/auth/login-form", () => ({
  LoginForm: ({ callbackUrl, error }: { callbackUrl?: string; error?: string }) => (
    <div data-testid="login-form" data-callback={callbackUrl ?? ""} data-error={error ?? ""} />
  ),
}));

import LoginPage from "./page";

describe("LoginPage", () => {
  it("should pass the callback url and error to the LoginForm", async () => {
    render(await LoginPage({ searchParams: Promise.resolve({ callbackUrl: "/dashboard/tags", error: "AccessDenied" }) }));

    const form = screen.getByTestId("login-form");
    expect(form.dataset.callback).toBe("/dashboard/tags");
    expect(form.dataset.error).toBe("AccessDenied");
  });

  it("should render without search params", async () => {
    render(await LoginPage({ searchParams: Promise.resolve({}) }));

    expect(screen.getByTestId("login-form")).toBeInTheDocument();
  });
});
