import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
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
  ],
  findCountryByCode: (code: string) => {
    const map: Record<string, any> = {
      US: { code: "US", name: "United States", dial: "+1", flag: "🇺🇸" },
      IN: { code: "IN", name: "India", dial: "+91", flag: "🇮🇳" },
      GB: { code: "GB", name: "United Kingdom", dial: "+44", flag: "🇬🇧" },
    };
    return map[code?.toUpperCase()] ?? undefined;
  },
  DEFAULT_COUNTRY_CODE: "US",
}));

// ── Onboarding Constants ──────────────────────────────────────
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
    MARKETING_FOCUS: { title: "Marketing Focus", subtitle: "Your focus" },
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
    { id: "saas", label: "SaaS", icon: () => React.createElement("svg") },
    { id: "other", label: "Other", icon: () => React.createElement("svg") },
  ],
  PAIN_POINT_OPTIONS: [],
  MAILBOX_COUNT_OPTIONS: [],
  CURRENT_TOOLS_OPTIONS: [],
  TARGET_SECTOR_OPTIONS: [],
  TEAM_SIZE_OPTIONS: [],
  EXPERIENCE_OPTIONS: [],
  REPLY_RATE_OPTIONS: [],
  REFERRAL_OPTIONS: [],
  BUDGET_OPTIONS: [],
  GOAL_OPTIONS: [
    { id: "g1", label: "More Leads", icon: () => React.createElement("svg") },
    { id: "g2", label: "Brand Awareness", icon: () => React.createElement("svg") },
    { id: "other", label: "Other", icon: () => React.createElement("svg") },
  ],
  OTHER_PLACEHOLDERS: {
    BIGGEST_PAIN_POINT: "",
    MAILBOX_COUNT: "",
    CURRENT_TOOLS: "",
    TARGET_SECTOR: "",
    TEAM_SIZE: "",
    EXPERIENCE_DURATION: "",
    EXPECTED_REPLY_RATE: "",
    REFERRAL_SOURCE: "",
    MONTHLY_BUDGET: "",
    GOALS: "Describe your goal",
  },
}));

// ── Other Input ───────────────────────────────────────────────
jest.mock("@/components/onboarding/other-input", () => ({
  OtherInput: ({ visible, value, onChange, placeholder, onSubmit }: any) =>
    visible ? (
      <div data-testid="other-input-container">
        <input
          data-testid="other-input"
          value={value}
          onChange={(e: any) => onChange(e.target.value)}
          placeholder={placeholder}
        />
        <button data-testid="other-submit" onClick={onSubmit}>Submit Other</button>
      </div>
    ) : null,
}));

// ── Action Mocks ──────────────────────────────────────────────
const mockSendOtp = jest.fn<any>();
const mockVerifyOtp = jest.fn<any>();
const mockSaveGeoData = jest.fn<any>();
const mockSaveWhatsappConsent = jest.fn<any>();
const mockSaveMarketingFocus = jest.fn<any>().mockResolvedValue({ success: true });
const mockSaveBusinessType = jest.fn<any>().mockResolvedValue({ success: true });

jest.mock("@/actions/onboarding.actions", () => ({
  sendPhoneOtpAction: (...args: any[]) => mockSendOtp(...args),
  verifyPhoneOtpAction: (...args: any[]) => mockVerifyOtp(...args),
  saveGeoDataAction: (...args: any[]) => mockSaveGeoData(...args),
  saveWhatsappConsentAction: (...args: any[]) => mockSaveWhatsappConsent(...args),
  saveMarketingFocusAction: (...args: any[]) => mockSaveMarketingFocus(...args),
  saveBusinessTypeAction: (...args: any[]) => mockSaveBusinessType(...args),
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

// ── OnboardingBanner mock ─────────────────────────────────────
jest.mock("@/components/onboarding/onboarding-banner", () => ({
  OnboardingBanner: ({ currentStep, onContinue }: any) => (
    <div data-testid="onboarding-banner">
      <span>{currentStep}</span>
      <button onClick={onContinue}>Continue Setup</button>
    </div>
  ),
}));

// ── WhatsappConsentStep mock ──────────────────────────────────
jest.mock("@/components/onboarding/whatsapp-consent-step", () => ({
  WhatsappConsentStep: ({ onAdvance }: any) => (
    <div data-testid="whatsapp-step">
      <button onClick={onAdvance}>Accept WhatsApp</button>
    </div>
  ),
}));

// ── Imports ───────────────────────────────────────────────────
import { OnboardingWrapper } from "./onboarding-wrapper";
import { PhoneStep } from "./phone-step";
import { GoalsStep } from "./goals-step";
import { SingleSelectStep } from "./single-select-step";
import { MultiSelectStep } from "./multi-select-step";
import { OnboardingModal } from "./onboarding-modal";
import { toast } from "sonner";
import type { ActionResult } from "@/types";

// ── Global fetch backup ───────────────────────────────────────
const originalFetch = global.fetch;

beforeEach(() => {
  jest.clearAllMocks();
  mockSendOtp.mockResolvedValue({ success: true });
  mockVerifyOtp.mockResolvedValue({ success: true });
  mockSaveGeoData.mockResolvedValue({ success: true });
  mockSaveWhatsappConsent.mockResolvedValue({ success: true });
  mockSaveMarketingFocus.mockResolvedValue({ success: true });
  mockSaveBusinessType.mockResolvedValue({ success: true });
});

afterEach(() => {
  global.fetch = originalFetch;
});

// ===========================================================================
// 1. OnboardingWrapper — fetch catch → country=null → "IN" fallback (L22, L27)
// ===========================================================================

describe("OnboardingWrapper — geo fetch failures", () => {
  it("handles fetch rejection gracefully — country becomes null (L22)", async () => {
    const mockFetch = jest.fn<any>().mockRejectedValue(new Error("Network error"));
    global.fetch = mockFetch;

    await act(async () => {
      render(<OnboardingWrapper onboardingStep="PHONE_VERIFICATION" />);
    });

    // Should not crash — the .catch() silently handles it
    expect(screen.getByTestId("onboarding-banner")).toBeTruthy();
    // saveGeoData should NOT be called since fetch threw
    expect(mockSaveGeoData).not.toHaveBeenCalled();
  });

  it("handles fetch returning empty country data (L27 ?? 'IN' in wrapper)", async () => {
    const mockFetch = jest.fn<any>().mockResolvedValue({
      json: () => Promise.resolve({}),
    });
    global.fetch = mockFetch;

    await act(async () => {
      render(<OnboardingWrapper onboardingStep="PHONE_VERIFICATION" />);
    });

    await waitFor(() => {
      // saveGeoData is called with empty-string country since data.country is undefined
      expect(mockSaveGeoData).toHaveBeenCalledWith(
        expect.objectContaining({ country: "" }),
      );
    });
  });

  it("does not run geo detection for COMPLETED step", () => {
    const mockFetch = jest.fn<any>();
    global.fetch = mockFetch;

    render(<OnboardingWrapper onboardingStep="COMPLETED" />);

    expect(mockFetch).not.toHaveBeenCalled();
  });
});

// ===========================================================================
// 2. GoalsStep — handleSubmit → onSave call (L44)
// ===========================================================================

describe("GoalsStep — wave2 coverage", () => {
  const optionsList = [
    { id: "g1", label: "More Leads", icon: () => React.createElement("svg") },
    { id: "g2", label: "Brand", icon: () => React.createElement("svg") },
    { id: "other", label: "Other", icon: () => React.createElement("svg") },
  ];

  it("calls onSave with selected goals on submit (L44)", async () => {
    const onSave = jest.fn<any>().mockResolvedValue({ success: true });
    const onAdvance = jest.fn<any>();

    render(
      <GoalsStep options={optionsList} onSave={onSave} onAdvance={onAdvance} />,
    );

    // Select "More Leads"
    fireEvent.click(screen.getByText("More Leads"));

    // Click "Complete Setup" submit button
    const submitBtn = screen.getByText("Complete Setup");
    await act(async () => {
      fireEvent.click(submitBtn);
    });

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(["g1"], undefined, undefined);
    });
  });

  it("calls onSave with otherText when 'other' is selected", async () => {
    const onSave = jest.fn<any>().mockResolvedValue({ success: true });
    const onAdvance = jest.fn<any>();

    render(
      <GoalsStep
        options={optionsList}
        onSave={onSave}
        onAdvance={onAdvance}
        otherPlaceholder="Type your goal"
      />,
    );

    // Select "Other"
    fireEvent.click(screen.getByText("Other"));

    // The OtherInput should appear
    const otherInput = screen.getByTestId("other-input");
    fireEvent.change(otherInput, { target: { value: "Custom goal text" } });

    const submitBtn = screen.getByText("Complete Setup");
    await act(async () => {
      fireEvent.click(submitBtn);
    });

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        expect.arrayContaining(["other"]),
        "Custom goal text",
        undefined,
      );
    });
  });
});

// ===========================================================================
// 3. PhoneStep — verifyPhoneOtpAction error branch (L105)
// ===========================================================================

describe("PhoneStep — wave2 coverage", () => {
  it("shows error toast when verifyPhoneOtpAction fails (L105)", async () => {
    mockSendOtp.mockResolvedValue({ success: true });
    mockVerifyOtp.mockResolvedValue({ success: false, error: "Invalid code." });

    render(<PhoneStep onAdvance={jest.fn<any>()} detectedCountry="US" />);

    // Enter phone number
    const phoneInput = screen.getByPlaceholderText("Phone number");
    fireEvent.change(phoneInput, { target: { value: "1234567890" } });

    // Click send OTP (the send button renders an icon, find by IconArrowRight)
    const arrowIcon = screen.getByTestId("IconArrowRight");
    const sendBtn = arrowIcon.closest("button")!;
    await act(async () => {
      fireEvent.click(sendBtn);
    });

    await waitFor(() => {
      expect(mockSendOtp).toHaveBeenCalled();
    });

    // Now enter the OTP (6 digits triggers auto-verify)
    const otpInput = await screen.findByPlaceholderText("Enter 6-digit code");
    await act(async () => {
      fireEvent.change(otpInput, { target: { value: "123456" } });
    });

    await waitFor(() => {
      expect(mockVerifyOtp).toHaveBeenCalled();
      expect(toast.error).toHaveBeenCalledWith("Invalid code.");
    });
  });

  it("shows fallback error when verifyPhoneOtpAction returns no error string", async () => {
    mockSendOtp.mockResolvedValue({ success: true });
    mockVerifyOtp.mockResolvedValue({ success: false });

    render(<PhoneStep onAdvance={jest.fn<any>()} detectedCountry="US" />);

    const phoneInput = screen.getByPlaceholderText("Phone number");
    fireEvent.change(phoneInput, { target: { value: "9876543210" } });

    const arrowIcon = screen.getByTestId("IconArrowRight");
    const sendBtn = arrowIcon.closest("button")!;
    await act(async () => {
      fireEvent.click(sendBtn);
    });

    await waitFor(() => {
      expect(mockSendOtp).toHaveBeenCalled();
    });

    const otpInput = await screen.findByPlaceholderText("Enter 6-digit code");
    await act(async () => {
      fireEvent.change(otpInput, { target: { value: "654321" } });
    });

    await waitFor(() => {
      expect(mockVerifyOtp).toHaveBeenCalled();
      // Fallback: "Invalid code." when verifyErr is falsy
      expect(toast.error).toHaveBeenCalledWith("Invalid code.");
    });
  });
});

// ===========================================================================
// 4. SingleSelectStep — highlight + other submit (L44, L50)
// ===========================================================================

describe("SingleSelectStep — wave2 coverage", () => {
  const stepOptions = [
    { id: "opt1", label: "Option A", icon: () => React.createElement("svg") },
    { id: "opt2", label: "Option B", icon: () => React.createElement("svg") },
    { id: "other", label: "Other", icon: () => React.createElement("svg") },
  ];

  it("highlights the selected option (L44)", async () => {
    const onSave = jest.fn<any>().mockResolvedValue({ success: true });
    const onAdvance = jest.fn<any>();

    render(
      <SingleSelectStep options={stepOptions} onSave={onSave} onAdvance={onAdvance} />,
    );

    // Click "Option A" — triggers immediate save for non-other
    await act(async () => {
      fireEvent.click(screen.getByText("Option A"));
    });

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith("opt1");
    });
  });

  it("submits other text via handleOtherSubmit (L50)", async () => {
    const onSave = jest.fn<any>().mockResolvedValue({ success: true });
    const onAdvance = jest.fn<any>();

    render(
      <SingleSelectStep
        options={stepOptions}
        onSave={onSave}
        onAdvance={onAdvance}
        otherPlaceholder="Enter custom"
      />,
    );

    // Select "Other" — should NOT immediately save
    fireEvent.click(screen.getByText("Other"));

    // OtherInput should appear
    const otherInput = screen.getByTestId("other-input");
    fireEvent.change(otherInput, { target: { value: "My custom answer" } });

    // Click OtherInput submit
    const submitBtn = screen.getByTestId("other-submit");
    await act(async () => {
      fireEvent.click(submitBtn);
    });

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith("other", "My custom answer");
    });
  });

  it("does not submit other when text is empty", async () => {
    const onSave = jest.fn<any>();

    render(
      <SingleSelectStep
        options={stepOptions}
        onSave={onSave}
        onAdvance={jest.fn<any>()}
        otherPlaceholder="Enter custom"
      />,
    );

    // Select "Other"
    fireEvent.click(screen.getByText("Other"));

    // Try to submit without typing
    const submitBtn = screen.getByTestId("other-submit");
    fireEvent.click(submitBtn);

    // onSave should not have been called (only the "other" click, not save)
    expect(onSave).not.toHaveBeenCalled();
  });
});

// ===========================================================================
// 5. MultiSelectStep — handleSubmit → onSave call (L49)
// ===========================================================================

describe("MultiSelectStep — wave2 coverage", () => {
  const multiOptions = [
    { id: "m1", label: "Choice 1", icon: () => React.createElement("svg") },
    { id: "m2", label: "Choice 2", icon: () => React.createElement("svg") },
    { id: "other", label: "Other", icon: () => React.createElement("svg") },
  ];

  it("calls onSave with selected values on Continue (L49)", async () => {
    const onSave = jest.fn<any>().mockResolvedValue({ success: true });
    const onAdvance = jest.fn<any>();

    render(
      <MultiSelectStep options={multiOptions} onSave={onSave} onAdvance={onAdvance} />,
    );

    // Select two options
    fireEvent.click(screen.getByText("Choice 1"));
    fireEvent.click(screen.getByText("Choice 2"));

    // Click Continue
    const continueBtn = screen.getByText("Continue");
    await act(async () => {
      fireEvent.click(continueBtn);
    });

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        expect.arrayContaining(["m1", "m2"]),
        undefined,
      );
    });
  });

  it("calls onSave with otherText when 'other' is selected", async () => {
    const onSave = jest.fn<any>().mockResolvedValue({ success: true });
    const onAdvance = jest.fn<any>();

    render(
      <MultiSelectStep
        options={multiOptions}
        onSave={onSave}
        onAdvance={onAdvance}
        otherPlaceholder="What else?"
      />,
    );

    // Select "other"
    fireEvent.click(screen.getByText("Other"));

    // Type custom text
    const otherInput = screen.getByTestId("other-input");
    fireEvent.change(otherInput, { target: { value: "Custom thing" } });

    const continueBtn = screen.getByText("Continue");
    await act(async () => {
      fireEvent.click(continueBtn);
    });

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        expect.arrayContaining(["other"]),
        "Custom thing",
      );
    });
  });

  it("shows error toast when onSave returns failure", async () => {
    const onSave = jest.fn<any>().mockResolvedValue({ success: false, error: "Save failed" });
    const onAdvance = jest.fn<any>();

    render(
      <MultiSelectStep options={multiOptions} onSave={onSave} onAdvance={onAdvance} />,
    );

    fireEvent.click(screen.getByText("Choice 1"));

    await act(async () => {
      fireEvent.click(screen.getByText("Continue"));
    });

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith("Save failed");
      expect(onAdvance).not.toHaveBeenCalled();
    });
  });
});

// ===========================================================================
// 6. OnboardingModal — MARKETING_FOCUS & BUSINESS_TYPE onSave (L133 F, L142 F)
// ===========================================================================

describe("OnboardingModal — wave2 step callbacks", () => {
  it("renders MARKETING_FOCUS step and calls saveMarketingFocusAction on select (L133 F)", async () => {
    render(<OnboardingModal initialStep="MARKETING_FOCUS" />);

    // Should show the step title
    expect(screen.getByText("Marketing Focus")).toBeTruthy();

    // Click "B2B" — SingleSelectStep auto-saves for non-'other' options
    await act(async () => {
      fireEvent.click(screen.getByText("B2B"));
    });

    await waitFor(() => {
      expect(mockSaveMarketingFocus).toHaveBeenCalledWith({ focus: "b2b" });
    });
  });

  it("renders BUSINESS_TYPE step and calls saveBusinessTypeAction on select (L142 F)", async () => {
    render(<OnboardingModal initialStep="BUSINESS_TYPE" />);

    expect(screen.getByText("Business Type")).toBeTruthy();

    await act(async () => {
      fireEvent.click(screen.getByText("Agency"));
    });

    await waitFor(() => {
      expect(mockSaveBusinessType).toHaveBeenCalledWith({ type: "agency" });
    });
  });

  it("advances to next step after successful save", async () => {
    render(<OnboardingModal initialStep="MARKETING_FOCUS" />);

    await act(async () => {
      fireEvent.click(screen.getByText("B2B"));
    });

    // After save, should transition to next step (BUSINESS_TYPE)
    await waitFor(() => {
      expect(screen.getByText("Business Type")).toBeTruthy();
    });
  });
});
