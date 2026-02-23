import { describe, it, expect, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react";

jest.mock("@/components/auth/signup-form", () => ({
  SignupForm: () => <div data-testid="signup-form">SignupForm</div>,
}));

import SignupPage from "./page";

describe("SignupPage", () => {
  it("should render the SignupForm component", () => {
    render(<SignupPage />);

    expect(screen.getByTestId("signup-form")).toBeInTheDocument();
  });
});
