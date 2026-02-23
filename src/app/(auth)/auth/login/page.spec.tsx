import { describe, it, expect, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react";

jest.mock("@/components/auth/login-form", () => ({
  LoginForm: () => <div data-testid="login-form">LoginForm</div>,
}));

import LoginPage from "./page";

describe("LoginPage", () => {
  it("should render the LoginForm component", () => {
    render(<LoginPage />);

    expect(screen.getByTestId("login-form")).toBeInTheDocument();
  });
});
