/**
 * Token Service Tests — Pure utility functions for auth tokens
 */

import { describe, it, expect } from "@jest/globals";

import { generateToken, getTokenExpiry, isTokenExpired } from "./token.service";

describe("TokenService", () => {
  describe("generateToken", () => {
    it("should return a UUID string", () => {
      const token = generateToken();

      expect(token).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
      );
    });

    it("should generate unique tokens", () => {
      const tokens = new Set(Array.from({ length: 100 }, () => generateToken()));

      expect(tokens.size).toBe(100);
    });
  });

  describe("getTokenExpiry", () => {
    it("should return a future date", () => {
      const expiry = getTokenExpiry();

      expect(expiry.getTime()).toBeGreaterThan(Date.now());
    });
  });

  describe("isTokenExpired", () => {
    it("should return false for future date", () => {
      const future = new Date(Date.now() + 3600000);

      expect(isTokenExpired(future)).toBe(false);
    });

    it("should return true for past date", () => {
      const past = new Date(Date.now() - 3600000);

      expect(isTokenExpired(past)).toBe(true);
    });
  });
});
