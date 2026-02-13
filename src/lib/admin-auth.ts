/**
 * Admin authentication helper.
 * Validates credentials against ADMIN_EMAIL and ADMIN_PASSWORD env vars.
 * Uses timing-safe comparison to prevent timing attacks.
 */

import crypto from "crypto";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

export function validateAdminCredentials(
  email: string,
  password: string,
): boolean {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    return false;
  }
  return timingSafeEqual(email, ADMIN_EMAIL) && timingSafeEqual(password, ADMIN_PASSWORD);
}
