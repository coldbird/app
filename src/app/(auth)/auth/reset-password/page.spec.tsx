import { describe, it, expect, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react";

jest.mock("@/components/auth/reset-password-form", () => ({
  ResetPasswordForm: () => <div data-testid="reset-password-form">ResetPasswordForm</div>,
}));

import ResetPasswordPage from "./page";

describe("ResetPasswordPage", () => {
  it("should render the ResetPasswordForm inside Suspense", () => {
    render(<ResetPasswordPage />);

    expect(screen.getByTestId("reset-password-form")).toBeInTheDocument();
  });
});
