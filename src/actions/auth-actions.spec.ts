/**
 * Auth Actions Tests
 *
 * Combined tests for login, signup, forgot-password, reset-password, and sign-out actions.
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

/* ── Mocks ────────────────────────────────────────────────────────────────── */

const mockRegisterUser = jest.fn<any>();
const mockRequestPasswordReset = jest.fn<any>();
const mockResetPassword = jest.fn<any>();
jest.mock("@/services/auth.service", () => ({
  registerUser: mockRegisterUser,
  requestPasswordReset: mockRequestPasswordReset,
  resetPassword: mockResetPassword,
}));

import { loginAction } from "@/actions/login.actions";
import { signupAction } from "@/actions/signup.actions";
import { forgotPasswordAction } from "@/actions/forgot-password.actions";
import { resetPasswordAction } from "@/actions/reset-password.actions";
import { signOutAction } from "@/actions/sign-out.actions";

/* ── Helpers ──────────────────────────────────────────────────────────────── */

function makeFormData(entries: Record<string, string>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(entries)) fd.set(k, v);
  return fd;
}

const PREV = { success: false } as const;

beforeEach(() => {
  jest.clearAllMocks();
});

/* ── loginAction ──────────────────────────────────────────────────────────── */

describe("loginAction", () => {
  it("should succeed with valid credentials", async () => {
    const { signIn } = require("@/lib/auth") as { signIn: jest.Mock<any> };
    signIn.mockResolvedValue(undefined);

    const fd = makeFormData({ email: "user@example.com", password: "password123" });
    const result = await loginAction(PREV, fd);

    expect(result.success).toBe(true);
    expect(signIn).toHaveBeenCalledWith("credentials", {
      email: "user@example.com",
      password: "password123",
      redirectTo: "/dashboard",
    });
  });

  it("should return error on invalid credentials", async () => {
    const { signIn } = require("@/lib/auth") as { signIn: jest.Mock<any> };
    signIn.mockRejectedValue(new Error("CredentialsSignin"));

    const fd = makeFormData({ email: "user@example.com", password: "wrong" });
    const result = await loginAction(PREV, fd);

    expect(result.success).toBe(false);
    expect(result.error).toBe("Invalid email or password.");
  });

  it("should re-throw NEXT_REDIRECT errors", async () => {
    const { signIn } = require("@/lib/auth") as { signIn: jest.Mock<any> };
    signIn.mockRejectedValue(new Error("NEXT_REDIRECT"));

    const fd = makeFormData({ email: "user@example.com", password: "password123" });

    await expect(loginAction(PREV, fd)).rejects.toThrow("NEXT_REDIRECT");
  });

  it("should fail validation with missing email", async () => {
    const fd = makeFormData({ email: "", password: "password123" });
    const result = await loginAction(PREV, fd);

    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed.");
  });
});

/* ── signupAction ─────────────────────────────────────────────────────────── */

describe("signupAction", () => {
  it("should succeed with valid registration data", async () => {
    mockRegisterUser.mockResolvedValue({ success: true });

    const fd = makeFormData({
      name: "Test User",
      email: "new@example.com",
      password: "StrongPass123!",
      confirmPassword: "StrongPass123!",
    });
    const result = await signupAction(PREV, fd);

    expect(result.success).toBe(true);
    expect(mockRegisterUser).toHaveBeenCalledWith("Test User", "new@example.com", "StrongPass123!");
  });

  it("should return error when registerUser fails", async () => {
    mockRegisterUser.mockResolvedValue({ success: false, error: "Email already in use." });

    const fd = makeFormData({
      name: "Test User",
      email: "existing@example.com",
      password: "StrongPass123!",
      confirmPassword: "StrongPass123!",
    });
    const result = await signupAction(PREV, fd);

    expect(result.success).toBe(false);
    expect(result.error).toBe("Email already in use.");
  });

  it("should fail validation when passwords do not match", async () => {
    const fd = makeFormData({
      name: "Test User",
      email: "user@example.com",
      password: "StrongPass123!",
      confirmPassword: "DifferentPass123!",
    });
    const result = await signupAction(PREV, fd);

    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed.");
  });

  it("should fail validation with short name", async () => {
    const fd = makeFormData({
      name: "A",
      email: "user@example.com",
      password: "StrongPass123!",
      confirmPassword: "StrongPass123!",
    });
    const result = await signupAction(PREV, fd);

    expect(result.success).toBe(false);
    expect(result.fieldErrors?.name).toBeDefined();
  });
});

/* ── forgotPasswordAction ─────────────────────────────────────────────────── */

describe("forgotPasswordAction", () => {
  it("should succeed with valid email", async () => {
    mockRequestPasswordReset.mockResolvedValue({ success: true });

    const fd = makeFormData({ email: "user@example.com" });
    const result = await forgotPasswordAction(PREV, fd);

    expect(result.success).toBe(true);
    expect(mockRequestPasswordReset).toHaveBeenCalledWith("user@example.com");
  });

  it("should return error from service", async () => {
    mockRequestPasswordReset.mockResolvedValue({ success: false, error: "User not found." });

    const fd = makeFormData({ email: "nobody@example.com" });
    const result = await forgotPasswordAction(PREV, fd);

    expect(result.success).toBe(false);
    expect(result.error).toBe("User not found.");
  });

  it("should fail validation with invalid email format", async () => {
    const fd = makeFormData({ email: "not-an-email" });
    const result = await forgotPasswordAction(PREV, fd);

    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed.");
  });
});

/* ── resetPasswordAction ──────────────────────────────────────────────────── */

describe("resetPasswordAction", () => {
  it("should succeed with valid token and matching passwords", async () => {
    mockResetPassword.mockResolvedValue({ success: true });

    const fd = makeFormData({
      token: "valid-token-123",
      password: "NewStrong123!",
      confirmPassword: "NewStrong123!",
    });
    const result = await resetPasswordAction(PREV, fd);

    expect(result.success).toBe(true);
    expect(mockResetPassword).toHaveBeenCalledWith("valid-token-123", "NewStrong123!");
  });

  it("should return error when token is invalid", async () => {
    mockResetPassword.mockResolvedValue({ success: false, error: "Invalid or expired token." });

    const fd = makeFormData({
      token: "bad-token",
      password: "NewStrong123!",
      confirmPassword: "NewStrong123!",
    });
    const result = await resetPasswordAction(PREV, fd);

    expect(result.success).toBe(false);
    expect(result.error).toBe("Invalid or expired token.");
  });

  it("should fail validation when passwords do not match", async () => {
    const fd = makeFormData({
      token: "valid-token",
      password: "NewStrong123!",
      confirmPassword: "Mismatch123!",
    });
    const result = await resetPasswordAction(PREV, fd);

    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed.");
  });

  it("should fail validation when token is missing", async () => {
    const fd = makeFormData({
      token: "",
      password: "NewStrong123!",
      confirmPassword: "NewStrong123!",
    });
    const result = await resetPasswordAction(PREV, fd);

    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed.");
  });
});

/* ── signOutAction ────────────────────────────────────────────────────────── */

describe("signOutAction", () => {
  it("should call signOut with login redirect", async () => {
    const { signOut } = require("@/lib/auth") as { signOut: jest.Mock<any> };
    signOut.mockResolvedValue(undefined);

    await signOutAction();

    expect(signOut).toHaveBeenCalledWith({ redirectTo: "/auth/login" });
  });
});
