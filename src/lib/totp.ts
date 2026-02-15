import { TOTP, Secret } from "otpauth";

/**
 * Resolve a secret string into an otpauth Secret object.
 * Handles otpauth:// URIs, base32-encoded strings, and raw UTF-8 strings.
 */
function resolveSecret(input: string): Secret {
  const trimmed = input.trim();

  // Handle otpauth:// URI — extract the secret param
  if (trimmed.startsWith("otpauth://")) {
    const extracted = extractSecretFromUri(trimmed);
    if (extracted) {
      return Secret.fromBase32(extracted.replace(/\s/g, "").toUpperCase());
    }
  }

  // Try base32 first (only valid base32 chars: A-Z, 2-7, =, whitespace)
  const cleaned = trimmed.replace(/[\s=]/g, "");
  if (/^[A-Za-z2-7]+$/.test(cleaned)) {
    return Secret.fromBase32(cleaned.toUpperCase());
  }

  // Fallback: treat as raw UTF-8 secret
  return Secret.fromUTF8(trimmed);
}

/**
 * Generate a TOTP code from a secret string.
 * Accepts base32-encoded secrets, otpauth:// URIs, or raw strings.
 * Returns the current 6-digit code and the remaining seconds until it expires.
 */
export function generateTotpCode(secret: string): {
  code: string;
  remainingSeconds: number;
} {
  const totp = new TOTP({
    secret: resolveSecret(secret),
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
