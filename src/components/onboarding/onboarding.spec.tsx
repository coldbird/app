import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";

// Mock fetch for OnboardingWrapper geo detection
global.fetch = jest.fn<any>().mockResolvedValue({
  json: () => Promise.resolve({ country: "US", region: "CA", city: "SF", timezone: "America/Los_Angeles", ip: "1.2.3.4" }),
});

// Mock next/navigation
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: jest.fn<any>(), push: jest.fn<any>() }),
}));

// Mock sonner
jest.mock("sonner", () => ({
  toast: { success: jest.fn<any>(), error: jest.fn<any>() },
}));

// UI mocks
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

// Icons
jest.mock("@tabler/icons-react", () => ({
  IconRocket: () => <svg data-testid="icon-rocket" />,
  IconArrowRight: () => <svg data-testid="icon-arrow-right" />,
  IconLoader2: () => <svg data-testid="icon-loader" />,
  IconCheck: () => <svg data-testid="icon-check" />,
}));

// Mock utils
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

// Mock shared
jest.mock("@/components/shared", () => ({
  EmptyState: ({ title }: any) => <div data-testid="empty-state">{title}</div>,
}));

// Mock onboarding-constants
jest.mock("./onboarding-constants", () => ({
  ONBOARDING_STEPS: ["PHONE_VERIFICATION", "WHATSAPP_CONSENT", "MARKETING_FOCUS", "GOALS"],
  STEP_CONFIGS: {
    PHONE_VERIFICATION: { title: "Phone Verification", subtitle: "Verify your phone" },
    WHATSAPP_CONSENT: { title: "WhatsApp", subtitle: "Enable WhatsApp" },
    MARKETING_FOCUS: { title: "Marketing", subtitle: "Your focus" },
    GOALS: { title: "Goals", subtitle: "Your goals" },
  },
  MARKETING_FOCUS_OPTIONS: [
    { id: "b2b", label: "B2B", icon: () => React.createElement("svg") },
    { id: "b2c", label: "B2C", icon: () => React.createElement("svg") },
  ],
  BUSINESS_TYPE_OPTIONS: [],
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
    { id: "more-leads", label: "More Leads", icon: () => React.createElement("svg") },
    { id: "brand-awareness", label: "Brand Awareness", icon: () => React.createElement("svg") },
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
    GOALS: "",
  },
}));

// Mock child onboarding components for OnboardingModal / OnboardingWrapper
jest.mock("./phone-step", () => ({
  PhoneStep: () => <div data-testid="phone-step" />,
}));
jest.mock("./whatsapp-consent-step", () => ({
  WhatsappConsentStep: () => <div data-testid="whatsapp-step" />,
}));

// Mock OnboardingModal for OnboardingWrapper tests
jest.mock("./onboarding-modal", () => ({
  OnboardingModal: ({ initialStep }: any) => <div data-testid="onboarding-modal">{initialStep}</div>,
}));

// Mock OnboardingBanner for OnboardingWrapper tests
jest.mock("./onboarding-banner", () => ({
  OnboardingBanner: ({ currentStep, onContinue }: any) => (
    <div data-testid="onboarding-banner">
      {currentStep}
      <button onClick={onContinue}>Continue</button>
    </div>
  ),
}));

// Mock other-input for GoalsStep / SingleSelectStep / MultiSelectStep
jest.mock("./other-input", () => ({
  OtherInput: ({ visible, value, onChange, placeholder }: any) => (
    visible ? <input data-testid="other-input" value={value} onChange={(e: any) => onChange(e.target.value)} placeholder={placeholder} /> : null
  ),
}));

// Mock onboarding actions
jest.mock("@/actions/onboarding.actions", () => ({
  saveGeoDataAction: jest.fn<any>(),
  saveMarketingFocusAction: jest.fn<any>(),
  saveBusinessTypeAction: jest.fn<any>(),
  saveBiggestPainPointAction: jest.fn<any>(),
  saveMailboxCountAction: jest.fn<any>(),
  saveCurrentToolsAction: jest.fn<any>(),
  saveTargetSectorsAction: jest.fn<any>(),
  saveTeamSizeAction: jest.fn<any>(),
  saveExperienceDurationAction: jest.fn<any>(),
  saveExpectedReplyRateAction: jest.fn<any>(),
  saveReferralSourceAction: jest.fn<any>(),
  saveMonthlyBudgetAction: jest.fn<any>(),
  saveGoalsAction: jest.fn<any>(),
}));

// Get real components via requireActual for direct testing
const { OtherInput: RealOtherInput } = jest.requireActual("./other-input") as any;
const { OnboardingBanner: RealOnboardingBanner } = jest.requireActual("./onboarding-banner") as any;

// Import components that use mocked dependencies
import { OnboardingWrapper } from "./onboarding-wrapper";
import { GoalsStep } from "./goals-step";
import { SingleSelectStep } from "./single-select-step";
import { MultiSelectStep } from "./multi-select-step";

// ─── Test Data ───────────────────────────────────────────────────────────────

const DummyIcon = () => React.createElement("svg");

const testOptions = [
  { id: "option-a", label: "Option A", icon: DummyIcon },
  { id: "option-b", label: "Option B", icon: DummyIcon },
  { id: "option-c", label: "Option C", icon: DummyIcon },
];

// ─── OtherInput ──────────────────────────────────────────────────────────────

describe("OtherInput", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders input with placeholder when visible", () => {
    const onChange = jest.fn<any>();
    render(<RealOtherInput visible={true} value="" onChange={onChange} placeholder="Specify here" />);
    const input = screen.getByPlaceholderText("Specify here");
    expect(input).toBeDefined();
  });

  it("calls onChange when typing", () => {
    const onChange = jest.fn<any>();
    render(<RealOtherInput visible={true} value="" onChange={onChange} placeholder="Type..." />);
    const input = screen.getByPlaceholderText("Type...");
    fireEvent.change(input, { target: { value: "hello" } });
    expect(onChange).toHaveBeenCalledWith("hello");
  });

  it("hides input when visible is false", () => {
    const onChange = jest.fn<any>();
    const { container } = render(
      <RealOtherInput visible={false} value="" onChange={onChange} placeholder="Type..." />,
    );
    // The outer div should have max-h-0 and opacity-0 classes
    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.className).toContain("max-h-0");
    expect(wrapper.className).toContain("opacity-0");
  });
});

// ─── OnboardingBanner ────────────────────────────────────────────────────────

describe("OnboardingBanner", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders 'Complete your setup' heading", () => {
    render(<RealOnboardingBanner currentStep="WHATSAPP_CONSENT" onContinue={jest.fn<any>()} />);
    expect(screen.getByText("Complete your setup")).toBeDefined();
  });

  it("shows progress percentage", () => {
    // WHATSAPP_CONSENT is index 1 of 4 steps → 25%
    render(<RealOnboardingBanner currentStep="WHATSAPP_CONSENT" onContinue={jest.fn<any>()} />);
    expect(screen.getByText(/25% done/)).toBeDefined();
  });

  it("shows Continue button", () => {
    render(<RealOnboardingBanner currentStep="MARKETING_FOCUS" onContinue={jest.fn<any>()} />);
    expect(screen.getByText("Continue")).toBeDefined();
  });

  it("calls onContinue when Continue button is clicked", () => {
    const onContinue = jest.fn<any>();
    render(<RealOnboardingBanner currentStep="GOALS" onContinue={onContinue} />);
    fireEvent.click(screen.getByText("Continue"));
    expect(onContinue).toHaveBeenCalledTimes(1);
  });
});

// ─── OnboardingWrapper ───────────────────────────────────────────────────────

describe("OnboardingWrapper", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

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
});

// ─── GoalsStep ───────────────────────────────────────────────────────────────

describe("GoalsStep", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders option buttons from options array", () => {
    const onSave = jest.fn<any>();
    const onAdvance = jest.fn<any>();
    render(<GoalsStep options={testOptions} onSave={onSave} onAdvance={onAdvance} />);
    expect(screen.getByText("Option A")).toBeDefined();
    expect(screen.getByText("Option B")).toBeDefined();
    expect(screen.getByText("Option C")).toBeDefined();
  });

  it("renders notes textarea", () => {
    const onSave = jest.fn<any>();
    const onAdvance = jest.fn<any>();
    render(<GoalsStep options={testOptions} onSave={onSave} onAdvance={onAdvance} />);
    expect(screen.getByPlaceholderText("Any additional notes? (optional)")).toBeDefined();
  });

  it("submit button is disabled when no options are selected", () => {
    const onSave = jest.fn<any>();
    const onAdvance = jest.fn<any>();
    render(<GoalsStep options={testOptions} onSave={onSave} onAdvance={onAdvance} />);
    const submitBtn = screen.getByText("Complete Setup");
    expect(submitBtn).toBeDefined();
    expect((submitBtn as HTMLButtonElement).disabled).toBe(true);
  });
});

// ─── SingleSelectStep ────────────────────────────────────────────────────────

describe("SingleSelectStep", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders option buttons", () => {
    const onSave = jest.fn<any>();
    const onAdvance = jest.fn<any>();
    render(<SingleSelectStep options={testOptions} onSave={onSave} onAdvance={onAdvance} />);
    expect(screen.getByText("Option A")).toBeDefined();
    expect(screen.getByText("Option B")).toBeDefined();
    expect(screen.getByText("Option C")).toBeDefined();
  });

  it("calls onSave when a non-other option is clicked", () => {
    const onSave = jest.fn<any>().mockResolvedValue({ success: true });
    const onAdvance = jest.fn<any>();
    render(<SingleSelectStep options={testOptions} onSave={onSave} onAdvance={onAdvance} />);
    fireEvent.click(screen.getByText("Option A"));
    expect(onSave).toHaveBeenCalledWith("option-a");
  });

  it("only one option can be selected at a time", () => {
    const onSave = jest.fn<any>().mockResolvedValue({ success: true });
    const onAdvance = jest.fn<any>();
    render(<SingleSelectStep options={testOptions} onSave={onSave} onAdvance={onAdvance} />);

    fireEvent.click(screen.getByText("Option B"));
    // SingleSelectStep saves immediately on click with a single value (not array)
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledWith("option-b");
  });
});

// ─── MultiSelectStep ────────────────────────────────────────────────────────

describe("MultiSelectStep", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders option buttons", () => {
    const onSave = jest.fn<any>();
    const onAdvance = jest.fn<any>();
    render(<MultiSelectStep options={testOptions} onSave={onSave} onAdvance={onAdvance} />);
    expect(screen.getByText("Option A")).toBeDefined();
    expect(screen.getByText("Option B")).toBeDefined();
    expect(screen.getByText("Option C")).toBeDefined();
  });

  it("multiple options can be selected", () => {
    const onSave = jest.fn<any>().mockResolvedValue({ success: true });
    const onAdvance = jest.fn<any>();
    render(<MultiSelectStep options={testOptions} onSave={onSave} onAdvance={onAdvance} />);

    fireEvent.click(screen.getByText("Option A"));
    fireEvent.click(screen.getByText("Option C"));

    // Submit button should now be enabled
    const submitBtn = screen.getByText("Continue");
    expect((submitBtn as HTMLButtonElement).disabled).toBe(false);
  });

  it("submit button is disabled when no options are selected", () => {
    const onSave = jest.fn<any>();
    const onAdvance = jest.fn<any>();
    render(<MultiSelectStep options={testOptions} onSave={onSave} onAdvance={onAdvance} />);
    const submitBtn = screen.getByText("Continue");
    expect((submitBtn as HTMLButtonElement).disabled).toBe(true);
  });

  it("uses custom submitLabel when provided", () => {
    const onSave = jest.fn<any>();
    const onAdvance = jest.fn<any>();
    render(
      <MultiSelectStep options={testOptions} onSave={onSave} onAdvance={onAdvance} submitLabel="Save All" />,
    );
    expect(screen.getByText("Save All")).toBeDefined();
  });
});
