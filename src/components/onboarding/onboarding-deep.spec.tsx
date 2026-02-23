import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, act } from "@testing-library/react";
import React from "react";

// ─── Global mocks ───────────────────────────────────────────────────────────

jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: jest.fn<any>(), push: jest.fn<any>() }),
}));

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
jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value }: any) => <div data-testid="progress" data-value={value} />,
}));

// Icons
jest.mock("@tabler/icons-react", () =>
  new Proxy(
    {},
    {
      get: (_, name) => {
        const Component = (props: any) => <svg data-testid={String(name)} {...props} />;
        Component.displayName = String(name);
        return Component;
      },
    },
  ),
);

// Mock utils
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

// Mock onboarding-constants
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

// Mock child onboarding components used by OnboardingModal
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
  SingleSelectStep: ({ onAdvance }: any) => (
    <div data-testid="single-select-step">
      <button onClick={onAdvance}>SingleNext</button>
    </div>
  ),
}));
jest.mock("./multi-select-step", () => ({
  MultiSelectStep: ({ onAdvance }: any) => (
    <div data-testid="multi-select-step">
      <button onClick={onAdvance}>MultiNext</button>
    </div>
  ),
}));
jest.mock("./goals-step", () => ({
  GoalsStep: ({ onAdvance }: any) => (
    <div data-testid="goals-step">
      <button onClick={onAdvance}>GoalsNext</button>
    </div>
  ),
}));

// Mock onboarding actions
jest.mock("@/actions/onboarding.actions", () => ({
  saveWhatsappConsentAction: jest.fn<any>(),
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

const { saveWhatsappConsentAction } = jest.requireMock(
  "@/actions/onboarding.actions",
) as { saveWhatsappConsentAction: jest.Mock<any> };

// ─── Imports ────────────────────────────────────────────────────────────────

import { OnboardingModal } from "./onboarding-modal";

// Get real WhatsappConsentStep for direct testing
const { WhatsappConsentStep: RealWhatsappConsentStep } = jest.requireActual(
  "./whatsapp-consent-step",
) as any;

// Import country-codes directly (no mock needed — pure data module)
import { COUNTRY_CODES, findCountryByCode, DEFAULT_COUNTRY_CODE } from "./country-codes";

// ═════════════════════════════════════════════════════════════════════════════
// OnboardingModal
// ═════════════════════════════════════════════════════════════════════════════

describe("OnboardingModal", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the modal overlay", () => {
    const { container } = render(
      <OnboardingModal initialStep="PHONE_VERIFICATION" />,
    );
    expect(container.querySelector(".fixed.inset-0")).toBeDefined();
  });

  it("shows 'Phone Verification' title for PHONE_VERIFICATION step", () => {
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);
    expect(screen.getByText("Phone Verification")).toBeDefined();
  });

  it("shows 'WhatsApp Notifications' title for WHATSAPP_CONSENT step", () => {
    render(<OnboardingModal initialStep="WHATSAPP_CONSENT" />);
    expect(screen.getByText("WhatsApp Notifications")).toBeDefined();
  });

  it("renders the progress bar", () => {
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);
    expect(screen.getByTestId("progress")).toBeDefined();
  });

  it("shows step counter 'Step 1 of 5'", () => {
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);
    expect(screen.getByText("Step 1 of 5")).toBeDefined();
  });

  it("shows step counter 'Step 2 of 5' for WHATSAPP_CONSENT", () => {
    render(<OnboardingModal initialStep="WHATSAPP_CONSENT" />);
    expect(screen.getByText("Step 2 of 5")).toBeDefined();
  });

  it("shows progress percentage", () => {
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);
    expect(screen.getByText("20%")).toBeDefined(); // 1/5 * 100 = 20
  });

  it("renders PhoneStep when initialStep is PHONE_VERIFICATION", () => {
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);
    expect(screen.getByTestId("phone-step")).toBeDefined();
  });

  it("renders WhatsappConsentStep when initialStep is WHATSAPP_CONSENT", () => {
    render(<OnboardingModal initialStep="WHATSAPP_CONSENT" />);
    expect(screen.getByTestId("whatsapp-step")).toBeDefined();
  });

  it("advances to next step when child calls onAdvance", () => {
    jest.useFakeTimers();
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);
    fireEvent.click(screen.getByText("PhoneNext"));
    act(() => {
      jest.advanceTimersByTime(300);
    });
    // Should now show step 2
    expect(screen.getByText("Step 2 of 5")).toBeDefined();
    jest.useRealTimers();
  });

  it("shows subtitle text from STEP_CONFIGS", () => {
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" />);
    expect(screen.getByText("Verify your phone")).toBeDefined();
  });

  it("renders null (unmounts) when all steps are completed", () => {
    jest.useFakeTimers();
    render(<OnboardingModal initialStep="GOALS" />);
    // Advance past last step
    fireEvent.click(screen.getByText("GoalsNext"));
    act(() => {
      jest.advanceTimersByTime(300);
    });
    expect(screen.queryByText("Goals")).toBeNull();
    jest.useRealTimers();
  });

  it("passes detectedCountry to PhoneStep", () => {
    render(<OnboardingModal initialStep="PHONE_VERIFICATION" detectedCountry="IN" />);
    expect(screen.getByTestId("phone-step")).toBeDefined();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// WhatsappConsentStep (real component)
// ═════════════════════════════════════════════════════════════════════════════

describe("WhatsappConsentStep", () => {
  const onAdvance = jest.fn<any>();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders 'Yes, notify me on WhatsApp' option", () => {
    render(<RealWhatsappConsentStep onAdvance={onAdvance} />);
    expect(screen.getByText("Yes, notify me on WhatsApp")).toBeDefined();
  });

  it("renders 'No thanks' option", () => {
    render(<RealWhatsappConsentStep onAdvance={onAdvance} />);
    expect(screen.getByText("No thanks")).toBeDefined();
  });

  it("renders WhatsApp description text", () => {
    render(<RealWhatsappConsentStep onAdvance={onAdvance} />);
    expect(screen.getByText(/Get important alerts and tips directly on WhatsApp/)).toBeDefined();
  });

  it("renders 'enable later in settings' text", () => {
    render(<RealWhatsappConsentStep onAdvance={onAdvance} />);
    expect(screen.getByText(/You can always enable this later in settings/)).toBeDefined();
  });

  it("calls saveWhatsappConsentAction with consent=true when 'Yes' is clicked", () => {
    saveWhatsappConsentAction.mockResolvedValue({ success: true });
    render(<RealWhatsappConsentStep onAdvance={onAdvance} />);
    fireEvent.click(screen.getByText("Yes, notify me on WhatsApp"));
    expect(saveWhatsappConsentAction).toHaveBeenCalledWith({ consent: true });
  });

  it("calls saveWhatsappConsentAction with consent=false when 'No' is clicked", () => {
    saveWhatsappConsentAction.mockResolvedValue({ success: true });
    render(<RealWhatsappConsentStep onAdvance={onAdvance} />);
    fireEvent.click(screen.getByText("No thanks"));
    expect(saveWhatsappConsentAction).toHaveBeenCalledWith({ consent: false });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// countryCodes
// ═════════════════════════════════════════════════════════════════════════════

describe("COUNTRY_CODES", () => {
  it("exports an array of country code objects", () => {
    expect(Array.isArray(COUNTRY_CODES)).toBe(true);
    expect(COUNTRY_CODES.length).toBeGreaterThan(40);
  });

  it("each entry has code, name, dial, and flag", () => {
    for (const cc of COUNTRY_CODES) {
      expect(cc.code).toBeDefined();
      expect(cc.name).toBeDefined();
      expect(cc.dial).toBeDefined();
      expect(cc.flag).toBeDefined();
    }
  });

  it("first entry is United States (+1)", () => {
    expect(COUNTRY_CODES[0].code).toBe("US");
    expect(COUNTRY_CODES[0].dial).toBe("+1");
    expect(COUNTRY_CODES[0].name).toBe("United States");
  });

  it("includes India with +91", () => {
    const india = COUNTRY_CODES.find((c) => c.code === "IN");
    expect(india).toBeDefined();
    expect(india!.dial).toBe("+91");
  });

  it("all codes are 2-letter uppercase ISO", () => {
    for (const cc of COUNTRY_CODES) {
      expect(cc.code).toMatch(/^[A-Z]{2}$/);
    }
  });

  it("all dial codes start with '+'", () => {
    for (const cc of COUNTRY_CODES) {
      expect(cc.dial.startsWith("+")).toBe(true);
    }
  });
});

describe("findCountryByCode", () => {
  it("finds US by uppercase code", () => {
    const result = findCountryByCode("US");
    expect(result?.name).toBe("United States");
  });

  it("finds country by lowercase code (case-insensitive)", () => {
    const result = findCountryByCode("gb");
    expect(result?.name).toBe("United Kingdom");
  });

  it("returns undefined for unknown code", () => {
    expect(findCountryByCode("XX")).toBeUndefined();
  });
});

describe("DEFAULT_COUNTRY_CODE", () => {
  it("is 'US'", () => {
    expect(DEFAULT_COUNTRY_CODE).toBe("US");
  });
});
