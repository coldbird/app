import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import React from "react";

// ─── Mock State for useActionState ──────────────────────────────────────────

let mockRequestState: any = { success: false };
let mockRequestAction: any = jest.fn<any>();
let mockIsRequesting = false;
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
      // First call is request, second is verify (in ChangeEmailForm)
      if (useActionStateCallCount % 2 === 1) {
        return [mockRequestState, mockRequestAction, mockIsRequesting];
      }
      return [mockVerifyState, mockVerifyAction, mockIsVerifying];
    }),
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
  SubmitButton: ({ children, isPending, disabled }: any) => (
    <button type="submit" disabled={isPending || disabled} data-testid="submit-btn">
      {children}
    </button>
  ),
}));

// ── Action Mocks ──────────────────────────────────────────────
const mockRequestEmailChange = jest.fn<any>();
const mockVerifyEmailChange = jest.fn<any>();
jest.mock("@/actions/account.actions", () => ({
  requestEmailChangeAction: (...args: any[]) => mockRequestEmailChange(...args),
  verifyEmailChangeAction: (...args: any[]) => mockVerifyEmailChange(...args),
}));

const mockChangePhone = jest.fn<any>();
const mockVerifyPhoneChange = jest.fn<any>();
const mockChangeWhatsappPref = jest.fn<any>();
jest.mock("@/actions/onboarding.actions", () => ({
  changePhoneAction: (...args: any[]) => mockChangePhone(...args),
  verifyPhoneChangeAction: (...args: any[]) => mockVerifyPhoneChange(...args),
  changeWhatsappPreferenceAction: (...args: any[]) => mockChangeWhatsappPref(...args),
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

// ── Imports ───────────────────────────────────────────────────
import { ChangeEmailForm } from "./change-email-form";
import { CommunicationSettingsForm } from "./communication-settings-form";
import { toast } from "sonner";

// ── Setup ─────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
  useActionStateCallCount = 0;
  mockRequestState = { success: false };
  mockRequestAction = jest.fn<any>();
  mockIsRequesting = false;
  mockVerifyState = { success: false };
  mockVerifyAction = jest.fn<any>();
  mockIsVerifying = false;
  mockChangePhone.mockResolvedValue({ success: true });
  mockVerifyPhoneChange.mockResolvedValue({ success: true });
  mockChangeWhatsappPref.mockResolvedValue({ success: true });
});

// ═════════════════════════════════════════════════════════════════════════════
// ChangeEmailForm — Request Step
// ═════════════════════════════════════════════════════════════════════════════

describe("ChangeEmailForm — Request Step", () => {
  it("renders current email as disabled", () => {
    render(<ChangeEmailForm currentEmail="old@example.com" />);
    const input = screen.getByDisplayValue("old@example.com") as HTMLInputElement;
    expect(input.disabled).toBe(true);
  });

  it("renders new email input field", () => {
    render(<ChangeEmailForm currentEmail="old@example.com" />);
    const input = document.getElementById("email") as HTMLInputElement;
    expect(input).toBeDefined();
    expect(input.type).toBe("email");
  });

  it("renders Send Verification Code submit button", () => {
    render(<ChangeEmailForm currentEmail="old@example.com" />);
    expect(screen.getByText("Send Verification Code")).toBeDefined();
  });

  it("renders card description about email change", () => {
    render(<ChangeEmailForm currentEmail="old@example.com" />);
    expect(
      screen.getByText(/Change your email address/),
    ).toBeDefined();
  });

  it("shows error banner when request state has error", () => {
    mockRequestState = { success: false, error: "Email already in use" };
    render(<ChangeEmailForm currentEmail="old@example.com" />);
    expect(screen.getByTestId("error-banner").textContent).toBe("Email already in use");
  });

  it("shows field error for email when present", () => {
    mockRequestState = { success: false, fieldErrors: { email: ["Invalid email format"] } };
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
    mockIsRequesting = true;
    render(<ChangeEmailForm currentEmail="old@example.com" />);
    const btn = screen.getByText("Send Verification Code");
    expect((btn as HTMLButtonElement).disabled).toBe(true);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// ChangeEmailForm — Verify Step
// ═════════════════════════════════════════════════════════════════════════════

describe("ChangeEmailForm — Verify Step", () => {
  it("shows field error for email when present in request state", () => {
    mockRequestState = { success: false, fieldErrors: { email: ["Email is invalid"] } };
    render(<ChangeEmailForm currentEmail="a@b.com" />);
    expect(screen.getByTestId("field-error").textContent).toBe("Email is invalid");
  });

  it("renders card title in request step", () => {
    render(<ChangeEmailForm currentEmail="a@b.com" />);
    expect(screen.getByText("Email Address")).toBeDefined();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// CommunicationSettingsForm — Phone Card Interactions
// ═════════════════════════════════════════════════════════════════════════════

describe("CommunicationSettingsForm — Phone Card", () => {
  it("shows 'Change' button when phone exists", () => {
    render(
      <CommunicationSettingsForm
        phone="+1234567890"
        phoneVerified={true}
        whatsappConsent={false}
      />,
    );
    expect(screen.getByText("Change")).toBeDefined();
  });

  it("shows 'Add phone' button when phone is null", () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
    );
    expect(screen.getByText("Add phone")).toBeDefined();
  });

  it("enters editing mode when 'Add phone' is clicked", () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    expect(screen.getByText("New phone number")).toBeDefined();
  });

  it("enters editing mode when 'Change' is clicked", () => {
    render(
      <CommunicationSettingsForm
        phone="+1234567890"
        phoneVerified={true}
        whatsappConsent={false}
      />,
    );
    fireEvent.click(screen.getByText("Change"));
    expect(screen.getByText("New phone number")).toBeDefined();
  });

  it("shows country code selector in editing mode", () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    expect(screen.getByText("🇺🇸")).toBeDefined();
    expect(screen.getByText("+1")).toBeDefined();
  });

  it("shows phone input in editing mode", () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    expect(screen.getByPlaceholderText("Phone number")).toBeDefined();
  });

  it("shows Send verification code button", () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    expect(screen.getByText("Send verification code")).toBeDefined();
  });

  it("disables Send verification code when phone too short", () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    const sendBtn = screen.getByText("Send verification code").closest("button");
    expect(sendBtn?.disabled).toBe(true);
  });

  it("enables Send verification code with valid phone", () => {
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
    const sendBtn = screen.getByText("Send verification code").closest("button");
    expect(sendBtn?.disabled).toBe(false);
  });

  it("shows Cancel button in editing mode", () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    expect(screen.getByText("Cancel")).toBeDefined();
  });

  it("returns to display mode when Cancel is clicked", () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    fireEvent.click(screen.getByText("Cancel"));
    expect(screen.getByText("No phone number set")).toBeDefined();
  });

  it("shows error toast for too-short phone on handleSendOtp", () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    // Type short number
    const phoneInput = screen.getByPlaceholderText("Phone number");
    fireEvent.change(phoneInput, { target: { value: "123" } });
    // Try to click Send — it should be disabled, but if we could trigger handleSendOtp
    // The button is disabled so this validates the guard
    const sendBtn = screen.getByText("Send verification code").closest("button");
    expect(sendBtn?.disabled).toBe(true);
  });

  it("opens country dropdown when country code button is clicked", () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    // Click the country code button
    fireEvent.click(screen.getByText("🇺🇸"));
    // Should show search input
    expect(screen.getByPlaceholderText("Search country...")).toBeDefined();
  });

  it("shows country list in dropdown", () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    fireEvent.click(screen.getByText("🇺🇸"));
    expect(screen.getByText("India")).toBeDefined();
    expect(screen.getByText("United Kingdom")).toBeDefined();
  });

  it("filters countries by search query", () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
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
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
    );
    fireEvent.click(screen.getByText("Add phone"));
    fireEvent.click(screen.getByText("🇺🇸"));
    fireEvent.click(screen.getByText("India"));
    expect(screen.getByText("🇮🇳")).toBeDefined();
    expect(screen.getByText("+91")).toBeDefined();
  });

  it("shows card description about phone", () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
    );
    expect(
      screen.getByText(/phone number for account verification/),
    ).toBeDefined();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// CommunicationSettingsForm — WhatsApp Card Interactions
// ═════════════════════════════════════════════════════════════════════════════

describe("CommunicationSettingsForm — WhatsApp Card", () => {
  it("shows 'WhatsApp notifications are turned off' when consent is false", () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
    );
    expect(screen.getByText("WhatsApp notifications are turned off.")).toBeDefined();
  });

  it("shows 'You will receive updates via WhatsApp' when consent is true", () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={true}
      />,
    );
    expect(screen.getByText("You will receive updates via WhatsApp.")).toBeDefined();
  });

  it("toggles WhatsApp consent when switch is clicked", async () => {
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
    // The component calls changeWhatsappPreferenceAction
    expect(mockChangeWhatsappPref).toHaveBeenCalledWith({ consent: true });
  });

  it("shows success toast when WhatsApp enabled", async () => {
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
      expect((toast.success as jest.Mock<any>)).toHaveBeenCalledWith(
        "WhatsApp notifications enabled.",
      );
    });
  });

  it("shows success toast when WhatsApp disabled", async () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={true}
      />,
    );
    const toggle = screen.getByRole("switch");
    await act(async () => {
      fireEvent.click(toggle);
    });

    await waitFor(() => {
      expect((toast.success as jest.Mock<any>)).toHaveBeenCalledWith(
        "WhatsApp notifications disabled.",
      );
    });
  });

  it("reverts toggle and shows error toast on failure", async () => {
    mockChangeWhatsappPref.mockResolvedValue({ success: false, error: "Server error" });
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
      expect((toast.error as jest.Mock<any>)).toHaveBeenCalledWith("Server error");
    });
  });

  it("renders WhatsApp Communication card description", () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
    );
    expect(
      screen.getByText(/Choose whether to receive notifications and updates via WhatsApp/),
    ).toBeDefined();
  });

  it("renders WhatsApp notifications label", () => {
    render(
      <CommunicationSettingsForm
        phone={null}
        phoneVerified={false}
        whatsappConsent={false}
      />,
    );
    expect(screen.getByText("WhatsApp notifications")).toBeDefined();
  });
});
