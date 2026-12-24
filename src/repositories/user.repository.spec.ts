/**
 * User Repository Tests — lookups, name updates and SSO identity persistence
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  user: {
    findUnique: jest.fn<any>(),
    create: jest.fn<any>(),
    update: jest.fn<any>(),
  },
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import {
  findUserByEmail,
  findUserById,
  findUserByAuthentikId,
  createSsoUser,
  updateSsoIdentity,
  updateUserName,
} from "./user.repository";

describe("UserRepository", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("findUserByEmail", () => {
    it("should query by email", async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: "u1", email: "a@b.com" });

      const result = await findUserByEmail("a@b.com");

      expect(result?.id).toBe("u1");
      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { email: "a@b.com" } }),
      );
    });

    it("should return null for unknown email", async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      expect(await findUserByEmail("nope@b.com")).toBeNull();
    });
  });

  describe("findUserById", () => {
    it("should query by id", async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: "u1" });

      const result = await findUserById("u1");

      expect(result?.id).toBe("u1");
      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({ where: { id: "u1" } });
    });
  });

  describe("findUserByAuthentikId", () => {
    it("should query by the Authentik subject", async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: "u1", authentikId: "sub-1" });

      const result = await findUserByAuthentikId("sub-1");

      expect(result?.id).toBe("u1");
      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({ where: { authentikId: "sub-1" } });
    });
  });

  describe("createSsoUser", () => {
    it("should create a verified user linked to the Authentik subject", async () => {
      mockPrisma.user.create.mockResolvedValue({ id: "u2" });

      await createSsoUser({ email: "new@b.com", name: "John", authentikId: "sub-2", image: null });

      expect(mockPrisma.user.create).toHaveBeenCalledWith({
        data: {
          email: "new@b.com",
          name: "John",
          authentikId: "sub-2",
          image: null,
          emailVerified: expect.any(Date),
        },
      });
    });
  });

  describe("updateSsoIdentity", () => {
    it("should update only the supplied identity fields", async () => {
      mockPrisma.user.update.mockResolvedValue({ id: "u1" });

      await updateSsoIdentity("u1", { authentikId: "sub-1" });

      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: "u1" },
        data: { authentikId: "sub-1" },
      });
    });
  });

  describe("updateUserName", () => {
    it("should update the name by id", async () => {
      mockPrisma.user.update.mockResolvedValue({ id: "u1", name: "New" });

      await updateUserName("u1", "New");

      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: "u1" },
        data: { name: "New" },
      });
    });
  });
});
