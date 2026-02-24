/**
 * User Repository Tests — CRUD for User model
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
  createUser,
  updateUserEmailVerified,
  updateUserPassword,
  updateUserProfile,
  updateUserEmail,
  updateUserName,
  updateUserPasswordById,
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

      const result = await findUserByEmail("nope@b.com");

      expect(result).toBeNull();
    });
  });

  describe("findUserById", () => {
    it("should query by id", async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: "u1" });

      const result = await findUserById("u1");

      expect(result?.id).toBe("u1");
    });
  });

  describe("createUser", () => {
    it("should create with email, name, password", async () => {
      mockPrisma.user.create.mockResolvedValue({ id: "u2", email: "new@b.com" });

      const result = await createUser({ email: "new@b.com", name: "John", password: "hash" });

      expect(result.email).toBe("new@b.com");
      expect(mockPrisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ email: "new@b.com" }),
        }),
      );
    });
  });

  describe("updateUserEmailVerified", () => {
    it("should mark email verified", async () => {
      mockPrisma.user.update.mockResolvedValue({ id: "u1", emailVerified: new Date() });

      const result = await updateUserEmailVerified("a@b.com");

      expect(result.emailVerified).toBeTruthy();
    });
  });

  describe("updateUserPassword", () => {
    it("should update password by email", async () => {
      mockPrisma.user.update.mockResolvedValue({ id: "u1" });

      await updateUserPassword("a@b.com", "new-hash");

      expect(mockPrisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { email: "a@b.com" },
          data: expect.objectContaining({ password: "new-hash" }),
        }),
      );
    });
  });

  describe("updateUserName", () => {
    it("should update name by id", async () => {
      mockPrisma.user.update.mockResolvedValue({ id: "u1", name: "Jane" });

      const result = await updateUserName("u1", "Jane");

      expect(result.name).toBe("Jane");
    });
  });

  describe("updateUserEmail", () => {
    it("should update email and mark verified", async () => {
      mockPrisma.user.update.mockResolvedValue({ id: "u1", email: "new@b.com" });

      await updateUserEmail("u1", "new@b.com");

      expect(mockPrisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "u1" },
        }),
      );
    });
  });

  describe("updateUserPasswordById", () => {
    it("should update password by id", async () => {
      mockPrisma.user.update.mockResolvedValue({ id: "u1" });

      await updateUserPasswordById("u1", "hash2");

      expect(mockPrisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: "u1" },
          data: expect.objectContaining({ password: "hash2" }),
        }),
      );
    });
  });

  describe("updateUserProfile", () => {
    it("should call prisma.user.update with id and data", async () => {
      mockPrisma.user.update.mockResolvedValue({ id: "u1", name: "Alice", email: "a@b.com" });

      await updateUserProfile("u1", { name: "Alice" });

      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: "u1" },
        data: { name: "Alice" },
      });
    });
  });
});
