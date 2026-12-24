/**
 * Phone (SMS) verification is gated behind `PHONE_VERIFICATION_ENABLED=true`
 * and a complete Twilio configuration. Until both are in place, onboarding
 * skips the phone and WhatsApp steps and no SMS is attempted.
 */
export function isPhoneVerificationEnabled(): boolean {
  if (process.env.PHONE_VERIFICATION_ENABLED !== "true") return false;
  return Boolean(
    process.env.TWILLIO_A_SID && process.env.TWILLIO_AUTH_SECRET && process.env.TWILLIO_FROM_NUMBER,
  );
}

export const PHONE_VERIFICATION_DISABLED_MESSAGE = "Phone verification is not available yet.";
