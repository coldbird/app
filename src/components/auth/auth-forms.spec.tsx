import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, waitFor, act } from "@testing-library/react";
import React from "react";

// ─── Mock state for useActionState ────────────────────────────────────────────

 
let mockFormState: any = { success: false };
 
let mockFormAction: any = jest.fn<() => void>();
let mockIsPending = false;

// ─── Mock React's useActionState (React 19) ──────────────────────────────────

jest.mock("react", () => {
  const actual = jest.requireActual("react") as typeof React;
  return {
    ...actual,
     
    useActionState: jest.fn<any>(() => [mockFormState, mockFormAction, mockIsPending]),
  };
});

// ─── Mock next/link ──────────────────────────────────────────────────────────

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({
    children,
    href,
    ...props
  }: {
    children: React.ReactNode;
    href: string;
  } & React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

// ─── Mock UI components ──────────────────────────────────────────────────────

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

// ─── Mock shared components ──────────────────────────────────────────────────

jest.mock("@/components/shared", () => ({
   
  FormErrorBanner: ({ state }: any) =>
    state.error && !state.fieldErrors ? (
      <div data-testid="error-banner">{state.error}</div>
    ) : null,
   
  FieldError: ({ errors }: any) =>
    errors?.length ? <span data-testid="field-error">{errors[0]}</span> : null,
   
  SubmitButton: ({ children, isPending }: any) => (
    <button type="submit" disabled={isPending}>
      {isPending ? "Loading..." : children}
    </button>
  ),
   
  AuthSuccessCard: ({ title, description }: any) => (
    <div data-testid="success-card">
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  ),
}));

jest.mock("@tabler/icons-react", () => ({
   
  IconLoader2: (props: any) => <svg data-testid="icon-loader" {...props} />,
   
  IconCircleX: (props: any) => <svg data-testid="icon-error" {...props} />,
   
  IconCircleCheck: (props: any) => <svg data-testid="icon-check" {...props} />,
   
  IconMailForward: (props: any) => <svg data-testid="icon-mail-forward" {...props} />,
}));

// ─── Mock actions ────────────────────────────────────────────────────────────

 
jest.mock("@/actions/login.actions", () => ({ loginAction: jest.fn<any>() }));
 
jest.mock("@/actions/signup.actions", () => ({ signupAction: jest.fn<any>() }));
jest.mock("@/actions/forgot-password.actions", () => ({
   
  forgotPasswordAction: jest.fn<any>(),
}));
jest.mock("@/actions/reset-password.actions", () => ({
   
  resetPasswordAction: jest.fn<any>(),
}));
jest.mock("@/actions/verify-email.actions", () => ({
   
  verifyEmailAction: jest.fn<any>(),
}));

// ─── Import components AFTER mocks ──────────────────────────────────────────

import { LoginForm } from "@/components/auth/login-form";
import { SignupForm } from "@/components/auth/signup-form";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { VerifyEmailClient } from "@/components/auth/verify-email-client";
import { useSearchParams } from "next/navigation";
import { verifyEmailAction } from "@/actions/verify-email.actions";

// ─────────────────────────────────────────────────────────────────────────────

beforeEach(() => {
  mockFormState = { success: false };
  mockFormAction = jest.fn<() => void>();
  mockIsPending = false;
  jest.clearAllMocks();
});

// ═════════════════════════════════════════════════════════════════════════════
// LoginForm
// ═════════════════════════════════════════════════════════════════════════════

describe("LoginForm", () => {
  it("renders email and password inputs with Sign in button", () => {
    render(<LoginForm />);

    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
  });

  it("shows error banner when state has error", () => {
    mockFormState = { success: false, error: "Invalid credentials" };
    render(<LoginForm />);

    expect(screen.getByTestId("error-banner")).toHaveTextContent("Invalid credentials");
  });

  it("shows field error for email when fieldErrors.email is present (L35)", () => {
    mockFormState = { success: false, fieldErrors: { email: ["Invalid email address"] } };
    render(<LoginForm />);
    expect(screen.getByText("Invalid email address")).toBeInTheDocument();
  });

  it("shows field error for password when fieldErrors.password is present (L46)", () => {
    mockFormState = { success: false, fieldErrors: { password: ["Password is required"] } };
    render(<LoginForm />);
    expect(screen.getByText("Password is required")).toBeInTheDocument();
  });

  it("renders Forgot password? link pointing to forgot-password page", () => {
    render(<LoginForm />);

    const link = screen.getByRole("link", { name: "Forgot password?" });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute("href", "/auth/forgot-password");
  });

  it("renders Sign up link", () => {
    render(<LoginForm />);

    const link = screen.getByRole("link", { name: "Sign up" });
    expect(link).toHaveAttribute("href", "/auth/signup");
  });

  it("disables inputs when pending", () => {
    mockIsPending = true;
    render(<LoginForm />);

    expect(screen.getByLabelText("Email")).toBeDisabled();
    expect(screen.getByLabelText("Password")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Loading..." })).toBeDisabled();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// SignupForm
// ═════════════════════════════════════════════════════════════════════════════

describe("SignupForm", () => {
  it("renders name, email, password, and confirmPassword fields", () => {
    render(<SignupForm />);

    expect(screen.getByLabelText("Name")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByLabelText("Confirm Password")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create account" })).toBeInTheDocument();
  });

  it("shows success card when state.success is true", () => {
    mockFormState = { success: true };
    render(<SignupForm />);

    const card = screen.getByTestId("success-card");
    expect(card).toBeInTheDocument();
    expect(card).toHaveTextContent("Check your email");
  });

  it("has Sign in link in the footer", () => {
    render(<SignupForm />);

    const link = screen.getByRole("link", { name: "Sign in" });
    expect(link).toHaveAttribute("href", "/auth/login");
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// ForgotPasswordForm
// ═════════════════════════════════════════════════════════════════════════════

describe("ForgotPasswordForm", () => {
  it("renders email field and Send reset link button", () => {
    render(<ForgotPasswordForm />);

    expect(screen.getByLabelText("Email address")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send reset link" })).toBeInTheDocument();
  });

  it("shows success card on success state", () => {
    mockFormState = { success: true };
    render(<ForgotPasswordForm />);

    const card = screen.getByTestId("success-card");
    expect(card).toBeInTheDocument();
    expect(card).toHaveTextContent("Check your email");
  });

  it("has Back to sign in link", () => {
    render(<ForgotPasswordForm />);

    const link = screen.getByRole("link", { name: /Back to sign in/ });
    expect(link).toHaveAttribute("href", "/auth/login");
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// ResetPasswordForm
// ═════════════════════════════════════════════════════════════════════════════

describe("ResetPasswordForm", () => {
  it("shows Invalid link card when no token in search params", () => {
    (useSearchParams as jest.Mock).mockReturnValue(new URLSearchParams(""));
    render(<ResetPasswordForm />);

    expect(screen.getByText("Invalid link")).toBeInTheDocument();
    expect(screen.getByText("This password reset link is invalid or has expired.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Request a new link" })).toHaveAttribute(
      "href",
      "/auth/forgot-password",
    );
  });

  it("renders password fields when token is present", () => {
    (useSearchParams as jest.Mock).mockReturnValue(new URLSearchParams("token=valid-token"));
    render(<ResetPasswordForm />);

    expect(screen.getByLabelText("New Password")).toBeInTheDocument();
    expect(screen.getByLabelText("Confirm New Password")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reset password" })).toBeInTheDocument();
  });

  it("shows success card on success state with token present", () => {
    (useSearchParams as jest.Mock).mockReturnValue(new URLSearchParams("token=valid-token"));
    mockFormState = { success: true };
    render(<ResetPasswordForm />);

    const card = screen.getByTestId("success-card");
    expect(card).toBeInTheDocument();
    expect(card).toHaveTextContent("Password updated");
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// VerifyEmailClient
// ═════════════════════════════════════════════════════════════════════════════

describe("VerifyEmailClient", () => {
  it("shows loading state initially while verifying", async () => {
    // Hang the promise so component stays in loading state
    (verifyEmailAction as jest.Mock).mockReturnValue(new Promise(() => {}));
    (useSearchParams as jest.Mock).mockReturnValue(new URLSearchParams("token=abc"));

    await act(async () => {
      render(<VerifyEmailClient />);
    });

    expect(screen.getByText("Verifying your email")).toBeInTheDocument();
    expect(screen.getByText("Please wait while we verify your email address...")).toBeInTheDocument();
  });

  it("shows success card after successful verification", async () => {
    (verifyEmailAction as jest.Mock<any>).mockResolvedValue({ success: true } as any);
    (useSearchParams as jest.Mock).mockReturnValue(new URLSearchParams("token=abc"));

    await act(async () => {
      render(<VerifyEmailClient />);
    });

    await waitFor(() => {
      expect(screen.getByTestId("success-card")).toBeInTheDocument();
    });
    expect(screen.getByTestId("success-card")).toHaveTextContent("Email verified!");
  });

  it("shows error when token is missing", async () => {
    (useSearchParams as jest.Mock).mockReturnValue(new URLSearchParams(""));

    await act(async () => {
      render(<VerifyEmailClient />);
    });

    await waitFor(() => {
      expect(screen.getByText("Verification failed")).toBeInTheDocument();
    });
    expect(screen.getByText("Verification token is missing.")).toBeInTheDocument();
  });

  it("shows error message from failed verification", async () => {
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

  it("shows Back to sign in link on error", async () => {
    (useSearchParams as jest.Mock).mockReturnValue(new URLSearchParams(""));

    await act(async () => {
      render(<VerifyEmailClient />);
    });

    await waitFor(() => {
      const link = screen.getByRole("link", { name: "Back to sign in" });
      expect(link).toHaveAttribute("href", "/auth/login");
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// ResetPasswordForm — token extraction (deep)
// ═════════════════════════════════════════════════════════════════════════════

describe("ResetPasswordForm — token extraction", () => {
  it("renders invalid link card when searchParams has empty token", () => {
    (useSearchParams as jest.Mock).mockReturnValue(new URLSearchParams("token="));
    render(<ResetPasswordForm />);
    expect(screen.getByText("Invalid link")).toBeInTheDocument();
  });

  it("includes hidden token field in the form", () => {
    (useSearchParams as jest.Mock).mockReturnValue(
      new URLSearchParams("token=secret-token"),
    );
    render(<ResetPasswordForm />);
    const hidden = document.querySelector(
      "input[name='token']",
    ) as HTMLInputElement;
    expect(hidden).toBeDefined();
    expect(hidden.value).toBe("secret-token");
    expect(hidden.type).toBe("hidden");
  });

  it("shows error banner when state has error", () => {
    (useSearchParams as jest.Mock).mockReturnValue(
      new URLSearchParams("token=valid"),
    );
    mockFormState = { success: false, error: "Token expired or invalid" };
    render(<ResetPasswordForm />);
    expect(screen.getByTestId("error-banner")).toHaveTextContent(
      "Token expired or invalid",
    );
  });

  it("shows field errors for password fields", () => {
    (useSearchParams as jest.Mock).mockReturnValue(
      new URLSearchParams("token=valid"),
    );
    mockFormState = {
      success: false,
      fieldErrors: { password: ["Min 8 characters"] },
    };
    render(<ResetPasswordForm />);
    expect(screen.getByTestId("field-error")).toHaveTextContent(
      "Min 8 characters",
    );
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// ForgotPasswordForm — error fallback
// ═════════════════════════════════════════════════════════════════════════════

describe("ForgotPasswordForm — error fallback", () => {
  it("shows error banner on generic error", () => {
    mockFormState = { success: false, error: "Something went wrong" };
    render(<ForgotPasswordForm />);
    expect(screen.getByTestId("error-banner")).toHaveTextContent(
      "Something went wrong",
    );
  });

  it("shows field error for email field", () => {
    mockFormState = {
      success: false,
      fieldErrors: { email: ["Invalid email"] },
    };
    render(<ForgotPasswordForm />);
    expect(screen.getByTestId("field-error")).toHaveTextContent("Invalid email");
  });

  it("disables button when pending", () => {
    mockIsPending = true;
    render(<ForgotPasswordForm />);
    expect(
      screen.getByRole("button", { name: "Loading..." }),
    ).toBeDisabled();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// VerifyEmailClient — error state (fallback)
// ═════════════════════════════════════════════════════════════════════════════

describe("VerifyEmailClient — error state", () => {
  it("shows fallback error message when action resolves with no error text", async () => {
    (verifyEmailAction as jest.Mock<any>).mockResolvedValue({
      success: false,
    } as any);
    (useSearchParams as jest.Mock).mockReturnValue(
      new URLSearchParams("token=some-token"),
    );

    await act(async () => {
      render(<VerifyEmailClient />);
    });

    await waitFor(() => {
      expect(screen.getByText("Verification failed")).toBeInTheDocument();
    });
    expect(screen.getByText("Verification failed.")).toBeInTheDocument();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// SignupForm — branch coverage (fieldErrors & isPending)
// ═════════════════════════════════════════════════════════════════════════════

describe("SignupForm — branch coverage", () => {
  beforeEach(() => {
    mockFormState = { success: false };
    mockIsPending = false;
  });

  it("disables all inputs when isPending is true", () => {
    mockIsPending = true;
    render(<SignupForm />);
    expect(screen.getByLabelText("Name")).toBeDisabled();
    expect(screen.getByLabelText("Email")).toBeDisabled();
    expect(screen.getByLabelText("Password")).toBeDisabled();
    expect(screen.getByLabelText("Confirm Password")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Loading..." })).toBeDisabled();
  });

  it("shows field error for name", () => {
    mockFormState = { success: false, fieldErrors: { name: ["Name is required"] } };
    render(<SignupForm />);
    expect(screen.getByText("Name is required")).toBeInTheDocument();
  });

  it("shows field error for email", () => {
    mockFormState = { success: false, fieldErrors: { email: ["Invalid email address"] } };
    render(<SignupForm />);
    expect(screen.getByText("Invalid email address")).toBeInTheDocument();
  });

  it("shows field error for password", () => {
    mockFormState = { success: false, fieldErrors: { password: ["Min 8 characters"] } };
    render(<SignupForm />);
    expect(screen.getByText("Min 8 characters")).toBeInTheDocument();
  });

  it("shows field error for confirmPassword", () => {
    mockFormState = { success: false, fieldErrors: { confirmPassword: ["Passwords do not match"] } };
    render(<SignupForm />);
    expect(screen.getByText("Passwords do not match")).toBeInTheDocument();
  });

  it("shows multiple field errors simultaneously", () => {
    mockFormState = {
      success: false,
      fieldErrors: {
        name: ["Required"],
        email: ["Invalid"],
        password: ["Too short"],
        confirmPassword: ["Mismatch"],
      },
    };
    render(<SignupForm />);
    expect(screen.getByText("Required")).toBeInTheDocument();
    expect(screen.getByText("Invalid")).toBeInTheDocument();
    expect(screen.getByText("Too short")).toBeInTheDocument();
    expect(screen.getByText("Mismatch")).toBeInTheDocument();
  });

  it("shows error banner for generic server error", () => {
    mockFormState = { success: false, error: "Server error" };
    render(<SignupForm />);
    expect(screen.getByTestId("error-banner")).toHaveTextContent("Server error");
  });
});
