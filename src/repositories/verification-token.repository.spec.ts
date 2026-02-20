/**
 * Verification Token Repository Tests
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  verificationToken: {
    findUnique: jest.fn<any>(),
    findFirst: jest.fn<any>(),
    create: jest.fn<any>(),
    delete: jest.fn<any>(),
    deleteMany: jest.fn<any>(),
  },
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import {
  findVerificationTokenByToken,
  findVerificationTokenByEmail,
  createVerificationToken,
  deleteVerificationToken,
  deleteVerificationTokensByEmail,
} from "./verification-token.repository";

describe("VerificationTokenRepository", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("findVerificationTokenByToken", () => {
    it("should find by token value", async () => {
      mockPrisma.verificationToken.findUnique.mockResolvedValue({ id: "vt1", token: "abc" });

      const result = await findVerificationTokenByToken("abc");

      expect(result?.token).toBe("abc");
    });

    it("should return null when not found", async () => {
      mockPrisma.verificationToken.findUnique.mockResolvedValue(null);

      const result = await findVerificationTokenByToken("nope");

      expect(result).toBeNull();
    });
  });

  describe("findVerificationTokenByEmail", () => {
    it("should find first by email", async () => {
      mockPrisma.verificationToken.findFirst.mockResolvedValue({ id: "vt1", email: "a@b.com" });

      const result = await findVerificationTokenByEmail("a@b.com");

      expect(result?.email).toBe("a@b.com");
    });
  });

  describe("createVerificationToken", () => {
    it("should create token", async () => {
      mockPrisma.verificationToken.create.mockResolvedValue({
        id: "vt2",
        email: "a@b.com",
        token: "xyz",
      });

      const result = await createVerificationToken({
        email: "a@b.com",
        token: "xyz",
        expires: new Date(),
      });

      expect(result.token).toBe("xyz");
    });
  });

  describe("deleteVerificationToken", () => {
    it("should delete by id", async () => {
      mockPrisma.verificationToken.delete.mockResolvedValue({ id: "vt1" });

      await deleteVerificationToken("vt1");

      expect(mockPrisma.verificationToken.delete).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: "vt1" } }),
      );
    });
  });

  describe("deleteVerificationTokensByEmail", () => {
    it("should delete all tokens for email", async () => {
      mockPrisma.verificationToken.deleteMany.mockResolvedValue({ count: 2 });

      const result = await deleteVerificationTokensByEmail("a@b.com");

      expect(result.count).toBe(2);
    });
  });
});
