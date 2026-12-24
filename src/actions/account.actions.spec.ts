/**
 * Account Actions Tests — Update profile name
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/lib/auth");
jest.mock("@/repositories/user.repository");

import { updateNameAction } from "./account.actions";

import { mockSession, mockNoSession } from "@/test-utils/action-helpers";

const userRepo = require("@/repositories/user.repository") as {
  updateUserName: jest.Mock<any>;
};

const INIT = { success: false, error: "" };

describe("AccountActions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSession("user_1");
  });

  describe("updateNameAction", () => {
    it("should update user name", async () => {
      userRepo.updateUserName.mockResolvedValue(undefined);

      const formData = new FormData();
      formData.set("name", "New Name");

      const result = await updateNameAction(INIT, formData);

      expect(result.success).toBe(true);
      expect(userRepo.updateUserName).toHaveBeenCalledWith("user_1", "New Name");
    });

    it("should reject an invalid name", async () => {
      const formData = new FormData();
      formData.set("name", "A");

      const result = await updateNameAction(INIT, formData);

      expect(result.success).toBe(false);
      expect(userRepo.updateUserName).not.toHaveBeenCalled();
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
});
