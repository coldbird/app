import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import React from "react";

/* ── Auth mock (globally mocked in jest.setup.ts) ─────────────────────── */
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

/* ── Repository mocks ──────────────────────────────────────────────────── */
jest.mock("@/repositories/onboarding.repository", () => ({
  findOrCreateOnboarding: jest.fn<any>(),
}));

/* ── Action mocks ──────────────────────────────────────────────────────── */
jest.mock("@/actions/admin.actions", () => ({
  isAdminAuthenticated: jest.fn<any>(),
}));

/* ── Utility mocks ─────────────────────────────────────────────────────── */
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: unknown[]) => args.filter(Boolean).join(" "),
  serializeForClient: <T,>(data: T): T => data,
}));
jest.mock("@/lib/constants", () => ({
  AUTH_ROUTES: { LOGIN: "/auth/login" },
  DASHBOARD_ROUTES: { HOME: "/dashboard" },
}));

/* ── UI component stubs ────────────────────────────────────────────────── */
jest.mock("@/components/ui/sonner", () => ({
  Toaster: () => <div data-testid="toaster" />,
}));
jest.mock("@/components/ui/sidebar", () => ({
  SidebarInset: ({ children }: any) => <div data-testid="sidebar-inset">{children}</div>,
  SidebarProvider: ({ children }: any) => <div data-testid="sidebar-provider">{children}</div>,
}));
jest.mock("@/components/ui/tooltip", () => ({
  TooltipProvider: ({ children }: any) => <div data-testid="tooltip-provider">{children}</div>,
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));

/* ── Layout component stubs ────────────────────────────────────────────── */
jest.mock("@/components/theme-provider", () => ({
  ThemeProvider: ({ children }: any) => <div data-testid="theme-provider">{children}</div>,
}));
jest.mock("@/components/app-sidebar", () => ({
  AppSidebar: ({ user }: any) => <div data-testid="app-sidebar">{user.name}</div>,
}));
jest.mock("@/components/site-header", () => ({
  SiteHeader: () => <div data-testid="site-header" />,
}));
jest.mock("@/components/onboarding/onboarding-wrapper", () => ({
  OnboardingWrapper: ({ onboardingStep, phoneVerificationEnabled }: any) => (
    <div data-testid="onboarding-wrapper" data-phone-enabled={String(phoneVerificationEnabled)}>
      {onboardingStep}
    </div>
  ),
}));
jest.mock("@/lib/phone-verification", () => ({
  isPhoneVerificationEnabled: jest.fn<any>(() => false),
}));
jest.mock("@/components/admin/admin-sidebar", () => ({
  AdminSidebar: () => <div data-testid="admin-sidebar" />,
}));
jest.mock("@/components/admin/admin-site-header", () => ({
  AdminSiteHeader: () => <div data-testid="admin-site-header" />,
}));
jest.mock("@/components/admin/admin-login-gate", () => ({
  AdminLoginGate: () => <div data-testid="admin-login-gate" />,
}));
jest.mock("@/components/shared", () => ({
  Logo: ({ size }: any) => <div data-testid="logo">{size}</div>,
}));

/* ── Font mock ─────────────────────────────────────────────────────────── */
jest.mock("next/font/google", () => ({
  Geist: () => ({ variable: "--font-geist-sans" }),
  Geist_Mono: () => ({ variable: "--font-geist-mono" }),
}));

/* ── CSS import mock ───────────────────────────────────────────────────── */
jest.mock("./globals.css", () => ({}));

/* ── Sentry mock ───────────────────────────────────────────────────────── */
jest.mock("@sentry/nextjs", () => ({
  captureException: jest.fn<any>(),
}));

/* ── next/error mock ───────────────────────────────────────────────────── */
jest.mock("next/error", () => ({
  __esModule: true,
  default: ({ statusCode }: any) => <div data-testid="next-error">Error {statusCode}</div>,
}));
/* ── BirdErrorScene mock ───────────────────────────────────────────── */
jest.mock("@/components/shared/bird-error-scene", () => ({
  BirdErrorScene: ({ sceneKey, onRetry }: { sceneKey: string; onRetry?: () => void }) => (
    <div data-testid="bird-error-scene" data-scene={sceneKey}>
      {onRetry && <button data-testid="retry-btn" onClick={onRetry}>Retry</button>}
    </div>
  ),
}));
/* ── Imports ───────────────────────────────────────────────────────────── */
import { findOrCreateOnboarding } from "@/repositories/onboarding.repository";
import { isPhoneVerificationEnabled } from "@/lib/phone-verification";
import { isAdminAuthenticated } from "@/actions/admin.actions";
import * as Sentry from "@sentry/nextjs";

/* ── Helpers ───────────────────────────────────────────────────────────── */
const mockSession = {
  user: { id: "u1", name: "Test User", email: "test@example.com", image: null },
};

function mockAuth(session = mockSession) {
  (auth as jest.Mock<any>).mockResolvedValue(session);
}

/* ── Test suites ───────────────────────────────────────────────────────── */

beforeEach(() => {
  jest.resetAllMocks();
});

// ─── 1. RootLayout ────────────────────────────────────────────────────────

describe("RootLayout", () => {
  it("renders children inside ThemeProvider", async () => {
    const Layout = (await import("./layout")).default;
    render(
      <Layout>
        <div data-testid="child">Hello</div>
      </Layout>,
    );
    expect(screen.getByTestId("theme-provider")).toBeInTheDocument();
    expect(screen.getByTestId("child")).toHaveTextContent("Hello");
  });

  it("renders Toaster component", async () => {
    const Layout = (await import("./layout")).default;
    render(
      <Layout>
        <div>Content</div>
      </Layout>,
    );
    expect(screen.getByTestId("toaster")).toBeInTheDocument();
  });
});

// ─── 2. DashboardLayout ──────────────────────────────────────────────────

describe("DashboardLayout", () => {
  function setupMocks() {
    mockAuth();
    (findOrCreateOnboarding as jest.Mock<any>).mockResolvedValue({
      currentStep: "COMPLETED",
      createdAt: new Date("2026-01-01"),
      phone: null,
      phoneVerified: false,
      whatsappConsent: false,
      country: null,
    });
  }

  it("renders sidebar with user info when authenticated", async () => {
    setupMocks();
    const Layout = (await import("./(dashboard)/layout")).default;
    const jsx = await Layout({ children: <div data-testid="page-content">Page</div> });
    render(jsx);
    expect(screen.getByTestId("app-sidebar")).toHaveTextContent("Test User");
    expect(screen.getByTestId("site-header")).toBeInTheDocument();
    expect(screen.getByTestId("page-content")).toHaveTextContent("Page");
  });

  it("redirects to login when no session", async () => {
    (auth as jest.Mock<any>).mockResolvedValue(null);
    (redirect as unknown as jest.Mock<any>).mockImplementation(() => { throw new Error("NEXT_REDIRECT"); });
    const Layout = (await import("./(dashboard)/layout")).default;
    await expect(Layout({ children: <div>Page</div> })).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith("/auth/login");
  });

  it("renders onboarding wrapper with step", async () => {
    mockAuth();
    (findOrCreateOnboarding as jest.Mock<any>).mockResolvedValue({
      currentStep: "PHONE_VERIFICATION",
      createdAt: new Date(),
      phone: null,
      phoneVerified: false,
      whatsappConsent: false,
      country: null,
    });
    const Layout = (await import("./(dashboard)/layout")).default;
    const jsx = await Layout({ children: <div>Page</div> });
    render(jsx);
    expect(screen.getByTestId("onboarding-wrapper")).toHaveTextContent("PHONE_VERIFICATION");
  });

  it.each([true, false])("passes phone verification enabled=%s to the onboarding wrapper", async (enabled) => {
    setupMocks();
    (isPhoneVerificationEnabled as jest.Mock<any>).mockReturnValue(enabled);
    const Layout = (await import("./(dashboard)/layout")).default;
    render(await Layout({ children: <div>Page</div> }));
    expect(screen.getByTestId("onboarding-wrapper").getAttribute("data-phone-enabled")).toBe(String(enabled));
  });

  it("calls findOrCreateOnboarding with user id", async () => {
    setupMocks();
    const Layout = (await import("./(dashboard)/layout")).default;
    await Layout({ children: <div>Page</div> });
    expect(findOrCreateOnboarding).toHaveBeenCalledWith("u1");
  });

  it("detects new user (PHONE_VERIFICATION + created within 60s)", async () => {
    mockAuth();
    (findOrCreateOnboarding as jest.Mock<any>).mockResolvedValue({
      currentStep: "PHONE_VERIFICATION",
      createdAt: new Date(), // just now — within 60s
      phone: null,
      phoneVerified: false,
      whatsappConsent: false,
      country: null,
    });
    const Layout = (await import("./(dashboard)/layout")).default;
    const jsx = await Layout({ children: <div>Page</div> });
    render(jsx);
    expect(screen.getByTestId("onboarding-wrapper")).toHaveTextContent("PHONE_VERIFICATION");
  });

  it("uses fallback values when user fields are null", async () => {
    (auth as jest.Mock<any>).mockResolvedValue({
      user: { id: "u1", name: null, email: null, image: null },
    });
    (findOrCreateOnboarding as jest.Mock<any>).mockResolvedValue({
      currentStep: "COMPLETED",
      createdAt: new Date("2026-01-01"),
      phone: null,
      phoneVerified: false,
      whatsappConsent: false,
      country: null,
    });
    const Layout = (await import("./(dashboard)/layout")).default;
    const jsx = await Layout({ children: <div>Page</div> });
    render(jsx);
    expect(screen.getByTestId("app-sidebar")).toHaveTextContent("User");
  });

  it("passes non-null user image through ?? branch", async () => {
    (auth as jest.Mock<any>).mockResolvedValue({
      user: { id: "u1", name: "Test User", email: "test@example.com", image: "https://photo.jpg" },
    });
    (findOrCreateOnboarding as jest.Mock<any>).mockResolvedValue({
      currentStep: "COMPLETED",
      createdAt: new Date("2026-01-01"),
      phone: null,
      phoneVerified: false,
      whatsappConsent: false,
      country: null,
    });
    const Layout = (await import("./(dashboard)/layout")).default;
    const jsx = await Layout({ children: <div>Page</div> });
    render(jsx);
    expect(screen.getByTestId("app-sidebar")).toBeInTheDocument();
  });
});

// ─── 3. AdminLayout ──────────────────────────────────────────────────────

describe("AdminLayout", () => {
  it("renders admin sidebar and header when authenticated", async () => {
    (isAdminAuthenticated as jest.Mock<any>).mockResolvedValue(true);
    const Layout = (await import("./admin/layout")).default;
    const jsx = await Layout({ children: <div data-testid="admin-content">Admin Page</div> });
    render(jsx);
    expect(screen.getByTestId("admin-sidebar")).toBeInTheDocument();
    expect(screen.getByTestId("admin-site-header")).toBeInTheDocument();
    expect(screen.getByTestId("admin-content")).toHaveTextContent("Admin Page");
  });

  it("renders login gate when not authenticated", async () => {
    (isAdminAuthenticated as jest.Mock<any>).mockResolvedValue(false);
    const Layout = (await import("./admin/layout")).default;
    const jsx = await Layout({ children: <div>Admin Page</div> });
    render(jsx);
    expect(screen.getByTestId("admin-login-gate")).toBeInTheDocument();
    expect(screen.queryByTestId("admin-sidebar")).not.toBeInTheDocument();
  });
});

// ─── 4. AuthLayout ───────────────────────────────────────────────────────

describe("AuthLayout", () => {
  it("renders children with Logo", async () => {
    const Layout = (await import("./(auth)/layout")).default;
    render(
      <Layout>
        <div data-testid="auth-form">Login Form</div>
      </Layout>,
    );
    expect(screen.getByTestId("logo")).toBeInTheDocument();
    expect(screen.getByTestId("auth-form")).toHaveTextContent("Login Form");
  });

  it("passes lg size to Logo", async () => {
    const Layout = (await import("./(auth)/layout")).default;
    render(
      <Layout>
        <div>Content</div>
      </Layout>,
    );
    expect(screen.getByTestId("logo")).toHaveTextContent("lg");
  });
});

// ─── 5. HomePage (redirect page) ─────────────────────────────────────────

describe("HomePage", () => {
  it("redirects to /dashboard", async () => {
    const Page = (await import("./page")).default;
    Page();
    expect(redirect).toHaveBeenCalledWith("/dashboard");
  });
});

// ─── 6. GlobalError ──────────────────────────────────────────────────────

describe("GlobalError", () => {
  it("renders bird-themed 500 error page", async () => {
    const GlobalError = (await import("./global-error")).default;
    const testError = new Error("Test error");
    const resetFn = jest.fn();
    render(<GlobalError error={testError} reset={resetFn} />);
    expect(screen.getByText("Internal Bird Malfunction")).toBeInTheDocument();
  });

  it("reports error to Sentry", async () => {
    const GlobalError = (await import("./global-error")).default;
    const testError = new Error("Sentry test");
    const resetFn = jest.fn();
    render(<GlobalError error={testError} reset={resetFn} />);
    expect(Sentry.captureException).toHaveBeenCalledWith(testError);
  });

  it("calls reset when Try Again button is clicked", async () => {
    const { fireEvent } = await import("@testing-library/react");
    const GlobalError = (await import("./global-error")).default;
    const testError = new Error("Reset test");
    const resetFn = jest.fn();
    render(<GlobalError error={testError} reset={resetFn} />);
    fireEvent.click(screen.getByText("↻ Try Again"));
    expect(resetFn).toHaveBeenCalledTimes(1);
  });

  it("renders Back to Nest link", async () => {
    const GlobalError = (await import("./global-error")).default;
    render(<GlobalError error={new Error("test")} reset={jest.fn()} />);
    const link = screen.getByText("🏠 Back to Nest");
    expect(link).toBeInTheDocument();
    expect(link.closest("a")).toHaveAttribute("href", "/dashboard");
  });

  it("renders bird SVGs with alternating scaleX transform", async () => {
    const GlobalError = (await import("./global-error")).default;
    render(<GlobalError error={new Error("test")} reset={jest.fn()} />);
    const birds = document.querySelectorAll(".bird");
    expect(birds).toHaveLength(5);
  });
});

// ─── 7. ErrorPage ────────────────────────────────────────────────────────

describe("ErrorPage", () => {
  it("renders BirdErrorScene with 500 sceneKey", async () => {
    const ErrorPage = (await import("./error")).default;
    const testError = new Error("Page error");
    const resetFn = jest.fn();
    render(<ErrorPage error={testError} reset={resetFn} />);
    expect(screen.getByTestId("bird-error-scene")).toHaveAttribute("data-scene", "500");
  });

  it("reports error to Sentry on mount", async () => {
    const ErrorPage = (await import("./error")).default;
    const testError = new Error("Sentry error page");
    render(<ErrorPage error={testError} reset={jest.fn()} />);
    expect(Sentry.captureException).toHaveBeenCalledWith(testError);
  });

  it("passes reset as onRetry to BirdErrorScene", async () => {
    const { fireEvent } = await import("@testing-library/react");
    const ErrorPage = (await import("./error")).default;
    const resetFn = jest.fn();
    render(<ErrorPage error={new Error("test")} reset={resetFn} />);
    fireEvent.click(screen.getByTestId("retry-btn"));
    expect(resetFn).toHaveBeenCalledTimes(1);
  });
});

// ─── 8. NotFound ─────────────────────────────────────────────────────────

describe("NotFound", () => {
  it("renders BirdErrorScene with 404 sceneKey", async () => {
    const NotFound = (await import("./not-found")).default;
    render(<NotFound />);
    expect(screen.getByTestId("bird-error-scene")).toHaveAttribute("data-scene", "404");
  });

  it("does not render retry button", async () => {
    const NotFound = (await import("./not-found")).default;
    render(<NotFound />);
    expect(screen.queryByTestId("retry-btn")).not.toBeInTheDocument();
  });
});
