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

    it("should pass undefined for absent photoUrl (?? branch), empty gender (|| branch), missing age (ternary branch)", async () => {
      vpService.addVirtualProfile.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("firstName", "Jane");
      formData.set("lastName", "Smith");
      formData.set("customerId", "cust_1");
      // photoUrl NOT set → null → ?? undefined
      // gender NOT set → null → || undefined
      // age NOT set → null → falsy → ternary undefined

      const result = await createVirtualProfileAction(INIT, formData);

      expect(result.success).toBe(true);
      expect(vpService.addVirtualProfile).toHaveBeenCalledWith(
        "user_1",
        expect.objectContaining({
          photoUrl: undefined,
          gender: undefined,
          age: undefined,
        }),
      );
    });

    it("should create profile with all optional fields populated (truthy ?? / || / ternary branches)", async () => {
      vpService.addVirtualProfile.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("firstName", "Jane");
      formData.set("lastName", "Smith");
      formData.set("customerId", "cust_1");
      formData.set("photoUrl", "https://example.com/photo.jpg");
      formData.set("gender", "FEMALE");
      formData.set("age", "30");

      const result = await createVirtualProfileAction(INIT, formData);

      expect(result.success).toBe(true);
      expect(vpService.addVirtualProfile).toHaveBeenCalledWith(
        "user_1",
        expect.objectContaining({
          photoUrl: "https://example.com/photo.jpg",
          gender: "FEMALE",
          age: 30,
        }),
      );
    });
  });

  describe("updateVirtualProfileAction", () => {
    it("should update profile with valid data", async () => {
      vpService.editVirtualProfile.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("id", "vp_1");
      formData.set("firstName", "Jane");
      formData.set("lastName", "Updated");
      formData.set("photoUrl", "https://example.com/photo.jpg");
      formData.set("gender", "FEMALE");
      formData.set("age", "30");

      const result = await updateVirtualProfileAction(INIT, formData);

      expect(result.success).toBe(true);
      expect(vpService.editVirtualProfile).toHaveBeenCalledWith(
        "vp_1",
        "user_1",
        expect.objectContaining({
          firstName: "Jane",
          lastName: "Updated",
        }),
      );
    });

    it("should pass undefined for absent optional fields (photoUrl ??, gender ||, age ternary)", async () => {
      vpService.editVirtualProfile.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("id", "vp_1");
      formData.set("firstName", "Jane");
      formData.set("lastName", "Updated");
      // photoUrl, gender, age NOT set

      const result = await updateVirtualProfileAction(INIT, formData);

      expect(result.success).toBe(true);
      expect(vpService.editVirtualProfile).toHaveBeenCalledWith(
        "vp_1",
        "user_1",
        expect.objectContaining({
          photoUrl: undefined,
          gender: undefined,
          age: undefined,
        }),
      );
    });

    it("should coerce empty photoUrl to undefined via || in callback", async () => {
      vpService.editVirtualProfile.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("id", "vp_1");
      formData.set("firstName", "Jane");
      formData.set("lastName", "Updated");
      formData.set("photoUrl", "");
      // gender not set → formData.get returns null → || undefined → passes optional
      // age not set → formData.get returns null → falsy ternary → undefined

      const result = await updateVirtualProfileAction(INIT, formData);

      expect(result.success).toBe(true);
    });

    it("should fail with missing id", async () => {
      const formData = new FormData();
      formData.set("firstName", "Jane");
      formData.set("lastName", "Updated");

      const result = await updateVirtualProfileAction(INIT, formData);

      expect(result.success).toBe(false);
    });

    it("should update profile with only required fields", async () => {
      vpService.editVirtualProfile.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("id", "vp_1");
      formData.set("firstName", "John");
      formData.set("lastName", "Smith");

      const result = await updateVirtualProfileAction(INIT, formData);

      expect(result.success).toBe(true);
    });

    it("should fail when not authenticated", async () => {
      mockNoSession();

      const formData = new FormData();
      formData.set("id", "vp_1");
      formData.set("firstName", "Jane");
      formData.set("lastName", "Doe");

      const result = await updateVirtualProfileAction(INIT, formData);

      expect(result.success).toBe(false);
      expect(result.error).toContain("authenticated");
    });

    it("should propagate service error", async () => {
      vpService.editVirtualProfile.mockResolvedValue({
        success: false,
        error: "Profile not found.",
      });

      const formData = new FormData();
      formData.set("id", "vp_1");
      formData.set("firstName", "Jane");
      formData.set("lastName", "Doe");

      const result = await updateVirtualProfileAction(INIT, formData);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Profile not found.");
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
