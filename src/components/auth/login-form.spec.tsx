import { describe, it, expect, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react";

jest.mock("@/actions/auth.actions", () => ({
  signInWithAuthentikAction: jest.fn(),
}));

import { LoginForm } from "./login-form";

describe("LoginForm", () => {
  it("should offer a single Continue with Authentik button", () => {
    render(<LoginForm />);

    expect(screen.getByRole("button", { name: /continue with authentik/i })).toBeInTheDocument();
    expect(screen.queryByLabelText(/password/i)).toBeNull();
  });

  it("should carry the callback url in a hidden field", () => {
    const { container } = render(<LoginForm callbackUrl="/dashboard/domains" />);

    const input = container.querySelector('input[name="callbackUrl"]') as HTMLInputElement;
    expect(input.value).toBe("/dashboard/domains");
  });

  it("should link new users to the sign-up redirect", () => {
    render(<LoginForm />);

    expect(screen.getByRole("link", { name: /create an account/i })).toHaveAttribute("href", "/auth/signup");
  });

  it("should explain a denied sign-in", () => {
    render(<LoginForm error="AccessDenied" />);

    expect(screen.getByRole("alert")).toHaveTextContent(/not allowed to sign in/i);
  });

  it("should show a generic message for unknown errors", () => {
    render(<LoginForm error="Configuration" />);

    expect(screen.getByRole("alert")).toHaveTextContent(/couldn't sign you in/i);
  });

  it("should not render an alert without an error", () => {
    render(<LoginForm />);

    expect(screen.queryByRole("alert")).toBeNull();
  });
});
