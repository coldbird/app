/**
 * Virtual Profile Repository Tests — CRUD + pagination
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  virtualProfile: {
    findMany: jest.fn<any>(),
    findFirst: jest.fn<any>(),
    findUnique: jest.fn<any>(),
    create: jest.fn<any>(),
    update: jest.fn<any>(),
    delete: jest.fn<any>(),
    count: jest.fn<any>(),
    groupBy: jest.fn<any>(),
  },
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import {
  findAllVirtualProfiles,
  findVirtualProfileById,
  createVirtualProfile,
  updateVirtualProfile,
  deleteVirtualProfile,
  countVirtualProfiles,
} from "./virtual-profile.repository";

import { buildVirtualProfile } from "@/test-utils";

describe("VirtualProfileRepository", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("findAllVirtualProfiles", () => {
    it("should return all profiles for user", async () => {
      mockPrisma.virtualProfile.findMany.mockResolvedValue([buildVirtualProfile()]);

      const result = await findAllVirtualProfiles("user_1");

      expect(result).toHaveLength(1);
    });
  });

  describe("findVirtualProfileById", () => {
    it("should find profile by id with user scope via customer", async () => {
      mockPrisma.virtualProfile.findFirst.mockResolvedValue(buildVirtualProfile({ id: "vp1" }));

      const result = await findVirtualProfileById("vp1", "user_1");

      expect(result?.id).toBe("vp1");
    });

    it("should return null for non-existent", async () => {
      mockPrisma.virtualProfile.findFirst.mockResolvedValue(null);

      const result = await findVirtualProfileById("xxx", "user_1");

      expect(result).toBeNull();
    });
  });

  describe("createVirtualProfile", () => {
    it("should create profile", async () => {
      const vp = buildVirtualProfile({ firstName: "John" });
      mockPrisma.virtualProfile.create.mockResolvedValue(vp);

      const result = await createVirtualProfile({
        firstName: "John",
        lastName: "Doe",
        customerId: "c1",
      });

      expect(result.firstName).toBe("John");
    });
  });

  describe("updateVirtualProfile", () => {
    it("should update profile fields", async () => {
      mockPrisma.virtualProfile.update.mockResolvedValue(
        buildVirtualProfile({ firstName: "Jane" }),
      );

      const result = await updateVirtualProfile("vp1", { firstName: "Jane" });

      expect(result.firstName).toBe("Jane");
    });
  });

  describe("deleteVirtualProfile", () => {
    it("should delete profile", async () => {
      mockPrisma.virtualProfile.delete.mockResolvedValue({ id: "vp1" });

      await deleteVirtualProfile("vp1");

      expect(mockPrisma.virtualProfile.delete).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: "vp1" } }),
      );
    });
  });

  describe("countVirtualProfiles", () => {
    it("should count user profiles", async () => {
      mockPrisma.virtualProfile.count.mockResolvedValue(15);

      const result = await countVirtualProfiles("user_1");

      expect(result).toBe(15);
    });
  });
});
