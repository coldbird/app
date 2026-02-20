/**
 * Password Reset Token Repository Tests
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  passwordResetToken: {
    findUnique: jest.fn<any>(),
    findFirst: jest.fn<any>(),
    create: jest.fn<any>(),
    delete: jest.fn<any>(),
    deleteMany: jest.fn<any>(),
  },
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import {
  findPasswordResetTokenByToken,
  findPasswordResetTokenByEmail,
  createPasswordResetToken,
  deletePasswordResetToken,
  deletePasswordResetTokensByEmail,
} from "./password-reset-token.repository";

describe("PasswordResetTokenRepository", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("findPasswordResetTokenByToken", () => {
    it("should find by token value", async () => {
      mockPrisma.passwordResetToken.findUnique.mockResolvedValue({ id: "prt1", token: "reset-abc" });

      const result = await findPasswordResetTokenByToken("reset-abc");

      expect(result?.token).toBe("reset-abc");
    });
  });

  describe("findPasswordResetTokenByEmail", () => {
    it("should find first by email", async () => {
      mockPrisma.passwordResetToken.findFirst.mockResolvedValue({ id: "prt1" });

      const result = await findPasswordResetTokenByEmail("a@b.com");

      expect(result?.id).toBe("prt1");
    });
  });

  describe("createPasswordResetToken", () => {
    it("should create token", async () => {
      mockPrisma.passwordResetToken.create.mockResolvedValue({
        id: "prt2",
        email: "a@b.com",
        token: "new-token",
      });

      const result = await createPasswordResetToken({
        email: "a@b.com",
        token: "new-token",
        expires: new Date(),
      });

      expect(result.token).toBe("new-token");
    });
  });

  describe("deletePasswordResetToken", () => {
    it("should delete by id", async () => {
      mockPrisma.passwordResetToken.delete.mockResolvedValue({ id: "prt1" });

      await deletePasswordResetToken("prt1");

      expect(mockPrisma.passwordResetToken.delete).toHaveBeenCalled();
    });
  });

  describe("deletePasswordResetTokensByEmail", () => {
    it("should delete all for email", async () => {
      mockPrisma.passwordResetToken.deleteMany.mockResolvedValue({ count: 3 });

      const result = await deletePasswordResetTokensByEmail("a@b.com");

      expect(result.count).toBe(3);
    });
  });
});
