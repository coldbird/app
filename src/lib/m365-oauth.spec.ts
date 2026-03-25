/**
 * Tests — Microsoft 365 OAuth helpers
 */

import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";

// ─── Mock dependencies ────────────────────────────────────────────────────────

jest.mock("@/lib/http", () => ({
  httpPost: jest.fn<any>(),
}));

import { httpPost } from "@/lib/http";
const mockHttpPost = jest.mocked(httpPost);

// ─── Env setup ───────────────────────────────────────────────────────────────

const ORIGINAL_ENV = process.env;

beforeEach(() => {
  process.env = {
    ...ORIGINAL_ENV,
    AUTH_SECRET: "test-secret-min-32-chars-long-ok",
    AZURE_CLIENT_ID: "test-client-id",
    AZURE_CLIENT_SECRET: "test-client-secret",
    NEXT_PUBLIC_APP_URL: "https://app.example.com",
  };
});

afterEach(() => {
  process.env = ORIGINAL_ENV;
  jest.clearAllMocks();
});

import {
  buildM365AuthUrl,
  decodeM365State,
  exchangeM365Code,
  refreshM365AccessToken,
} from "./m365-oauth";

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("m365-oauth", () => {
  describe("buildM365AuthUrl", () => {
    it("should return a valid Microsoft authorization URL", () => {
      const url = buildM365AuthUrl("mbx-123");

      expect(url).toContain("https://login.microsoftonline.com/common/oauth2/v2.0/authorize");
      expect(url).toContain("client_id=test-client-id");
      expect(url).toContain("response_type=code");
      expect(url).toContain("scope=");
      expect(url).toContain("SMTP.Send");
      expect(url).toContain("offline_access");
      expect(url).toContain("state=");
      expect(url).toContain(encodeURIComponent("https://app.example.com/api/admin/oauth/m365/callback"));
    });

    it("should throw when AZURE_CLIENT_ID is missing", () => {
      const saved = process.env.AZURE_CLIENT_ID;
      process.env.AZURE_CLIENT_ID = "";
      try {
        expect(() => buildM365AuthUrl("mbx-123")).toThrow("AZURE_CLIENT_ID");
      } finally {
        process.env.AZURE_CLIENT_ID = saved;
      }
    });

    it("should throw when NEXT_PUBLIC_APP_URL is missing", () => {
      const saved = process.env.NEXT_PUBLIC_APP_URL;
      process.env.NEXT_PUBLIC_APP_URL = "";
      try {
        expect(() => buildM365AuthUrl("mbx-123")).toThrow("NEXT_PUBLIC_APP_URL");
      } finally {
        process.env.NEXT_PUBLIC_APP_URL = saved;
      }
    });
  });

  describe("decodeM365State", () => {
    it("should encode and decode state round-trip", () => {
      const url = buildM365AuthUrl("mbx-456");
      const urlObj = new URL(url);
      const state = urlObj.searchParams.get("state")!;

      const decoded = decodeM365State(state);
      expect(decoded.mailboxId).toBe("mbx-456");
    });

    it("should throw on tampered state", () => {
      expect(() => decodeM365State("tampered.jwt.token")).toThrow();
    });

    it("should throw when AUTH_SECRET is missing", () => {
      const saved = process.env.AUTH_SECRET;
      process.env.AUTH_SECRET = "";
      try {
        expect(() => decodeM365State("any-state")).toThrow("AUTH_SECRET");
      } finally {
        process.env.AUTH_SECRET = saved;
      }
    });
  });

  describe("exchangeM365Code", () => {
    it("should return tokens from a successful code exchange", async () => {
      mockHttpPost.mockResolvedValue({
        access_token: "access-abc",
        refresh_token: "refresh-xyz",
        expires_in: 3600,
      });

      const tokens = await exchangeM365Code("auth-code-123");

      expect(tokens.accessToken).toBe("access-abc");
      expect(tokens.refreshToken).toBe("refresh-xyz");
      expect(tokens.expiresAt).toBeInstanceOf(Date);
      // Should expire roughly 3600s from now (allow 5s slack)
      expect(tokens.expiresAt.getTime()).toBeGreaterThan(Date.now() + 3590_000);

      expect(mockHttpPost).toHaveBeenCalledWith(
        "https://login.microsoftonline.com/common/oauth2/v2.0/token",
        expect.stringContaining("grant_type=authorization_code"),
        expect.objectContaining({ headers: { "Content-Type": "application/x-www-form-urlencoded" } }),
      );
    });

    it("should throw when httpPost returns null", async () => {
      mockHttpPost.mockResolvedValue(null);
      await expect(exchangeM365Code("code")).rejects.toThrow("Failed to exchange");
    });
  });

  describe("refreshM365AccessToken", () => {
    it("should return new tokens on successful refresh", async () => {
      mockHttpPost.mockResolvedValue({
        access_token: "new-access",
        refresh_token: "new-refresh",
        expires_in: 3600,
      });

      const tokens = await refreshM365AccessToken("old-refresh");

      expect(tokens.accessToken).toBe("new-access");
      expect(tokens.refreshToken).toBe("new-refresh");
      expect(mockHttpPost).toHaveBeenCalledWith(
        "https://login.microsoftonline.com/common/oauth2/v2.0/token",
        expect.stringContaining("grant_type=refresh_token"),
        expect.objectContaining({ headers: { "Content-Type": "application/x-www-form-urlencoded" } }),
      );
    });

    it("should preserve old refresh token when MS does not issue a new one", async () => {
      mockHttpPost.mockResolvedValue({
        access_token: "new-access",
        refresh_token: undefined,
        expires_in: 3600,
      });

      const tokens = await refreshM365AccessToken("old-refresh");
      expect(tokens.refreshToken).toBe("old-refresh");
    });

    it("should throw when httpPost returns null", async () => {
      mockHttpPost.mockResolvedValue(null);
      await expect(refreshM365AccessToken("old-refresh")).rejects.toThrow("Failed to refresh");
    });
  });
});
