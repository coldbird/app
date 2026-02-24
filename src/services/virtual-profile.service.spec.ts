/**
 * Virtual Profile Service Tests — Required for mailbox creation
 *
 * Breaking Point Analysis:
 * - virtual-profile.repository: CRUD operations
 * - Multi-tenancy: all operations scoped to userId
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/virtual-profile.repository");
jest.mock("@/repositories/customer.repository");

import {
  listVirtualProfiles,
  getVirtualProfile,
  addVirtualProfile,
  editVirtualProfile,
  removeVirtualProfile,
} from "./virtual-profile.service";

import { buildVirtualProfile } from "@/test-utils";

const profileRepo = require("@/repositories/virtual-profile.repository") as {
  findAllVirtualProfiles: jest.Mock<any>;
  findVirtualProfileById: jest.Mock<any>;
  createVirtualProfile: jest.Mock<any>;
  updateVirtualProfile: jest.Mock<any>;
  deleteVirtualProfile: jest.Mock<any>;
};

const customerRepo = require("@/repositories/customer.repository") as {
  findCustomerById: jest.Mock<any>;
};

const USER_ID = "user_1";

describe("VirtualProfileService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("listVirtualProfiles", () => {
    it("should return all profiles for user", async () => {
      const profiles = [buildVirtualProfile(), buildVirtualProfile({ firstName: "Bob" })];
      profileRepo.findAllVirtualProfiles.mockResolvedValue(profiles);

      const result = await listVirtualProfiles(USER_ID);

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
    });
  });

  describe("getVirtualProfile", () => {
    it("should return profile by id", async () => {
      const profile = buildVirtualProfile({ id: "prof_1" });
      profileRepo.findVirtualProfileById.mockResolvedValue(profile);

      const result = await getVirtualProfile("prof_1", USER_ID);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(profile);
    });

    it("should fail if profile not found", async () => {
      profileRepo.findVirtualProfileById.mockResolvedValue(null);

      const result = await getVirtualProfile("nonexistent", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Virtual profile not found.");
    });
  });

  describe("addVirtualProfile", () => {
    it("should create profile with valid data", async () => {
      customerRepo.findCustomerById.mockResolvedValue({ id: "cust_1" });
      profileRepo.createVirtualProfile.mockResolvedValue(buildVirtualProfile());

      const result = await addVirtualProfile(USER_ID, {
        firstName: "Jane",
        lastName: "Smith",
        gender: "FEMALE",
        customerId: "cust_1",
      });

      expect(result.success).toBe(true);
      expect(profileRepo.createVirtualProfile).toHaveBeenCalledWith(
        expect.objectContaining({
          firstName: "Jane",
          lastName: "Smith",
          gender: "FEMALE",
          customerId: "cust_1",
        }),
      );
    });

    it("should create profile with optional photo URL", async () => {
      customerRepo.findCustomerById.mockResolvedValue({ id: "cust_1" });
      profileRepo.createVirtualProfile.mockResolvedValue(buildVirtualProfile());

      const result = await addVirtualProfile(USER_ID, {
        firstName: "John",
        lastName: "Doe",
        photoUrl: "https://s3.example.com/photo.jpg",
        customerId: "cust_1",
      });

      expect(result.success).toBe(true);
    });

    it("should fail if customer not found", async () => {
      customerRepo.findCustomerById.mockResolvedValue(null);

      const result = await addVirtualProfile(USER_ID, {
        firstName: "John",
        lastName: "Doe",
        customerId: "cust_1",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("Customer not found.");
    });
  });

  describe("editVirtualProfile", () => {
    it("should update profile", async () => {
      profileRepo.findVirtualProfileById.mockResolvedValue(buildVirtualProfile({ id: "prof_1" }));
      profileRepo.updateVirtualProfile.mockResolvedValue(undefined);

      const result = await editVirtualProfile("prof_1", USER_ID, {
        firstName: "Updated",
      });

      expect(result.success).toBe(true);
    });

    it("should fail if profile not found", async () => {
      profileRepo.findVirtualProfileById.mockResolvedValue(null);

      const result = await editVirtualProfile("nonexistent", USER_ID, {
        firstName: "Updated",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("Virtual profile not found.");
    });
  });

  describe("removeVirtualProfile", () => {
    it("should delete existing profile", async () => {
      profileRepo.findVirtualProfileById.mockResolvedValue(buildVirtualProfile({ id: "prof_1" }));
      profileRepo.deleteVirtualProfile.mockResolvedValue(undefined);

      const result = await removeVirtualProfile("prof_1", USER_ID);

      expect(result.success).toBe(true);
      expect(profileRepo.deleteVirtualProfile).toHaveBeenCalledWith("prof_1");
    });

    it("should fail if profile not found", async () => {
      profileRepo.findVirtualProfileById.mockResolvedValue(null);

      const result = await removeVirtualProfile("nonexistent", USER_ID);

      expect(result.success).toBe(false);
    });
  });
});
