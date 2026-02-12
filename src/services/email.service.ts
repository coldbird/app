import { Resend } from "resend";
import { AUTH_ROUTES } from "@/lib/constants";

const resend = new Resend(process.env.AUTH_RESEND_KEY);
const fromEmail = process.env.RESEND_FROM_EMAIL!;
const appUrl = process.env.NEXT_PUBLIC_APP_URL!;

// ─── Email Result Type ──────────────────────────────────────────────────────

interface EmailResult {
  readonly success: boolean;
  readonly error?: string;
}

// ─── Template Builder (SRP: one place for all HTML layout) ──────────────────

function buildEmailHtml(options: {
  heading: string;
  body: string;
  ctaText: string;
  ctaUrl: string;
  footnote: string;
}): string {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>${options.heading}</h2>
      <p>${options.body}</p>
      <a href="${options.ctaUrl}"
         style="display: inline-block; padding: 12px 24px; background-color: #0f172a; color: #ffffff; text-decoration: none; border-radius: 6px; margin: 16px 0;">
        ${options.ctaText}
      </a>
      <p style="color: #6b7280; font-size: 14px;">
        ${options.footnote}
      </p>
    </div>
  `;
}

// ─── Send Helper (DRY: single try/catch wrapper) ────────────────────────────

async function sendEmail(
  to: string,
  subject: string,
  html: string,
  errorMessage: string,
): Promise<EmailResult> {
  try {
    await resend.emails.send({ from: fromEmail, to, subject, html });
    return { success: true };
  } catch {
    return { success: false, error: errorMessage };
  }
}

// ─── Public API ─────────────────────────────────────────────────────────────

export async function sendVerificationEmail(
  email: string,
  token: string,
): Promise<EmailResult> {
  const verifyLink = `${appUrl}${AUTH_ROUTES.VERIFY_EMAIL}?token=${token}`;

  return sendEmail(
    email,
    "Verify your email address",
    buildEmailHtml({
      heading: "Verify your email",
      body: "Thank you for signing up! Please click the link below to verify your email address:",
      ctaText: "Verify Email",
      ctaUrl: verifyLink,
      footnote:
        "This link will expire in 1 hour. If you didn't create an account, you can safely ignore this email.",
    }),
    "Failed to send verification email.",
  );
}

export async function sendWelcomeEmail(
  email: string,
  name: string | null,
): Promise<EmailResult> {
  const loginLink = `${appUrl}${AUTH_ROUTES.LOGIN}`;
  const displayName = name || "there";

  return sendEmail(
    email,
    "Welcome to coldBirds! 🐦",
    buildEmailHtml({
      heading: `Welcome aboard, ${displayName}!`,
      body: "Your email has been verified and your account is all set. We're excited to have you.",
      ctaText: "Go to coldBirds",
      ctaUrl: loginLink,
      footnote:
        "If you have any questions, just reply to this email. We're happy to help!",
    }),
    "Failed to send welcome email.",
  );
}

export async function sendPasswordResetEmail(
  email: string,
  token: string,
): Promise<EmailResult> {
  const resetLink = `${appUrl}${AUTH_ROUTES.RESET_PASSWORD}?token=${token}`;

  return sendEmail(
    email,
    "Reset your password",
    buildEmailHtml({
      heading: "Reset your password",
      body: "You requested a password reset. Click the link below to set a new password:",
      ctaText: "Reset Password",
      ctaUrl: resetLink,
      footnote:
        "This link will expire in 1 hour. If you didn't request a password reset, you can safely ignore this email.",
    }),
    "Failed to send password reset email.",
  );
}

export async function sendPasswordResetConfirmationEmail(
  email: string,
): Promise<EmailResult> {
  const loginLink = `${appUrl}${AUTH_ROUTES.LOGIN}`;

  return sendEmail(
    email,
    "Your password has been reset",
    buildEmailHtml({
      heading: "Password reset successful",
      body: "Your password has been successfully changed. You can now sign in with your new password.",
      ctaText: "Sign In",
      ctaUrl: loginLink,
      footnote:
        "If you didn't make this change, please reset your password immediately or contact support.",
    }),
    "Failed to send password reset confirmation email.",
  );
}
