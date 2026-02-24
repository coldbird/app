/**
 * Auth Config Tests — Edge-compatible NextAuth config (auth.config.ts)
 */

import { describe, it, expect } from "@jest/globals";
import { authConfig } from "./auth.config";

describe("authConfig", () => {
  it("should export a valid NextAuth config object", () => {
    expect(authConfig).toBeDefined();
    expect(authConfig.session).toEqual({ strategy: "jwt" });
    expect(authConfig.pages).toEqual({
      signIn: "/auth/login",
      error: "/auth/login",
    });
    expect(authConfig.providers).toEqual([]);
  });

  it("should have jwt callback that adds user id to token", async () => {
    const jwt = authConfig.callbacks.jwt;

    // When user object is present (sign in)
    const token1 = await jwt({
      token: { sub: "abc" },
      user: { id: "user_1", name: "Test" },
    } as any);
    expect(token1.id).toBe("user_1");

    // When no user (subsequent requests)
    const token2 = await jwt({ token: { sub: "abc", id: "user_1" } } as any);
    expect(token2.id).toBe("user_1");
  });

  it("should have session callback that injects user id", async () => {
    const session = authConfig.callbacks.session;

    const result = await session({
      session: { user: { id: "", name: "Test", email: "test@test.com" } },
      token: { id: "user_1" },
    } as any);
    expect(result.user.id).toBe("user_1");
  });

  it("should have authorized callback that returns true", () => {
    const authorized = authConfig.callbacks.authorized as (...args: any[]) => boolean;
    expect(authorized()).toBe(true);
    expect(authorized({})).toBe(true);
  });
});
