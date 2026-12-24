import { describe, it, expect, afterEach } from "@jest/globals";
import { isPhoneVerificationEnabled, PHONE_VERIFICATION_DISABLED_MESSAGE } from "./phone-verification";

const KEYS = ["PHONE_VERIFICATION_ENABLED", "TWILLIO_A_SID", "TWILLIO_AUTH_SECRET", "TWILLIO_FROM_NUMBER"] as const;
const original = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));

function configure(env: Partial<Record<(typeof KEYS)[number], string>>) {
  for (const k of KEYS) delete process.env[k];
  Object.assign(process.env, env);
}

const TWILIO = { TWILLIO_A_SID: "AC1", TWILLIO_AUTH_SECRET: "secret", TWILLIO_FROM_NUMBER: "+15550001111" };

describe("isPhoneVerificationEnabled", () => {
  afterEach(() => {
    for (const k of KEYS) {
      if (original[k] === undefined) delete process.env[k];
      else process.env[k] = original[k];
    }
  });

  it("should be disabled by default", () => {
    configure({ ...TWILIO });
    expect(isPhoneVerificationEnabled()).toBe(false);
  });

  it("should be disabled when the flag is not exactly true", () => {
    configure({ ...TWILIO, PHONE_VERIFICATION_ENABLED: "false" });
    expect(isPhoneVerificationEnabled()).toBe(false);
  });

  it("should be enabled when the flag is true and Twilio is configured", () => {
    configure({ ...TWILIO, PHONE_VERIFICATION_ENABLED: "true" });
    expect(isPhoneVerificationEnabled()).toBe(true);
  });

  it.each(["TWILLIO_A_SID", "TWILLIO_AUTH_SECRET", "TWILLIO_FROM_NUMBER"] as const)(
    "should stay disabled when %s is missing even if the flag is true",
    (missing) => {
      const { [missing]: _omit, ...rest } = TWILIO;
      configure({ ...rest, PHONE_VERIFICATION_ENABLED: "true" });
      expect(isPhoneVerificationEnabled()).toBe(false);
    },
  );

  it("should expose a user-facing message", () => {
    expect(PHONE_VERIFICATION_DISABLED_MESSAGE).toMatch(/not available/i);
  });
});
