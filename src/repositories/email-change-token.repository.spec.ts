/**
 * Email Change Token Repository Tests
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  emailChangeToken: {
    findUnique: jest.fn<any>(),
    findFirst: jest.fn<any>(),
    create: jest.fn<any>(),
    deleteMany: jest.fn<any>(),
  },
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import {
  findEmailChangeTokenByUserIdAndCode,
  createEmailChangeToken,
  deleteEmailChangeTokensByUserId,
} from "./email-change-token.repository";

describe("EmailChangeTokenRepository", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("findEmailChangeTokenByUserIdAndCode", () => {
    it("should find token by userId + code", async () => {
      mockPrisma.emailChangeToken.findUnique.mockResolvedValue({
        id: "ect1",
        userId: "u1",
        code: "123456",
      });

      const result = await findEmailChangeTokenByUserIdAndCode("u1", "123456");

      expect(result?.code).toBe("123456");
    });

    it("should return null for wrong code", async () => {
      mockPrisma.emailChangeToken.findUnique.mockResolvedValue(null);

      const result = await findEmailChangeTokenByUserIdAndCode("u1", "000000");

      expect(result).toBeNull();
    });
  });

  describe("createEmailChangeToken", () => {
    it("should create token", async () => {
      mockPrisma.emailChangeToken.create.mockResolvedValue({
        id: "ect2",
        newEmail: "new@b.com",
      });

      const result = await createEmailChangeToken({
        userId: "u1",
        newEmail: "new@b.com",
        code: "654321",
        expiresAt: new Date(),
      });

      expect(result.newEmail).toBe("new@b.com");
    });
  });

  describe("deleteEmailChangeTokensByUserId", () => {
    it("should delete all tokens for user", async () => {
      mockPrisma.emailChangeToken.deleteMany.mockResolvedValue({ count: 1 });

      const result = await deleteEmailChangeTokensByUserId("u1");

      expect(result.count).toBe(1);
    });
  });
});
