import { Resend } from "resend";
import { AUTH_ROUTES } from "@/lib/constants";

const resend = new Resend(process.env.AUTH_RESEND_KEY);
const fromEmail = process.env.RESEND_FROM_EMAIL!;
const appUrl = process.env.NEXT_PUBLIC_APP_URL!;

export async function sendVerificationEmail(
  email: string,
  token: string,
): Promise<{ success: boolean; error?: string }> {
  const verifyLink = `${appUrl}${AUTH_ROUTES.VERIFY_EMAIL}?token=${token}`;

  try {
    await resend.emails.send({
      from: fromEmail,
      to: email,
      subject: "Verify your email address",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Verify your email</h2>
          <p>Thank you for signing up! Please click the link below to verify your email address:</p>
          <a href="${verifyLink}" 
             style="display: inline-block; padding: 12px 24px; background-color: #0f172a; color: #ffffff; text-decoration: none; border-radius: 6px; margin: 16px 0;">
            Verify Email
          </a>
          <p style="color: #6b7280; font-size: 14px;">
            This link will expire in 1 hour. If you didn't create an account, you can safely ignore this email.
          </p>
        </div>
      `,
    });

    return { success: true };
  } catch {
    return { success: false, error: "Failed to send verification email." };
  }
}

export async function sendWelcomeEmail(
  email: string,
  name: string | null,
): Promise<{ success: boolean; error?: string }> {
  const loginLink = `${appUrl}${AUTH_ROUTES.LOGIN}`;
  const displayName = name || "there";

  try {
    await resend.emails.send({
      from: fromEmail,
      to: email,
      subject: "Welcome to coldBirds! 🐦",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Welcome aboard, ${displayName}!</h2>
          <p>Your email has been verified and your account is all set. We're excited to have you.</p>
          <a href="${loginLink}" 
             style="display: inline-block; padding: 12px 24px; background-color: #0f172a; color: #ffffff; text-decoration: none; border-radius: 6px; margin: 16px 0;">
            Go to coldBirds
          </a>
          <p style="color: #6b7280; font-size: 14px;">
            If you have any questions, just reply to this email. We're happy to help!
          </p>
        </div>
      `,
    });

    return { success: true };
  } catch {
    return { success: false, error: "Failed to send welcome email." };
  }
}

export async function sendPasswordResetEmail(
  email: string,
  token: string,
): Promise<{ success: boolean; error?: string }> {
  const resetLink = `${appUrl}${AUTH_ROUTES.RESET_PASSWORD}?token=${token}`;

  try {
    await resend.emails.send({
      from: fromEmail,
      to: email,
      subject: "Reset your password",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Reset your password</h2>
          <p>You requested a password reset. Click the link below to set a new password:</p>
          <a href="${resetLink}" 
             style="display: inline-block; padding: 12px 24px; background-color: #0f172a; color: #ffffff; text-decoration: none; border-radius: 6px; margin: 16px 0;">
            Reset Password
          </a>
          <p style="color: #6b7280; font-size: 14px;">
            This link will expire in 1 hour. If you didn't request a password reset, you can safely ignore this email.
          </p>
        </div>
      `,
    });

    return { success: true };
  } catch {
    return { success: false, error: "Failed to send password reset email." };
  }
}

export async function sendPasswordResetConfirmationEmail(
  email: string,
): Promise<{ success: boolean; error?: string }> {
  const loginLink = `${appUrl}${AUTH_ROUTES.LOGIN}`;

  try {
    await resend.emails.send({
      from: fromEmail,
      to: email,
      subject: "Your password has been reset",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Password reset successful</h2>
          <p>Your password has been successfully changed. You can now sign in with your new password.</p>
          <a href="${loginLink}" 
             style="display: inline-block; padding: 12px 24px; background-color: #0f172a; color: #ffffff; text-decoration: none; border-radius: 6px; margin: 16px 0;">
            Sign In
          </a>
          <p style="color: #6b7280; font-size: 14px;">
            If you didn't make this change, please reset your password immediately or contact support.
          </p>
        </div>
      `,
    });

    return { success: true };
  } catch {
    return { success: false, error: "Failed to send password reset confirmation email." };
  }
}
