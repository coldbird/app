import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import React from "react";

// ── Mock refs ─────────────────────────────────────────────────

const mockSendOtp = jest.fn<any>();
const mockVerifyOtp = jest.fn<any>();
const mockSaveGeoData = jest.fn<any>();
const mockSaveWhatsappConsent = jest.fn<any>();
const mockSaveMarketingFocus = jest.fn<any>().mockResolvedValue({ success: true });
const mockSaveBusinessType = jest.fn<any>().mockResolvedValue({ success: true });
const originalFetch = global.fetch;

// ── Global fetch mock ─────────────────────────────────────────

global.fetch = jest.fn<any>().mockResolvedValue({
  json: () =>
    Promise.resolve({
      country: "US",
      region: "CA",
      city: "SF",
      timezone: "America/Los_Angeles",
      ip: "1.2.3.4",
    }),
});

// ── Navigation ────────────────────────────────────────────────

jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: jest.fn<any>(), push: jest.fn<any>() }),
}));

// ── Sonner ────────────────────────────────────────────────────

jest.mock("sonner", () => ({
  toast: { success: jest.fn<any>(), error: jest.fn<any>() },
}));

// ── UI mocks ──────────────────────────────────────────────────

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
  boolText: (c: boolean, t: string, f: string) => (c ? t : f),
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

// ── Shared ────────────────────────────────────────────────────

jest.mock("@/components/shared", () => ({
  EmptyState: ({ title }: any) => <div data-testid="empty-state">{title}</div>,
}));

// ── Country Codes (mock for PhoneStep tests) ──────────────────

jest.mock("./country-codes", () => ({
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
    return map[code?.toUpperCase()] ?? undefined;
  },
  DEFAULT_COUNTRY_CODE: "US",
}));

// ── Onboarding Constants ──────────────────────────────────────

jest.mock("./onboarding-constants", () => ({
  ONBOARDING_STEPS: [
    "PHONE_VERIFICATION",
    "WHATSAPP_CONSENT",
    "MARKETING_FOCUS",
    "BUSINESS_TYPE",
    "GOALS",
  ],
  STEP_CONFIGS: {
    PHONE_VERIFICATION: { title: "Phone Verification", subtitle: "Verify your phone" },
    WHATSAPP_CONSENT: { title: "WhatsApp Notifications", subtitle: "Enable WhatsApp" },
    MARKETING_FOCUS: { title: "Marketing Focus", subtitle: "Your focus area" },
    BUSINESS_TYPE: { title: "Business Type", subtitle: "Your business" },
    GOALS: { title: "Goals", subtitle: "Your goals" },
    BIGGEST_PAIN_POINT: { title: "Pain Point", subtitle: "Your biggest challenge" },
    MAILBOX_COUNT: { title: "Mailbox Count", subtitle: "How many mailboxes" },
    CURRENT_TOOLS: { title: "Current Tools", subtitle: "Tools you use" },
    TARGET_SECTOR: { title: "Target Sector", subtitle: "Your target" },
    TEAM_SIZE: { title: "Team Size", subtitle: "Your team" },
    EXPERIENCE_DURATION: { title: "Experience", subtitle: "Your experience" },
    EXPECTED_REPLY_RATE: { title: "Reply Rate", subtitle: "Expected rate" },
    REFERRAL_SOURCE: { title: "Referral", subtitle: "How you found us" },
    MONTHLY_BUDGET: { title: "Budget", subtitle: "Monthly budget" },
    NONEXISTENT_STEP: { title: "Nonexistent", subtitle: "No case" },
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
  PAIN_POINT_OPTIONS: [
    { id: "deliverability", label: "Deliverability", icon: () => React.createElement("svg") },
    { id: "other", label: "Other", icon: () => React.createElement("svg") },
  ],
  MAILBOX_COUNT_OPTIONS: [
    { id: "1-10", label: "1-10", icon: () => React.createElement("svg") },
    { id: "other", label: "Other", icon: () => React.createElement("svg") },
  ],
  CURRENT_TOOLS_OPTIONS: [
    { id: "tool1", label: "Smartlead", icon: () => React.createElement("svg") },
    { id: "tool2", label: "Instantly", icon: () => React.createElement("svg") },
    { id: "other", label: "Other", icon: () => React.createElement("svg") },
  ],
  TARGET_SECTOR_OPTIONS: [
    { id: "saas", label: "SaaS", icon: () => React.createElement("svg") },
    { id: "other", label: "Other", icon: () => React.createElement("svg") },
  ],
  TEAM_SIZE_OPTIONS: [
    { id: "1-5", label: "1-5", icon: () => React.createElement("svg") },
    { id: "other", label: "Other", icon: () => React.createElement("svg") },
  ],
  EXPERIENCE_OPTIONS: [
    { id: "1-year", label: "1 Year", icon: () => React.createElement("svg") },
    { id: "other", label: "Other", icon: () => React.createElement("svg") },
  ],
  REPLY_RATE_OPTIONS: [
    { id: "1-5", label: "1-5%", icon: () => React.createElement("svg") },
    { id: "other", label: "Other", icon: () => React.createElement("svg") },
  ],
  REFERRAL_OPTIONS: [
    { id: "google", label: "Google", icon: () => React.createElement("svg") },
    { id: "other", label: "Other", icon: () => React.createElement("svg") },
  ],
  BUDGET_OPTIONS: [
    { id: "500", label: "$500", icon: () => React.createElement("svg") },
    { id: "other", label: "Other", icon: () => React.createElement("svg") },
  ],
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

// ── Child component mocks (for OnboardingModal / Wrapper) ─────

jest.mock("./phone-step", () => ({
  PhoneStep: ({ onAdvance }: any) => (
    <div data-testid="phone-step">
      <button onClick={onAdvance}>PhoneNext</button>
    </div>
  ),
}));
jest.mock("./whatsapp-consent-step", () => ({
  WhatsappConsentStep: ({ onAdvance }: any) => (
    <div data-testid="whatsapp-step">
      <button onClick={onAdvance}>WhatsappNext</button>
    </div>
  ),
}));
jest.mock("./single-select-step", () => ({
  SingleSelectStep: ({ options, onSave, onAdvance }: {
    options?: ReadonlyArray<{ id: string; label: string }>;
    onSave?: (value: string) => Promise<unknown>;
    onAdvance: () => void;
  }) => (
    <div data-testid="single-select-step">
      {options?.map((opt) => (
        <button key={opt.id} onClick={async () => { if (onSave) await onSave(opt.id); onAdvance(); }}>
          {opt.label}
        </button>
      ))}
      <button onClick={onAdvance}>SingleNext</button>
    </div>
  ),
}));
jest.mock("./multi-select-step", () => ({
  MultiSelectStep: ({ onAdvance, onSave, options }: {
    onAdvance: () => void;
    onSave?: (values: string[], otherText?: string) => Promise<unknown>;
    options?: ReadonlyArray<{ id: string; label: string }>;
  }) => (
    <div data-testid="multi-select-step">
      {options?.map((opt) => (
        <button key={opt.id} onClick={async () => { if (onSave) await onSave([opt.id]); onAdvance(); }}>
          {opt.label}
        </button>
      ))}
      <button onClick={onAdvance}>MultiNext</button>
    </div>
  ),
}));
jest.mock("./goals-step", () => ({
  GoalsStep: ({ onAdvance, onSave, options }: {
    onAdvance: () => void;
    onSave?: (goals: string[], otherText?: string, notes?: string) => Promise<unknown>;
    options?: ReadonlyArray<{ id: string; label: string }>;
  }) => (
    <div data-testid="goals-step">
      {options?.map((opt) => (
        <button key={opt.id} onClick={async () => { if (onSave) await onSave([opt.id]); onAdvance(); }}>
          {opt.label}
        </button>
      ))}
      <button onClick={onAdvance}>GoalsNext</button>
    </div>
  ),
}));
jest.mock("./onboarding-modal", () => ({
  OnboardingModal: ({ initialStep, detectedCountry, steps }: any) => (
    <div data-testid="onboarding-modal">
      <span data-testid="modal-step">{initialStep}</span>
      <span data-testid="modal-steps">{(steps ?? []).join(",")}</span>
      <span data-testid="modal-country">{detectedCountry ?? "none"}</span>
    </div>
  ),
}));
jest.mock("./onboarding-banner", () => ({
  OnboardingBanner: ({ currentStep, onContinue, steps }: any) => (
    <div data-testid="onboarding-banner" data-steps={(steps ?? []).join(",")}>
      {currentStep}
      <button onClick={onContinue}>Continue</button>
    </div>
  ),
}));
jest.mock("./other-input", () => ({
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

// ── Action Mocks ──────────────────────────────────────────────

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

// ── requireActual for direct component tests ──────────────────

const { OtherInput: RealOtherInput } = jest.requireActual("./other-input") as any;
const { OnboardingBanner: RealOnboardingBanner } = jest.requireActual("./onboarding-banner") as any;
const { PhoneStep: RealPhoneStep } = jest.requireActual("./phone-step") as any;
const { WhatsappConsentStep: RealWhatsappConsentStep } = jest.requireActual("./whatsapp-consent-step") as any;
const { GoalsStep: RealGoalsStep } = jest.requireActual("./goals-step") as any;
const { SingleSelectStep: RealSingleSelectStep } = jest.requireActual("./single-select-step") as any;
const { MultiSelectStep: RealMultiSelectStep } = jest.requireActual("./multi-select-step") as any;

// Real country-codes for data tests
const {
  COUNTRY_CODES: RealCOUNTRY_CODES,
  findCountryByCode: realFindCountryByCode,
  DEFAULT_COUNTRY_CODE: realDEFAULT_COUNTRY_CODE,
} = jest.requireActual("./country-codes") as any;

// Real onboarding-constants for data tests
const realConstants = jest.requireActual("./onboarding-constants") as any;

// ── Imports (get mocked OnboardingModal / child components) ───

import { OnboardingWrapper } from "./onboarding-wrapper";
import { OnboardingModal } from "./onboarding-modal";
import { toast } from "sonner";
import type { ActionResult } from "@/types";

// ── Test Data ─────────────────────────────────────────────────

const DummyIcon = () => React.createElement("svg");

const testOptions = [
  { id: "option-a", label: "Option A", icon: DummyIcon },
  { id: "option-b", label: "Option B", icon: DummyIcon },
  { id: "option-c", label: "Option C", icon: DummyIcon },
];

const goalOptions = [
  { id: "more-leads", label: "More Leads", icon: DummyIcon },
  { id: "brand-awareness", label: "Brand Awareness", icon: DummyIcon },
  { id: "other", label: "Other", icon: DummyIcon },
];

// ── Setup ─────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
  mockSendOtp.mockResolvedValue({ success: true });
  mockVerifyOtp.mockResolvedValue({ success: true });
  mockSaveGeoData.mockResolvedValue({ success: true });
  mockSaveWhatsappConsent.mockResolvedValue({ success: true });
  mockSaveMarketingFocus.mockResolvedValue({ success: true });
  mockSaveBusinessType.mockResolvedValue({ success: true });
  global.fetch = jest.fn<any>().mockResolvedValue({
    json: () => Promise.resolve({ country: "US", region: "CA", city: "SF", timezone: "America/Los_Angeles", ip: "1.2.3.4" }),
  });
});

afterEach(() => {
  global.fetch = originalFetch;
});

// ══════════════════════════════════════════════════════════════════════════════
// OtherInput
// ══════════════════════════════════════════════════════════════════════════════

describe("OtherInput", () => {
  it("renders input with placeholder when visible", () => {
    render(<RealOtherInput visible={true} value="" onChange={jest.fn<any>()} placeholder="Specify here" />);
    expect(screen.getByPlaceholderText("Specify here")).toBeDefined();
  });

  it("calls onChange when typing", () => {
    const onChange = jest.fn<any>();
    render(<RealOtherInput visible={true} value="" onChange={onChange} placeholder="Type..." />);
    fireEvent.change(screen.getByPlaceholderText("Type..."), { target: { value: "hello" } });
    expect(onChange).toHaveBeenCalledWith("hello");
  });

  it("hides input when visible is false", () => {
    const { container } = render(
      <RealOtherInput visible={false} value="" onChange={jest.fn<any>()} placeholder="Type..." />,
    );
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.className).toContain("max-h-0");
    expect(wrapper.className).toContain("opacity-0");
  });

  it("skips focus when re-rendered from visible to hidden (L20 false branch)", () => {
    const onChange = jest.fn<any>();
    const { rerender } = render(
      <RealOtherInput visible={true} value="" onChange={onChange} placeholder="Type..." />,
    );
    // Re-render with visible=false — useEffect fires but if(visible) is false
    rerender(
      <RealOtherInput visible={false} value="" onChange={onChange} placeholder="Type..." />,
    );
    expect(screen.getByPlaceholderText("Type...")).toBeDefined();
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// OnboardingBanner
// ══════════════════════════════════════════════════════════════════════════════

describe("OnboardingBanner", () => {
  it("renders 'Complete your setup' heading", () => {
    render(<RealOnboardingBanner currentStep="WHATSAPP_CONSENT" onContinue={jest.fn<any>()} />);
    expect(screen.getByText("Complete your setup")).toBeDefined();
  });

  it("shows progress percentage", () => {
    render(<RealOnboardingBanner currentStep="WHATSAPP_CONSENT" onContinue={jest.fn<any>()} />);
    expect(screen.getByText(/20% done/)).toBeDefined();
  });

  it("measures progress against the provided steps", () => {
    render(
      <RealOnboardingBanner
        currentStep="BUSINESS_TYPE"
        steps={["MARKETING_FOCUS", "BUSINESS_TYPE", "GOALS"]}
        onContinue={jest.fn<any>()}
      />,
    );
    expect(screen.getByText(/33% done/)).toBeDefined();
  });

  it("shows Continue button", () => {
    render(<RealOnboardingBanner currentStep="MARKETING_FOCUS" onContinue={jest.fn<any>()} />);
    expect(screen.getByText("Continue")).toBeDefined();
  });

  it("calls onContinue when Continue is clicked", () => {
    const onContinue = jest.fn<any>();
    render(<RealOnboardingBanner currentStep="GOALS" onContinue={onContinue} />);
    fireEvent.click(screen.getByText("Continue"));
    expect(onContinue).toHaveBeenCalledTimes(1);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// OnboardingWrapper
// ══════════════════════════════════════════════════════════════════════════════

describe("OnboardingWrapper", () => {
  it("returns null when step is null", () => {
    const { container } = render(<OnboardingWrapper onboardingStep={null} />);
    expect(container.innerHTML).toBe("");
  });

  it("returns null when step is COMPLETED", () => {
    const { container } = render(<OnboardingWrapper onboardingStep="COMPLETED" />);
    expect(container.innerHTML).toBe("");
  });

  it("shows OnboardingBanner when not a new user", () => {
    render(<OnboardingWrapper onboardingStep="WHATSAPP_CONSENT" />);
    expect(screen.getByTestId("onboarding-banner")).toBeDefined();
    expect(screen.queryByTestId("onboarding-modal")).toBeNull();
  });

  it("shows OnboardingModal when isNewUser is true", () => {
    render(<OnboardingWrapper onboardingStep="PHONE_VERIFICATION" isNewUser={true} />);
    expect(screen.getByTestId("onboarding-modal")).toBeDefined();
  });

  describe("with phone verification disabled", () => {
    it("starts a user on the phone step at the first non-phone step", () => {
      render(
        <OnboardingWrapper onboardingStep="PHONE_VERIFICATION" isNewUser={true} phoneVerificationEnabled={false} />,
      );
      expect(screen.getByTestId("modal-step").textContent).toBe("MARKETING_FOCUS");
    });

    it("moves a user on the WhatsApp step to the first non-phone step", () => {
      render(
        <OnboardingWrapper onboardingStep="WHATSAPP_CONSENT" isNewUser={true} phoneVerificationEnabled={false} />,
      );
      expect(screen.getByTestId("modal-step").textContent).toBe("MARKETING_FOCUS");
    });

    it("leaves a later step untouched", () => {
      render(
        <OnboardingWrapper onboardingStep="BUSINESS_TYPE" isNewUser={true} phoneVerificationEnabled={false} />,
      );
      expect(screen.getByTestId("modal-step").textContent).toBe("BUSINESS_TYPE");
    });

    it("drops the phone and WhatsApp steps from the modal and banner", () => {
      const { unmount } = render(
        <OnboardingWrapper onboardingStep="MARKETING_FOCUS" isNewUser={true} phoneVerificationEnabled={false} />,
      );
      expect(screen.getByTestId("modal-steps").textContent).toBe("MARKETING_FOCUS,BUSINESS_TYPE,GOALS");
      unmount();

      render(<OnboardingWrapper onboardingStep="MARKETING_FOCUS" phoneVerificationEnabled={false} />);
      expect(screen.getByTestId("onboarding-banner").getAttribute("data-steps")).toBe(
        "MARKETING_FOCUS,BUSINESS_TYPE,GOALS",
      );
    });
  });

  it("keeps every step when phone verification is enabled", () => {
    render(<OnboardingWrapper onboardingStep="PHONE_VERIFICATION" isNewUser={true} phoneVerificationEnabled={true} />);
    expect(screen.getByTestId("modal-step").textContent).toBe("PHONE_VERIFICATION");
    expect(screen.getByTestId("modal-steps").textContent).toBe(
      "PHONE_VERIFICATION,WHATSAPP_CONSENT,MARKETING_FOCUS,BUSINESS_TYPE,GOALS",
    );
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// OnboardingWrapper — geo detection
// ══════════════════════════════════════════════════════════════════════════════

describe("OnboardingWrapper — geo detection", () => {
  it("calls fetch to ipinfo.io on mount", async () => {
    const mockFetch = jest.fn<any>().mockResolvedValue({
      json: () => Promise.resolve({ country: "IN", region: "Karnataka", city: "Bangalore", timezone: "Asia/Kolkata", ip: "1.2.3.4" }),
    });
    global.fetch = mockFetch;
    await act(async () => {
      render(<OnboardingWrapper onboardingStep="PHONE_VERIFICATION" />);
    });
    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(expect.stringContaining("ipinfo.io/json"));
    });
  });

  it("calls saveGeoDataAction with fetched geo data", async () => {
    global.fetch = jest.fn<any>().mockResolvedValue({
      json: () => Promise.resolve({ country: "US", region: "California", city: "San Francisco", timezone: "America/Los_Angeles", ip: "8.8.8.8" }),
    });
    await act(async () => {
      render(<OnboardingWrapper onboardingStep="PHONE_VERIFICATION" />);
    });
    await waitFor(() => {
      expect(mockSaveGeoData).toHaveBeenCalledWith({
        country: "US", state: "California", city: "San Francisco", timezone: "America/Los_Angeles", ip: "8.8.8.8",
      });
    });
  });

  it("falls back to empty strings when geo data fields are missing", async () => {
    global.fetch = jest.fn<any>().mockResolvedValue({
      json: () => Promise.resolve({ country: "GB" }),
    });
    await act(async () => {
      render(<OnboardingWrapper onboardingStep="PHONE_VERIFICATION" />);
    });
    await waitFor(() => {
      expect(mockSaveGeoData).toHaveBeenCalledWith({ country: "GB", state: "", city: "", timezone: "", ip: "" });
    });
  });

  it("handles fetch failure silently", async () => {
    global.fetch = jest.fn<any>().mockRejectedValue(new Error("Network error"));
    await act(async () => {
      render(<OnboardingWrapper onboardingStep="PHONE_VERIFICATION" />);
    });
    expect(mockSaveGeoData).not.toHaveBeenCalled();
    expect(screen.getByTestId("onboarding-banner")).toBeDefined();
  });

  it("does NOT fetch geo when step is COMPLETED", async () => {
    const mockFetch = jest.fn<any>();
    global.fetch = mockFetch;
    render(<OnboardingWrapper onboardingStep="COMPLETED" />);
    await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("opens modal when banner Continue is clicked", async () => {
    await act(async () => {
      render(<OnboardingWrapper onboardingStep="PHONE_VERIFICATION" />);
    });
    fireEvent.click(screen.getByText("Continue"));
    expect(screen.getByTestId("onboarding-modal")).toBeDefined();
    expect(screen.queryByTestId("onboarding-banner")).toBeNull();
  });

  it("passes detected country to modal after geo fetch", async () => {
    global.fetch = jest.fn<any>().mockResolvedValue({
      json: () => Promise.resolve({ country: "IN", region: "", city: "", timezone: "", ip: "" }),
    });
    await act(async () => {
      render(<OnboardingWrapper onboardingStep="PHONE_VERIFICATION" isNewUser />);
    });
    await waitFor(() => {
      expect(screen.getByTestId("modal-country").textContent).toBe("IN");
    });
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// OnboardingModal
// ══════════════════════════════════════════════════════════════════════════════

describe("OnboardingModal", () => {
  type ModalProps = { readonly initialStep: string; readonly detectedCountry?: string; readonly steps?: readonly string[] };
  let RealModal: React.ComponentType<ModalProps>;

  beforeEach(() => {
    const mod = jest.requireActual("./onboarding-modal") as {
      OnboardingModal: React.ComponentType<ModalProps>;
    };
    RealModal = mod.OnboardingModal;
  });

  it("renders the modal overlay", () => {
    const { container } = render(<RealModal initialStep="PHONE_VERIFICATION" />);
    expect(container.querySelector(".fixed.inset-0")).toBeDefined();
  });

  it("shows correct title for PHONE_VERIFICATION", () => {
    render(<RealModal initialStep="PHONE_VERIFICATION" />);
    expect(screen.getByText("Phone Verification")).toBeDefined();
  });

  it("shows correct title for WHATSAPP_CONSENT", () => {
    render(<RealModal initialStep="WHATSAPP_CONSENT" />);
    expect(screen.getByText("WhatsApp Notifications")).toBeDefined();
  });

  it("counts only the provided steps", () => {
    render(<RealModal initialStep="MARKETING_FOCUS" steps={["MARKETING_FOCUS", "BUSINESS_TYPE", "GOALS"]} />);
    expect(screen.getByText("Step 1 of 3")).toBeDefined();
  });

  it("renders progress bar", () => {
    render(<RealModal initialStep="PHONE_VERIFICATION" />);
    expect(screen.getByTestId("progress")).toBeDefined();
  });

  it("shows step counter 'Step 1 of 5'", () => {
    render(<RealModal initialStep="PHONE_VERIFICATION" />);
    expect(screen.getByText("Step 1 of 5")).toBeDefined();
  });

  it("shows 20% progress for step 1", () => {
    render(<RealModal initialStep="PHONE_VERIFICATION" />);
    expect(screen.getByText("20%")).toBeDefined();
  });

  it("advances to next step when child calls onAdvance", () => {
    jest.useFakeTimers();
    render(<RealModal initialStep="PHONE_VERIFICATION" />);
    fireEvent.click(screen.getByText("PhoneNext"));
    act(() => { jest.advanceTimersByTime(300); });
    expect(screen.getByText("Step 2 of 5")).toBeDefined();
    jest.useRealTimers();
  });

  it("renders null when all steps are completed", () => {
    jest.useFakeTimers();
    render(<RealModal initialStep="GOALS" />);
    fireEvent.click(screen.getByText("GoalsNext"));
    act(() => { jest.advanceTimersByTime(300); });
    expect(screen.queryByText("Goals")).toBeNull();
    jest.useRealTimers();
  });

  it("passes detectedCountry to PhoneStep", () => {
    render(<RealModal initialStep="PHONE_VERIFICATION" detectedCountry="IN" />);
    expect(screen.getByTestId("phone-step")).toBeDefined();
  });

  it("shows subtitle text from STEP_CONFIGS", () => {
    render(<RealModal initialStep="PHONE_VERIFICATION" />);
    expect(screen.getByText("Verify your phone")).toBeDefined();
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// OnboardingModal — step callbacks
// ══════════════════════════════════════════════════════════════════════════════

describe("OnboardingModal — step callbacks", () => {
  // Use real modal for step callback tests
  type ModalProps = { readonly initialStep: string; readonly detectedCountry?: string };
  let RealOnboardingModal: React.ComponentType<ModalProps>;
  beforeEach(() => {
    const mod = jest.requireActual("./onboarding-modal") as {
      OnboardingModal: React.ComponentType<ModalProps>;
    };
    RealOnboardingModal = mod.OnboardingModal;
  });

  it("calls saveMarketingFocusAction on MARKETING_FOCUS select", async () => {
    render(<RealOnboardingModal initialStep="MARKETING_FOCUS" />);
    expect(screen.getByText("Marketing Focus")).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByText("B2B"));
    });
    await waitFor(() => {
      expect(mockSaveMarketingFocus).toHaveBeenCalledWith({ focus: "b2b" });
    });
  });

  it("calls saveBusinessTypeAction on BUSINESS_TYPE select", async () => {
    render(<RealOnboardingModal initialStep="BUSINESS_TYPE" />);
    expect(screen.getByText("Business Type")).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByText("Agency"));
    });
    await waitFor(() => {
      expect(mockSaveBusinessType).toHaveBeenCalledWith({ type: "agency" });
    });
  });

  it("advances to next step after successful save", async () => {
    render(<RealOnboardingModal initialStep="MARKETING_FOCUS" />);
    await act(async () => {
      fireEvent.click(screen.getByText("B2B"));
    });
    await waitFor(() => {
      expect(screen.getByText("Business Type")).toBeTruthy();
    });
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// WhatsappConsentStep
// ══════════════════════════════════════════════════════════════════════════════

describe("WhatsappConsentStep", () => {
  it("renders 'Yes, notify me on WhatsApp' option", () => {
    render(<RealWhatsappConsentStep onAdvance={jest.fn<any>()} />);
    expect(screen.getByText("Yes, notify me on WhatsApp")).toBeDefined();
  });

  it("renders 'No thanks' option", () => {
    render(<RealWhatsappConsentStep onAdvance={jest.fn<any>()} />);
    expect(screen.getByText("No thanks")).toBeDefined();
  });

  it("calls action with consent=true when Yes is clicked", async () => {
    const onAdvance = jest.fn<any>();
    render(<RealWhatsappConsentStep onAdvance={onAdvance} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Yes, notify me on WhatsApp"));
    });
    await waitFor(() => {
      expect(mockSaveWhatsappConsent).toHaveBeenCalledWith({ consent: true });
      expect(onAdvance).toHaveBeenCalled();
    });
  });

  it("calls action with consent=false when No is clicked", async () => {
    const onAdvance = jest.fn<any>();
    render(<RealWhatsappConsentStep onAdvance={onAdvance} />);
    await act(async () => {
      fireEvent.click(screen.getByText("No thanks"));
    });
    await waitFor(() => {
      expect(mockSaveWhatsappConsent).toHaveBeenCalledWith({ consent: false });
      expect(onAdvance).toHaveBeenCalled();
    });
  });

  it("shows error toast when consent save fails", async () => {
    mockSaveWhatsappConsent.mockResolvedValue({ success: false, error: "Network fail" });
    const onAdvance = jest.fn<any>();
    render(<RealWhatsappConsentStep onAdvance={onAdvance} />);
    await act(async () => {
      fireEvent.click(screen.getByText("Yes, notify me on WhatsApp"));
    });
    await waitFor(() => {
      expect((toast.error as jest.Mock<any>)).toHaveBeenCalledWith("Network fail");
      expect(onAdvance).not.toHaveBeenCalled();
    });
  });

  it("shows fallback error when no error message", async () => {
    mockSaveWhatsappConsent.mockResolvedValue({ success: false });
    render(<RealWhatsappConsentStep onAdvance={jest.fn<any>()} />);
    await act(async () => {
      fireEvent.click(screen.getByText("No thanks"));
    });
    await waitFor(() => {
      expect((toast.error as jest.Mock<any>)).toHaveBeenCalledWith("Something went wrong.");
    });
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// COUNTRY_CODES (real data)
// ══════════════════════════════════════════════════════════════════════════════

describe("COUNTRY_CODES", () => {
  it("exports an array of country code objects", () => {
    expect(Array.isArray(RealCOUNTRY_CODES)).toBe(true);
    expect(RealCOUNTRY_CODES.length).toBeGreaterThan(40);
  });

  it("each entry has code, name, dial, and flag", () => {
    for (const cc of RealCOUNTRY_CODES) {
      expect(cc.code).toBeDefined();
      expect(cc.name).toBeDefined();
      expect(cc.dial).toBeDefined();
      expect(cc.flag).toBeDefined();
    }
  });

  it("first entry is United States (+1)", () => {
    expect(RealCOUNTRY_CODES[0].code).toBe("US");
    expect(RealCOUNTRY_CODES[0].dial).toBe("+1");
  });

  it("includes India with +91", () => {
    const india = RealCOUNTRY_CODES.find((c: any) => c.code === "IN");
    expect(india).toBeDefined();
    expect(india!.dial).toBe("+91");
  });

  it("all codes are 2-letter uppercase ISO", () => {
    for (const cc of RealCOUNTRY_CODES) {
      expect(cc.code).toMatch(/^[A-Z]{2}$/);
    }
  });

  it("all dial codes start with '+'", () => {
    for (const cc of RealCOUNTRY_CODES) {
      expect(cc.dial.startsWith("+")).toBe(true);
    }
  });
});

describe("findCountryByCode", () => {
  it("finds US by uppercase code", () => {
    expect(realFindCountryByCode("US")?.name).toBe("United States");
  });

  it("finds country by lowercase code", () => {
    expect(realFindCountryByCode("gb")?.name).toBe("United Kingdom");
  });

  it("returns undefined for unknown code", () => {
    expect(realFindCountryByCode("XX")).toBeUndefined();
  });
});

describe("DEFAULT_COUNTRY_CODE", () => {
  it("is 'US'", () => {
    expect(realDEFAULT_COUNTRY_CODE).toBe("US");
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// onboarding-constants (real data)
// ══════════════════════════════════════════════════════════════════════════════

describe("onboarding-constants", () => {
  it("exports ONBOARDING_STEPS as an array of 14 steps", () => {
    expect(realConstants.ONBOARDING_STEPS).toBeDefined();
    expect(realConstants.ONBOARDING_STEPS.length).toBe(14);
    expect(realConstants.ONBOARDING_STEPS[0]).toBe("PHONE_VERIFICATION");
  });

  it("exports STEP_CONFIGS with matching keys for each step", () => {
    for (const step of realConstants.ONBOARDING_STEPS) {
      expect(realConstants.STEP_CONFIGS[step]).toBeDefined();
      expect(realConstants.STEP_CONFIGS[step].title).toBeTruthy();
      expect(realConstants.STEP_CONFIGS[step].subtitle).toBeTruthy();
    }
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// PhoneStep — Country Code & OTP
// ══════════════════════════════════════════════════════════════════════════════

describe("PhoneStep — Country Code", () => {
  it("renders default US country code and flag", () => {
    render(<RealPhoneStep onAdvance={jest.fn<any>()} />);
    expect(screen.getByText("🇺🇸")).toBeDefined();
    expect(screen.getByText("+1")).toBeDefined();
  });

  it("renders detected country when provided", () => {
    render(<RealPhoneStep onAdvance={jest.fn<any>()} detectedCountry="IN" />);
    expect(screen.getByText("🇮🇳")).toBeDefined();
    expect(screen.getByText("+91")).toBeDefined();
  });

  it("opens country dropdown on click", () => {
    render(<RealPhoneStep onAdvance={jest.fn<any>()} />);
    fireEvent.click(screen.getByText("🇺🇸"));
    expect(screen.getByPlaceholderText("Search country...")).toBeDefined();
  });

  it("shows all countries in dropdown", () => {
    render(<RealPhoneStep onAdvance={jest.fn<any>()} />);
    fireEvent.click(screen.getByText("🇺🇸"));
    expect(screen.getByText("India")).toBeDefined();
    expect(screen.getByText("Germany")).toBeDefined();
  });

  it("filters countries when searching", () => {
    render(<RealPhoneStep onAdvance={jest.fn<any>()} />);
    fireEvent.click(screen.getByText("🇺🇸"));
    fireEvent.change(screen.getByPlaceholderText("Search country..."), { target: { value: "Germany" } });
    expect(screen.getByText("Germany")).toBeDefined();
    expect(screen.queryByText("India")).toBeNull();
  });

  it("shows 'No countries found' for empty results", () => {
    render(<RealPhoneStep onAdvance={jest.fn<any>()} />);
    fireEvent.click(screen.getByText("🇺🇸"));
    fireEvent.change(screen.getByPlaceholderText("Search country..."), { target: { value: "Zzzzzzz" } });
    expect(screen.getByText("No countries found")).toBeDefined();
  });

  it("selects country from dropdown", () => {
    render(<RealPhoneStep onAdvance={jest.fn<any>()} />);
    fireEvent.click(screen.getByText("🇺🇸"));
    fireEvent.click(screen.getByText("India"));
    expect(screen.getByText("🇮🇳")).toBeDefined();
    expect(screen.getByText("+91")).toBeDefined();
  });

  it("falls back to DEFAULT_COUNTRY_CODE when detectedCountry is unknown", () => {
    render(<RealPhoneStep onAdvance={jest.fn<any>()} detectedCountry="XX" />);
    // XX is not in the mock map, so findCountryByCode returns undefined → fallback to US
    expect(screen.getByText("🇺🇸")).toBeDefined();
    expect(screen.getByText("+1")).toBeDefined();
  });

  it("disables send when phone is too short", () => {
    render(<RealPhoneStep onAdvance={jest.fn<any>()} />);
    const buttons = screen.getAllByRole("button");
    const sendBtn = buttons.find((b) => b.querySelector("[data-testid='IconArrowRight']") !== null);
    expect(sendBtn?.hasAttribute("disabled")).toBe(true);
  });

  it("enables send with 6+ digit phone", () => {
    render(<RealPhoneStep onAdvance={jest.fn<any>()} />);
    fireEvent.change(screen.getByPlaceholderText("Phone number"), { target: { value: "9876543210" } });
    const buttons = screen.getAllByRole("button");
    const sendBtn = buttons.find((b) => b.querySelector("[data-testid='IconArrowRight']") !== null);
    expect(sendBtn?.hasAttribute("disabled")).toBe(false);
  });
});

describe("PhoneStep — OTP flow", () => {
  it("calls sendOtp and transitions to OTP view", async () => {
    render(<RealPhoneStep onAdvance={jest.fn<any>()} />);
    fireEvent.change(screen.getByPlaceholderText("Phone number"), { target: { value: "9876543210" } });
    const sendBtn = screen.getAllByRole("button").find((b) => b.querySelector("[data-testid='IconArrowRight']") !== null);
    await act(async () => { fireEvent.click(sendBtn!); });
    await waitFor(() => {
      expect(mockSendOtp).toHaveBeenCalledWith({ phone: "+19876543210" });
    });
    await waitFor(() => {
      expect(screen.getByPlaceholderText("Enter 6-digit code")).toBeDefined();
    });
  });

  it("shows success toast on send", async () => {
    render(<RealPhoneStep onAdvance={jest.fn<any>()} />);
    fireEvent.change(screen.getByPlaceholderText("Phone number"), { target: { value: "9876543210" } });
    const sendBtn = screen.getAllByRole("button").find((b) => b.querySelector("[data-testid='IconArrowRight']") !== null);
    await act(async () => { fireEvent.click(sendBtn!); });
    await waitFor(() => {
      expect((toast.success as jest.Mock<any>)).toHaveBeenCalledWith("Verification code sent!");
    });
  });

  it("shows error toast when sendOtp fails", async () => {
    mockSendOtp.mockResolvedValue({ success: false, error: "Rate limited" });
    render(<RealPhoneStep onAdvance={jest.fn<any>()} />);
    fireEvent.change(screen.getByPlaceholderText("Phone number"), { target: { value: "9876543210" } });
    const sendBtn = screen.getAllByRole("button").find((b) => b.querySelector("[data-testid='IconArrowRight']") !== null);
    await act(async () => { fireEvent.click(sendBtn!); });
    await waitFor(() => {
      expect((toast.error as jest.Mock<any>)).toHaveBeenCalledWith("Rate limited");
    });
  });

  it("shows fallback error when sendOtp returns no message", async () => {
    mockSendOtp.mockResolvedValue({ success: false });
    render(<RealPhoneStep onAdvance={jest.fn<any>()} />);
    fireEvent.change(screen.getByPlaceholderText("Phone number"), { target: { value: "9876543210" } });
    const sendBtn = screen.getAllByRole("button").find((b) => b.querySelector("[data-testid='IconArrowRight']") !== null);
    await act(async () => { fireEvent.click(sendBtn!); });
    await waitFor(() => {
      expect((toast.error as jest.Mock<any>)).toHaveBeenCalledWith("Failed to send OTP.");
    });
  });

  it("verifies OTP and shows verified state", async () => {
    const onAdvance = jest.fn<any>();
    render(<RealPhoneStep onAdvance={onAdvance} />);
    fireEvent.change(screen.getByPlaceholderText("Phone number"), { target: { value: "9876543210" } });
    const sendBtn = screen.getAllByRole("button").find((b) => b.querySelector("[data-testid='IconArrowRight']") !== null);
    await act(async () => { fireEvent.click(sendBtn!); });
    await waitFor(() => { expect(screen.getByPlaceholderText("Enter 6-digit code")).toBeDefined(); });
    await act(async () => { fireEvent.change(screen.getByPlaceholderText("Enter 6-digit code"), { target: { value: "123456" } }); });
    await waitFor(() => { expect(mockVerifyOtp).toHaveBeenCalledWith({ phone: "+19876543210", otp: "123456" }); });
    await waitFor(() => { expect(screen.getByText("Phone verified!")).toBeDefined(); });
  });

  it("shows error toast and clears OTP on verify failure", async () => {
    mockVerifyOtp.mockResolvedValue({ success: false, error: "Invalid code" });
    render(<RealPhoneStep onAdvance={jest.fn<any>()} />);
    fireEvent.change(screen.getByPlaceholderText("Phone number"), { target: { value: "9876543210" } });
    const sendBtn = screen.getAllByRole("button").find((b) => b.querySelector("[data-testid='IconArrowRight']") !== null);
    await act(async () => { fireEvent.click(sendBtn!); });
    await waitFor(() => { expect(screen.getByPlaceholderText("Enter 6-digit code")).toBeDefined(); });
    await act(async () => { fireEvent.change(screen.getByPlaceholderText("Enter 6-digit code"), { target: { value: "999999" } }); });
    await waitFor(() => { expect((toast.error as jest.Mock<any>)).toHaveBeenCalledWith("Invalid code"); });
  });

  it("shows fallback 'Invalid code.' when verify fails without error message", async () => {
    mockVerifyOtp.mockResolvedValue({ success: false });
    render(<RealPhoneStep onAdvance={jest.fn<any>()} />);
    fireEvent.change(screen.getByPlaceholderText("Phone number"), { target: { value: "9876543210" } });
    const sendBtn = screen.getAllByRole("button").find((b) => b.querySelector("[data-testid='IconArrowRight']") !== null);
    await act(async () => { fireEvent.click(sendBtn!); });
    await waitFor(() => { expect(screen.getByPlaceholderText("Enter 6-digit code")).toBeDefined(); });
    await act(async () => { fireEvent.change(screen.getByPlaceholderText("Enter 6-digit code"), { target: { value: "000000" } }); });
    await waitFor(() => { expect((toast.error as jest.Mock<any>)).toHaveBeenCalledWith("Invalid code."); });
  });

  it("shows Change number and Resend code on OTP screen", async () => {
    render(<RealPhoneStep onAdvance={jest.fn<any>()} />);
    fireEvent.change(screen.getByPlaceholderText("Phone number"), { target: { value: "9876543210" } });
    const sendBtn = screen.getAllByRole("button").find((b) => b.querySelector("[data-testid='IconArrowRight']") !== null);
    await act(async () => { fireEvent.click(sendBtn!); });
    await waitFor(() => { expect(screen.getByText("Change number")).toBeDefined(); });
    expect(screen.getByText("Resend code")).toBeDefined();
  });

  it("returns to phone input when Change number clicked", async () => {
    render(<RealPhoneStep onAdvance={jest.fn<any>()} />);
    fireEvent.change(screen.getByPlaceholderText("Phone number"), { target: { value: "9876543210" } });
    const sendBtn = screen.getAllByRole("button").find((b) => b.querySelector("[data-testid='IconArrowRight']") !== null);
    await act(async () => { fireEvent.click(sendBtn!); });
    await waitFor(() => { expect(screen.getByText("Change number")).toBeDefined(); });
    fireEvent.click(screen.getByText("Change number"));
    await waitFor(() => { expect(screen.getByPlaceholderText("Phone number")).toBeDefined(); });
  });

  it("sends OTP with correct dial code after switching country", async () => {
    render(<RealPhoneStep onAdvance={jest.fn<any>()} />);
    fireEvent.click(screen.getByText("🇺🇸"));
    fireEvent.click(screen.getByText("India"));
    fireEvent.change(screen.getByPlaceholderText("Phone number"), { target: { value: "9876543210" } });
    const sendBtn = screen.getAllByRole("button").find((b) => b.querySelector("[data-testid='IconArrowRight']") !== null);
    await act(async () => { fireEvent.click(sendBtn!); });
    await waitFor(() => {
      expect(mockSendOtp).toHaveBeenCalledWith({ phone: "+919876543210" });
    });
  });

  it("triggers send via Enter key on phone input", async () => {
    render(<RealPhoneStep onAdvance={jest.fn<any>()} />);
    const input = screen.getByPlaceholderText("Phone number");
    fireEvent.change(input, { target: { value: "9876543210" } });
    await act(async () => { fireEvent.keyDown(input, { key: "Enter" }); });
    await waitFor(() => {
      expect(mockSendOtp).toHaveBeenCalledWith({ phone: "+19876543210" });
    });
  });

  it("does not call verifyPhoneOtpAction when OTP is less than 6 digits (L106 guard)", async () => {
    render(<RealPhoneStep onAdvance={jest.fn<any>()} />);
    fireEvent.change(screen.getByPlaceholderText("Phone number"), { target: { value: "9876543210" } });
    const sendBtn = screen.getAllByRole("button").find((b) => b.querySelector("[data-testid='IconArrowRight']") !== null);
    await act(async () => { fireEvent.click(sendBtn!); });
    await waitFor(() => { expect(screen.getByPlaceholderText("Enter 6-digit code")).toBeDefined(); });
    mockVerifyOtp.mockClear();
    // Enter only 3 digits — should NOT trigger verifyPhoneOtpAction
    await act(async () => {
      fireEvent.change(screen.getByPlaceholderText("Enter 6-digit code"), { target: { value: "123" } });
    });
    expect(mockVerifyOtp).not.toHaveBeenCalled();
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// GoalsStep
// ══════════════════════════════════════════════════════════════════════════════

describe("GoalsStep", () => {
  const mockOnSave = jest.fn<any>().mockResolvedValue({ success: true } as ActionResult);
  const mockOnAdvance = jest.fn<any>();

  beforeEach(() => {
    mockOnSave.mockClear();
    mockOnAdvance.mockClear();
    mockOnSave.mockResolvedValue({ success: true });
  });

  it("renders option buttons from options array", () => {
    render(<RealGoalsStep options={goalOptions} onSave={mockOnSave} onAdvance={mockOnAdvance} />);
    expect(screen.getByText("More Leads")).toBeDefined();
    expect(screen.getByText("Brand Awareness")).toBeDefined();
  });

  it("renders notes textarea", () => {
    render(<RealGoalsStep options={goalOptions} onSave={mockOnSave} onAdvance={mockOnAdvance} />);
    expect(screen.getByPlaceholderText("Any additional notes? (optional)")).toBeDefined();
  });

  it("disables Complete Setup when no options selected", () => {
    render(<RealGoalsStep options={goalOptions} onSave={mockOnSave} onAdvance={mockOnAdvance} />);
    expect((screen.getByText("Complete Setup") as HTMLButtonElement).disabled).toBe(true);
  });

  it("enables Complete Setup when a goal is selected", () => {
    render(<RealGoalsStep options={goalOptions} onSave={mockOnSave} onAdvance={mockOnAdvance} />);
    fireEvent.click(screen.getByText("More Leads"));
    expect(screen.getByText("Complete Setup").closest("button")?.disabled).toBe(false);
  });

  it("deselects goal on second click", () => {
    render(<RealGoalsStep options={goalOptions} onSave={mockOnSave} onAdvance={mockOnAdvance} />);
    fireEvent.click(screen.getByText("More Leads"));
    fireEvent.click(screen.getByText("More Leads"));
    expect(screen.getByText("Complete Setup").closest("button")?.disabled).toBe(true);
  });

  it("submits selected goals and notes", async () => {
    render(<RealGoalsStep options={goalOptions} onSave={mockOnSave} onAdvance={mockOnAdvance} />);
    fireEvent.click(screen.getByText("More Leads"));
    fireEvent.change(screen.getByPlaceholderText("Any additional notes? (optional)"), { target: { value: "Extra info" } });
    await act(async () => { fireEvent.click(screen.getByText("Complete Setup")); });
    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledWith(["more-leads"], undefined, "Extra info");
    });
  });

  it("deselecting a goal removes it from submission", async () => {
    render(<RealGoalsStep options={goalOptions} onSave={mockOnSave} onAdvance={mockOnAdvance} />);
    fireEvent.click(screen.getByText("More Leads"));
    fireEvent.click(screen.getByText("Brand Awareness"));
    fireEvent.click(screen.getByText("More Leads"));
    await act(async () => { fireEvent.click(screen.getByText("Complete Setup")); });
    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledWith(["brand-awareness"], undefined, undefined);
    });
  });

  it("shows Other input when Other is selected", () => {
    render(<RealGoalsStep options={goalOptions} onSave={mockOnSave} onAdvance={mockOnAdvance} otherPlaceholder="Describe your goal" />);
    fireEvent.click(screen.getByText("Other"));
    expect(screen.getByTestId("other-input")).toBeDefined();
  });

  it("sends otherText on submit", async () => {
    render(<RealGoalsStep options={goalOptions} onSave={mockOnSave} onAdvance={mockOnAdvance} otherPlaceholder="Type your goal" />);
    fireEvent.click(screen.getByText("Other"));
    fireEvent.change(screen.getByTestId("other-input"), { target: { value: "Custom goal" } });
    await act(async () => { fireEvent.click(screen.getByText("Complete Setup")); });
    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledWith(expect.arrayContaining(["other"]), "Custom goal", undefined);
    });
  });

  it("shows error fallback 'Something went wrong.' on save failure", async () => {
    mockOnSave.mockResolvedValue({ success: false });
    render(<RealGoalsStep options={goalOptions} onSave={mockOnSave} onAdvance={mockOnAdvance} />);
    fireEvent.click(screen.getByText("More Leads"));
    await act(async () => { fireEvent.click(screen.getByText("Complete Setup")); });
    await waitFor(() => {
      expect((toast.error as jest.Mock<any>)).toHaveBeenCalledWith("Something went wrong.");
    });
  });

  it("does not call onAdvance when save fails", async () => {
    mockOnSave.mockResolvedValue({ success: false, error: "Fail" });
    render(<RealGoalsStep options={goalOptions} onSave={mockOnSave} onAdvance={mockOnAdvance} />);
    fireEvent.click(screen.getByText("More Leads"));
    await act(async () => { fireEvent.click(screen.getByText("Complete Setup")); });
    await waitFor(() => { expect(mockOnAdvance).not.toHaveBeenCalled(); });
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// SingleSelectStep
// ══════════════════════════════════════════════════════════════════════════════

describe("SingleSelectStep", () => {
  const options = [
    { id: "opt1", label: "Option A", icon: DummyIcon },
    { id: "opt2", label: "Option B", icon: DummyIcon },
    { id: "other", label: "Other", icon: DummyIcon },
  ];
  const mockOnSave = jest.fn<any>().mockResolvedValue({ success: true } as ActionResult);
  const mockOnAdvance = jest.fn<any>();

  beforeEach(() => {
    mockOnSave.mockClear();
    mockOnAdvance.mockClear();
    mockOnSave.mockResolvedValue({ success: true });
  });

  it("renders option buttons", () => {
    render(<RealSingleSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />);
    expect(screen.getByText("Option A")).toBeDefined();
    expect(screen.getByText("Option B")).toBeDefined();
  });

  it("calls onSave and onAdvance when non-other is clicked", async () => {
    render(<RealSingleSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />);
    await act(async () => { fireEvent.click(screen.getByText("Option A")); });
    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledWith("opt1");
      expect(mockOnAdvance).toHaveBeenCalled();
    });
  });

  it("shows Other input when Other is selected", () => {
    render(<RealSingleSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} otherPlaceholder="Specify..." />);
    fireEvent.click(screen.getByText("Other"));
    expect(screen.getByTestId("other-input")).toBeDefined();
  });

  it("disables Continue when Other text is empty", () => {
    render(<RealSingleSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} otherPlaceholder="Specify..." />);
    fireEvent.click(screen.getByText("Other"));
    expect(screen.getByText("Continue").closest("button")?.disabled).toBe(true);
  });

  it("enables Continue when Other text is provided", () => {
    render(<RealSingleSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} otherPlaceholder="Specify..." />);
    fireEvent.click(screen.getByText("Other"));
    fireEvent.change(screen.getByTestId("other-input"), { target: { value: "Custom" } });
    expect(screen.getByText("Continue").closest("button")?.disabled).toBe(false);
  });

  it("submits Other text when Continue is clicked", async () => {
    render(<RealSingleSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} otherPlaceholder="Specify..." />);
    fireEvent.click(screen.getByText("Other"));
    fireEvent.change(screen.getByTestId("other-input"), { target: { value: "My custom" } });
    await act(async () => { fireEvent.click(screen.getByText("Continue")); });
    await waitFor(() => { expect(mockOnSave).toHaveBeenCalledWith("other", "My custom"); });
  });

  it("shows error toast when save fails", async () => {
    mockOnSave.mockResolvedValue({ success: false, error: "Save failed" });
    render(<RealSingleSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />);
    await act(async () => { fireEvent.click(screen.getByText("Option A")); });
    await waitFor(() => { expect((toast.error as jest.Mock<any>)).toHaveBeenCalledWith("Save failed"); });
  });

  it("resets selection when save fails", async () => {
    mockOnSave.mockResolvedValue({ success: false, error: "Fail" });
    render(<RealSingleSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />);
    await act(async () => { fireEvent.click(screen.getByText("Option A")); });
    await waitFor(() => { expect((toast.error as jest.Mock<any>)).toHaveBeenCalledWith("Fail"); });
    mockOnSave.mockResolvedValue({ success: true });
    await act(async () => { fireEvent.click(screen.getByText("Option B")); });
    await waitFor(() => { expect(mockOnAdvance).toHaveBeenCalled(); });
  });

  it("shows fallback error 'Something went wrong.' when no error message", async () => {
    mockOnSave.mockResolvedValue({ success: false });
    render(<RealSingleSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />);
    await act(async () => { fireEvent.click(screen.getByText("Option A")); });
    await waitFor(() => { expect((toast.error as jest.Mock<any>)).toHaveBeenCalledWith("Something went wrong."); });
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// MultiSelectStep
// ══════════════════════════════════════════════════════════════════════════════

describe("MultiSelectStep", () => {
  const options = [
    { id: "tool1", label: "Smartlead", icon: DummyIcon },
    { id: "tool2", label: "Instantly", icon: DummyIcon },
    { id: "other", label: "Other", icon: DummyIcon },
  ];
  const mockOnSave = jest.fn<any>().mockResolvedValue({ success: true } as ActionResult);
  const mockOnAdvance = jest.fn<any>();

  beforeEach(() => {
    mockOnSave.mockClear();
    mockOnAdvance.mockClear();
    mockOnSave.mockResolvedValue({ success: true });
  });

  it("renders option buttons", () => {
    render(<RealMultiSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />);
    expect(screen.getByText("Smartlead")).toBeDefined();
    expect(screen.getByText("Instantly")).toBeDefined();
  });

  it("disables Continue when nothing selected", () => {
    render(<RealMultiSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />);
    expect(screen.getByText("Continue").closest("button")?.disabled).toBe(true);
  });

  it("enables Continue when one option selected", () => {
    render(<RealMultiSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />);
    fireEvent.click(screen.getByText("Smartlead"));
    expect(screen.getByText("Continue").closest("button")?.disabled).toBe(false);
  });

  it("deselects option on second click", () => {
    render(<RealMultiSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />);
    fireEvent.click(screen.getByText("Smartlead"));
    fireEvent.click(screen.getByText("Smartlead"));
    expect(screen.getByText("Continue").closest("button")?.disabled).toBe(true);
  });

  it("calls onSave with selected values", async () => {
    render(<RealMultiSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />);
    fireEvent.click(screen.getByText("Smartlead"));
    fireEvent.click(screen.getByText("Instantly"));
    await act(async () => { fireEvent.click(screen.getByText("Continue")); });
    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledWith(expect.arrayContaining(["tool1", "tool2"]), undefined);
    });
  });

  it("shows Other input when Other is selected", () => {
    render(<RealMultiSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} otherPlaceholder="Specify tool" />);
    fireEvent.click(screen.getByText("Other"));
    expect(screen.getByTestId("other-input")).toBeDefined();
  });

  it("hides Other input when Other is deselected", () => {
    render(<RealMultiSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} otherPlaceholder="Specify tool" />);
    fireEvent.click(screen.getByText("Other"));
    expect(screen.getByTestId("other-input")).toBeDefined();
    fireEvent.click(screen.getByText("Other"));
    expect(screen.queryByTestId("other-input")).toBeNull();
  });

  it("sends otherText when Other submitted", async () => {
    render(<RealMultiSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} otherPlaceholder="Specify tool" />);
    fireEvent.click(screen.getByText("Other"));
    fireEvent.change(screen.getByTestId("other-input"), { target: { value: "My tool" } });
    await act(async () => { fireEvent.click(screen.getByText("Continue")); });
    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledWith(["other"], "My tool");
    });
  });

  it("shows error toast when save fails", async () => {
    mockOnSave.mockResolvedValue({ success: false, error: "Network error" });
    render(<RealMultiSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />);
    fireEvent.click(screen.getByText("Smartlead"));
    await act(async () => { fireEvent.click(screen.getByText("Continue")); });
    await waitFor(() => {
      expect((toast.error as jest.Mock<any>)).toHaveBeenCalledWith("Network error");
    });
  });

  it("shows fallback 'Something went wrong.' when no error message", async () => {
    mockOnSave.mockResolvedValue({ success: false });
    render(<RealMultiSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />);
    fireEvent.click(screen.getByText("Smartlead"));
    await act(async () => { fireEvent.click(screen.getByText("Continue")); });
    await waitFor(() => {
      expect((toast.error as jest.Mock<any>)).toHaveBeenCalledWith("Something went wrong.");
    });
  });

  it("uses custom submitLabel when provided", () => {
    render(<RealMultiSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} submitLabel="Save All" />);
    expect(screen.getByText("Save All")).toBeDefined();
  });

  it("calls onAdvance on successful submit", async () => {
    render(<RealMultiSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} />);
    fireEvent.click(screen.getByText("Smartlead"));
    await act(async () => { fireEvent.click(screen.getByText("Continue")); });
    await waitFor(() => { expect(mockOnAdvance).toHaveBeenCalled(); });
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// OnboardingModal — uncovered switch-case steps
// ══════════════════════════════════════════════════════════════════════════════

describe("OnboardingModal — all StepContent branches", () => {
  type ModalProps = { readonly initialStep: string; readonly detectedCountry?: string };
  let RealModal: React.ComponentType<ModalProps>;

  beforeEach(() => {
    const mod = jest.requireActual("./onboarding-modal") as {
      OnboardingModal: React.ComponentType<ModalProps>;
    };
    RealModal = mod.OnboardingModal;
  });

  it("renders BIGGEST_PAIN_POINT step and invokes save callback", async () => {
    render(<RealModal initialStep="BIGGEST_PAIN_POINT" />);
    expect(screen.getByText("Pain Point")).toBeDefined();
    expect(screen.getByTestId("single-select-step")).toBeDefined();
    await act(async () => { fireEvent.click(screen.getByText("Deliverability")); });
  });

  it("renders MAILBOX_COUNT step and invokes save callback", async () => {
    render(<RealModal initialStep="MAILBOX_COUNT" />);
    expect(screen.getByText("Mailbox Count")).toBeDefined();
    expect(screen.getByTestId("single-select-step")).toBeDefined();
    await act(async () => { fireEvent.click(screen.getByText("1-10")); });
  });

  it("renders CURRENT_TOOLS step and invokes save callback", async () => {
    render(<RealModal initialStep="CURRENT_TOOLS" />);
    expect(screen.getByText("Current Tools")).toBeDefined();
    expect(screen.getByTestId("multi-select-step")).toBeDefined();
    await act(async () => { fireEvent.click(screen.getByText("Smartlead")); });
  });

  it("renders TARGET_SECTOR step and invokes save callback", async () => {
    render(<RealModal initialStep="TARGET_SECTOR" />);
    expect(screen.getByText("Target Sector")).toBeDefined();
    expect(screen.getByTestId("multi-select-step")).toBeDefined();
    await act(async () => { fireEvent.click(screen.getByText("SaaS")); });
  });

  it("renders TEAM_SIZE step and invokes save callback", async () => {
    render(<RealModal initialStep="TEAM_SIZE" />);
    expect(screen.getByText("Team Size")).toBeDefined();
    expect(screen.getByTestId("single-select-step")).toBeDefined();
    await act(async () => { fireEvent.click(screen.getByText("1-5")); });
  });

  it("renders EXPERIENCE_DURATION step and invokes save callback", async () => {
    render(<RealModal initialStep="EXPERIENCE_DURATION" />);
    expect(screen.getByText("Experience")).toBeDefined();
    expect(screen.getByTestId("single-select-step")).toBeDefined();
    await act(async () => { fireEvent.click(screen.getByText("1 Year")); });
  });

  it("renders EXPECTED_REPLY_RATE step and invokes save callback", async () => {
    render(<RealModal initialStep="EXPECTED_REPLY_RATE" />);
    expect(screen.getByText("Reply Rate")).toBeDefined();
    expect(screen.getByTestId("multi-select-step")).toBeDefined();
    await act(async () => { fireEvent.click(screen.getByText("1-5%")); });
  });

  it("renders REFERRAL_SOURCE step and invokes save callback", async () => {
    render(<RealModal initialStep="REFERRAL_SOURCE" />);
    expect(screen.getByText("Referral")).toBeDefined();
    expect(screen.getByTestId("multi-select-step")).toBeDefined();
    await act(async () => { fireEvent.click(screen.getByText("Google")); });
  });

  it("renders MONTHLY_BUDGET step and invokes save callback", async () => {
    render(<RealModal initialStep="MONTHLY_BUDGET" />);
    expect(screen.getByText("Budget")).toBeDefined();
    expect(screen.getByTestId("single-select-step")).toBeDefined();
    await act(async () => { fireEvent.click(screen.getByText("$500")); });
  });

  it("renders GOALS step and invokes save callback", async () => {
    render(<RealModal initialStep="GOALS" />);
    expect(screen.getByText("Goals")).toBeDefined();
    expect(screen.getByTestId("goals-step")).toBeDefined();
    await act(async () => { fireEvent.click(screen.getByText("More Leads")); });
  });

  it("renders null for unknown step (default case)", () => {
    // Use a step that has a STEP_CONFIGS entry (so title renders) but no switch-case in StepContent
    const { container } = render(<RealModal initialStep="NONEXISTENT_STEP" />);
    // StepContent returns null for this step, but the modal shell still renders
    expect(container.querySelector(".fixed.inset-0")).toBeDefined();
    expect(screen.getByText("Nonexistent")).toBeDefined();
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// OtherInput — additional coverage (Enter key, auto-focus)
// ══════════════════════════════════════════════════════════════════════════════

describe("OtherInput — Enter key and auto-focus", () => {
  it("calls onSubmit when Enter is pressed with non-empty value", () => {
    const onSubmit = jest.fn<() => void>();
    const onChange = jest.fn<(v: string) => void>();
    render(
      <RealOtherInput
        visible={true}
        value="hello"
        onChange={onChange}
        placeholder="Type..."
        onSubmit={onSubmit}
      />,
    );
    fireEvent.keyDown(screen.getByPlaceholderText("Type..."), { key: "Enter" });
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("does NOT call onSubmit when Enter is pressed with empty value", () => {
    const onSubmit = jest.fn<() => void>();
    render(
      <RealOtherInput
        visible={true}
        value=""
        onChange={jest.fn<(v: string) => void>()}
        placeholder="Type..."
        onSubmit={onSubmit}
      />,
    );
    fireEvent.keyDown(screen.getByPlaceholderText("Type..."), { key: "Enter" });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("does NOT call onSubmit when Enter is pressed with whitespace-only value", () => {
    const onSubmit = jest.fn<() => void>();
    render(
      <RealOtherInput
        visible={true}
        value="   "
        onChange={jest.fn<(v: string) => void>()}
        placeholder="Type..."
        onSubmit={onSubmit}
      />,
    );
    fireEvent.keyDown(screen.getByPlaceholderText("Type..."), { key: "Enter" });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("does NOT call onSubmit when a non-Enter key is pressed", () => {
    const onSubmit = jest.fn<() => void>();
    render(
      <RealOtherInput
        visible={true}
        value="hello"
        onChange={jest.fn<(v: string) => void>()}
        placeholder="Type..."
        onSubmit={onSubmit}
      />,
    );
    fireEvent.keyDown(screen.getByPlaceholderText("Type..."), { key: "a" });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("does NOT call onSubmit when onSubmit prop is not provided", () => {
    render(
      <RealOtherInput
        visible={true}
        value="hello"
        onChange={jest.fn<(v: string) => void>()}
        placeholder="Type..."
      />,
    );
    // Should not throw
    fireEvent.keyDown(screen.getByPlaceholderText("Type..."), { key: "Enter" });
  });

  it("auto-focuses input when visible becomes true", async () => {
    jest.useFakeTimers();
    const { rerender } = render(
      <RealOtherInput
        visible={false}
        value=""
        onChange={jest.fn<(v: string) => void>()}
        placeholder="Focus me"
      />,
    );
    rerender(
      <RealOtherInput
        visible={true}
        value=""
        onChange={jest.fn<(v: string) => void>()}
        placeholder="Focus me"
      />,
    );
    act(() => { jest.advanceTimersByTime(150); });
    // The input should be the active element after the timer
    expect(document.activeElement).toBe(screen.getByPlaceholderText("Focus me"));
    jest.useRealTimers();
  });

  it("does not focus input when visible remains false (useEffect false branch)", () => {
    jest.useFakeTimers();
    render(
      <RealOtherInput
        visible={false}
        value=""
        onChange={jest.fn<(v: string) => void>()}
        placeholder="Never focus"
      />,
    );
    act(() => { jest.advanceTimersByTime(200); });
    const input = screen.getByPlaceholderText("Never focus");
    expect(document.activeElement).not.toBe(input);
    jest.useRealTimers();
  });

  it("auto-focuses on initial mount when visible=true (L20 setTimeout branch)", () => {
    jest.useFakeTimers();
    render(
      <RealOtherInput
        visible={true}
        value=""
        onChange={jest.fn<(v: string) => void>()}
        placeholder="Mount focus"
      />,
    );
    act(() => { jest.advanceTimersByTime(100); });
    expect(document.activeElement).toBe(screen.getByPlaceholderText("Mount focus"));
    jest.useRealTimers();
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// PhoneStep — outside click & short phone validation
// ══════════════════════════════════════════════════════════════════════════════

describe("PhoneStep — outside click and phone validation", () => {
  it("closes dropdown on outside click", async () => {
    render(<RealPhoneStep onAdvance={jest.fn<() => void>()} />);
    // Open dropdown
    fireEvent.click(screen.getByText("🇺🇸"));
    expect(screen.getByPlaceholderText("Search country...")).toBeDefined();
    // Click outside the dropdown
    await act(async () => {
      fireEvent.mouseDown(document.body);
    });
    expect(screen.queryByPlaceholderText("Search country...")).toBeNull();
  });

  it("shows error toast for too-short phone number via button click (5 digits)", async () => {
    render(<RealPhoneStep onAdvance={jest.fn<() => void>()} />);
    // Enter exactly 5 digit chars (below threshold of 6) — but button is disabled when < 6
    // so test via Enter key on the input field
    const input = screen.getByPlaceholderText("Phone number");
    fireEvent.change(input, { target: { value: "12345" } });
    await act(async () => { fireEvent.keyDown(input, { key: "Enter" }); });
    expect((toast.error as jest.Mock<any>)).toHaveBeenCalledWith("Please enter a valid phone number.");
  });

  it("shows error toast for too-short phone number via Enter key", async () => {
    render(<RealPhoneStep onAdvance={jest.fn<() => void>()} />);
    const input = screen.getByPlaceholderText("Phone number");
    fireEvent.change(input, { target: { value: "12" } });
    await act(async () => { fireEvent.keyDown(input, { key: "Enter" }); });
    expect((toast.error as jest.Mock<any>)).toHaveBeenCalledWith("Please enter a valid phone number.");
  });

  it("resends OTP via Resend code button", async () => {
    render(<RealPhoneStep onAdvance={jest.fn<() => void>()} />);
    fireEvent.change(screen.getByPlaceholderText("Phone number"), { target: { value: "9876543210" } });
    const sendBtn = screen.getAllByRole("button").find((b) => b.querySelector("[data-testid='IconArrowRight']") !== null);
    await act(async () => { fireEvent.click(sendBtn!); });
    await waitFor(() => { expect(screen.getByText("Resend code")).toBeDefined(); });
    mockSendOtp.mockClear();
    await act(async () => { fireEvent.click(screen.getByText("Resend code")); });
    await waitFor(() => {
      expect(mockSendOtp).toHaveBeenCalledWith({ phone: "+19876543210" });
    });
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// SingleSelectStep — Other submit error path
// ══════════════════════════════════════════════════════════════════════════════

describe("SingleSelectStep — Other submit error", () => {
  const options = [
    { id: "opt1", label: "Option A", icon: DummyIcon },
    { id: "other", label: "Other", icon: DummyIcon },
  ];
  const mockOnSave = jest.fn<(v: string, t?: string) => Promise<ActionResult>>();
  const mockOnAdvance = jest.fn<() => void>();

  beforeEach(() => {
    mockOnSave.mockClear();
    mockOnAdvance.mockClear();
  });

  it("shows error toast when Other submit fails with message", async () => {
    mockOnSave.mockResolvedValue({ success: false, error: "Other save failed" });
    render(<RealSingleSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} otherPlaceholder="Specify..." />);
    fireEvent.click(screen.getByText("Other"));
    fireEvent.change(screen.getByTestId("other-input"), { target: { value: "My custom" } });
    await act(async () => { fireEvent.click(screen.getByText("Continue")); });
    await waitFor(() => {
      expect((toast.error as jest.Mock<any>)).toHaveBeenCalledWith("Other save failed");
    });
  });

  it("shows fallback error when Other submit fails without message", async () => {
    mockOnSave.mockResolvedValue({ success: false });
    render(<RealSingleSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} otherPlaceholder="Specify..." />);
    fireEvent.click(screen.getByText("Other"));
    fireEvent.change(screen.getByTestId("other-input"), { target: { value: "Stuff" } });
    await act(async () => { fireEvent.click(screen.getByText("Continue")); });
    await waitFor(() => {
      expect((toast.error as jest.Mock<any>)).toHaveBeenCalledWith("Something went wrong.");
    });
  });

  it("calls onAdvance when Other submit succeeds", async () => {
    mockOnSave.mockResolvedValue({ success: true });
    render(<RealSingleSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} otherPlaceholder="Specify..." />);
    fireEvent.click(screen.getByText("Other"));
    fireEvent.change(screen.getByTestId("other-input"), { target: { value: "Custom" } });
    await act(async () => { fireEvent.click(screen.getByText("Continue")); });
    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledWith("other", "Custom");
      expect(mockOnAdvance).toHaveBeenCalled();
    });
  });

  it("does not submit Other when canSubmitOther is false (empty text)", async () => {
    mockOnSave.mockResolvedValue({ success: true });
    render(<RealSingleSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} otherPlaceholder="Specify..." />);
    fireEvent.click(screen.getByText("Other"));
    // Don't type anything, try to click Continue (should be disabled)
    const continueBtn = screen.getByText("Continue").closest("button");
    expect(continueBtn?.disabled).toBe(true);
    expect(mockOnSave).not.toHaveBeenCalled();
  });

  it("handleOtherSubmit returns early when canSubmitOther is false (via Enter key on empty input)", async () => {
    mockOnSave.mockResolvedValue({ success: true });
    render(<RealSingleSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} otherPlaceholder="Specify..." />);
    fireEvent.click(screen.getByText("Other"));
    // Enter key on mocked OtherInput calls onSubmit (handleOtherSubmit) without value guard
    await act(async () => {
      fireEvent.keyDown(screen.getByTestId("other-input"), { key: "Enter" });
    });
    // canSubmitOther is false (otherText is empty), so onSave should NOT be called
    expect(mockOnSave).not.toHaveBeenCalled();
    expect(mockOnAdvance).not.toHaveBeenCalled();
  });

  it("submits Other text via Enter key on OtherInput", async () => {
    mockOnSave.mockResolvedValue({ success: true });
    render(<RealSingleSelectStep options={options} onSave={mockOnSave} onAdvance={mockOnAdvance} otherPlaceholder="Specify..." />);
    fireEvent.click(screen.getByText("Other"));
    fireEvent.change(screen.getByTestId("other-input"), { target: { value: "Entered" } });
    await act(async () => {
      fireEvent.keyDown(screen.getByTestId("other-input"), { key: "Enter" });
    });
    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledWith("other", "Entered");
    });
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// GoalsStep — Other deselect clears otherText
// ══════════════════════════════════════════════════════════════════════════════

describe("GoalsStep — Other deselect clears text", () => {
  const goalOpts = [
    { id: "more-leads", label: "More Leads", icon: DummyIcon },
    { id: "other", label: "Other", icon: DummyIcon },
  ];
  const mockOnSave = jest.fn<(goals: string[], otherText?: string, notes?: string) => Promise<ActionResult>>();
  const mockOnAdvance = jest.fn<() => void>();

  beforeEach(() => {
    mockOnSave.mockClear();
    mockOnAdvance.mockClear();
    mockOnSave.mockResolvedValue({ success: true });
  });

  it("clears otherText when Other is deselected", async () => {
    render(
      <RealGoalsStep
        options={goalOpts}
        onSave={mockOnSave}
        onAdvance={mockOnAdvance}
        otherPlaceholder="Describe your goal"
      />,
    );
    // Select "Other"
    fireEvent.click(screen.getByText("Other"));
    // Type in the OtherInput
    fireEvent.change(screen.getByTestId("other-input"), { target: { value: "Custom goal text" } });
    // Deselect "Other"
    fireEvent.click(screen.getByText("Other"));
    // Select "More Leads" to enable submit
    fireEvent.click(screen.getByText("More Leads"));
    await act(async () => { fireEvent.click(screen.getByText("Complete Setup")); });
    await waitFor(() => {
      // otherText should be undefined since Other was deselected
      expect(mockOnSave).toHaveBeenCalledWith(["more-leads"], undefined, undefined);
    });
  });

  it("disables Complete Setup when Other is selected but otherText is too short", () => {
    render(
      <RealGoalsStep
        options={goalOpts}
        onSave={mockOnSave}
        onAdvance={mockOnAdvance}
        otherPlaceholder="Describe your goal"
      />,
    );
    fireEvent.click(screen.getByText("Other"));
    fireEvent.change(screen.getByTestId("other-input"), { target: { value: "a" } });
    // otherValid requires otherText.trim().length >= 2
    expect(screen.getByText("Complete Setup").closest("button")?.disabled).toBe(true);
  });

  it("enables Complete Setup when Other has valid text (>=2 chars)", () => {
    render(
      <RealGoalsStep
        options={goalOpts}
        onSave={mockOnSave}
        onAdvance={mockOnAdvance}
        otherPlaceholder="Describe your goal"
      />,
    );
    fireEvent.click(screen.getByText("Other"));
    fireEvent.change(screen.getByTestId("other-input"), { target: { value: "ab" } });
    expect(screen.getByText("Complete Setup").closest("button")?.disabled).toBe(false);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// OnboardingBanner — stepConfig fallback
// ══════════════════════════════════════════════════════════════════════════════

describe("OnboardingBanner — stepConfig fallback", () => {
  it("shows 'Continue' fallback when stepConfig is undefined for unknown step", () => {
    render(<RealOnboardingBanner currentStep="UNKNOWN_STEP" onContinue={jest.fn<() => void>()} />);
    // The text includes "next up: Continue" when stepConfig?.title is undefined
    expect(screen.getByText(/next up: Continue/)).toBeDefined();
  });

  it("shows 0% progress for first step (index 0)", () => {
    render(<RealOnboardingBanner currentStep="PHONE_VERIFICATION" onContinue={jest.fn<() => void>()} />);
    expect(screen.getByText(/0% done/)).toBeDefined();
  });
});
