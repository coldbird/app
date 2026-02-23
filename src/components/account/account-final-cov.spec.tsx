/**
 * Final coverage gaps for account components.
 *
 * Targets:
 *  - communication-settings-form.tsx: country ?? "IN" fallback, OTP error paths, WhatsApp toggle error fallback
 *  - change-password-form.tsx: validation errors, submit error fallback
 *  - update-profile-form.tsx: submit error path
 */
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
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

// ── Sonner ────────────────────────────────────────────────────
jest.mock("sonner", () => ({
  toast: { success: jest.fn<any>(), error: jest.fn<any>() },
}));

// ── UI Mocks ──────────────────────────────────────────────────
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

// ── Icons ─────────────────────────────────────────────────────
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

// ── Shared Components ─────────────────────────────────────────
jest.mock("@/components/shared", () => ({
  FormErrorBanner: ({ state }: any) =>
    state?.error ? <div data-testid="error-banner">{state.error}</div> : null,
  FieldError: ({ errors }: any) =>
    errors?.length ? <span data-testid="field-error">{errors[0]}</span> : null,
  SubmitButton: ({ children, isPending: p, disabled }: any) => (
    <button type="submit" disabled={p || disabled} data-testid="submit-btn">
      {children}
    </button>
  ),
}));

// ── Action Mocks ──────────────────────────────────────────────
const mockChangePhone = jest.fn<any>();
const mockVerifyPhoneChange = jest.fn<any>();
const mockChangeWhatsappPref = jest.fn<any>();
jest.mock("@/actions/onboarding.actions", () => ({
  changePhoneAction: (...args: any[]) => mockChangePhone(...args),
  verifyPhoneChangeAction: (...args: any[]) => mockVerifyPhoneChange(...args),
  changeWhatsappPreferenceAction: (...args: any[]) => mockChangeWhatsappPref(...args),
}));

jest.mock("@/actions/account.actions", () => ({
  updateNameAction: jest.fn<any>(),
  changePasswordAction: jest.fn<any>(),
}));

// ── Country Codes Mock ────────────────────────────────────────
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

jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

// ── Imports (after mocks) ─────────────────────────────────────
import { CommunicationSettingsForm } from "./communication-settings-form";
import { ChangePasswordForm } from "./change-password-form";
import { UpdateProfileForm } from "./update-profile-form";
import { toast } from "sonner";

// ── Setup ─────────────────────────────────────────────────────
beforeEach(() => {
  jest.clearAllMocks();
  mockFormState = { success: false };
  mockFormAction = jest.fn<any>();
  mockIsPending = false;
  mockChangePhone.mockResolvedValue({ success: true });
  mockVerifyPhoneChange.mockResolvedValue({ success: true });
  mockChangeWhatsappPref.mockResolvedValue({ success: true });
});

// ═════════════════════════════════════════════════════════════════════════════
// communication-settings-form.tsx — country ?? "IN" fallback
// ═════════════════════════════════════════════════════════════════════════════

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
    // Default is US per mock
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
    // ZZ is not in the map, falls through ?? to DEFAULT_COUNTRY_CODE
    expect(screen.getByText("🇺🇸")).toBeDefined();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// communication-settings-form.tsx — OTP error paths
// ═════════════════════════════════════════════════════════════════════════════

describe("CommunicationSettingsForm — OTP error paths", () => {
  it("shows error toast when changePhoneAction fails with message", async () => {
    mockChangePhone.mockResolvedValue({ success: false, error: "Rate limited" });

    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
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
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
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
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    const phoneInput = screen.getByPlaceholderText("Phone number");
    fireEvent.change(phoneInput, { target: { value: "9876543210" } });

    await act(async () => {
      fireEvent.click(screen.getByText("Send verification code"));
    });

    // Now in OTP mode, enter 6 digits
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
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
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
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    const phoneInput = screen.getByPlaceholderText("Phone number");
    fireEvent.change(phoneInput, { target: { value: "123" } });

    // Trigger handleSendOtp via Enter key which bypasses button disabled
    fireEvent.keyDown(phoneInput, { key: "Enter" });

    await waitFor(() => {
      expect(toast.error as jest.Mock<any>).toHaveBeenCalledWith("Please enter a valid phone number.");
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// communication-settings-form.tsx — WhatsApp toggle error fallback
// ═════════════════════════════════════════════════════════════════════════════

describe("CommunicationSettingsForm — WhatsApp error fallback", () => {
  it("shows fallback error when preference action fails without message", async () => {
    mockChangeWhatsappPref.mockResolvedValue({ success: false });

    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
    );
    const toggle = screen.getByRole("switch");

    await act(async () => {
      fireEvent.click(toggle);
    });

    await waitFor(() => {
      expect(toast.error as jest.Mock<any>).toHaveBeenCalledWith("Failed to update preference.");
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// change-password-form.tsx — validation errors & submit error fallback
// ═════════════════════════════════════════════════════════════════════════════

describe("ChangePasswordForm — error paths", () => {
  it("shows error banner on submit error", () => {
    mockFormState = { success: false, error: "Current password is incorrect" };
    render(<ChangePasswordForm />);
    expect(screen.getByTestId("error-banner")).toHaveTextContent("Current password is incorrect");
  });

  it("shows field error for currentPassword", () => {
    mockFormState = { success: false, fieldErrors: { currentPassword: ["Required"] } };
    render(<ChangePasswordForm />);
    expect(screen.getByTestId("field-error")).toHaveTextContent("Required");
  });

  it("shows field error for newPassword", () => {
    mockFormState = { success: false, fieldErrors: { newPassword: ["Too short"] } };
    render(<ChangePasswordForm />);
    expect(screen.getByTestId("field-error")).toHaveTextContent("Too short");
  });

  it("shows field error for confirmPassword", () => {
    mockFormState = { success: false, fieldErrors: { confirmPassword: ["Passwords don't match"] } };
    render(<ChangePasswordForm />);
    expect(screen.getByTestId("field-error")).toHaveTextContent("Passwords don't match");
  });

  it("disables inputs when pending", () => {
    mockIsPending = true;
    render(<ChangePasswordForm />);
    expect((document.getElementById("currentPassword") as HTMLInputElement).disabled).toBe(true);
    expect((document.getElementById("newPassword") as HTMLInputElement).disabled).toBe(true);
    expect((document.getElementById("confirmPassword") as HTMLInputElement).disabled).toBe(true);
  });

  it("renders success toast on success (triggers useEffect)", () => {
    mockFormState = { success: true };
    render(<ChangePasswordForm />);
    expect(toast.success as jest.Mock<any>).toHaveBeenCalledWith("Password changed successfully.");
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// update-profile-form.tsx — submit error path
// ═════════════════════════════════════════════════════════════════════════════

describe("UpdateProfileForm — error paths", () => {
  it("shows error banner on submit error", () => {
    mockFormState = { success: false, error: "Update failed" };
    render(<UpdateProfileForm defaultName="Alice" />);
    expect(screen.getByTestId("error-banner")).toHaveTextContent("Update failed");
  });

  it("shows field error for name", () => {
    mockFormState = { success: false, fieldErrors: { name: ["Name is required"] } };
    render(<UpdateProfileForm defaultName="" />);
    expect(screen.getByTestId("field-error")).toHaveTextContent("Name is required");
  });

  it("renders success toast on success (triggers useEffect)", () => {
    mockFormState = { success: true };
    render(<UpdateProfileForm defaultName="Alice" />);
    expect(toast.success as jest.Mock<any>).toHaveBeenCalledWith("Name updated successfully.");
  });
});
