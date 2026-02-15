import bcrypt from "bcryptjs";
import type { ActionResult } from "@/types";
import {
  findUserByEmail,
  createUser,
  updateUserEmailVerified,
  updateUserPassword,
  updateUserEmail,
  findUserById,
} from "@/repositories/user.repository";
import {
  findVerificationTokenByToken,
  createVerificationToken,
  deleteVerificationTokensByEmail,
} from "@/repositories/verification-token.repository";
import {
  findPasswordResetTokenByToken,
  createPasswordResetToken,
  deletePasswordResetTokensByEmail,
} from "@/repositories/password-reset-token.repository";
import {
  findEmailChangeTokenByUserIdAndCode,
  createEmailChangeToken,
  deleteEmailChangeTokensByUserId,
} from "@/repositories/email-change-token.repository";
import { sendVerificationEmail, sendPasswordResetEmail, sendWelcomeEmail, sendPasswordResetConfirmationEmail, sendEmailChangeOtpEmail } from "@/services/email.service";
import { generateToken, getTokenExpiry, isTokenExpired } from "@/services/token.service";
import { createOnboarding } from "@/repositories/onboarding.repository";

const SALT_ROUNDS = 12;

export async function registerUser(
  name: string,
  email: string,
  password: string,
): Promise<ActionResult> {
  const existingUser = await findUserByEmail(email);

  if (existingUser) {
    return { success: false, error: "An account with this email already exists." };
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
  const newUser = await createUser({ name, email, password: hashedPassword });

  // Create onboarding record for the new user
  await createOnboarding(newUser.id);

  // Generate and send verification email
  const tokenResult = await generateAndSendVerificationToken(email);
  if (!tokenResult.success) {
    return { success: false, error: tokenResult.error };
  }

  return { success: true };
}

export async function generateAndSendVerificationToken(
  email: string,
): Promise<ActionResult> {
  // Clean up any existing tokens for this email
  await deleteVerificationTokensByEmail(email);

  const token = generateToken();
  const expires = getTokenExpiry();

  await createVerificationToken({ email, token, expires });

  const emailResult = await sendVerificationEmail(email, token);
  if (!emailResult.success) {
    return { success: false, error: emailResult.error };
  }

  return { success: true };
}

export async function verifyEmail(token: string): Promise<ActionResult> {
  const tokenRecord = await findVerificationTokenByToken(token);

  if (!tokenRecord) {
    return { success: false, error: "Invalid verification token." };
  }

  if (isTokenExpired(tokenRecord.expires)) {
    return { success: false, error: "Verification token has expired. Please request a new one." };
  }

  const existingUser = await findUserByEmail(tokenRecord.email);
  if (!existingUser) {
    return { success: false, error: "User not found." };
  }

  await updateUserEmailVerified(tokenRecord.email);
  await deleteVerificationTokensByEmail(tokenRecord.email);

  // Send welcome email (fire-and-forget — don't block verification success)
  sendWelcomeEmail(tokenRecord.email, existingUser.name).catch(() => {});

  return { success: true };
}

export async function requestPasswordReset(email: string): Promise<ActionResult> {
  const existingUser = await findUserByEmail(email);

  // Don't reveal whether the email exists
  if (!existingUser) {
    return { success: true };
  }

  // Clean up existing tokens
  await deletePasswordResetTokensByEmail(email);

  const token = generateToken();
  const expires = getTokenExpiry();

  await createPasswordResetToken({ email, token, expires });

  const emailResult = await sendPasswordResetEmail(email, token);
  if (!emailResult.success) {
    return { success: false, error: emailResult.error };
  }

  return { success: true };
}

export async function resetPassword(
  token: string,
  newPassword: string,
): Promise<ActionResult> {
  const tokenRecord = await findPasswordResetTokenByToken(token);

  if (!tokenRecord) {
    return { success: false, error: "Invalid reset token." };
  }

  if (isTokenExpired(tokenRecord.expires)) {
    return { success: false, error: "Reset token has expired. Please request a new one." };
  }

  const existingUser = await findUserByEmail(tokenRecord.email);
  if (!existingUser) {
    return { success: false, error: "User not found." };
  }

  const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await updateUserPassword(tokenRecord.email, hashedPassword);
  await deletePasswordResetTokensByEmail(tokenRecord.email);

  // Send confirmation email (fire-and-forget)
  sendPasswordResetConfirmationEmail(tokenRecord.email).catch(() => {});

  return { success: true };
}

export async function validateCredentials(
  email: string,
  password: string,
): Promise<ActionResult<{ id: string; email: string; name: string | null }>> {
  const user = await findUserByEmail(email);

  if (!user || !user.password) {
    return { success: false, error: "Invalid email or password." };
  }

  const passwordMatch = await bcrypt.compare(password, user.password);
  if (!passwordMatch) {
    return { success: false, error: "Invalid email or password." };
  }

  if (!user.emailVerified) {
    return { success: false, error: "Please verify your email before logging in." };
  }

  return {
    success: true,
    data: { id: user.id, email: user.email, name: user.name },
  };
}

const EMAIL_CHANGE_OTP_EXPIRY_MINUTES = 10;

function generateOtpCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function requestEmailChange(
  userId: string,
  newEmail: string,
): Promise<ActionResult> {
  // Verify user exists
  const currentUser = await findUserById(userId);
  if (!currentUser) {
    return { success: false, error: "User not found." };
  }

  // No change needed
  if (currentUser.email === newEmail) {
    return { success: false, error: "New email is the same as your current email." };
  }

  // Check uniqueness
  const existingUser = await findUserByEmail(newEmail);
  if (existingUser) {
    return {
      success: false,
      error: "This email is already associated with another account.",
    };
  }

  // Clean up old tokens for this user
  await deleteEmailChangeTokensByUserId(userId);

  const code = generateOtpCode();
  const expiresAt = new Date(Date.now() + EMAIL_CHANGE_OTP_EXPIRY_MINUTES * 60 * 1000);

  await createEmailChangeToken({ userId, newEmail, code, expiresAt });

  const emailResult = await sendEmailChangeOtpEmail(newEmail, code);
  if (!emailResult.success) {
    return { success: false, error: emailResult.error };
  }

  return { success: true };
}

export async function verifyEmailChange(
  userId: string,
  code: string,
): Promise<ActionResult> {
  const tokenRecord = await findEmailChangeTokenByUserIdAndCode(userId, code);

  if (!tokenRecord) {
    return { success: false, error: "Invalid verification code." };
  }

  if (new Date() > tokenRecord.expiresAt) {
    await deleteEmailChangeTokensByUserId(userId);
    return { success: false, error: "Verification code has expired. Please request a new one." };
  }

  // Re-check uniqueness at verification time (someone may have taken it)
  const existingUser = await findUserByEmail(tokenRecord.newEmail);
  if (existingUser) {
    await deleteEmailChangeTokensByUserId(userId);
    return {
      success: false,
      error: "This email is already associated with another account.",
    };
  }

  // Update the user's email
  await updateUserEmail(userId, tokenRecord.newEmail);

  // Clean up tokens
  await deleteEmailChangeTokensByUserId(userId);

  return { success: true };
}
