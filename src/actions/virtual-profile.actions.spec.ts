/**
 * Virtual Profile Actions Tests — CRUD on virtual sender profiles
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/lib/auth");
jest.mock("@/services/virtual-profile.service");

import {
  listVirtualProfilesAction,
  getVirtualProfileAction,
  createVirtualProfileAction,
  updateVirtualProfileAction,
  deleteVirtualProfileAction,
} from "./virtual-profile.actions";

import { mockSession, mockNoSession } from "@/test-utils/action-helpers";
import { buildVirtualProfile } from "@/test-utils";

const vpService = require("@/services/virtual-profile.service") as {
  listVirtualProfiles: jest.Mock<any>;
  getVirtualProfile: jest.Mock<any>;
  addVirtualProfile: jest.Mock<any>;
  editVirtualProfile: jest.Mock<any>;
  removeVirtualProfile: jest.Mock<any>;
};

const INIT = { success: false, error: "" };

describe("VirtualProfileActions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSession("user_1");
  });

  describe("listVirtualProfilesAction", () => {
    it("should list profiles when authenticated", async () => {
      vpService.listVirtualProfiles.mockResolvedValue({
        success: true,
        data: [buildVirtualProfile()],
      });

      const result = await listVirtualProfilesAction();

      expect(result.success).toBe(true);
    });

    it("should fail when unauthenticated", async () => {
      mockNoSession();

      const result = await listVirtualProfilesAction();

      expect(result.success).toBe(false);
    });
  });

  describe("getVirtualProfileAction", () => {
    it("should get profile by id", async () => {
      vpService.getVirtualProfile.mockResolvedValue({
        success: true,
        data: buildVirtualProfile({ id: "vp_1" }),
      });

      const result = await getVirtualProfileAction("vp_1");

      expect(result.success).toBe(true);
    });
  });

  describe("createVirtualProfileAction", () => {
    it("should create profile with valid data", async () => {
      vpService.addVirtualProfile.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("firstName", "John");
      formData.set("lastName", "Doe");
      formData.set("customerId", "cust_1");

      const result = await createVirtualProfileAction(INIT, formData);

      expect(result.success).toBe(true);
    });

    it("should fail with empty firstName", async () => {
      const formData = new FormData();
      formData.set("firstName", "");
      formData.set("lastName", "Doe");

      const result = await createVirtualProfileAction(INIT, formData);

      expect(result.success).toBe(false);
    });
  });

  describe("deleteVirtualProfileAction", () => {
    it("should delete profile", async () => {
      vpService.removeVirtualProfile.mockResolvedValue({ success: true });

      const result = await deleteVirtualProfileAction("vp_1");

      expect(result.success).toBe(true);
    });
  });
});
