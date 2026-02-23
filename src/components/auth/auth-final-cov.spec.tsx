/**
 * Final coverage gaps for auth components.
 *
 * Targets:
 *  - reset-password-form.tsx: token extraction from searchParams
 *  - forgot-password-form.tsx: submit error fallback
 *  - verify-email-client.tsx: verification error state
 */
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, waitFor, act } from "@testing-library/react";
import React from "react";

// ─── useActionState mock ────────────────────────────────────────────────────

let mockFormState: any = { success: false };
let mockFormAction: any = jest.fn<any>();
let mockIsPending = false;

jest.mock("react", () => {
  const actual = jest.requireActual("react") as typeof React;
  return {
    ...actual,
    useActionState: jest.fn<any>(() => [mockFormState, mockFormAction, mockIsPending]),
  };
});

// ── next/link ─────────────────────────────────────────────────
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

// ── UI Mocks ──────────────────────────────────────────────────
jest.mock("@/components/ui/card", () => ({
  Card: ({ children }: any) => <div data-testid="card">{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardFooter: ({ children }: any) => <div>{children}</div>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h2>{children}</h2>,
}));
jest.mock("@/components/ui/input", () => ({
  Input: (props: any) => <input {...props} />,
}));
jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...props }: any) => <label {...props}>{children}</label>,
}));

// ── Icons ─────────────────────────────────────────────────────
jest.mock("@tabler/icons-react", () => ({
  IconLoader2: (props: any) => <svg data-testid="icon-loader" {...props} />,
  IconCircleX: (props: any) => <svg data-testid="icon-error" {...props} />,
}));

// ── Shared Components ─────────────────────────────────────────
jest.mock("@/components/shared", () => ({
  FormErrorBanner: ({ state }: any) =>
    state?.error && !state.fieldErrors ? (
      <div data-testid="error-banner">{state.error}</div>
    ) : null,
  FieldError: ({ errors }: any) =>
    errors?.length ? <span data-testid="field-error">{errors[0]}</span> : null,
  SubmitButton: ({ children, isPending: p }: any) => (
    <button type="submit" disabled={p}>
      {p ? "Loading..." : children}
    </button>
  ),
  AuthSuccessCard: ({ title, description }: any) => (
    <div data-testid="success-card">
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  ),
}));

// ── Action Mocks ──────────────────────────────────────────────
jest.mock("@/actions/forgot-password.actions", () => ({
  forgotPasswordAction: jest.fn<any>(),
}));
jest.mock("@/actions/reset-password.actions", () => ({
  resetPasswordAction: jest.fn<any>(),
}));
jest.mock("@/actions/verify-email.actions", () => ({
  verifyEmailAction: jest.fn<any>(),
}));

// ── Imports (after mocks) ─────────────────────────────────────
import { ResetPasswordForm } from "./reset-password-form";
import { ForgotPasswordForm } from "./forgot-password-form";
import { VerifyEmailClient } from "./verify-email-client";
import { useSearchParams } from "next/navigation";
import { verifyEmailAction } from "@/actions/verify-email.actions";

// ── Setup ─────────────────────────────────────────────────────
beforeEach(() => {
  mockFormState = { success: false };
  mockFormAction = jest.fn<any>();
  mockIsPending = false;
  jest.clearAllMocks();
});

// ═════════════════════════════════════════════════════════════════════════════
// reset-password-form.tsx — token extraction from searchParams
// ═════════════════════════════════════════════════════════════════════════════

describe("ResetPasswordForm — token extraction", () => {
  it("renders invalid link card when token param is missing", () => {
    (useSearchParams as jest.Mock).mockReturnValue(new URLSearchParams(""));
    render(<ResetPasswordForm />);

    expect(screen.getByText("Invalid link")).toBeInTheDocument();
    expect(screen.getByText("This password reset link is invalid or has expired.")).toBeInTheDocument();
  });

  it("renders invalid link card when searchParams has empty token", () => {
    (useSearchParams as jest.Mock).mockReturnValue(new URLSearchParams("token="));
    render(<ResetPasswordForm />);

    // Empty string is falsy, so token ?? "" = "" which is falsy, shows Invalid link
    expect(screen.getByText("Invalid link")).toBeInTheDocument();
  });

  it("renders form when token is present and valid", () => {
    (useSearchParams as jest.Mock).mockReturnValue(new URLSearchParams("token=abc123"));
    render(<ResetPasswordForm />);

    expect(screen.getByLabelText("New Password")).toBeInTheDocument();
    expect(screen.getByLabelText("Confirm New Password")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reset password" })).toBeInTheDocument();
  });

  it("includes hidden token field in the form", () => {
    (useSearchParams as jest.Mock).mockReturnValue(new URLSearchParams("token=secret-token"));
    render(<ResetPasswordForm />);

    const hidden = document.querySelector("input[name='token']") as HTMLInputElement;
    expect(hidden).toBeDefined();
    expect(hidden.value).toBe("secret-token");
    expect(hidden.type).toBe("hidden");
  });

  it("shows error banner when state has error", () => {
    (useSearchParams as jest.Mock).mockReturnValue(new URLSearchParams("token=valid"));
    mockFormState = { success: false, error: "Token expired or invalid" };
    render(<ResetPasswordForm />);

    expect(screen.getByTestId("error-banner")).toHaveTextContent("Token expired or invalid");
  });

  it("shows field errors for password fields", () => {
    (useSearchParams as jest.Mock).mockReturnValue(new URLSearchParams("token=valid"));
    mockFormState = { success: false, fieldErrors: { password: ["Min 8 characters"] } };
    render(<ResetPasswordForm />);

    expect(screen.getByTestId("field-error")).toHaveTextContent("Min 8 characters");
  });

  it("shows success card after successful reset", () => {
    (useSearchParams as jest.Mock).mockReturnValue(new URLSearchParams("token=valid"));
    mockFormState = { success: true };
    render(<ResetPasswordForm />);

    expect(screen.getByTestId("success-card")).toHaveTextContent("Password updated");
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// forgot-password-form.tsx — submit error fallback
// ═════════════════════════════════════════════════════════════════════════════

describe("ForgotPasswordForm — error fallback", () => {
  it("shows error banner on generic error", () => {
    mockFormState = { success: false, error: "Something went wrong" };
    render(<ForgotPasswordForm />);

    expect(screen.getByTestId("error-banner")).toHaveTextContent("Something went wrong");
  });

  it("shows field error for email field", () => {
    mockFormState = { success: false, fieldErrors: { email: ["Invalid email"] } };
    render(<ForgotPasswordForm />);

    expect(screen.getByTestId("field-error")).toHaveTextContent("Invalid email");
  });

  it("disables button when pending", () => {
    mockIsPending = true;
    render(<ForgotPasswordForm />);

    expect(screen.getByRole("button", { name: "Loading..." })).toBeDisabled();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// verify-email-client.tsx — verification error state
// ═════════════════════════════════════════════════════════════════════════════

describe("VerifyEmailClient — error state", () => {
  it("shows fallback error message when action resolves with no error text", async () => {
    (verifyEmailAction as jest.Mock<any>).mockResolvedValue({ success: false } as any);
    (useSearchParams as jest.Mock).mockReturnValue(new URLSearchParams("token=some-token"));

    await act(async () => {
      render(<VerifyEmailClient />);
    });

    await waitFor(() => {
      expect(screen.getByText("Verification failed")).toBeInTheDocument();
    });
    expect(screen.getByText("Verification failed.")).toBeInTheDocument();
  });

  it("shows specific error message from action", async () => {
    (verifyEmailAction as jest.Mock<any>).mockResolvedValue({
      success: false,
      error: "Token expired",
    } as any);
    (useSearchParams as jest.Mock).mockReturnValue(new URLSearchParams("token=expired"));

    await act(async () => {
      render(<VerifyEmailClient />);
    });

    await waitFor(() => {
      expect(screen.getByText("Verification failed")).toBeInTheDocument();
    });
    expect(screen.getByText("Token expired")).toBeInTheDocument();
  });

  it("shows missing token error when no token", async () => {
    (useSearchParams as jest.Mock).mockReturnValue(new URLSearchParams(""));

    await act(async () => {
      render(<VerifyEmailClient />);
    });

    await waitFor(() => {
      expect(screen.getByText("Verification failed")).toBeInTheDocument();
    });
    expect(screen.getByText("Verification token is missing.")).toBeInTheDocument();
  });
});
