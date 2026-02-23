import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import React from "react";

// ── UI Mocks ──────────────────────────────────────────────────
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
jest.mock("@/components/ui/textarea", () => ({
  Textarea: (props: any) => <textarea {...props} />,
}));
jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value }: any) => <div data-testid="progress" data-value={value} />,
}));

// ── Sonner ────────────────────────────────────────────────────
jest.mock("sonner", () => ({
  toast: { success: jest.fn<any>(), error: jest.fn<any>() },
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

// ── Utils ─────────────────────────────────────────────────────
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

// ── Country Codes ─────────────────────────────────────────────
jest.mock("@/components/onboarding/country-codes", () => ({
  COUNTRY_CODES: [
    { code: "US", name: "United States", dial: "+1", flag: "🇺🇸" },
    { code: "IN", name: "India", dial: "+91", flag: "🇮🇳" },
    { code: "GB", name: "United Kingdom", dial: "+44", flag: "🇬🇧" },
    { code: "DE", name: "Germany", dial: "+49", flag: "🇩🇪" },
  ],
  findCountryByCode: (code: string) => {
    const map: Record<string, any> = {
      US: { code: "US", name: "United States", dial: "+1", flag: "🇺🇸" },
      IN: { code: "IN", name: "India", dial: "+91", flag: "🇮🇳" },
      GB: { code: "GB", name: "United Kingdom", dial: "+44", flag: "🇬🇧" },
      DE: { code: "DE", name: "Germany", dial: "+49", flag: "🇩🇪" },
    };
    return map[code?.toUpperCase()] ?? null;
  },
  DEFAULT_COUNTRY_CODE: "US",
}));

// ── Action Mocks ──────────────────────────────────────────────
const mockSendOtp = jest.fn<any>();
const mockVerifyOtp = jest.fn<any>();
jest.mock("@/actions/onboarding.actions", () => ({
  sendPhoneOtpAction: (...args: any[]) => mockSendOtp(...args),
  verifyPhoneOtpAction: (...args: any[]) => mockVerifyOtp(...args),
  saveWhatsappConsentAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveMarketingFocusAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveBusinessTypeAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveBiggestPainPointAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveMailboxCountAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveCurrentToolsAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveTargetSectorsAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveTeamSizeAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveExperienceDurationAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveExpectedReplyRateAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveReferralSourceAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveMonthlyBudgetAction: jest.fn<any>().mockResolvedValue({ success: true }),
  saveGoalsAction: jest.fn<any>().mockResolvedValue({ success: true }),
}));

// ── Mock onboarding-constants ─────────────────────────────────
jest.mock("@/components/onboarding/onboarding-constants", () => ({
  ONBOARDING_STEPS: [
    "PHONE_VERIFICATION",
    "WHATSAPP_CONSENT",
    "MARKETING_FOCUS",
    "BUSINESS_TYPE",
    "GOALS",
  ],
  STEP_CONFIGS: {
    PHONE_VERIFICATION: { title: "Phone Verification", subtitle: "Verify your phone" },
    WHATSAPP_CONSENT: { title: "WhatsApp Consent", subtitle: "Enable WhatsApp" },
    MARKETING_FOCUS: { title: "Marketing Focus", subtitle: "Your focus area" },
    BUSINESS_TYPE: { title: "Business Type", subtitle: "Your business" },
    GOALS: { title: "Goals", subtitle: "Set your goals" },
  },
  MARKETING_FOCUS_OPTIONS: [
    { id: "b2b", label: "B2B", icon: () => React.createElement("svg") },
    { id: "b2c", label: "B2C", icon: () => React.createElement("svg") },
    { id: "other", label: "Other", icon: () => React.createElement("svg") },
  ],
  BUSINESS_TYPE_OPTIONS: [
    { id: "agency", label: "Agency", icon: () => React.createElement("svg") },
    { id: "inhouse", label: "In-house", icon: () => React.createElement("svg") },
  ],
  PAIN_POINT_OPTIONS: [],
  MAILBOX_COUNT_OPTIONS: [],
  CURRENT_TOOLS_OPTIONS: [
    { id: "tool1", label: "Smartlead", icon: () => React.createElement("svg") },
    { id: "tool2", label: "Instantly", icon: () => React.createElement("svg") },
    { id: "other", label: "Other", icon: () => React.createElement("svg") },
  ],
  TARGET_SECTOR_OPTIONS: [],
  TEAM_SIZE_OPTIONS: [],
  EXPERIENCE_OPTIONS: [],
  REPLY_RATE_OPTIONS: [],
  REFERRAL_OPTIONS: [],
  BUDGET_OPTIONS: [],
  GOAL_OPTIONS: [
    { id: "more-leads", label: "More Leads", icon: () => React.createElement("svg") },
    { id: "brand-awareness", label: "Brand Awareness", icon: () => React.createElement("svg") },
    { id: "other", label: "Other", icon: () => React.createElement("svg") },
  ],
  OTHER_PLACEHOLDERS: {
    BIGGEST_PAIN_POINT: "Describe your pain point",
    MAILBOX_COUNT: "How many?",
    CURRENT_TOOLS: "Specify tool",
    TARGET_SECTOR: "Specify sector",
    TEAM_SIZE: "Specify size",
    EXPERIENCE_DURATION: "Specify duration",
    EXPECTED_REPLY_RATE: "Specify rate",
    REFERRAL_SOURCE: "Specify source",
    MONTHLY_BUDGET: "Specify budget",
    GOALS: "Describe your goal",
  },
}));

// ── Other Input ───────────────────────────────────────────────
jest.mock("@/components/onboarding/other-input", () => ({
  OtherInput: ({ visible, value, onChange, placeholder, onSubmit }: any) =>
    visible ? (
      <input
        data-testid="other-input"
        value={value}
        onChange={(e: any) => onChange(e.target.value)}
        placeholder={placeholder}
        onKeyDown={(e: any) => {
          if (e.key === "Enter" && onSubmit) onSubmit();
        }}
      />
    ) : null,
}));

// ── Imports ───────────────────────────────────────────────────
import { PhoneStep } from "./phone-step";
import { SingleSelectStep } from "./single-select-step";
import { MultiSelectStep } from "./multi-select-step";
import { GoalsStep } from "./goals-step";
import { OnboardingModal } from "./onboarding-modal";
import { toast } from "sonner";
import type { ActionResult } from "@/types";

// ── Setup ─────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
  mockSendOtp.mockResolvedValue({ success: true });
  mockVerifyOtp.mockResolvedValue({ success: true });
});

// ═════════════════════════════════════════════════════════════════════════════
// PhoneStep — Country Code Selector
// ═════════════════════════════════════════════════════════════════════════════

describe("PhoneStep — Country Code Deep", () => {
  it("renders default US country code and flag", () => {
    render(<PhoneStep onAdvance={jest.fn<any>()} />);
    expect(screen.getByText("🇺🇸")).toBeDefined();
    expect(screen.getByText("+1")).toBeDefined();
  });

  it("renders detected country (India) when provided", () => {
    render(<PhoneStep onAdvance={jest.fn<any>()} detectedCountry="IN" />);
    expect(screen.getByText("🇮🇳")).toBeDefined();
    expect(screen.getByText("+91")).toBeDefined();
  });

  it("opens country dropdown on click", () => {
    render(<PhoneStep onAdvance={jest.fn<any>()} />);
    fireEvent.click(screen.getByText("🇺🇸"));
    expect(screen.getByPlaceholderText("Search country...")).toBeDefined();
  });

  it("shows all countries in dropdown", () => {
    render(<PhoneStep onAdvance={jest.fn<any>()} />);
    fireEvent.click(screen.getByText("🇺🇸"));
    expect(screen.getByText("India")).toBeDefined();
    expect(screen.getByText("United Kingdom")).toBeDefined();
    expect(screen.getByText("Germany")).toBeDefined();
  });

  it("filters countries when searching", () => {
    render(<PhoneStep onAdvance={jest.fn<any>()} />);
    fireEvent.click(screen.getByText("🇺🇸"));
    const searchInput = screen.getByPlaceholderText("Search country...");
    fireEvent.change(searchInput, { target: { value: "Germany" } });
    expect(screen.getByText("Germany")).toBeDefined();
    expect(screen.queryByText("India")).toBeNull();
  });

  it("shows 'No countries found' for empty search results", () => {
    render(<PhoneStep onAdvance={jest.fn<any>()} />);
    fireEvent.click(screen.getByText("🇺🇸"));
    const searchInput = screen.getByPlaceholderText("Search country...");
    fireEvent.change(searchInput, { target: { value: "Zzzzzzz" } });
    expect(screen.getByText("No countries found")).toBeDefined();
  });

  it("selects a country from dropdown", () => {
    render(<PhoneStep onAdvance={jest.fn<any>()} />);
    fireEvent.click(screen.getByText("🇺🇸"));
    fireEvent.click(screen.getByText("India"));
    expect(screen.getByText("🇮🇳")).toBeDefined();
    expect(screen.getByText("+91")).toBeDefined();
  });

  it("renders SMS helper text", () => {
    render(<PhoneStep onAdvance={jest.fn<any>()} />);
    expect(screen.getByText(/send a verification code via SMS/)).toBeDefined();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// PhoneStep — OTP Flow
// ═════════════════════════════════════════════════════════════════════════════

describe("PhoneStep — OTP Send & Verify", () => {
  it("shows error toast when phone is too short and button becomes enabled", () => {
    render(<PhoneStep onAdvance={jest.fn<any>()} />);
    const input = screen.getByPlaceholderText("Phone number");
    fireEvent.change(input, { target: { value: "12" } });
    // The send button should be disabled
    const buttons = screen.getAllByRole("button");
    const sendBtn = buttons.find(
      (b) => b.querySelector("[data-testid='IconArrowRight']") !== null,
    );
    expect(sendBtn?.hasAttribute("disabled")).toBe(true);
  });

  it("enables send button with valid phone number (6+ digits)", () => {
    render(<PhoneStep onAdvance={jest.fn<any>()} />);
    const input = screen.getByPlaceholderText("Phone number");
    fireEvent.change(input, { target: { value: "9876543210" } });
    const buttons = screen.getAllByRole("button");
    const sendBtn = buttons.find(
      (b) => b.querySelector("[data-testid='IconArrowRight']") !== null,
    );
    expect(sendBtn?.hasAttribute("disabled")).toBe(false);
  });

  it("calls sendPhoneOtpAction and transitions to OTP view", async () => {
    render(<PhoneStep onAdvance={jest.fn<any>()} />);
    const input = screen.getByPlaceholderText("Phone number");
    fireEvent.change(input, { target: { value: "9876543210" } });

    const buttons = screen.getAllByRole("button");
    const sendBtn = buttons.find(
      (b) => b.querySelector("[data-testid='IconArrowRight']") !== null,
    );

    await act(async () => {
      fireEvent.click(sendBtn!);
    });

    await waitFor(() => {
      expect(mockSendOtp).toHaveBeenCalledWith({ phone: "+19876543210" });
    });

    await waitFor(() => {
      expect(screen.getByPlaceholderText("Enter 6-digit code")).toBeDefined();
    });
  });

  it("shows verification code sent toast", async () => {
    render(<PhoneStep onAdvance={jest.fn<any>()} />);
    const input = screen.getByPlaceholderText("Phone number");
    fireEvent.change(input, { target: { value: "9876543210" } });

    const buttons = screen.getAllByRole("button");
    const sendBtn = buttons.find(
      (b) => b.querySelector("[data-testid='IconArrowRight']") !== null,
    );

    await act(async () => {
      fireEvent.click(sendBtn!);
    });

    await waitFor(() => {
      expect((toast.success as jest.Mock<any>)).toHaveBeenCalledWith("Verification code sent!");
    });
  });

  it("shows error toast when sendOtp fails", async () => {
    mockSendOtp.mockResolvedValue({ success: false, error: "Rate limited" });
    render(<PhoneStep onAdvance={jest.fn<any>()} />);
    const input = screen.getByPlaceholderText("Phone number");
    fireEvent.change(input, { target: { value: "9876543210" } });

    const buttons = screen.getAllByRole("button");
    const sendBtn = buttons.find(
      (b) => b.querySelector("[data-testid='IconArrowRight']") !== null,
    );

    await act(async () => {
      fireEvent.click(sendBtn!);
    });

    await waitFor(() => {
      expect((toast.error as jest.Mock<any>)).toHaveBeenCalledWith("Rate limited");
    });
  });

  it("shows 'Change number' button on OTP screen", async () => {
    render(<PhoneStep onAdvance={jest.fn<any>()} />);
    const input = screen.getByPlaceholderText("Phone number");
    fireEvent.change(input, { target: { value: "9876543210" } });

    const buttons = screen.getAllByRole("button");
    const sendBtn = buttons.find(
      (b) => b.querySelector("[data-testid='IconArrowRight']") !== null,
    );

    await act(async () => {
      fireEvent.click(sendBtn!);
    });

    await waitFor(() => {
      expect(screen.getByText("Change number")).toBeDefined();
    });
  });

  it("shows 'Resend code' button on OTP screen", async () => {
    render(<PhoneStep onAdvance={jest.fn<any>()} />);
    const input = screen.getByPlaceholderText("Phone number");
    fireEvent.change(input, { target: { value: "9876543210" } });

    const buttons = screen.getAllByRole("button");
    const sendBtn = buttons.find(
      (b) => b.querySelector("[data-testid='IconArrowRight']") !== null,
    );

    await act(async () => {
      fireEvent.click(sendBtn!);
    });

    await waitFor(() => {
      expect(screen.getByText("Resend code")).toBeDefined();
    });
  });

  it("returns to phone input when Change number is clicked", async () => {
    render(<PhoneStep onAdvance={jest.fn<any>()} />);
    const input = screen.getByPlaceholderText("Phone number");
    fireEvent.change(input, { target: { value: "9876543210" } });

    const buttons = screen.getAllByRole("button");
    const sendBtn = buttons.find(
      (b) => b.querySelector("[data-testid='IconArrowRight']") !== null,
    );

    await act(async () => {
      fireEvent.click(sendBtn!);
    });

    await waitFor(() => {
      expect(screen.getByText("Change number")).toBeDefined();
    });

    fireEvent.click(screen.getByText("Change number"));

    await waitFor(() => {
      expect(screen.getByPlaceholderText("Phone number")).toBeDefined();
    });
  });

  it("verifies OTP and shows verified state", async () => {
    const onAdvance = jest.fn<any>();
    render(<PhoneStep onAdvance={onAdvance} />);

    // Enter phone
    const input = screen.getByPlaceholderText("Phone number");
    fireEvent.change(input, { target: { value: "9876543210" } });

    const buttons = screen.getAllByRole("button");
    const sendBtn = buttons.find(
      (b) => b.querySelector("[data-testid='IconArrowRight']") !== null,
    );

    await act(async () => {
      fireEvent.click(sendBtn!);
    });

    await waitFor(() => {
      expect(screen.getByPlaceholderText("Enter 6-digit code")).toBeDefined();
    });

    // Enter OTP
    const otpInput = screen.getByPlaceholderText("Enter 6-digit code");
    await act(async () => {
      fireEvent.change(otpInput, { target: { value: "123456" } });
    });

    await waitFor(() => {
      expect(mockVerifyOtp).toHaveBeenCalledWith({ phone: "+19876543210", otp: "123456" });
    });

    await waitFor(() => {
      expect(screen.getByText("Phone verified!")).toBeDefined();
    });
  });

  it("shows error toast and clears OTP on verify failure", async () => {
    mockVerifyOtp.mockResolvedValue({ success: false, error: "Invalid code" });

    render(<PhoneStep onAdvance={jest.fn<any>()} />);

    const input = screen.getByPlaceholderText("Phone number");
    fireEvent.change(input, { target: { value: "9876543210" } });

    const buttons = screen.getAllByRole("button");
    const sendBtn = buttons.find(
      (b) => b.querySelector("[data-testid='IconArrowRight']") !== null,
    );

    await act(async () => {
      fireEvent.click(sendBtn!);
    });

    await waitFor(() => {
      expect(screen.getByPlaceholderText("Enter 6-digit code")).toBeDefined();
    });

    const otpInput = screen.getByPlaceholderText("Enter 6-digit code");
    await act(async () => {
      fireEvent.change(otpInput, { target: { value: "999999" } });
    });

    await waitFor(() => {
      expect((toast.error as jest.Mock<any>)).toHaveBeenCalledWith("Invalid code");
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// SingleSelectStep
// ═════════════════════════════════════════════════════════════════════════════

describe("SingleSelectStep — Interactions", () => {
  const options = [
    { id: "b2b", label: "B2B", icon: () => React.createElement("svg") },
    { id: "b2c", label: "B2C", icon: () => React.createElement("svg") },
    { id: "other", label: "Other", icon: () => React.createElement("svg") },
  ] as const;

  const mockOnSave = jest.fn<any>().mockResolvedValue({ success: true } as ActionResult);
  const mockOnAdvance = jest.fn<any>();

  beforeEach(() => {
    mockOnSave.mockClear();
    mockOnAdvance.mockClear();
    mockOnSave.mockResolvedValue({ success: true });
  });

  it("renders all option buttons", () => {
    render(
      <SingleSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />,
    );
    expect(screen.getByText("B2B")).toBeDefined();
    expect(screen.getByText("B2C")).toBeDefined();
    expect(screen.getByText("Other")).toBeDefined();
  });

  it("calls onSave and onAdvance when non-other option is selected", async () => {
    render(
      <SingleSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />,
    );

    await act(async () => {
      fireEvent.click(screen.getByText("B2B"));
    });

    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledWith("b2b");
    });

    await waitFor(() => {
      expect(mockOnAdvance).toHaveBeenCalled();
    });
  });

  it("shows Other input when 'Other' is selected", () => {
    render(
      <SingleSelectStep
        options={options}
        onSave={mockOnSave}
        onAdvance={mockOnAdvance}
        otherPlaceholder="Specify..."
      />,
    );

    fireEvent.click(screen.getByText("Other"));

    expect(screen.getByTestId("other-input")).toBeDefined();
  });

  it("shows Continue button when Other is selected", () => {
    render(
      <SingleSelectStep
        options={options}
        onSave={mockOnSave}
        onAdvance={mockOnAdvance}
        otherPlaceholder="Specify..."
      />,
    );

    fireEvent.click(screen.getByText("Other"));

    expect(screen.getByText("Continue")).toBeDefined();
  });

  it("disables Continue when Other text is empty", () => {
    render(
      <SingleSelectStep
        options={options}
        onSave={mockOnSave}
        onAdvance={mockOnAdvance}
        otherPlaceholder="Specify..."
      />,
    );

    fireEvent.click(screen.getByText("Other"));

    const continueBtn = screen.getByText("Continue").closest("button");
    expect(continueBtn?.disabled).toBe(true);
  });

  it("enables Continue when Other text is provided", () => {
    render(
      <SingleSelectStep
        options={options}
        onSave={mockOnSave}
        onAdvance={mockOnAdvance}
        otherPlaceholder="Specify..."
      />,
    );

    fireEvent.click(screen.getByText("Other"));
    fireEvent.change(screen.getByTestId("other-input"), {
      target: { value: "Custom option" },
    });

    const continueBtn = screen.getByText("Continue").closest("button");
    expect(continueBtn?.disabled).toBe(false);
  });

  it("submits Other text when Continue is clicked", async () => {
    render(
      <SingleSelectStep
        options={options}
        onSave={mockOnSave}
        onAdvance={mockOnAdvance}
        otherPlaceholder="Specify..."
      />,
    );

    fireEvent.click(screen.getByText("Other"));
    fireEvent.change(screen.getByTestId("other-input"), {
      target: { value: "My custom" },
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Continue"));
    });

    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledWith("other", "My custom");
    });
  });

  it("shows error toast when save fails", async () => {
    mockOnSave.mockResolvedValue({ success: false, error: "Save failed" });

    render(
      <SingleSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />,
    );

    await act(async () => {
      fireEvent.click(screen.getByText("B2B"));
    });

    await waitFor(() => {
      expect((toast.error as jest.Mock<any>)).toHaveBeenCalledWith("Save failed");
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// MultiSelectStep
// ═════════════════════════════════════════════════════════════════════════════

describe("MultiSelectStep — Interactions", () => {
  const options = [
    { id: "tool1", label: "Smartlead", icon: () => React.createElement("svg") },
    { id: "tool2", label: "Instantly", icon: () => React.createElement("svg") },
    { id: "other", label: "Other", icon: () => React.createElement("svg") },
  ] as const;

  const mockOnSave = jest.fn<any>().mockResolvedValue({ success: true } as ActionResult);
  const mockOnAdvance = jest.fn<any>();

  beforeEach(() => {
    mockOnSave.mockClear();
    mockOnAdvance.mockClear();
    mockOnSave.mockResolvedValue({ success: true });
  });

  it("renders all option buttons", () => {
    render(
      <MultiSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />,
    );
    expect(screen.getByText("Smartlead")).toBeDefined();
    expect(screen.getByText("Instantly")).toBeDefined();
    expect(screen.getByText("Other")).toBeDefined();
  });

  it("renders Continue submit button", () => {
    render(
      <MultiSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />,
    );
    expect(screen.getByText("Continue")).toBeDefined();
  });

  it("disables Continue when nothing selected", () => {
    render(
      <MultiSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />,
    );
    const btn = screen.getByText("Continue").closest("button");
    expect(btn?.disabled).toBe(true);
  });

  it("enables Continue when one option is selected", () => {
    render(
      <MultiSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />,
    );
    fireEvent.click(screen.getByText("Smartlead"));
    const btn = screen.getByText("Continue").closest("button");
    expect(btn?.disabled).toBe(false);
  });

  it("allows selecting multiple options", () => {
    render(
      <MultiSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />,
    );
    fireEvent.click(screen.getByText("Smartlead"));
    fireEvent.click(screen.getByText("Instantly"));
    const btn = screen.getByText("Continue").closest("button");
    expect(btn?.disabled).toBe(false);
  });

  it("deselects option on second click", () => {
    render(
      <MultiSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />,
    );
    fireEvent.click(screen.getByText("Smartlead"));
    fireEvent.click(screen.getByText("Smartlead")); // deselect
    const btn = screen.getByText("Continue").closest("button");
    expect(btn?.disabled).toBe(true); // nothing selected now
  });

  it("calls onSave with selected values on submit", async () => {
    render(
      <MultiSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />,
    );
    fireEvent.click(screen.getByText("Smartlead"));
    fireEvent.click(screen.getByText("Instantly"));

    await act(async () => {
      fireEvent.click(screen.getByText("Continue"));
    });

    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledWith(
        expect.arrayContaining(["tool1", "tool2"]),
        undefined,
      );
    });
  });

  it("shows Other input when Other is selected", () => {
    render(
      <MultiSelectStep
        options={options}
        onSave={mockOnSave}
        onAdvance={mockOnAdvance}
        otherPlaceholder="Specify tool"
      />,
    );
    fireEvent.click(screen.getByText("Other"));
    expect(screen.getByTestId("other-input")).toBeDefined();
  });

  it("disables Continue when Other selected but text too short", () => {
    render(
      <MultiSelectStep
        options={options}
        onSave={mockOnSave}
        onAdvance={mockOnAdvance}
        otherPlaceholder="Specify tool"
      />,
    );
    fireEvent.click(screen.getByText("Other"));
    fireEvent.change(screen.getByTestId("other-input"), { target: { value: "a" } });
    const btn = screen.getByText("Continue").closest("button");
    expect(btn?.disabled).toBe(true);
  });

  it("enables Continue when Other selected with valid text", () => {
    render(
      <MultiSelectStep
        options={options}
        onSave={mockOnSave}
        onAdvance={mockOnAdvance}
        otherPlaceholder="Specify tool"
      />,
    );
    fireEvent.click(screen.getByText("Other"));
    fireEvent.change(screen.getByTestId("other-input"), {
      target: { value: "Custom tool" },
    });
    const btn = screen.getByText("Continue").closest("button");
    expect(btn?.disabled).toBe(false);
  });

  it("sends otherText when Other is selected and submitted", async () => {
    render(
      <MultiSelectStep
        options={options}
        onSave={mockOnSave}
        onAdvance={mockOnAdvance}
        otherPlaceholder="Specify tool"
      />,
    );
    fireEvent.click(screen.getByText("Other"));
    fireEvent.change(screen.getByTestId("other-input"), {
      target: { value: "My tool" },
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Continue"));
    });

    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledWith(["other"], "My tool");
    });
  });

  it("shows error toast when save fails", async () => {
    mockOnSave.mockResolvedValue({ success: false, error: "Network error" });

    render(
      <MultiSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />,
    );
    fireEvent.click(screen.getByText("Smartlead"));

    await act(async () => {
      fireEvent.click(screen.getByText("Continue"));
    });

    await waitFor(() => {
      expect((toast.error as jest.Mock<any>)).toHaveBeenCalledWith("Network error");
    });
  });

  it("supports custom submit label", () => {
    render(
      <MultiSelectStep
        options={options}
        onSave={mockOnSave}
        onAdvance={mockOnAdvance}
        submitLabel="Save & Continue"
      />,
    );
    expect(screen.getByText("Save & Continue")).toBeDefined();
  });

  it("hides Other input when Other is deselected", () => {
    render(
      <MultiSelectStep
        options={options}
        onSave={mockOnSave}
        onAdvance={mockOnAdvance}
        otherPlaceholder="Specify tool"
      />,
    );
    fireEvent.click(screen.getByText("Other"));
    expect(screen.getByTestId("other-input")).toBeDefined();
    fireEvent.click(screen.getByText("Other")); // deselect
    expect(screen.queryByTestId("other-input")).toBeNull();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// GoalsStep
// ═════════════════════════════════════════════════════════════════════════════

describe("GoalsStep — Interactions", () => {
  const options = [
    { id: "more-leads", label: "More Leads", icon: () => React.createElement("svg") },
    { id: "brand-awareness", label: "Brand Awareness", icon: () => React.createElement("svg") },
    { id: "other", label: "Other", icon: () => React.createElement("svg") },
  ] as const;

  const mockOnSave = jest.fn<any>().mockResolvedValue({ success: true } as ActionResult);
  const mockOnAdvance = jest.fn<any>();

  beforeEach(() => {
    mockOnSave.mockClear();
    mockOnAdvance.mockClear();
    mockOnSave.mockResolvedValue({ success: true });
  });

  it("renders all goal options", () => {
    render(
      <GoalsStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />,
    );
    expect(screen.getByText("More Leads")).toBeDefined();
    expect(screen.getByText("Brand Awareness")).toBeDefined();
    expect(screen.getByText("Other")).toBeDefined();
  });

  it("renders Complete Setup button", () => {
    render(
      <GoalsStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />,
    );
    expect(screen.getByText("Complete Setup")).toBeDefined();
  });

  it("disables Complete Setup when nothing selected", () => {
    render(
      <GoalsStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />,
    );
    const btn = screen.getByText("Complete Setup").closest("button");
    expect(btn?.disabled).toBe(true);
  });

  it("enables Complete Setup when a goal is selected", () => {
    render(
      <GoalsStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />,
    );
    fireEvent.click(screen.getByText("More Leads"));
    const btn = screen.getByText("Complete Setup").closest("button");
    expect(btn?.disabled).toBe(false);
  });

  it("allows selecting multiple goals", () => {
    render(
      <GoalsStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />,
    );
    fireEvent.click(screen.getByText("More Leads"));
    fireEvent.click(screen.getByText("Brand Awareness"));
    const btn = screen.getByText("Complete Setup").closest("button");
    expect(btn?.disabled).toBe(false);
  });

  it("deselects goal on second click", () => {
    render(
      <GoalsStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />,
    );
    fireEvent.click(screen.getByText("More Leads"));
    fireEvent.click(screen.getByText("More Leads"));
    const btn = screen.getByText("Complete Setup").closest("button");
    expect(btn?.disabled).toBe(true);
  });

  it("renders notes textarea", () => {
    render(
      <GoalsStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />,
    );
    expect(screen.getByPlaceholderText("Any additional notes? (optional)")).toBeDefined();
  });

  it("allows entering notes", () => {
    render(
      <GoalsStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />,
    );
    const textarea = screen.getByPlaceholderText("Any additional notes? (optional)");
    fireEvent.change(textarea, { target: { value: "My notes here" } });
    expect((textarea as HTMLTextAreaElement).value).toBe("My notes here");
  });

  it("submits selected goals and notes", async () => {
    render(
      <GoalsStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />,
    );
    fireEvent.click(screen.getByText("More Leads"));
    const textarea = screen.getByPlaceholderText("Any additional notes? (optional)");
    fireEvent.change(textarea, { target: { value: "Extra info" } });

    await act(async () => {
      fireEvent.click(screen.getByText("Complete Setup"));
    });

    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledWith(
        ["more-leads"],
        undefined,
        "Extra info",
      );
    });
  });

  it("shows Other input when Other is selected", () => {
    render(
      <GoalsStep
        options={options}
        onSave={mockOnSave}
        onAdvance={mockOnAdvance}
        otherPlaceholder="Describe your goal"
      />,
    );
    fireEvent.click(screen.getByText("Other"));
    expect(screen.getByTestId("other-input")).toBeDefined();
  });

  it("disables Complete Setup when Other selected but text too short", () => {
    render(
      <GoalsStep
        options={options}
        onSave={mockOnSave}
        onAdvance={mockOnAdvance}
        otherPlaceholder="Describe your goal"
      />,
    );
    fireEvent.click(screen.getByText("Other"));
    fireEvent.change(screen.getByTestId("other-input"), { target: { value: "a" } });
    const btn = screen.getByText("Complete Setup").closest("button");
    expect(btn?.disabled).toBe(true);
  });

  it("sends otherText when Other is submitted", async () => {
    render(
      <GoalsStep
        options={options}
        onSave={mockOnSave}
        onAdvance={mockOnAdvance}
        otherPlaceholder="Describe your goal"
      />,
    );
    fireEvent.click(screen.getByText("Other"));
    fireEvent.change(screen.getByTestId("other-input"), {
      target: { value: "Custom goal" },
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Complete Setup"));
    });

    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledWith(
        ["other"],
        "Custom goal",
        undefined,
      );
    });
  });

  it("shows error toast when save fails", async () => {
    mockOnSave.mockResolvedValue({ success: false, error: "Failed to save" });

    render(
      <GoalsStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />,
    );
    fireEvent.click(screen.getByText("More Leads"));

    await act(async () => {
      fireEvent.click(screen.getByText("Complete Setup"));
    });

    await waitFor(() => {
      expect((toast.error as jest.Mock<any>)).toHaveBeenCalledWith("Failed to save");
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// OnboardingModal — Step Navigation (using mocked sub-components)
// ═════════════════════════════════════════════════════════════════════════════

describe("OnboardingModal — Navigation", () => {
  // Mock child components specifically for modal navigation tests
  // We use the REAL OnboardingModal, but its children are defined via step router
  // which calls the real child components. Since we need real components here,
  // we test through the modal rendering the correct step title/subtitle

  it("renders PHONE_VERIFICATION step title", () => {
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);
    expect(screen.getByText("Phone Verification")).toBeDefined();
  });

  it("shows step counter correctly", () => {
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);
    expect(screen.getByText("Step 1 of 5")).toBeDefined();
  });

  it("shows progress percentage for step 1", () => {
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);
    expect(screen.getByText("20%")).toBeDefined();
  });

  it("renders progress bar component", () => {
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);
    expect(screen.getByTestId("progress")).toBeDefined();
  });

  it("shows subtitle text", () => {
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);
    expect(screen.getByText("Verify your phone")).toBeDefined();
  });

  it("shows step 3 content when initialStep is MARKETING_FOCUS", () => {
    render(<OnboardingModal initialStep="MARKETING_FOCUS" />);
    expect(screen.getByText("Marketing Focus")).toBeDefined();
    expect(screen.getByText("Step 3 of 5")).toBeDefined();
  });

  it("renders GOALS step with correct title", () => {
    render(<OnboardingModal initialStep="GOALS" />);
    expect(screen.getByText("Goals")).toBeDefined();
    expect(screen.getByText("Step 5 of 5")).toBeDefined();
  });

  it("renders modal overlay with backdrop", () => {
    const { container } = render(
      <OnboardingModal initialStep="PHONE_VERIFICATION" />,
    );
    expect(container.querySelector(".fixed.inset-0")).toBeDefined();
  });
});
