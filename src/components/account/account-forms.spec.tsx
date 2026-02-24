import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import React from "react";
import type { ActionResult } from "@/types";

// ─── Mock State ─────────────────────────────────────────────────────────────

let mockFormState: any = { success: false };
let mockFormAction: any = jest.fn<any>();
let mockIsPending = false;
let mockVerifyState: any = { success: false };
let mockVerifyAction: any = jest.fn<any>();
let mockIsVerifying = false;
let useActionStateCallCount = 0;

jest.mock("react", () => {
  const actual = jest.requireActual("react") as typeof React;
  return {
    ...actual,
    useActionState: jest.fn<any>((..._args: any[]) => {
      useActionStateCallCount++;
      if (useActionStateCallCount % 2 === 1) {
        return [mockFormState, mockFormAction, mockIsPending];
      }
      return [mockVerifyState, mockVerifyAction, mockIsVerifying];
    }),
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
  Input: React.forwardRef((props: any, ref: any) => <input ref={ref} {...props} />),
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

jest.mock("@tabler/icons-react", () =>
  new Proxy(
    {},
    {
      get: (_, name) => {
        const Component = React.forwardRef((props: any, ref: any) => (
          <svg data-testid={String(name)} ref={ref} {...props} />
        ));
        Component.displayName = String(name);
        return Component;
      },
    },
  ),
);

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

const mockChangePhone = jest.fn<any>();
const mockVerifyPhoneChange = jest.fn<any>();
const mockChangeWhatsappPref = jest.fn<any>();
jest.mock("@/actions/onboarding.actions", () => ({
  changePhoneAction: (...args: any[]) => mockChangePhone(...args),
  verifyPhoneChangeAction: (...args: any[]) => mockVerifyPhoneChange(...args),
  changeWhatsappPreferenceAction: (...args: any[]) => mockChangeWhatsappPref(...args),
}));

// ─── Country Codes Mock ─────────────────────────────────────────────────────

jest.mock("@/components/onboarding/country-codes", () => ({
  COUNTRY_CODES: [
    { code: "US", name: "United States", dial: "+1", flag: "🇺🇸" },
    { code: "IN", name: "India", dial: "+91", flag: "🇮🇳" },
    { code: "GB", name: "United Kingdom", dial: "+44", flag: "🇬🇧" },
  ],
  findCountryByCode: (code: string) => {
    const map: Record<string, any> = {
      US: { code: "US", name: "United States", dial: "+1", flag: "🇺🇸" },
      IN: { code: "IN", name: "India", dial: "+91", flag: "🇮🇳" },
      GB: { code: "GB", name: "United Kingdom", dial: "+44", flag: "🇬🇧" },
    };
    return map[code.toUpperCase()] ?? null;
  },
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
import { toast } from "sonner";

// ─── Setup ──────────────────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
  useActionStateCallCount = 0;
  mockFormState = { success: false };
  mockFormAction = jest.fn<any>();
  mockIsPending = false;
  mockVerifyState = { success: false };
  mockVerifyAction = jest.fn<any>();
  mockIsVerifying = false;
  mockChangePhone.mockResolvedValue({ success: true });
  mockVerifyPhoneChange.mockResolvedValue({ success: true });
  mockChangeWhatsappPref.mockResolvedValue({ success: true });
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

// ═══════════════════════════════════════════════════════════════════════════
// ChangeEmailForm — Request Step (deep)
// ═══════════════════════════════════════════════════════════════════════════

describe("ChangeEmailForm — Request Step", () => {
  it("renders card description about email change", () => {
    render(<ChangeEmailForm currentEmail="old@example.com" />);
    expect(screen.getByText(/Change your email address/)).toBeDefined();
  });

  it("shows error banner when request state has error", () => {
    mockFormState = { success: false, error: "Email already in use" };
    render(<ChangeEmailForm currentEmail="old@example.com" />);
    expect(screen.getByTestId("error-banner").textContent).toBe("Email already in use");
  });

  it("shows field error for email when present", () => {
    mockFormState = { success: false, fieldErrors: { email: ["Invalid email format"] } };
    render(<ChangeEmailForm currentEmail="old@example.com" />);
    expect(screen.getByTestId("field-error").textContent).toBe("Invalid email format");
  });

  it("allows typing in new email field", () => {
    render(<ChangeEmailForm currentEmail="old@example.com" />);
    const input = document.getElementById("email") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "new@example.com" } });
    expect(input.value).toBe("new@example.com");
  });

  it("disables submit when isPending is true", () => {
    mockIsPending = true;
    render(<ChangeEmailForm currentEmail="old@example.com" />);
    const btn = screen.getByText("Send Verification Code");
    expect((btn as HTMLButtonElement).disabled).toBe(true);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CommunicationSettingsForm — Phone Card (deep)
// ═══════════════════════════════════════════════════════════════════════════

describe("CommunicationSettingsForm — Phone Card", () => {
  it("shows 'Change' button when phone exists", () => {
    render(
      <CommunicationSettingsForm phone="+1234567890" phoneVerified={true} whatsappConsent={false} />,
    );
    expect(screen.getByText("Change")).toBeDefined();
  });

  it("shows 'Add phone' button when phone is null", () => {
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    expect(screen.getByText("Add phone")).toBeDefined();
  });

  it("enters editing mode when 'Add phone' is clicked", () => {
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    expect(screen.getByText("New phone number")).toBeDefined();
  });

  it("enters editing mode when 'Change' is clicked", () => {
    render(
      <CommunicationSettingsForm phone="+1234567890" phoneVerified={true} whatsappConsent={false} />,
    );
    fireEvent.click(screen.getByText("Change"));
    expect(screen.getByText("New phone number")).toBeDefined();
  });

  it("shows country code selector in editing mode", () => {
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    expect(screen.getByText("🇺🇸")).toBeDefined();
    expect(screen.getByText("+1")).toBeDefined();
  });

  it("shows phone input in editing mode", () => {
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    expect(screen.getByPlaceholderText("Phone number")).toBeDefined();
  });

  it("shows Send verification code button", () => {
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    expect(screen.getByText("Send verification code")).toBeDefined();
  });

  it("disables Send verification code when phone too short", () => {
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    const sendBtn = screen.getByText("Send verification code").closest("button");
    expect(sendBtn?.disabled).toBe(true);
  });

  it("enables Send verification code with valid phone", () => {
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    const phoneInput = screen.getByPlaceholderText("Phone number");
    fireEvent.change(phoneInput, { target: { value: "9876543210" } });
    const sendBtn = screen.getByText("Send verification code").closest("button");
    expect(sendBtn?.disabled).toBe(false);
  });

  it("shows Cancel button in editing mode", () => {
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    expect(screen.getByText("Cancel")).toBeDefined();
  });

  it("returns to display mode when Cancel is clicked", () => {
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    fireEvent.click(screen.getByText("Cancel"));
    expect(screen.getByText("No phone number set")).toBeDefined();
  });

  it("disables Send verification code for too-short phone", () => {
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    const phoneInput = screen.getByPlaceholderText("Phone number");
    fireEvent.change(phoneInput, { target: { value: "123" } });
    const sendBtn = screen.getByText("Send verification code").closest("button");
    expect(sendBtn?.disabled).toBe(true);
  });

  it("opens country dropdown when country code button is clicked", () => {
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    fireEvent.click(screen.getByText("🇺🇸"));
    expect(screen.getByPlaceholderText("Search country...")).toBeDefined();
  });

  it("shows country list in dropdown", () => {
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    fireEvent.click(screen.getByText("🇺🇸"));
    expect(screen.getByText("India")).toBeDefined();
    expect(screen.getByText("United Kingdom")).toBeDefined();
  });

  it("filters countries by search query", () => {
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    fireEvent.click(screen.getByText("🇺🇸"));
    const searchInput = screen.getByPlaceholderText("Search country...");
    fireEvent.change(searchInput, { target: { value: "India" } });
    expect(screen.getByText("India")).toBeDefined();
    expect(screen.queryByText("United Kingdom")).toBeNull();
  });

  it("selects country from dropdown", () => {
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    fireEvent.click(screen.getByText("🇺🇸"));
    fireEvent.click(screen.getByText("India"));
    expect(screen.getByText("🇮🇳")).toBeDefined();
    expect(screen.getByText("+91")).toBeDefined();
  });

  it("shows card description about phone", () => {
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    expect(screen.getByText(/phone number for account verification/)).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CommunicationSettingsForm — WhatsApp Card (deep)
// ═══════════════════════════════════════════════════════════════════════════

describe("CommunicationSettingsForm — WhatsApp Card", () => {
  it("shows 'WhatsApp notifications are turned off' when consent is false", () => {
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    expect(screen.getByText("WhatsApp notifications are turned off.")).toBeDefined();
  });

  it("shows 'You will receive updates via WhatsApp' when consent is true", () => {
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={true} />,
    );
    expect(screen.getByText("You will receive updates via WhatsApp.")).toBeDefined();
  });

  it("toggles WhatsApp consent when switch is clicked", async () => {
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    const toggle = screen.getByRole("switch");
    await act(async () => {
      fireEvent.click(toggle);
    });
    expect(mockChangeWhatsappPref).toHaveBeenCalledWith({ consent: true });
  });

  it("shows success toast when WhatsApp enabled", async () => {
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    const toggle = screen.getByRole("switch");
    await act(async () => {
      fireEvent.click(toggle);
    });
    await waitFor(() => {
      expect(toast.success as jest.Mock<any>).toHaveBeenCalledWith(
        "WhatsApp notifications enabled.",
      );
    });
  });

  it("shows success toast when WhatsApp disabled", async () => {
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={true} />,
    );
    const toggle = screen.getByRole("switch");
    await act(async () => {
      fireEvent.click(toggle);
    });
    await waitFor(() => {
      expect(toast.success as jest.Mock<any>).toHaveBeenCalledWith(
        "WhatsApp notifications disabled.",
      );
    });
  });

  it("reverts toggle and shows error toast on failure", async () => {
    mockChangeWhatsappPref.mockResolvedValue({ success: false, error: "Server error" });
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    const toggle = screen.getByRole("switch");
    await act(async () => {
      fireEvent.click(toggle);
    });
    await waitFor(() => {
      expect(toast.error as jest.Mock<any>).toHaveBeenCalledWith("Server error");
    });
  });

  it("renders WhatsApp Communication card description", () => {
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    expect(
      screen.getByText(/Choose whether to receive notifications and updates via WhatsApp/),
    ).toBeDefined();
  });

  it("renders WhatsApp notifications label", () => {
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    expect(screen.getByText("WhatsApp notifications")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CommunicationSettingsForm — country fallback
// ═══════════════════════════════════════════════════════════════════════════

describe("CommunicationSettingsForm — country fallback", () => {
  it("falls back to DEFAULT_COUNTRY_CODE when detectedCountry is undefined", () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
        detectedCountry={undefined}
      />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    expect(screen.getByText("🇺🇸")).toBeDefined();
    expect(screen.getByText("+1")).toBeDefined();
  });

  it("uses detectedCountry when provided and valid", () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
        detectedCountry="IN"
      />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    expect(screen.getByText("🇮🇳")).toBeDefined();
    expect(screen.getByText("+91")).toBeDefined();
  });

  it("falls back to DEFAULT_COUNTRY_CODE when detectedCountry is unknown", () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
        detectedCountry="ZZ"
      />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    expect(screen.getByText("🇺🇸")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CommunicationSettingsForm — OTP error paths
// ═══════════════════════════════════════════════════════════════════════════

describe("CommunicationSettingsForm — OTP error paths", () => {
  it("shows error toast when changePhoneAction fails with message", async () => {
    mockChangePhone.mockResolvedValue({ success: false, error: "Rate limited" });
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    const phoneInput = screen.getByPlaceholderText("Phone number");
    fireEvent.change(phoneInput, { target: { value: "9876543210" } });
    await act(async () => {
      fireEvent.click(screen.getByText("Send verification code"));
    });
    await waitFor(() => {
      expect(toast.error as jest.Mock<any>).toHaveBeenCalledWith("Rate limited");
    });
  });

  it("shows fallback error toast when changePhoneAction fails without message", async () => {
    mockChangePhone.mockResolvedValue({ success: false });
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    const phoneInput = screen.getByPlaceholderText("Phone number");
    fireEvent.change(phoneInput, { target: { value: "9876543210" } });
    await act(async () => {
      fireEvent.click(screen.getByText("Send verification code"));
    });
    await waitFor(() => {
      expect(toast.error as jest.Mock<any>).toHaveBeenCalledWith("Failed to send OTP.");
    });
  });

  it("shows error toast when verifyPhoneChangeAction fails with message", async () => {
    mockChangePhone.mockResolvedValue({ success: true });
    mockVerifyPhoneChange.mockResolvedValue({ success: false, error: "Wrong code" });
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    const phoneInput = screen.getByPlaceholderText("Phone number");
    fireEvent.change(phoneInput, { target: { value: "9876543210" } });
    await act(async () => {
      fireEvent.click(screen.getByText("Send verification code"));
    });
    const otpInput = await screen.findByPlaceholderText("Enter 6-digit code");
    await act(async () => {
      fireEvent.change(otpInput, { target: { value: "123456" } });
    });
    await waitFor(() => {
      expect(toast.error as jest.Mock<any>).toHaveBeenCalledWith("Wrong code");
    });
  });

  it("shows fallback 'Invalid code.' when verifyPhoneChangeAction fails without message", async () => {
    mockChangePhone.mockResolvedValue({ success: true });
    mockVerifyPhoneChange.mockResolvedValue({ success: false });
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    const phoneInput = screen.getByPlaceholderText("Phone number");
    fireEvent.change(phoneInput, { target: { value: "9876543210" } });
    await act(async () => {
      fireEvent.click(screen.getByText("Send verification code"));
    });
    const otpInput = await screen.findByPlaceholderText("Enter 6-digit code");
    await act(async () => {
      fireEvent.change(otpInput, { target: { value: "654321" } });
    });
    await waitFor(() => {
      expect(toast.error as jest.Mock<any>).toHaveBeenCalledWith("Invalid code.");
    });
  });

  it("shows error toast for short phone via Enter key on handleSendOtp", async () => {
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    const phoneInput = screen.getByPlaceholderText("Phone number");
    fireEvent.change(phoneInput, { target: { value: "123" } });
    fireEvent.keyDown(phoneInput, { key: "Enter" });
    await waitFor(() => {
      expect(toast.error as jest.Mock<any>).toHaveBeenCalledWith(
        "Please enter a valid phone number.",
      );
    });
  });

  it("does not call verify when OTP has fewer than 6 digits (L127 guard)", async () => {
    mockChangePhone.mockResolvedValue({ success: true });
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    const phoneInput = screen.getByPlaceholderText("Phone number");
    fireEvent.change(phoneInput, { target: { value: "9876543210" } });
    await act(async () => {
      fireEvent.click(screen.getByText("Send verification code"));
    });
    const otpInput = await screen.findByPlaceholderText("Enter 6-digit code");
    await act(async () => {
      fireEvent.change(otpInput, { target: { value: "12345" } });
    });
    expect(mockVerifyPhoneChange).not.toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CommunicationSettingsForm — WhatsApp error fallback
// ═══════════════════════════════════════════════════════════════════════════

describe("CommunicationSettingsForm — WhatsApp error fallback", () => {
  it("shows fallback error when preference action fails without message", async () => {
    mockChangeWhatsappPref.mockResolvedValue({ success: false });
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    const toggle = screen.getByRole("switch");
    await act(async () => {
      fireEvent.click(toggle);
    });
    await waitFor(() => {
      expect(toast.error as jest.Mock<any>).toHaveBeenCalledWith(
        "Failed to update preference.",
      );
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// ChangePasswordForm — error paths
// ═══════════════════════════════════════════════════════════════════════════

describe("ChangePasswordForm — error paths", () => {
  it("shows error banner on submit error", () => {
    mockFormState = { success: false, error: "Current password is incorrect" };
    render(<ChangePasswordForm />);
    expect(screen.getByTestId("error-banner")).toHaveTextContent(
      "Current password is incorrect",
    );
  });

  it("shows field error for currentPassword", () => {
    mockFormState = {
      success: false,
      fieldErrors: { currentPassword: ["Required"] },
    };
    render(<ChangePasswordForm />);
    expect(screen.getByTestId("field-error")).toHaveTextContent("Required");
  });

  it("shows field error for newPassword", () => {
    mockFormState = {
      success: false,
      fieldErrors: { newPassword: ["Too short"] },
    };
    render(<ChangePasswordForm />);
    expect(screen.getByTestId("field-error")).toHaveTextContent("Too short");
  });

  it("shows field error for confirmPassword", () => {
    mockFormState = {
      success: false,
      fieldErrors: { confirmPassword: ["Passwords don't match"] },
    };
    render(<ChangePasswordForm />);
    expect(screen.getByTestId("field-error")).toHaveTextContent(
      "Passwords don't match",
    );
  });

  it("disables inputs when pending", () => {
    mockIsPending = true;
    render(<ChangePasswordForm />);
    expect(
      (document.getElementById("currentPassword") as HTMLInputElement).disabled,
    ).toBe(true);
    expect(
      (document.getElementById("newPassword") as HTMLInputElement).disabled,
    ).toBe(true);
    expect(
      (document.getElementById("confirmPassword") as HTMLInputElement).disabled,
    ).toBe(true);
  });

  it("renders success toast on success", () => {
    mockFormState = { success: true };
    render(<ChangePasswordForm />);
    expect(toast.success as jest.Mock<any>).toHaveBeenCalledWith(
      "Password changed successfully.",
    );
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// UpdateProfileForm — error paths
// ═══════════════════════════════════════════════════════════════════════════

describe("UpdateProfileForm — error paths", () => {
  it("shows field error for name", () => {
    mockFormState = {
      success: false,
      fieldErrors: { name: ["Name is required"] },
    };
    render(<UpdateProfileForm defaultName="" />);
    expect(screen.getByTestId("field-error")).toHaveTextContent(
      "Name is required",
    );
  });

  it("renders success toast on success", () => {
    mockFormState = { success: true };
    render(<UpdateProfileForm defaultName="Alice" />);
    expect(toast.success as jest.Mock<any>).toHaveBeenCalledWith(
      "Name updated successfully.",
    );
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// ChangeEmailForm — verify step flow
// ═══════════════════════════════════════════════════════════════════════════

describe("ChangeEmailForm — verify step flow", () => {
  let requestCallback: ((prev: ActionResult, formData: FormData) => Promise<ActionResult>) | null = null;

  beforeEach(() => {
    useActionStateCallCount = 0;
    requestCallback = null;
    const reactMock = React.useActionState as jest.Mock<any>;
    reactMock.mockImplementation((actionFn: (prev: ActionResult, formData: FormData) => Promise<ActionResult>, _initState: unknown) => {
      useActionStateCallCount++;
      if (useActionStateCallCount % 2 === 1) {
        requestCallback = actionFn;
        return [mockFormState, mockFormAction, mockIsPending];
      }
      return [mockVerifyState, mockVerifyAction, mockIsVerifying];
    });
  });

  afterEach(() => {
    // Restore the default mock behavior
    const reactMock = React.useActionState as jest.Mock<any>;
    reactMock.mockImplementation((..._args: unknown[]) => {
      useActionStateCallCount++;
      if (useActionStateCallCount % 2 === 1) {
        return [mockFormState, mockFormAction, mockIsPending];
      }
      return [mockVerifyState, mockVerifyAction, mockIsVerifying];
    });
  });

  it("transitions to verify step on successful request and shows verify UI", async () => {
    const { requestEmailChangeAction } = jest.requireMock("@/actions/account.actions") as {
      requestEmailChangeAction: jest.Mock<any>;
    };
    requestEmailChangeAction.mockResolvedValue({ success: true });

    render(<ChangeEmailForm currentEmail="old@example.com" />);

    // Invoke the captured request callback to simulate success
    await act(async () => {
      const formData = new FormData();
      formData.set("email", "new@test.com");
      if (requestCallback) {
        await requestCallback({ success: false }, formData);
      }
    });

    // Component should now show verify step
    expect(screen.getByText("Verify New Email")).toBeDefined();
    expect(screen.getByText(/Enter the 6-digit code we sent to/)).toBeDefined();
    expect((toast.success as jest.Mock<any>)).toHaveBeenCalledWith(
      "Verification code sent! Check your new email inbox.",
    );
  });

  it("shows verification code input and submit button in verify step", async () => {
    const { requestEmailChangeAction } = jest.requireMock("@/actions/account.actions") as {
      requestEmailChangeAction: jest.Mock<any>;
    };
    requestEmailChangeAction.mockResolvedValue({ success: true });

    render(<ChangeEmailForm currentEmail="old@example.com" />);

    await act(async () => {
      const formData = new FormData();
      formData.set("email", "new@test.com");
      if (requestCallback) {
        await requestCallback({ success: false }, formData);
      }
    });

    expect(document.getElementById("code")).toBeDefined();
    expect(screen.getByText("Verify & Change Email")).toBeDefined();
    expect(screen.getByText("Verification Code")).toBeDefined();
    expect(screen.getByText("The code expires in 10 minutes.")).toBeDefined();
  });

  it("shows Back button in verify step that returns to request step", async () => {
    const { requestEmailChangeAction } = jest.requireMock("@/actions/account.actions") as {
      requestEmailChangeAction: jest.Mock<any>;
    };
    requestEmailChangeAction.mockResolvedValue({ success: true });

    render(<ChangeEmailForm currentEmail="old@example.com" />);

    await act(async () => {
      const formData = new FormData();
      formData.set("email", "new@test.com");
      if (requestCallback) {
        await requestCallback({ success: false }, formData);
      }
    });

    expect(screen.getByText("Back")).toBeDefined();
    fireEvent.click(screen.getByText("Back"));
    // Should return to request step
    expect(screen.getByText("Email Address")).toBeDefined();
    expect(screen.getByText("Send Verification Code")).toBeDefined();
  });

  it("does not transition when request fails", async () => {
    const { requestEmailChangeAction } = jest.requireMock("@/actions/account.actions") as {
      requestEmailChangeAction: jest.Mock<any>;
    };
    requestEmailChangeAction.mockResolvedValue({ success: false, error: "Invalid" });

    render(<ChangeEmailForm currentEmail="old@example.com" />);

    await act(async () => {
      const formData = new FormData();
      formData.set("email", "bad@test.com");
      if (requestCallback) {
        await requestCallback({ success: false }, formData);
      }
    });

    // Should stay on request step
    expect(screen.getByText("Email Address")).toBeDefined();
    expect(screen.queryByText("Verify New Email")).toBeNull();
  });

  it("shows verify error banner when verifyState has error", async () => {
    mockVerifyState = { success: false, error: "Invalid code" };
    const { requestEmailChangeAction } = jest.requireMock("@/actions/account.actions") as {
      requestEmailChangeAction: jest.Mock<any>;
    };
    requestEmailChangeAction.mockResolvedValue({ success: true });

    render(<ChangeEmailForm currentEmail="old@example.com" />);

    await act(async () => {
      const formData = new FormData();
      formData.set("email", "new@test.com");
      if (requestCallback) {
        await requestCallback({ success: false }, formData);
      }
    });

    expect(screen.getByTestId("error-banner").textContent).toBe("Invalid code");
  });

  it("shows field error for code in verify step", async () => {
    mockVerifyState = { success: false, fieldErrors: { code: ["Code is required"] } };
    const { requestEmailChangeAction } = jest.requireMock("@/actions/account.actions") as {
      requestEmailChangeAction: jest.Mock<any>;
    };
    requestEmailChangeAction.mockResolvedValue({ success: true });

    render(<ChangeEmailForm currentEmail="old@example.com" />);

    await act(async () => {
      const formData = new FormData();
      formData.set("email", "new@test.com");
      if (requestCallback) {
        await requestCallback({ success: false }, formData);
      }
    });

    expect(screen.getByTestId("field-error").textContent).toBe("Code is required");
  });

  it("disables code input when isVerifying", async () => {
    mockIsVerifying = true;
    const { requestEmailChangeAction } = jest.requireMock("@/actions/account.actions") as {
      requestEmailChangeAction: jest.Mock<any>;
    };
    requestEmailChangeAction.mockResolvedValue({ success: true });

    render(<ChangeEmailForm currentEmail="old@example.com" />);

    await act(async () => {
      const formData = new FormData();
      formData.set("email", "new@test.com");
      if (requestCallback) {
        await requestCallback({ success: false }, formData);
      }
    });

    const codeInput = document.getElementById("code") as HTMLInputElement;
    expect(codeInput.disabled).toBe(true);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// ChangeEmailForm — verify success effect
// ═══════════════════════════════════════════════════════════════════════════

describe("ChangeEmailForm — verify success effect", () => {
  it("shows success toast and reloads page when verify succeeds", () => {
    mockVerifyState = { success: true };
    render(<ChangeEmailForm currentEmail="old@example.com" />);
    expect((toast.success as jest.Mock<any>)).toHaveBeenCalledWith(
      "Email changed successfully! Please sign in again.",
    );
    // window.location.reload() is also called but jsdom marks it as
    // non-configurable / read-only so it cannot be spied on.
    // The line is still executed (and therefore covered) by this test.
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CommunicationSettingsForm — OTP verify success
// ═══════════════════════════════════════════════════════════════════════════

describe("CommunicationSettingsForm — OTP verify success", () => {
  it("updates phone and shows success toast on OTP verify success", async () => {
    mockChangePhone.mockResolvedValue({ success: true });
    mockVerifyPhoneChange.mockResolvedValue({ success: true });

    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    const phoneInput = screen.getByPlaceholderText("Phone number");
    fireEvent.change(phoneInput, { target: { value: "9876543210" } });

    await act(async () => {
      fireEvent.click(screen.getByText("Send verification code"));
    });

    const otpInput = await screen.findByPlaceholderText("Enter 6-digit code");
    await act(async () => {
      fireEvent.change(otpInput, { target: { value: "123456" } });
    });

    await waitFor(() => {
      expect((toast.success as jest.Mock<any>)).toHaveBeenCalledWith(
        "Phone number updated and verified!",
      );
    });

    // Should return to display mode with the new phone
    await waitFor(() => {
      expect(screen.getByText("+19876543210")).toBeDefined();
      expect(screen.getByText("Verified")).toBeDefined();
    });
  });

  it("shows Resend code button in OTP step", async () => {
    mockChangePhone.mockResolvedValue({ success: true });

    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    const phoneInput = screen.getByPlaceholderText("Phone number");
    fireEvent.change(phoneInput, { target: { value: "9876543210" } });

    await act(async () => {
      fireEvent.click(screen.getByText("Send verification code"));
    });

    expect(screen.getByText("Resend code")).toBeDefined();
    expect(screen.getByText("Cancel")).toBeDefined();
  });

  it("cancels OTP step and returns to editing", async () => {
    mockChangePhone.mockResolvedValue({ success: true });

    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    const phoneInput = screen.getByPlaceholderText("Phone number");
    fireEvent.change(phoneInput, { target: { value: "9876543210" } });

    await act(async () => {
      fireEvent.click(screen.getByText("Send verification code"));
    });

    // Cancel should return to display mode
    fireEvent.click(screen.getByText("Cancel"));
    expect(screen.getByText("No phone number set")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CommunicationSettingsForm — empty country filter & outside click
// ═══════════════════════════════════════════════════════════════════════════

describe("CommunicationSettingsForm — country dropdown edge cases", () => {
  it("shows 'No countries found' when filter has no matches", () => {
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    fireEvent.click(screen.getByText("🇺🇸"));
    const searchInput = screen.getByPlaceholderText("Search country...");
    fireEvent.change(searchInput, { target: { value: "Zzzzzzz" } });
    expect(screen.getByText("No countries found")).toBeDefined();
  });

  it("closes dropdown on outside click", async () => {
    render(
      <CommunicationSettingsForm phone={null} phoneVerified={false} whatsappConsent={false} />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    fireEvent.click(screen.getByText("🇺🇸"));
    expect(screen.getByPlaceholderText("Search country...")).toBeDefined();

    await act(async () => {
      fireEvent.mouseDown(document.body);
    });

    expect(screen.queryByPlaceholderText("Search country...")).toBeNull();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// ChangeEmailForm — request form action callback (covers inline action)
// ═══════════════════════════════════════════════════════════════════════════

describe("ChangeEmailForm — request form action inline callback", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useActionStateCallCount = 0;
    mockFormState = { success: false };
    mockFormAction = jest.fn<any>();
    mockIsPending = false;
    mockVerifyState = { success: false };
    mockVerifyAction = jest.fn<any>();
    mockIsVerifying = false;
  });

  it("submitting the request form calls requestAction with form data", async () => {
    const { container } = render(<ChangeEmailForm currentEmail="old@example.com" />);
    const emailInput = document.getElementById("email") as HTMLInputElement;
    fireEvent.change(emailInput, { target: { value: "new@example.com" } });

    const form = container.querySelector("form")!;
    await act(async () => {
      fireEvent.submit(form);
    });

    // The inline action calls requestAction(formData) = mockFormAction
    expect(mockFormAction).toHaveBeenCalled();
  });
});


