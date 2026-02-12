import { TOTP, Secret } from "otpauth";

/**
 * Generate a TOTP code from a base32-encoded secret.
 * Returns the current 6-digit code and the remaining seconds until it expires.
 */
export function generateTotpCode(secret: string): {
  code: string;
  remainingSeconds: number;
} {
  const totp = new TOTP({
    secret: Secret.fromBase32(secret.replace(/\s/g, "").toUpperCase()),
    digits: 6,
    period: 30,
    algorithm: "SHA1",
  });

  const code = totp.generate();
  const remainingSeconds = totp.period - (Math.floor(Date.now() / 1000) % totp.period);

  return { code, remainingSeconds };
}

/**
 * Extract a TOTP secret from an otpauth:// URI string.
 * Returns the base32 secret, or null if parsing fails.
 */
export function extractSecretFromUri(uri: string): string | null {
  try {
    const url = new URL(uri);
    return url.searchParams.get("secret");
  } catch {
    return null;
  }
}
