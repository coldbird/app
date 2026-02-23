import { describe, it, expect, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react";

jest.mock("@/components/auth/forgot-password-form", () => ({
  ForgotPasswordForm: () => <div data-testid="forgot-password-form">ForgotPasswordForm</div>,
}));

import ForgotPasswordPage from "./page";

describe("ForgotPasswordPage", () => {
  it("should render the ForgotPasswordForm component", () => {
    render(<ForgotPasswordPage />);

    expect(screen.getByTestId("forgot-password-form")).toBeInTheDocument();
  });
});
