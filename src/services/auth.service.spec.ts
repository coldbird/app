/**
 * Auth Service Tests — User Flow Step A: Registration, Login, Email Verification, Password Reset
 *
 * Breaking Point Analysis:
 * - user.repository: findUserByEmail, createUser, updateUserEmailVerified, updateUserPassword
 * - verification-token.repository: CRUD operations
 * - password-reset-token.repository: CRUD operations
 * - email-change-token.repository: CRUD operations
 * - email.service: all send functions
 * - token.service: generateToken, getTokenExpiry, isTokenExpired
 * - onboarding.repository: createOnboarding
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/user.repository");
jest.mock("@/repositories/verification-token.repository");
jest.mock("@/repositories/password-reset-token.repository");
jest.mock("@/repositories/email-change-token.repository");
jest.mock("@/repositories/onboarding.repository");
jest.mock("@/services/email.service");
jest.mock("@/services/token.service");
jest.mock("bcryptjs");

import {
  registerUser,
  generateAndSendVerificationToken,
  verifyEmail,
  requestPasswordReset,
  resetPassword,
  validateCredentials,
  requestEmailChange,
  verifyEmailChange,
} from "./auth.service";

const userRepo = require("@/repositories/user.repository") as {
  findUserByEmail: jest.Mock<any>;
  createUser: jest.Mock<any>;
  updateUserEmailVerified: jest.Mock<any>;
  updateUserPassword: jest.Mock<any>;
  updateUserEmail: jest.Mock<any>;
  findUserById: jest.Mock<any>;
};

const verificationRepo = require("@/repositories/verification-token.repository") as {
  findVerificationTokenByToken: jest.Mock<any>;
  createVerificationToken: jest.Mock<any>;
  deleteVerificationTokensByEmail: jest.Mock<any>;
};

const resetRepo = require("@/repositories/password-reset-token.repository") as {
  findPasswordResetTokenByToken: jest.Mock<any>;
  createPasswordResetToken: jest.Mock<any>;
  deletePasswordResetTokensByEmail: jest.Mock<any>;
};

const emailChangeRepo = require("@/repositories/email-change-token.repository") as {
  findEmailChangeTokenByUserIdAndCode: jest.Mock<any>;
  createEmailChangeToken: jest.Mock<any>;
  deleteEmailChangeTokensByUserId: jest.Mock<any>;
};

const onboardingRepo = require("@/repositories/onboarding.repository") as {
  createOnboarding: jest.Mock<any>;
};

const emailService = require("@/services/email.service") as {
  sendVerificationEmail: jest.Mock<any>;
  sendPasswordResetEmail: jest.Mock<any>;
  sendWelcomeEmail: jest.Mock<any>;
  sendPasswordResetConfirmationEmail: jest.Mock<any>;
  sendEmailChangeOtpEmail: jest.Mock<any>;
};

const tokenService = require("@/services/token.service") as {
  generateToken: jest.Mock<any>;
  getTokenExpiry: jest.Mock<any>;
  isTokenExpired: jest.Mock<any>;
};

const bcrypt = require("bcryptjs") as {
  hash: jest.Mock<any>;
  compare: jest.Mock<any>;
};

describe("AuthService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    tokenService.generateToken.mockReturnValue("test-token-123");
    tokenService.getTokenExpiry.mockReturnValue(new Date("2026-02-20T00:00:00Z"));
    tokenService.isTokenExpired.mockReturnValue(false);
    bcrypt.hash.mockResolvedValue("hashed-password");
    bcrypt.compare.mockResolvedValue(true);
  });

  // ─── Registration ──────────────────────────────────────────────────────────

  describe("registerUser", () => {
    it("should register a new user with valid data", async () => {
      userRepo.findUserByEmail.mockResolvedValue(null);
      userRepo.createUser.mockResolvedValue({ id: "user_1", email: "test@example.com", name: "Test" });
      onboardingRepo.createOnboarding.mockResolvedValue({});
      verificationRepo.deleteVerificationTokensByEmail.mockResolvedValue(undefined);
      verificationRepo.createVerificationToken.mockResolvedValue({});
      emailService.sendVerificationEmail.mockResolvedValue({ success: true });

      const result = await registerUser("Test", "test@example.com", "Password1");

      expect(result.success).toBe(true);
      expect(userRepo.createUser).toHaveBeenCalledWith({
        name: "Test",
        email: "test@example.com",
        password: "hashed-password",
      });
      expect(onboardingRepo.createOnboarding).toHaveBeenCalledWith("user_1");
      expect(emailService.sendVerificationEmail).toHaveBeenCalledWith("test@example.com", "test-token-123");
    });

    it("should fail if email already exists", async () => {
      userRepo.findUserByEmail.mockResolvedValue({ id: "existing_user" });

      const result = await registerUser("Test", "test@example.com", "Password1");

      expect(result.success).toBe(false);
      expect(result.error).toBe("An account with this email already exists.");
      expect(userRepo.createUser).not.toHaveBeenCalled();
    });

    it("should fail if verification email fails to send", async () => {
      userRepo.findUserByEmail.mockResolvedValue(null);
      userRepo.createUser.mockResolvedValue({ id: "user_1", email: "test@example.com" });
      onboardingRepo.createOnboarding.mockResolvedValue({});
      verificationRepo.deleteVerificationTokensByEmail.mockResolvedValue(undefined);
      verificationRepo.createVerificationToken.mockResolvedValue({});
      emailService.sendVerificationEmail.mockResolvedValue({ success: false, error: "SMTP error" });

      const result = await registerUser("Test", "test@example.com", "Password1");

      expect(result.success).toBe(false);
      expect(result.error).toBe("SMTP error");
    });

    it("should hash the password before storing", async () => {
      userRepo.findUserByEmail.mockResolvedValue(null);
      userRepo.createUser.mockResolvedValue({ id: "user_1", email: "test@example.com" });
      onboardingRepo.createOnboarding.mockResolvedValue({});
      verificationRepo.deleteVerificationTokensByEmail.mockResolvedValue(undefined);
      verificationRepo.createVerificationToken.mockResolvedValue({});
      emailService.sendVerificationEmail.mockResolvedValue({ success: true });

      await registerUser("Test", "test@example.com", "PlainPassword1");

      expect(bcrypt.hash).toHaveBeenCalledWith("PlainPassword1", 12);
    });
  });

  // ─── Verification Token ────────────────────────────────────────────────────

  describe("generateAndSendVerificationToken", () => {
    it("should generate token and send verification email", async () => {
      verificationRepo.deleteVerificationTokensByEmail.mockResolvedValue(undefined);
      verificationRepo.createVerificationToken.mockResolvedValue({});
      emailService.sendVerificationEmail.mockResolvedValue({ success: true });

      const result = await generateAndSendVerificationToken("test@example.com");

      expect(result.success).toBe(true);
      expect(verificationRepo.deleteVerificationTokensByEmail).toHaveBeenCalledWith("test@example.com");
      expect(verificationRepo.createVerificationToken).toHaveBeenCalledWith({
        email: "test@example.com",
        token: "test-token-123",
        expires: expect.any(Date),
      });
    });

    it("should clean up existing tokens before creating new one", async () => {
      verificationRepo.deleteVerificationTokensByEmail.mockResolvedValue(undefined);
      verificationRepo.createVerificationToken.mockResolvedValue({});
      emailService.sendVerificationEmail.mockResolvedValue({ success: true });

      await generateAndSendVerificationToken("test@example.com");

      expect(verificationRepo.deleteVerificationTokensByEmail).toHaveBeenCalled();
      expect(verificationRepo.createVerificationToken).toHaveBeenCalled();
    });
  });

  // ─── Email Verification ────────────────────────────────────────────────────

  describe("verifyEmail", () => {
    it("should verify email with valid token", async () => {
      verificationRepo.findVerificationTokenByToken.mockResolvedValue({
        email: "test@example.com",
        token: "valid-token",
        expires: new Date("2026-02-20"),
      });
      userRepo.findUserByEmail.mockResolvedValue({ id: "user_1", name: "Test", email: "test@example.com" });
      userRepo.updateUserEmailVerified.mockResolvedValue(undefined);
      verificationRepo.deleteVerificationTokensByEmail.mockResolvedValue(undefined);
      emailService.sendWelcomeEmail.mockResolvedValue({ success: true });

      const result = await verifyEmail("valid-token");

      expect(result.success).toBe(true);
      expect(userRepo.updateUserEmailVerified).toHaveBeenCalledWith("test@example.com");
      expect(verificationRepo.deleteVerificationTokensByEmail).toHaveBeenCalledWith("test@example.com");
    });

    it("should fail with invalid token", async () => {
      verificationRepo.findVerificationTokenByToken.mockResolvedValue(null);

      const result = await verifyEmail("invalid-token");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Invalid verification token.");
    });

    it("should fail with expired token", async () => {
      verificationRepo.findVerificationTokenByToken.mockResolvedValue({
        email: "test@example.com",
        token: "expired-token",
        expires: new Date("2026-01-01"),
      });
      tokenService.isTokenExpired.mockReturnValue(true);

      const result = await verifyEmail("expired-token");

      expect(result.success).toBe(false);
      expect(result.error).toContain("expired");
    });

    it("should fail if user not found for token", async () => {
      verificationRepo.findVerificationTokenByToken.mockResolvedValue({
        email: "ghost@example.com",
        token: "valid-token",
        expires: new Date("2026-02-20"),
      });
      userRepo.findUserByEmail.mockResolvedValue(null);

      const result = await verifyEmail("valid-token");

      expect(result.success).toBe(false);
      expect(result.error).toBe("User not found.");
    });
  });

  // ─── Password Reset Request ────────────────────────────────────────────────

  describe("requestPasswordReset", () => {
    it("should send reset email for existing user", async () => {
      userRepo.findUserByEmail.mockResolvedValue({ id: "user_1", email: "test@example.com" });
      resetRepo.deletePasswordResetTokensByEmail.mockResolvedValue(undefined);
      resetRepo.createPasswordResetToken.mockResolvedValue({});
      emailService.sendPasswordResetEmail.mockResolvedValue({ success: true });

      const result = await requestPasswordReset("test@example.com");

      expect(result.success).toBe(true);
      expect(resetRepo.createPasswordResetToken).toHaveBeenCalled();
      expect(emailService.sendPasswordResetEmail).toHaveBeenCalledWith("test@example.com", "test-token-123");
    });

    it("should return success even for non-existent email (no leak)", async () => {
      userRepo.findUserByEmail.mockResolvedValue(null);

      const result = await requestPasswordReset("unknown@example.com");

      expect(result.success).toBe(true);
      expect(resetRepo.createPasswordResetToken).not.toHaveBeenCalled();
    });

    it("should clean up existing tokens before creating new one", async () => {
      userRepo.findUserByEmail.mockResolvedValue({ id: "user_1" });
      resetRepo.deletePasswordResetTokensByEmail.mockResolvedValue(undefined);
      resetRepo.createPasswordResetToken.mockResolvedValue({});
      emailService.sendPasswordResetEmail.mockResolvedValue({ success: true });

      await requestPasswordReset("test@example.com");

      expect(resetRepo.deletePasswordResetTokensByEmail).toHaveBeenCalledWith("test@example.com");
    });

    it("should fail when email delivery fails", async () => {
      userRepo.findUserByEmail.mockResolvedValue({ id: "user_1", email: "a@b.com" });
      resetRepo.deletePasswordResetTokensByEmail.mockResolvedValue(undefined);
      resetRepo.createPasswordResetToken.mockResolvedValue({});
      emailService.sendPasswordResetEmail.mockResolvedValue({
        success: false,
        error: "SMTP down",
      });

      const result = await requestPasswordReset("a@b.com");

      expect(result.success).toBe(false);
      expect(result.error).toBe("SMTP down");
    });
  });

  // ─── Password Reset ───────────────────────────────────────────────────────

  describe("resetPassword", () => {
    it("should reset password with valid token", async () => {
      resetRepo.findPasswordResetTokenByToken.mockResolvedValue({
        email: "test@example.com",
        token: "valid-token",
        expires: new Date("2026-02-20"),
      });
      userRepo.findUserByEmail.mockResolvedValue({ id: "user_1" });
      userRepo.updateUserPassword.mockResolvedValue(undefined);
      resetRepo.deletePasswordResetTokensByEmail.mockResolvedValue(undefined);
      emailService.sendPasswordResetConfirmationEmail.mockResolvedValue({ success: true });

      const result = await resetPassword("valid-token", "NewPassword1");

      expect(result.success).toBe(true);
      expect(bcrypt.hash).toHaveBeenCalledWith("NewPassword1", 12);
      expect(userRepo.updateUserPassword).toHaveBeenCalledWith("test@example.com", "hashed-password");
    });

    it("should fail with invalid token", async () => {
      resetRepo.findPasswordResetTokenByToken.mockResolvedValue(null);

      const result = await resetPassword("bad-token", "NewPassword1");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Invalid reset token.");
    });

    it("should fail with expired token", async () => {
      resetRepo.findPasswordResetTokenByToken.mockResolvedValue({
        email: "test@example.com",
        token: "expired-token",
        expires: new Date("2026-01-01"),
      });
      tokenService.isTokenExpired.mockReturnValue(true);

      const result = await resetPassword("expired-token", "NewPassword1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("expired");
    });

    it("should fail if user not found", async () => {
      resetRepo.findPasswordResetTokenByToken.mockResolvedValue({
        email: "ghost@example.com",
        token: "valid-token",
        expires: new Date("2026-02-20"),
      });
      userRepo.findUserByEmail.mockResolvedValue(null);

      const result = await resetPassword("valid-token", "NewPassword1");

      expect(result.success).toBe(false);
      expect(result.error).toBe("User not found.");
    });
  });

  // ─── Validate Credentials (Login) ──────────────────────────────────────────

  describe("validateCredentials", () => {
    it("should validate correct credentials for verified user", async () => {
      userRepo.findUserByEmail.mockResolvedValue({
        id: "user_1",
        email: "test@example.com",
        name: "Test User",
        password: "hashed-password",
        emailVerified: new Date(),
      });

      const result = await validateCredentials("test@example.com", "Password1");

      expect(result.success).toBe(true);
      expect(result.data).toEqual({
        id: "user_1",
        email: "test@example.com",
        name: "Test User",
      });
    });

    it("should fail if user not found", async () => {
      userRepo.findUserByEmail.mockResolvedValue(null);

      const result = await validateCredentials("ghost@example.com", "Password1");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Invalid email or password.");
    });

    it("should fail if user has no password (OAuth user)", async () => {
      userRepo.findUserByEmail.mockResolvedValue({
        id: "user_1",
        email: "test@example.com",
        password: null,
        emailVerified: new Date(),
      });

      const result = await validateCredentials("test@example.com", "Password1");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Invalid email or password.");
    });

    it("should fail if password does not match", async () => {
      userRepo.findUserByEmail.mockResolvedValue({
        id: "user_1",
        email: "test@example.com",
        password: "hashed-password",
        emailVerified: new Date(),
      });
      bcrypt.compare.mockResolvedValue(false);

      const result = await validateCredentials("test@example.com", "WrongPassword1");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Invalid email or password.");
    });

    it("should fail if email is not verified", async () => {
      userRepo.findUserByEmail.mockResolvedValue({
        id: "user_1",
        email: "test@example.com",
        password: "hashed-password",
        emailVerified: null,
      });

      const result = await validateCredentials("test@example.com", "Password1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("verify your email");
    });
  });

  // ─── Email Change Request ──────────────────────────────────────────────────

  describe("requestEmailChange", () => {
    it("should send OTP to new email", async () => {
      userRepo.findUserById.mockResolvedValue({ id: "user_1", email: "old@example.com" });
      userRepo.findUserByEmail.mockResolvedValue(null);
      emailChangeRepo.deleteEmailChangeTokensByUserId.mockResolvedValue(undefined);
      emailChangeRepo.createEmailChangeToken.mockResolvedValue({});
      emailService.sendEmailChangeOtpEmail.mockResolvedValue({ success: true });

      const result = await requestEmailChange("user_1", "new@example.com");

      expect(result.success).toBe(true);
      expect(emailService.sendEmailChangeOtpEmail).toHaveBeenCalledWith(
        "new@example.com",
        expect.any(String),
      );
    });

    it("should fail if new email is same as current", async () => {
      userRepo.findUserById.mockResolvedValue({ id: "user_1", email: "same@example.com" });

      const result = await requestEmailChange("user_1", "same@example.com");

      expect(result.success).toBe(false);
      expect(result.error).toContain("same as your current email");
    });

    it("should fail if new email already taken", async () => {
      userRepo.findUserById.mockResolvedValue({ id: "user_1", email: "old@example.com" });
      userRepo.findUserByEmail.mockResolvedValue({ id: "user_2" });

      const result = await requestEmailChange("user_1", "taken@example.com");

      expect(result.success).toBe(false);
      expect(result.error).toContain("already associated");
    });

    it("should fail if user not found", async () => {
      userRepo.findUserById.mockResolvedValue(null);

      const result = await requestEmailChange("ghost_user", "new@example.com");

      expect(result.success).toBe(false);
      expect(result.error).toBe("User not found.");
    });

    it("should fail when email delivery fails", async () => {
      userRepo.findUserById.mockResolvedValue({ id: "user_1", email: "old@b.com" });
      userRepo.findUserByEmail.mockResolvedValue(null);
      emailChangeRepo.deleteEmailChangeTokensByUserId.mockResolvedValue(undefined);
      emailChangeRepo.createEmailChangeToken.mockResolvedValue({});
      emailService.sendEmailChangeOtpEmail.mockResolvedValue({
        success: false,
        error: "SMTP fail",
      });

      const result = await requestEmailChange("user_1", "new@b.com");

      expect(result.success).toBe(false);
      expect(result.error).toBe("SMTP fail");
    });
  });

  // ─── Email Change Verification ─────────────────────────────────────────────

  describe("verifyEmailChange", () => {
    it("should verify email change with valid code", async () => {
      emailChangeRepo.findEmailChangeTokenByUserIdAndCode.mockResolvedValue({
        userId: "user_1",
        newEmail: "new@example.com",
        code: "123456",
        expiresAt: new Date("2030-02-20"),
      });
      userRepo.findUserByEmail.mockResolvedValue(null);
      userRepo.updateUserEmail.mockResolvedValue(undefined);
      emailChangeRepo.deleteEmailChangeTokensByUserId.mockResolvedValue(undefined);

      const result = await verifyEmailChange("user_1", "123456");

      expect(result.success).toBe(true);
      expect(userRepo.updateUserEmail).toHaveBeenCalledWith("user_1", "new@example.com");
    });

    it("should fail with invalid code", async () => {
      emailChangeRepo.findEmailChangeTokenByUserIdAndCode.mockResolvedValue(null);

      const result = await verifyEmailChange("user_1", "000000");

      expect(result.success).toBe(false);
      expect(result.error).toContain("Invalid verification code");
    });

    it("should fail if code is expired", async () => {
      emailChangeRepo.findEmailChangeTokenByUserIdAndCode.mockResolvedValue({
        userId: "user_1",
        newEmail: "new@example.com",
        code: "123456",
        expiresAt: new Date("2026-01-01"),
      });
      emailChangeRepo.deleteEmailChangeTokensByUserId.mockResolvedValue(undefined);

      const result = await verifyEmailChange("user_1", "123456");

      expect(result.success).toBe(false);
      expect(result.error).toContain("expired");
    });

    it("should fail if new email was taken between request and verification", async () => {
      emailChangeRepo.findEmailChangeTokenByUserIdAndCode.mockResolvedValue({
        userId: "user_1",
        newEmail: "new@example.com",
        code: "123456",
        expiresAt: new Date("2030-02-20"),
      });
      userRepo.findUserByEmail.mockResolvedValue({ id: "user_2" });
      emailChangeRepo.deleteEmailChangeTokensByUserId.mockResolvedValue(undefined);

      const result = await verifyEmailChange("user_1", "123456");

      expect(result.success).toBe(false);
      expect(result.error).toContain("already associated");
    });
  });
});
