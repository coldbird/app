import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";

// ── UI mocks ──────────────────────────────────────────────────
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} {...props}>{children}</button>
  ),
}));
jest.mock("@/components/ui/input", () => ({
  Input: React.forwardRef((props: any, ref: any) => <input ref={ref} {...props} />),
}));
jest.mock("sonner", () => ({ toast: { error: jest.fn<any>(), success: jest.fn<any>() } }));

// ── Icons ─────────────────────────────────────────────────────
jest.mock("@tabler/icons-react", () => ({
  IconLoader2: () => <svg data-testid="icon-loader" />,
  IconArrowRight: () => <svg data-testid="icon-arrow-right" />,
  IconCircleCheck: () => <svg data-testid="icon-circle-check" />,
  IconChevronDown: () => <svg data-testid="icon-chevron-down" />,
}));

// ── Action mocks ──────────────────────────────────────────────
const mockSendOtp = jest.fn<any>();
const mockVerifyOtp = jest.fn<any>();
jest.mock("@/actions/onboarding.actions", () => ({
  sendPhoneOtpAction: (...args: any[]) => mockSendOtp(...args),
  verifyPhoneOtpAction: (...args: any[]) => mockVerifyOtp(...args),
}));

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
    return map[code] ?? null;
  },
  DEFAULT_COUNTRY_CODE: "US",
}));

// ── Imports ───────────────────────────────────────────────────
import { PhoneStep } from "./phone-step";

// ═════════════════════════════════════════════════════════════════
// PhoneStep
// ═════════════════════════════════════════════════════════════════

describe("PhoneStep", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it("renders phone number input", () => {
    render(<PhoneStep onAdvance={jest.fn<any>()} />);
    expect(screen.getByPlaceholderText("Phone number")).toBeDefined();
  });

  it("renders default country flag and dial code (US)", () => {
    render(<PhoneStep onAdvance={jest.fn<any>()} />);
    expect(screen.getByText("🇺🇸")).toBeDefined();
    expect(screen.getByText("+1")).toBeDefined();
  });

  it("renders detected country when provided", () => {
    render(<PhoneStep onAdvance={jest.fn<any>()} detectedCountry="IN" />);
    expect(screen.getByText("🇮🇳")).toBeDefined();
    expect(screen.getByText("+91")).toBeDefined();
  });

  it("renders SMS helper text", () => {
    render(<PhoneStep onAdvance={jest.fn<any>()} />);
    expect(screen.getByText(/send a verification code via SMS/)).toBeDefined();
  });

  it("disables send button when phone is too short", () => {
    render(<PhoneStep onAdvance={jest.fn<any>()} />);
    // The arrow-right button should be disabled when number is empty
    // Find button that contains the arrow icon
    const buttons = screen.getAllByRole("button");
    const arrowBtn = buttons.find(
      (b) => b.querySelector("[data-testid='icon-arrow-right']") !== null,
    );
    expect(arrowBtn?.hasAttribute("disabled")).toBe(true);
  });

  it("enables send button when phone has 6+ digits", () => {
    render(<PhoneStep onAdvance={jest.fn<any>()} />);
    const input = screen.getByPlaceholderText("Phone number");
    fireEvent.change(input, { target: { value: "1234567890" } });
    const buttons = screen.getAllByRole("button");
    const arrowBtn = buttons.find(
      (b) => b.querySelector("[data-testid='icon-arrow-right']") !== null,
    );
    expect(arrowBtn?.hasAttribute("disabled")).toBe(false);
  });
});

// ═════════════════════════════════════════════════════════════════
// onboarding-constants exports
// ═════════════════════════════════════════════════════════════════

describe("onboarding-constants", () => {
  // Import the real module (not mocked)
   
  const constants = require("./onboarding-constants");

  it("exports ONBOARDING_STEPS as an array of 14 steps", () => {
    expect(constants.ONBOARDING_STEPS).toBeDefined();
    expect(constants.ONBOARDING_STEPS.length).toBe(14);
    expect(constants.ONBOARDING_STEPS[0]).toBe("PHONE_VERIFICATION");
  });

  it("exports STEP_CONFIGS with matching keys for each step", () => {
    for (const step of constants.ONBOARDING_STEPS) {
      expect(constants.STEP_CONFIGS[step]).toBeDefined();
      expect(constants.STEP_CONFIGS[step].title).toBeTruthy();
      expect(constants.STEP_CONFIGS[step].subtitle).toBeTruthy();
    }
  });
});
