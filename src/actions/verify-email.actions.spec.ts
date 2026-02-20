/**
 * Verify Email & Sign Out Actions Tests
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/services/auth.service");
jest.mock("@/lib/auth");

import { verifyEmailAction } from "./verify-email.actions";
import { signOutAction } from "./sign-out.actions";

const authService = require("@/services/auth.service") as {
  verifyEmail: jest.Mock<any>;
};

const authLib = require("@/lib/auth") as {
  signOut: jest.Mock<any>;
};

describe("VerifyEmailAction", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should verify email with valid token", async () => {
    authService.verifyEmail.mockResolvedValue({ success: true });

    const result = await verifyEmailAction("valid-token-uuid");

    expect(result.success).toBe(true);
    expect(authService.verifyEmail).toHaveBeenCalledWith("valid-token-uuid");
  });

  it("should fail with empty token", async () => {
    const result = await verifyEmailAction("");

    expect(result.success).toBe(false);
  });

  it("should propagate service errors", async () => {
    authService.verifyEmail.mockResolvedValue({
      success: false,
      error: "Token expired",
    });

    const result = await verifyEmailAction("expired-token");

    expect(result.success).toBe(false);
  });
});

describe("SignOutAction", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should call signOut", async () => {
    authLib.signOut.mockResolvedValue(undefined);

    await signOutAction();

    expect(authLib.signOut).toHaveBeenCalled();
  });
});
