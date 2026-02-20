/**
 * Auth Action Tests — Login, Signup, Forgot Password, Reset Password
 *
 * Tests the server action layer which wraps service calls with
 * Zod validation via withValidation().
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/lib/auth");
jest.mock("@/services/auth.service");

import { signupAction } from "./signup.actions";
import { forgotPasswordAction } from "./forgot-password.actions";
import { resetPasswordAction } from "./reset-password.actions";
import { loginAction } from "./login.actions";

const authService = require("@/services/auth.service") as {
  registerUser: jest.Mock<any>;
  requestPasswordReset: jest.Mock<any>;
  resetPassword: jest.Mock<any>;
};

const authLib = require("@/lib/auth") as {
  signIn: jest.Mock<any>;
};

const INITIAL_STATE = { success: false, error: "" };

describe("AuthActions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ─── Signup ────────────────────────────────────────────────────────────────

  describe("signupAction", () => {
    it("should register user with valid data", async () => {
      authService.registerUser.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("name", "John Doe");
      formData.set("email", "john@example.com");
      formData.set("password", "StrongPass123!");
      formData.set("confirmPassword", "StrongPass123!");

      const result = await signupAction(INITIAL_STATE, formData);

      expect(result.success).toBe(true);
      expect(authService.registerUser).toHaveBeenCalledWith(
        "John Doe",
        "john@example.com",
        "StrongPass123!",
      );
    });

    it("should fail with validation errors for invalid email", async () => {
      const formData = new FormData();
      formData.set("name", "John");
      formData.set("email", "not-an-email");
      formData.set("password", "StrongPass123!");
      formData.set("confirmPassword", "StrongPass123!");

      const result = await signupAction(INITIAL_STATE, formData);

      expect(result.success).toBe(false);
      expect(result.fieldErrors?.email).toBeDefined();
    });

    it("should fail when passwords don't match", async () => {
      const formData = new FormData();
      formData.set("name", "John");
      formData.set("email", "john@example.com");
      formData.set("password", "StrongPass123!");
      formData.set("confirmPassword", "Different123!");

      const result = await signupAction(INITIAL_STATE, formData);

      expect(result.success).toBe(false);
    });

    it("should fail with empty fields", async () => {
      const formData = new FormData();

      const result = await signupAction(INITIAL_STATE, formData);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Validation failed.");
    });
  });

  // ─── Login ─────────────────────────────────────────────────────────────────

  describe("loginAction", () => {
    it("should sign in with valid credentials", async () => {
      authLib.signIn.mockResolvedValue(undefined);

      const formData = new FormData();
      formData.set("email", "john@example.com");
      formData.set("password", "StrongPass123!");

      const result = await loginAction(INITIAL_STATE, formData);

      expect(result.success).toBe(true);
    });

    it("should fail with validation errors for missing password", async () => {
      const formData = new FormData();
      formData.set("email", "john@example.com");

      const result = await loginAction(INITIAL_STATE, formData);

      expect(result.success).toBe(false);
    });

    it("should handle auth error from signIn", async () => {
      authLib.signIn.mockRejectedValue(new Error("CredentialsSignin"));

      const formData = new FormData();
      formData.set("email", "john@example.com");
      formData.set("password", "WrongPass!");

      const result = await loginAction(INITIAL_STATE, formData);

      expect(result.success).toBe(false);
    });
  });

  // ─── Forgot Password ──────────────────────────────────────────────────────

  describe("forgotPasswordAction", () => {
    it("should request password reset with valid email", async () => {
      authService.requestPasswordReset.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("email", "john@example.com");

      const result = await forgotPasswordAction(INITIAL_STATE, formData);

      expect(result.success).toBe(true);
    });

    it("should fail with invalid email", async () => {
      const formData = new FormData();
      formData.set("email", "bad-email");

      const result = await forgotPasswordAction(INITIAL_STATE, formData);

      expect(result.success).toBe(false);
    });
  });

  // ─── Reset Password ───────────────────────────────────────────────────────

  describe("resetPasswordAction", () => {
    it("should reset password with valid token and password", async () => {
      authService.resetPassword.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("token", "valid-token-uuid");
      formData.set("password", "NewStrong123!");
      formData.set("confirmPassword", "NewStrong123!");

      const result = await resetPasswordAction(INITIAL_STATE, formData);

      expect(result.success).toBe(true);
    });

    it("should fail when passwords don't match", async () => {
      const formData = new FormData();
      formData.set("token", "valid-token");
      formData.set("password", "NewStrong123!");
      formData.set("confirmPassword", "Mismatch123!");

      const result = await resetPasswordAction(INITIAL_STATE, formData);

      expect(result.success).toBe(false);
    });
  });
});
