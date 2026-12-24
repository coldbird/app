import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/user.repository");

import { provisionSsoUser } from "./sso-user.service";
import * as repo from "@/repositories/user.repository";
import type { User } from "@/prisma/client";

const mocked = jest.mocked(repo);

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: "u1",
    email: "ada@example.com",
    name: "Ada",
    password: null,
    authentikId: null,
    emailVerified: new Date("2026-01-01"),
    image: null,
    ...overrides,
  } as User;
}

describe("sso-user.service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mocked.findUserByAuthentikId.mockResolvedValue(null);
    mocked.findUserByEmail.mockResolvedValue(null);
    mocked.createSsoUser.mockImplementation(async (input) =>
      makeUser({ id: "new", email: input.email, name: input.name, authentikId: input.authentikId }),
    );
    mocked.updateSsoIdentity.mockImplementation(async (id, data) =>
      makeUser({ id, ...(data as Partial<User>) }),
    );
  });

  describe("provisionSsoUser", () => {
    it("should create a verified user when neither the subject nor the email is known", async () => {
      const user = await provisionSsoUser({ sub: "s1", email: "  New@Example.com ", name: "New Person" });

      expect(mocked.createSsoUser).toHaveBeenCalledWith({
        email: "new@example.com",
        name: "New Person",
        authentikId: "s1",
        image: null,
      });
      expect(user.id).toBe("new");
    });

    it("should fall back to the email local part when no name is supplied", async () => {
      await provisionSsoUser({ sub: "s1", email: "grace@example.com" });

      expect(mocked.createSsoUser).toHaveBeenCalledWith(
        expect.objectContaining({ name: "grace" }),
      );
    });

    it("should link an existing password account that matches by email", async () => {
      mocked.findUserByEmail.mockResolvedValue(makeUser({ password: "hash", emailVerified: null, name: null }));

      const user = await provisionSsoUser({ sub: "s1", email: "ada@example.com", name: "Ada L" });

      expect(mocked.createSsoUser).not.toHaveBeenCalled();
      expect(mocked.updateSsoIdentity).toHaveBeenCalledWith(
        "u1",
        expect.objectContaining({ authentikId: "s1", emailVerified: expect.any(Date), name: "Ada L" }),
      );
      expect(user.id).toBe("u1");
    });

    it("should refuse to link an email already bound to a different Authentik identity", async () => {
      mocked.findUserByEmail.mockResolvedValue(makeUser({ authentikId: "other" }));

      await expect(provisionSsoUser({ sub: "s1", email: "ada@example.com" })).rejects.toThrow(
        /different identity/i,
      );
    });

    it("should return the user found by subject without touching other accounts", async () => {
      const existing = makeUser({ authentikId: "s1" });
      mocked.findUserByAuthentikId.mockResolvedValue(existing);

      const user = await provisionSsoUser({ sub: "s1", email: "ada@example.com", name: "Ada" });

      expect(user).toBe(existing);
      expect(mocked.updateSsoIdentity).not.toHaveBeenCalled();
      expect(mocked.createSsoUser).not.toHaveBeenCalled();
    });

    it("should follow an email change made in Authentik", async () => {
      mocked.findUserByAuthentikId.mockResolvedValue(makeUser({ authentikId: "s1", email: "old@example.com" }));

      await provisionSsoUser({ sub: "s1", email: "new@example.com", name: "Ada" });

      expect(mocked.updateSsoIdentity).toHaveBeenCalledWith("u1", { email: "new@example.com" });
    });

    it("should keep the stored email when the new one belongs to another account", async () => {
      const existing = makeUser({ authentikId: "s1", email: "old@example.com" });
      mocked.findUserByAuthentikId.mockResolvedValue(existing);
      mocked.findUserByEmail.mockResolvedValue(makeUser({ id: "someone-else", email: "new@example.com" }));

      const user = await provisionSsoUser({ sub: "s1", email: "new@example.com" });

      expect(mocked.updateSsoIdentity).not.toHaveBeenCalled();
      expect(user).toBe(existing);
    });

    it("should reject an identity without an email", async () => {
      await expect(provisionSsoUser({ sub: "s1", email: " " })).rejects.toThrow(/email/i);
    });
  });
});
