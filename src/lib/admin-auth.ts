/**
 * Admin authentication helper.
 * Validates credentials against ADMIN_EMAIL and ADMIN_PASSWORD env vars.
 */

const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

export function validateAdminCredentials(
  email: string,
  password: string,
): boolean {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.warn("[admin-auth] ADMIN_EMAIL or ADMIN_PASSWORD env vars not set.");
    return false;
  }
  return email === ADMIN_EMAIL && password === ADMIN_PASSWORD;
}
