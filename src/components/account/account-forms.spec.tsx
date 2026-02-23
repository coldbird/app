import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";

// ─── Mock State ─────────────────────────────────────────────────────────────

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

// Mock sonner
jest.mock("sonner", () => ({
  toast: { success: jest.fn<any>(), error: jest.fn<any>() },
}));

// Mock next-themes
const mockSetTheme = jest.fn<any>();
jest.mock("next-themes", () => ({
  useTheme: () => ({ theme: "light", setTheme: mockSetTheme }),
}));

// ─── UI Component Mocks ────────────────────────────────────────────────────

jest.mock("@/components/ui/card", () => ({
  Card: ({ children }: any) => <div data-testid="card">{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardFooter: ({ children }: any) => <div>{children}</div>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
}));

jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} {...props}>
      {children}
    </button>
  ),
}));

jest.mock("@/components/ui/input", () => ({
  Input: ({ ref: _ref, ...props }: any) => <input {...props} />,
}));

jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...props }: any) => <label {...props}>{children}</label>,
}));

jest.mock("@/components/ui/switch", () => ({
  Switch: ({ checked, onCheckedChange, disabled, id }: any) => (
    <input
      type="checkbox"
      role="switch"
      id={id}
      checked={checked}
      onChange={() => onCheckedChange?.(!checked)}
      disabled={disabled}
    />
  ),
}));

// ─── Icon Mocks ─────────────────────────────────────────────────────────────

jest.mock("@tabler/icons-react", () => ({
  IconArrowLeft: () => <svg />,
  IconPhone: () => <svg />,
  IconCircleCheck: () => <svg />,
  IconLoader2: () => <svg />,
  IconChevronDown: () => <svg />,
  IconBrandWhatsapp: () => <svg />,
  IconSun: () => <svg data-testid="icon-sun" />,
  IconMoon: () => <svg data-testid="icon-moon" />,
  IconDeviceDesktop: () => <svg data-testid="icon-desktop" />,
}));

// ─── Shared Component Mocks ────────────────────────────────────────────────

jest.mock("@/components/shared", () => ({
  FormErrorBanner: ({ state }: any) =>
    state?.error ? <div data-testid="error-banner">{state.error}</div> : null,
  FieldError: ({ errors }: any) =>
    errors?.length ? <span data-testid="field-error">{errors[0]}</span> : null,
  SubmitButton: ({ children, isPending, disabled }: any) => (
    <button type="submit" disabled={isPending || disabled}>
      {children}
    </button>
  ),
}));

// ─── Action Mocks ───────────────────────────────────────────────────────────

jest.mock("@/actions/account.actions", () => ({
  updateNameAction: jest.fn<any>(),
  changePasswordAction: jest.fn<any>(),
  requestEmailChangeAction: jest.fn<any>(),
  verifyEmailChangeAction: jest.fn<any>(),
}));

jest.mock("@/actions/onboarding.actions", () => ({
  changePhoneAction: jest.fn<any>(),
  verifyPhoneChangeAction: jest.fn<any>(),
  changeWhatsappPreferenceAction: jest.fn<any>(),
}));

// ─── Country Codes Mock ─────────────────────────────────────────────────────

jest.mock("@/components/onboarding/country-codes", () => ({
  COUNTRY_CODES: [
    { code: "US", name: "United States", dial: "+1", flag: "🇺🇸" },
  ],
  findCountryByCode: () => ({
    code: "US",
    name: "United States",
    dial: "+1",
    flag: "🇺🇸",
  }),
  DEFAULT_COUNTRY_CODE: "US",
}));

// ─── Utils Mock ─────────────────────────────────────────────────────────────

jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

// ─── Imports (after mocks) ──────────────────────────────────────────────────

import { UpdateProfileForm } from "./update-profile-form";
import { ChangePasswordForm } from "./change-password-form";
import { ChangeEmailForm } from "./change-email-form";
import { ThemeSwitcherCard } from "@/components/settings/theme-switcher-card";
import { CommunicationSettingsForm } from "./communication-settings-form";

// ─── Setup ──────────────────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
  mockFormState = { success: false };
  mockFormAction = jest.fn<any>();
  mockIsPending = false;
});

// ═══════════════════════════════════════════════════════════════════════════
// UpdateProfileForm
// ═══════════════════════════════════════════════════════════════════════════

describe("UpdateProfileForm", () => {
  it("renders Profile card title", () => {
    render(<UpdateProfileForm defaultName="Alice" />);
    expect(screen.getByText("Profile")).toBeDefined();
  });

  it("renders name input with default value", () => {
    render(<UpdateProfileForm defaultName="Alice" />);
    const input = screen.getByDisplayValue("Alice");
    expect(input).toBeDefined();
  });

  it("renders Save changes submit button", () => {
    render(<UpdateProfileForm defaultName="Alice" />);
    expect(screen.getByText("Save changes")).toBeDefined();
  });

  it("shows error banner when state has error", () => {
    mockFormState = { success: false, error: "Name is required" };
    render(<UpdateProfileForm defaultName="" />);
    expect(screen.getByTestId("error-banner").textContent).toBe(
      "Name is required",
    );
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// ChangePasswordForm
// ═══════════════════════════════════════════════════════════════════════════

describe("ChangePasswordForm", () => {
  it("renders Password card title", () => {
    render(<ChangePasswordForm />);
    expect(screen.getByText("Password")).toBeDefined();
  });

  it("renders currentPassword input", () => {
    render(<ChangePasswordForm />);
    const input = document.getElementById("currentPassword") as HTMLInputElement;
    expect(input).toBeDefined();
    expect(input.type).toBe("password");
  });

  it("renders newPassword input", () => {
    render(<ChangePasswordForm />);
    const input = document.getElementById("newPassword") as HTMLInputElement;
    expect(input).toBeDefined();
    expect(input.type).toBe("password");
  });

  it("renders confirmPassword input", () => {
    render(<ChangePasswordForm />);
    const input = document.getElementById(
      "confirmPassword",
    ) as HTMLInputElement;
    expect(input).toBeDefined();
    expect(input.type).toBe("password");
  });

  it("renders Change password submit button", () => {
    render(<ChangePasswordForm />);
    expect(screen.getByText("Change password")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// ChangeEmailForm
// ═══════════════════════════════════════════════════════════════════════════

describe("ChangeEmailForm", () => {
  it("renders Email Address card title", () => {
    render(<ChangeEmailForm currentEmail="a@b.com" />);
    expect(screen.getByText("Email Address")).toBeDefined();
  });

  it("renders disabled current email input", () => {
    render(<ChangeEmailForm currentEmail="a@b.com" />);
    const input = screen.getByDisplayValue("a@b.com") as HTMLInputElement;
    expect(input).toBeDefined();
    expect(input.disabled).toBe(true);
  });

  it("renders new email input", () => {
    render(<ChangeEmailForm currentEmail="a@b.com" />);
    const input = document.getElementById("email") as HTMLInputElement;
    expect(input).toBeDefined();
    expect(input.type).toBe("email");
  });

  it("renders Send Verification Code button", () => {
    render(<ChangeEmailForm currentEmail="a@b.com" />);
    expect(screen.getByText("Send Verification Code")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// ThemeSwitcherCard
// ═══════════════════════════════════════════════════════════════════════════

describe("ThemeSwitcherCard", () => {
  it("renders Appearance title", () => {
    render(<ThemeSwitcherCard />);
    expect(screen.getByText("Appearance")).toBeDefined();
  });

  it("renders Light theme button", () => {
    render(<ThemeSwitcherCard />);
    expect(screen.getByText("Light")).toBeDefined();
  });

  it("renders Dark theme button", () => {
    render(<ThemeSwitcherCard />);
    expect(screen.getByText("Dark")).toBeDefined();
  });

  it("renders System theme button", () => {
    render(<ThemeSwitcherCard />);
    expect(screen.getByText("System")).toBeDefined();
  });

  it("calls setTheme when a theme button is clicked", () => {
    render(<ThemeSwitcherCard />);
    fireEvent.click(screen.getByText("Dark"));
    expect(mockSetTheme).toHaveBeenCalledWith("dark");
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CommunicationSettingsForm
// ═══════════════════════════════════════════════════════════════════════════

describe("CommunicationSettingsForm", () => {
  it("renders Phone Number card title", () => {
    render(
      <CommunicationSettingsForm
        phone="+1234567890"
        phoneVerified={false}
        whatsappConsent={false}
      />,
    );
    expect(screen.getByText("Phone Number")).toBeDefined();
  });

  it("shows current phone number", () => {
    render(
      <CommunicationSettingsForm
        phone="+1234567890"
        phoneVerified={false}
        whatsappConsent={false}
      />,
    );
    expect(screen.getByText("+1234567890")).toBeDefined();
  });

  it("shows 'No phone number set' when phone is null", () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
    );
    expect(screen.getByText("No phone number set")).toBeDefined();
  });

  it("shows Verified badge when phoneVerified is true", () => {
    render(
      <CommunicationSettingsForm
        phone="+1234567890"
        phoneVerified={true}
        whatsappConsent={false}
      />,
    );
    expect(screen.getByText("Verified")).toBeDefined();
  });

  it("renders WhatsApp Communication card title", () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
    );
    expect(screen.getByText("WhatsApp Communication")).toBeDefined();
  });

  it("renders WhatsApp toggle switch", () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
    );
    const toggle = screen.getByRole("switch");
    expect(toggle).toBeDefined();
  });

  it("renders WhatsApp toggle checked when consent is true", () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={true}
      />,
    );
    const toggle = screen.getByRole("switch") as HTMLInputElement;
    expect(toggle.checked).toBe(true);
  });
});
