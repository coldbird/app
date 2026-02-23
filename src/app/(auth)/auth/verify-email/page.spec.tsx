import { describe, it, expect, jest } from "@jest/globals";
import { render, screen } from "@testing-library/react";

jest.mock("@/components/auth/verify-email-client", () => ({
  VerifyEmailClient: () => <div data-testid="verify-email-client">VerifyEmailClient</div>,
}));

import VerifyEmailPage from "./page";

describe("VerifyEmailPage", () => {
  it("should render the VerifyEmailClient inside Suspense", () => {
    render(<VerifyEmailPage />);

    expect(screen.getByTestId("verify-email-client")).toBeInTheDocument();
  });
});
