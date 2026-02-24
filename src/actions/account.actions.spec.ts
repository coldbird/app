/**
 * Account Actions Tests — Update profile, change email, change password
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/lib/auth");
jest.mock("@/repositories/user.repository");
jest.mock("@/services/auth.service");
jest.mock("bcryptjs");

import {
  updateNameAction,
  requestEmailChangeAction,
  verifyEmailChangeAction,
  changePasswordAction,
} from "./account.actions";

import { mockSession, mockNoSession } from "@/test-utils/action-helpers";

const userRepo = require("@/repositories/user.repository") as {
  findUserById: jest.Mock<any>;
  updateUserName: jest.Mock<any>;
  updateUserPasswordById: jest.Mock<any>;
};

const authService = require("@/services/auth.service") as {
  requestEmailChange: jest.Mock<any>;
  verifyEmailChange: jest.Mock<any>;
};

const bcrypt = require("bcryptjs") as {
  compare: jest.Mock<any>;
  hash: jest.Mock<any>;
};

const INIT = { success: false, error: "" };

describe("AccountActions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSession("user_1");
    userRepo.findUserById.mockResolvedValue({
      id: "user_1",
      name: "Old Name",
      email: "old@example.com",
      password: "$2a$10$hashed",
    });
  });

  // ─── Update Name ──────────────────────────────────────────────────────────

  describe("updateNameAction", () => {
    it("should update user name", async () => {
      userRepo.updateUserName.mockResolvedValue(undefined);

      const formData = new FormData();
      formData.set("name", "New Name");

      const result = await updateNameAction(INIT, formData);

      expect(result.success).toBe(true);
      expect(userRepo.updateUserName).toHaveBeenCalledWith("user_1", "New Name");
    });

    it("should fail when not authenticated", async () => {
      mockNoSession();

      const formData = new FormData();
      formData.set("name", "New Name");

      const result = await updateNameAction(INIT, formData);

      expect(result.success).toBe(false);
      expect(result.error).toContain("authenticated");
    });
  });

  // ─── Request Email Change ──────────────────────────────────────────────────

  describe("requestEmailChangeAction", () => {
    it("should request email change OTP", async () => {
      authService.requestEmailChange.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("email", "new@example.com");

      const result = await requestEmailChangeAction(INIT, formData);

      expect(result.success).toBe(true);
    });

    it("should fail with invalid email format", async () => {
      const formData = new FormData();
      formData.set("email", "not-valid");

      const result = await requestEmailChangeAction(INIT, formData);

      expect(result.success).toBe(false);
    });
  });

  // ─── Verify Email Change ───────────────────────────────────────────────────

  describe("verifyEmailChangeAction", () => {
    it("should verify OTP and change email", async () => {
      authService.verifyEmailChange.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("code", "123456");

      const result = await verifyEmailChangeAction(INIT, formData);

      expect(result.success).toBe(true);
    });

    it("should fail with wrong-length OTP", async () => {
      const formData = new FormData();
      formData.set("code", "123"); // Too short

      const result = await verifyEmailChangeAction(INIT, formData);

      expect(result.success).toBe(false);
    });
  });

  // ─── Change Password ──────────────────────────────────────────────────────

  describe("changePasswordAction", () => {
    it("should change password with valid current password", async () => {
      bcrypt.compare.mockResolvedValue(true);
      bcrypt.hash.mockResolvedValue("$2a$10$new_hash");
      userRepo.updateUserPasswordById.mockResolvedValue(undefined);

      const formData = new FormData();
      formData.set("currentPassword", "OldPass123!");
      formData.set("newPassword", "NewPass123!");
      formData.set("confirmPassword", "NewPass123!");

      const result = await changePasswordAction(INIT, formData);

      expect(result.success).toBe(true);
    });

    it("should fail with wrong current password", async () => {
      bcrypt.compare.mockResolvedValue(false);

      const formData = new FormData();
      formData.set("currentPassword", "WrongPass!");
      formData.set("newPassword", "NewPass123!");
      formData.set("confirmPassword", "NewPass123!");

      const result = await changePasswordAction(INIT, formData);

      expect(result.success).toBe(false);
    });

    it("should return not authenticated when no session", async () => {
      mockNoSession();
      const authMod = require("@/lib/auth") as { auth: jest.Mock<any> };
      authMod.auth.mockResolvedValue(null);

      const fd = new FormData();
      fd.set("currentPassword", "old");
      fd.set("newPassword", "Newpass1!");
      fd.set("confirmPassword", "Newpass1!");
      const result = await changePasswordAction(INIT, fd);
      expect(result.success).toBe(false);
      expect(result.error).toBe("Not authenticated.");
    });

    it("should return error when user not found", async () => {
      userRepo.findUserById.mockResolvedValue(null);

      const fd = new FormData();
      fd.set("currentPassword", "OldPass1!");
      fd.set("newPassword", "NewPass1!");
      fd.set("confirmPassword", "NewPass1!");
      const result = await changePasswordAction(INIT, fd);
      expect(result.success).toBe(false);
      expect(result.error).toBe("User not found.");
    });
  });

  // ─── Auth guards ────────────────────────────────────────────────────────

  describe("requestEmailChangeAction auth guard", () => {
    it("should return not authenticated when no session", async () => {
      mockNoSession();
      const authMod = require("@/lib/auth") as { auth: jest.Mock<any> };
      authMod.auth.mockResolvedValue(null);

      const fd = new FormData();
      fd.set("email", "new@example.com");
      const result = await requestEmailChangeAction(INIT, fd);
      expect(result.success).toBe(false);
      expect(result.error).toBe("Not authenticated.");
    });
  });

  describe("verifyEmailChangeAction auth guard", () => {
    it("should return not authenticated when no session", async () => {
      mockNoSession();
      const authMod = require("@/lib/auth") as { auth: jest.Mock<any> };
      authMod.auth.mockResolvedValue(null);

      const fd = new FormData();
      fd.set("code", "123456");
      const result = await verifyEmailChangeAction(INIT, fd);
      expect(result.success).toBe(false);
      expect(result.error).toBe("Not authenticated.");
    });
  });
});
