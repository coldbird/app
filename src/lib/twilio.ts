import twilio from "twilio";

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const fromNumber = process.env.TWILIO_PHONE_NUMBER;

function getClient() {
  if (!accountSid || !authToken) {
    throw new Error("Twilio credentials not configured.");
  }
  return twilio(accountSid, authToken);
}

/**
 * Send an SMS message via Twilio.
 */
export async function sendSms(
  to: string,
  body: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const client = getClient();
    await client.messages.create({ body, from: fromNumber, to });
    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to send SMS.";
    return { success: false, error: message };
  }
}

/**
 * Generate a 6-digit numeric OTP.
 */
export function generateOtp(): string {
  const { randomInt } = require("crypto") as typeof import("crypto");
  return String(randomInt(100000, 999999));
}

/**
 * OTP expiry: 5 minutes from now.
 */
export function getOtpExpiry(): Date {
  return new Date(Date.now() + 5 * 60 * 1000);
}
